using System.Security.Claims;
using System.Security.Cryptography;
using FluentValidation;
using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(
    IServiceProvider sp,
    IPasswordHasher hasher,
    IJwtTokenService jwtService,
    IValidator<LoginRequest> loginValidator,
    IValidator<ResetPasswordRequest> resetValidator,
    IConfiguration config,
    IWebHostEnvironment env) : ControllerBase
{
    private const string RefreshCookieName = "maca_refresh";
    private const int MaxFailedAttempts = 5;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan RefreshTokenTtl = TimeSpan.FromDays(14);

    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();

    private ObjectResult DbNotConfigured() => Problem(
        statusCode: StatusCodes.Status503ServiceUnavailable,
        title: "Database not configured",
        detail: "Set ConnectionStrings:NeonPooled via `dotnet user-secrets` inside MacaErp.Api and restart the server.");

    private void SetRefreshCookie(string rawToken, DateTimeOffset expires)
    {
        Response.Cookies.Append(RefreshCookieName, rawToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = !env.IsDevelopment(),
            SameSite = SameSiteMode.Strict,
            Expires = expires,
            Path = "/api/v1/auth"
        });
    }

    private static AuthUserDto ToDto(User u) => new(
        u.Id,
        u.DepartmentId,
        u.LoginId,
        u.Email,
        u.FullName,
        u.Role.ToString().ToLowerInvariant(),
        u.MustResetPw,
        u.PermissionFlags);

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req, CancellationToken ct)
    {
        var validation = await loginValidator.ValidateAsync(req, ct);
        if (!validation.IsValid)
            return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var db = TryGetDb();
        if (db is null) return DbNotConfigured();
        var audit = TryGetAudit()!;

        var normalized = req.Identifier.Trim().ToLowerInvariant();
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();

        var user = await db.Users
            .FirstOrDefaultAsync(x => x.IsActive && (x.LoginId == normalized || x.Email == normalized), ct);

        if (user is null)
            return Unauthorized(new { title = "Invalid credentials", detail = "No active account matched those credentials." });

        // 5-attempt lockout guard (15m cooldown)
        if (user.LockedUntil.HasValue && user.LockedUntil.Value > DateTimeOffset.UtcNow)
        {
            return StatusCode(StatusCodes.Status423Locked, new
            {
                title = "Account locked",
                detail = "Too many failed attempts. Please try again after lockout expires.",
                lockedUntilUtc = user.LockedUntil.Value
            });
        }

        if (!hasher.Verify(req.Password, user.PasswordHash))
        {
            user.FailedAttempts++;
            if (user.FailedAttempts >= MaxFailedAttempts)
            {
                user.LockedUntil = DateTimeOffset.UtcNow.Add(LockoutDuration);
                user.FailedAttempts = 0;
                await db.SaveChangesAsync(ct);
                await audit.LogAsync(user.DepartmentId, user.Id, user.Role.ToString(), "AUTH_LOCKOUT", "user", user.Id, "5 failed login attempts", ipAddress: ip, ct: ct);
                return StatusCode(StatusCodes.Status423Locked, new
                {
                    title = "Account locked",
                    detail = "Account locked for 15 minutes after 5 failed attempts.",
                    lockedUntilUtc = user.LockedUntil
                });
            }

            await db.SaveChangesAsync(ct);
            await audit.LogAsync(user.DepartmentId, user.Id, user.Role.ToString(), "AUTH_LOGIN_FAILED", "user", user.Id, ipAddress: ip, ct: ct);
            return Unauthorized(new { title = "Invalid credentials", detail = "Invalid login identifier or password." });
        }

        // Successful login: reset counters & rotate refresh token
        user.FailedAttempts = 0;
        user.LockedUntil = null;

        // Transparently rehash legacy high-cost Argon2id hashes to tuned OWASP interactive cost for snappy logins
        if (user.PasswordHash.Contains("m=65536", StringComparison.OrdinalIgnoreCase))
        {
            user.PasswordHash = hasher.Hash(req.Password);
        }

        // Honor configurable first-login reset gate (disabled for testing when Auth:RequireFirstLoginReset=false)
        var requireReset = config.GetValue("Auth:RequireFirstLoginReset", false);
        if (!requireReset && user.MustResetPw)
        {
            user.MustResetPw = false;
        }

        var rawRefresh = jwtService.GenerateRefreshTokenRaw();
        var refreshExpires = DateTimeOffset.UtcNow.Add(RefreshTokenTtl);

        db.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = jwtService.HashToken(rawRefresh),
            DeviceLabel = string.IsNullOrWhiteSpace(req.DeviceLabel) ? "Web Browser" : req.DeviceLabel.Trim(),
            IpAddress = ip,
            ExpiresAt = refreshExpires
        });

        await db.SaveChangesAsync(ct);
        await audit.LogAsync(user.DepartmentId, user.Id, user.Role.ToString(), "AUTH_LOGIN_SUCCESS", "user", user.Id, ipAddress: ip, ct: ct);

        SetRefreshCookie(rawRefresh, refreshExpires);
        var (accessToken, accessExp) = jwtService.CreateAccessToken(user);

        return Ok(new AuthResponse(accessToken, accessExp, ToDto(user)));
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();

        if (!Request.Cookies.TryGetValue(RefreshCookieName, out var rawToken) || string.IsNullOrWhiteSpace(rawToken))
            return Unauthorized(new { title = "Missing refresh token" });

        var hash = jwtService.HashToken(rawToken);
        var tokenRow = await db.RefreshTokens
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.TokenHash == hash, ct);

        if (tokenRow is null || !tokenRow.User.IsActive)
            return Unauthorized(new { title = "Invalid refresh token" });

        // Reuse detection: revoked token presented again -> revoke entire active family
        if (tokenRow.RevokedAt.HasValue)
        {
            var activeTokens = await db.RefreshTokens
                .Where(x => x.UserId == tokenRow.UserId && x.RevokedAt == null)
                .ToListAsync(ct);
            foreach (var t in activeTokens) t.RevokedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync(ct);
            return Unauthorized(new { title = "Refresh token revoked" });
        }

        if (tokenRow.ExpiresAt <= DateTimeOffset.UtcNow)
            return Unauthorized(new { title = "Refresh token expired" });

        // Rotate refresh token
        tokenRow.RevokedAt = DateTimeOffset.UtcNow;
        var nextRaw = jwtService.GenerateRefreshTokenRaw();
        var nextExpires = DateTimeOffset.UtcNow.Add(RefreshTokenTtl);

        db.RefreshTokens.Add(new RefreshToken
        {
            UserId = tokenRow.UserId,
            TokenHash = jwtService.HashToken(nextRaw),
            DeviceLabel = tokenRow.DeviceLabel,
            IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
            ExpiresAt = nextExpires
        });
        await db.SaveChangesAsync(ct);

        SetRefreshCookie(nextRaw, nextExpires);
        var (accessToken, accessExp) = jwtService.CreateAccessToken(tokenRow.User);

        return Ok(new AuthResponse(accessToken, accessExp, ToDto(tokenRow.User)));
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is not null && Request.Cookies.TryGetValue(RefreshCookieName, out var rawToken) && !string.IsNullOrWhiteSpace(rawToken))
        {
            var hash = jwtService.HashToken(rawToken);
            var existing = await db.RefreshTokens.FirstOrDefaultAsync(x => x.TokenHash == hash, ct);
            if (existing is not null && !existing.RevokedAt.HasValue)
            {
                existing.RevokedAt = DateTimeOffset.UtcNow;
                await db.SaveChangesAsync(ct);
            }
        }

        Response.Cookies.Delete(RefreshCookieName, new CookieOptions { Path = "/api/v1/auth" });
        return Ok(new { message = "Logged out successfully." });
    }

    [Authorize]
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest req, CancellationToken ct)
    {
        var validation = await resetValidator.ValidateAsync(req, ct);
        if (!validation.IsValid)
            return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var db = TryGetDb();
        if (db is null) return DbNotConfigured();
        var audit = TryGetAudit()!;

        // Zero-IDOR: user ID derived strictly from verified JWT claim
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(sub, out var userId))
            return Unauthorized();

        var user = await db.Users.FirstOrDefaultAsync(x => x.Id == userId && x.IsActive, ct);
        if (user is null) return NotFound();

        if (!hasher.Verify(req.CurrentPassword, user.PasswordHash))
            return BadRequest(new { title = "Invalid current password" });

        user.PasswordHash = hasher.Hash(req.NewPassword);
        user.MustResetPw = false;
        await db.SaveChangesAsync(ct);

        await audit.LogAsync(user.DepartmentId, user.Id, user.Role.ToString(), "AUTH_PASSWORD_RESET", "user", user.Id,
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { message = "Password updated successfully." });
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();

        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(sub, out var userId))
            return Unauthorized();

        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == userId && x.IsActive, ct);
        if (user is null) return NotFound();

        return Ok(ToDto(user));
    }

    // ---- ST-01 Auth Extras: Active Device Sessions & OTP Password Reset ----
    [Authorize]
    [HttpGet("sessions")]
    public async Task<IActionResult> ListSessions(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var now = DateTimeOffset.UtcNow;
        var sessions = await db.RefreshTokens.AsNoTracking()
            .Where(r => r.UserId == userId && r.RevokedAt == null && r.ExpiresAt > now)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ActiveSessionDto(r.Id, r.DeviceLabel, r.IpAddress, r.CreatedAt, r.ExpiresAt))
            .ToListAsync(ct);

        return Ok(sessions);
    }

    [Authorize]
    [HttpDelete("sessions/{id:guid}")]
    public async Task<IActionResult> RevokeSession(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        // Zero-IDOR: user can only revoke their own session
        var token = await db.RefreshTokens.FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId, ct);
        if (token is null) return NotFound();

        token.RevokedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        return Ok(new { message = "Device session revoked.", id });
    }

    [HttpPost("otp/request")]
    public async Task<IActionResult> RequestOtp([FromBody] OtpRequestDto req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();
        if (string.IsNullOrWhiteSpace(req.Identifier))
            return BadRequest(new { title = "Identifier is required." });

        var norm = req.Identifier.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.IsActive && (u.LoginId == norm || u.Email == norm), ct);
        if (user is null)
            return Ok(new { message = "If an active account matches, a 6-digit OTP has been generated." });

        var otp = RandomNumberGenerator.GetInt32(100000, 999999).ToString();
        db.PasswordResetOtps.Add(new PasswordResetOtp
        {
            UserId = user.Id,
            OtpHash = jwtService.HashToken(otp),
            ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(10)
        });
        await db.SaveChangesAsync(ct);

        var exposeDemo = env.IsDevelopment() || config.GetValue("Auth:ReturnDemoOtp", true);
        return Ok(new
        {
            message = "If an active account matches, a 6-digit OTP has been generated.",
            expiresInMinutes = 10,
            demoOtp = exposeDemo ? otp : null
        });
    }

    [HttpPost("otp/reset")]
    public async Task<IActionResult> ResetWithOtp([FromBody] OtpResetDto req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();
        var audit = TryGetAudit()!;

        if (string.IsNullOrWhiteSpace(req.Identifier) || string.IsNullOrWhiteSpace(req.Otp) || string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length < 8)
            return BadRequest(new { title = "Identifier, 6-digit OTP, and NewPassword (min 8 chars) are required." });

        var norm = req.Identifier.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.IsActive && (u.LoginId == norm || u.Email == norm), ct);
        if (user is null) return Unauthorized(new { title = "Invalid OTP or account." });

        var otpHash = jwtService.HashToken(req.Otp.Trim());
        var row = await db.PasswordResetOtps
            .Where(o => o.UserId == user.Id && o.UsedAt == null && o.ExpiresAt > DateTimeOffset.UtcNow)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefaultAsync(ct);

        if (row is null || row.Attempts >= 5 || !string.Equals(row.OtpHash, otpHash, StringComparison.Ordinal))
        {
            if (row is not null) { row.Attempts++; await db.SaveChangesAsync(ct); }
            return Unauthorized(new { title = "Invalid or expired OTP." });
        }

        row.UsedAt = DateTimeOffset.UtcNow;
        user.PasswordHash = hasher.Hash(req.NewPassword);
        user.MustResetPw = false;
        user.FailedAttempts = 0;
        user.LockedUntil = null;
        await db.SaveChangesAsync(ct);

        await audit.LogAsync(user.DepartmentId, user.Id, user.Role.ToString(), "AUTH_OTP_PASSWORD_RESET", "user", user.Id,
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { message = "Password reset successfully via OTP." });
    }
}
