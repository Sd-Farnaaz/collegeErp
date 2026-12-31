using System.Security.Claims;
using System.Security.Cryptography;
using FluentValidation;
using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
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
            Secure = !env.IsDevelopment() || Request.IsHttps,
            SameSite = env.IsDevelopment() && !Request.IsHttps ? SameSiteMode.Lax : SameSiteMode.None,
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

    [EnableRateLimiting("login-concurrency")]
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
        {
            var regPrn = normalized.ToUpperInvariant();
            var pendingReg = await db.StudentRegistrationRequests.AsNoTracking()
                .Where(r => r.Email == normalized || r.CollegePrn == regPrn)
                .OrderByDescending(r => r.CreatedAt)
                .FirstOrDefaultAsync(ct);

            if (pendingReg is not null && pendingReg.Status == RegistrationStatus.Pending)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new
                {
                    title = "Verification Pending",
                    detail = "Your student registration has been submitted and is awaiting HOD verification. You can log in once the HOD accepts your account."
                });
            }
            if (pendingReg is not null && pendingReg.Status == RegistrationStatus.Rejected)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new
                {
                    title = "Registration Rejected",
                    detail = string.IsNullOrWhiteSpace(pendingReg.HodRemarks)
                        ? "Your student registration was rejected by the HOD. Please visit the HOD office for assistance."
                        : $"Your registration was rejected by the HOD: {pendingReg.HodRemarks}"
                });
            }

            return Unauthorized(new { title = "Invalid credentials", detail = "No active account matched those credentials." });
        }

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

        return Ok(new AuthResponse(accessToken, accessExp, ToDto(user), rawRefresh));
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh([FromBody(EmptyBodyBehavior = Microsoft.AspNetCore.Mvc.ModelBinding.EmptyBodyBehavior.Allow)] RefreshTokenRequest? body, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();

        var rawToken = Request.Cookies.TryGetValue(RefreshCookieName, out var cookieToken) && !string.IsNullOrWhiteSpace(cookieToken)
            ? cookieToken
            : body?.RefreshToken;

        if (string.IsNullOrWhiteSpace(rawToken))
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

        return Ok(new AuthResponse(accessToken, accessExp, ToDto(tokenRow.User), nextRaw));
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

        Response.Cookies.Delete(RefreshCookieName, new CookieOptions
        {
            Path = "/api/v1/auth",
            Secure = !env.IsDevelopment() || Request.IsHttps,
            SameSite = env.IsDevelopment() && !Request.IsHttps ? SameSiteMode.Lax : SameSiteMode.None
        });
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

    /// <summary>
    /// Full verified profile record for the logged-in user (Student / Faculty / HOD) — Zero-IDOR.
    /// </summary>
    [Authorize]
    [HttpGet("my-profile")]
    public async Task<IActionResult> MyProfile(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId && u.IsActive, ct);
        if (user is null) return NotFound();

        if (user.Role == UserRole.Student)
        {
            var st = await db.Students.AsNoTracking().Include(s => s.Cohort)
                .FirstOrDefaultAsync(s => s.UserId == user.Id, ct);
            return Ok(new
            {
                role = "student",
                user.Id,
                user.FullName,
                user.Email,
                user.LoginId,
                collegePrn = st?.CollegePrn,
                universityPrn = st?.UniversityPrn,
                rollNo = st?.RollNo,
                cohortId = st?.CohortId,
                programmeCode = st?.Cohort.ProgrammeCode.ToString(),
                year = st?.Cohort.Year.ToString(),
                semester = st?.Cohort.Semester,
                batch = st?.Batch,
                admissionYear = st?.AdmissionYear,
                dob = st?.Dob,
                gender = st?.Gender.ToString(),
                phone = st?.Phone,
                address = st?.Address,
                city = st?.City,
                guardianName = st?.GuardianName,
                guardianRelation = st?.GuardianRelation,
                parentPhone = st?.ParentPhone,
                status = st?.Status.ToString()
            });
        }

        if (user.Role == UserRole.Staff)
        {
            var fac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == user.Id, ct);
            return Ok(new
            {
                role = "staff",
                user.Id,
                user.FullName,
                user.Email,
                user.LoginId,
                employeeId = fac?.EmployeeId,
                designation = fac?.Designation ?? "Professor",
                qualification = fac?.Qualification,
                specialization = fac?.Specialization,
                officeRoom = fac?.OfficeRoom,
                phone = fac?.Phone,
                joiningDate = fac?.JoiningDate,
                maxWeeklyLoad = fac?.MaxWeeklyLoad
            });
        }

        return Ok(new
        {
            role = "hod",
            user.Id,
            user.FullName,
            user.Email,
            user.LoginId,
            designation = "Head of Department"
        });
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
            return Ok(new { message = "If an eligible staff account matches, a 6-digit OTP has been generated." });

        // Policy: Students do NOT have self-service password reset; must physically visit HOD office.
        if (user.Role == UserRole.Student)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                title = "Visit HOD Office",
                detail = "Students cannot reset passwords online. Please physically visit the HOD office (Dr. Syed Abeduddin) with your College ID card to update your password."
            });
        }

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

        if (user.Role == UserRole.Student)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                title = "Visit HOD Office",
                detail = "Students cannot reset passwords online. Please physically visit the HOD office (Dr. Syed Abeduddin) with your College ID card to update your password."
            });
        }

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

    // ---- ST-01 One-Time Student Self-Registration & HOD Verification ----
    [AllowAnonymous]
    [HttpGet("public-cohorts")]
    public async Task<IActionResult> ListPublicCohorts(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();

        var cohorts = await db.Cohorts.AsNoTracking()
            .Where(c => c.IsActive)
            .OrderBy(c => c.ProgrammeCode)
            .ThenBy(c => c.Semester)
            .ThenBy(c => c.Division)
            .Select(c => new PublicCohortDto(
                c.Id,
                c.ProgrammeCode.ToString(),
                c.Year.ToString(),
                c.Semester,
                c.Division,
                $"{c.ProgrammeCode} {(c.Year == StudyYear.FY ? "1st Year" : c.Year == StudyYear.SY ? "2nd Year" : "3rd Year")} · Sem {c.Semester}",
                c.Batches))
            .ToListAsync(ct);

        return Ok(cohorts);
    }

    [AllowAnonymous]
    [HttpPost("register")]
    [RequestSizeLimit(4 * 1024 * 1024)]
    public async Task<IActionResult> RegisterStudent([FromBody] RegisterStudentRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();

        if (string.IsNullOrWhiteSpace(req.FullName) || req.FullName.Trim().Length < 3)
            return BadRequest(new { title = "Invalid Name", detail = "Please enter your full name as printed on your College ID card." });

        var email = req.Email?.Trim().ToLowerInvariant() ?? string.Empty;
        if (!email.Contains('@') || !email.Contains('.'))
            return BadRequest(new { title = "Invalid Email", detail = "Please provide a valid email address." });

        if (string.IsNullOrWhiteSpace(req.Password) || req.Password.Length < 8)
            return BadRequest(new { title = "Weak Password", detail = "Password must be at least 8 characters long." });

        var phone = req.Phone?.Trim() ?? string.Empty;
        var parentPhone = req.ParentPhone?.Trim() ?? string.Empty;
        if (!System.Text.RegularExpressions.Regex.IsMatch(phone, @"^[6-9]\d{9}$"))
            return BadRequest(new { title = "Invalid Phone", detail = "Student phone must be a valid 10-digit Indian mobile number." });
        if (!System.Text.RegularExpressions.Regex.IsMatch(parentPhone, @"^[6-9]\d{9}$"))
            return BadRequest(new { title = "Invalid Parent Phone", detail = "Parent/Guardian phone must be a valid 10-digit Indian mobile number." });

        var prn = req.CollegePrn?.Trim().ToUpperInvariant() ?? string.Empty;
        var rollNo = req.RollNo?.Trim().ToUpperInvariant() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(prn) || string.IsNullOrWhiteSpace(rollNo))
            return BadRequest(new { title = "Missing College Details", detail = "College PRN and Roll Number are required." });

        if (string.IsNullOrWhiteSpace(req.GuardianName))
            return BadRequest(new { title = "Missing Guardian Name", detail = "Parent / Guardian name is required." });

        if (string.IsNullOrWhiteSpace(req.IdCardPhotoDataUrl) ||
            !req.IdCardPhotoDataUrl.StartsWith("data:image/", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { title = "ID Card Photo Required", detail = "Please upload a clear photo of your College ID card (JPG/PNG)." });
        }
        if (req.IdCardPhotoDataUrl.Length > 2_800_000)
            return BadRequest(new { title = "Photo Too Large", detail = "Please upload a smaller/compressed ID card photo (max 2 MB)." });

        var cohort = await db.Cohorts.AsNoTracking().FirstOrDefaultAsync(c => c.Id == req.CohortId && c.IsActive, ct);
        if (cohort is null)
            return BadRequest(new { title = "Invalid Class Selection", detail = "Selected class (BCA/BCS year) was not found." });

        var batch = string.IsNullOrWhiteSpace(req.Batch) ? "P1" : req.Batch.Trim().ToUpperInvariant();
        if (!cohort.Batches.Contains(batch))
            batch = cohort.Batches.FirstOrDefault() ?? "P1";

        var loginId = prn.ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email || u.LoginId == loginId, ct) ||
            await db.Students.AnyAsync(s => s.CollegePrn == prn, ct))
        {
            return Conflict(new { title = "Already Registered", detail = "An account with this email or College PRN already exists. Please sign in or visit the HOD office." });
        }

        if (await db.StudentRegistrationRequests.AnyAsync(r =>
            r.Status == RegistrationStatus.Pending && (r.Email == email || r.CollegePrn == prn), ct))
        {
            return Conflict(new { title = "Verification Already Pending", detail = "You have already submitted a registration request. Please wait for HOD verification." });
        }

        var entity = new StudentRegistrationRequest
        {
            DepartmentId = cohort.DepartmentId,
            FullName = req.FullName.Trim(),
            Email = email,
            PasswordHash = hasher.Hash(req.Password),
            Phone = phone,
            CollegePrn = prn,
            UniversityPrn = string.IsNullOrWhiteSpace(req.UniversityPrn) ? null : req.UniversityPrn.Trim().ToUpperInvariant(),
            RollNo = rollNo,
            Dob = req.Dob,
            Gender = req.Gender,
            Batch = batch,
            AdmissionYear = string.IsNullOrWhiteSpace(req.AdmissionYear) ? DateTime.UtcNow.Year.ToString() : req.AdmissionYear.Trim(),
            CohortId = cohort.Id,
            GuardianName = req.GuardianName.Trim(),
            GuardianRelation = string.IsNullOrWhiteSpace(req.GuardianRelation) ? "Parent" : req.GuardianRelation.Trim(),
            ParentPhone = parentPhone,
            IdCardPhotoDataUrl = req.IdCardPhotoDataUrl,
            Status = RegistrationStatus.Pending
        };

        db.StudentRegistrationRequests.Add(entity);
        await db.SaveChangesAsync(ct);

        return StatusCode(StatusCodes.Status201Created, new
        {
            id = entity.Id,
            status = entity.Status.ToString(),
            message = "Registration submitted successfully! Your details and ID card photo have been sent to the HOD for verification. Once approved, you can sign in using your registered email and password."
        });
    }

    [Authorize(Roles = "hod")]
    [HttpGet("registrations")]
    public async Task<IActionResult> ListRegistrations([FromQuery] RegistrationStatus? status, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.StudentRegistrationRequests.AsNoTracking()
            .Include(r => r.Cohort)
            .Where(r => r.DepartmentId == deptId && r.IsActive);

        if (status.HasValue) q = q.Where(r => r.Status == status.Value);

        var rows = await q.OrderByDescending(r => r.CreatedAt)
            .Select(r => new StudentRegistrationDto(
                r.Id, r.FullName, r.Email, r.Phone, r.CollegePrn, r.UniversityPrn, r.RollNo,
                r.Dob, r.Gender.ToString(), r.Batch, r.AdmissionYear, r.CohortId,
                $"{r.Cohort.ProgrammeCode} {r.Cohort.Year} Sem-{r.Cohort.Semester}",
                r.GuardianName, r.GuardianRelation, r.ParentPhone, r.IdCardPhotoDataUrl,
                r.Status.ToString(), r.HodRemarks, r.CreatedAt, r.ReviewedAt))
            .ToListAsync(ct);

        return Ok(rows);
    }

    [Authorize(Roles = "hod")]
    [HttpPatch("registrations/{id:guid}/review")]
    public async Task<IActionResult> ReviewRegistration(Guid id, [FromBody] HodReviewRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbNotConfigured();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();
        var audit = TryGetAudit()!;

        var reg = await db.StudentRegistrationRequests
            .Include(r => r.Cohort)
            .FirstOrDefaultAsync(r => r.Id == id && r.DepartmentId == deptId && r.IsActive, ct);
        if (reg is null) return NotFound();
        if (reg.Status != RegistrationStatus.Pending)
            return Conflict(new { title = "Already Reviewed", detail = $"This registration is already {reg.Status}." });

        if (!req.Approve)
        {
            if (string.IsNullOrWhiteSpace(req.HodRemarks) || req.HodRemarks.Trim().Length < 5)
                return BadRequest(new { title = "Remarks Required", detail = "Please provide a clear rejection reason (min 5 characters)." });

            reg.Status = RegistrationStatus.Rejected;
            reg.HodRemarks = req.HodRemarks.Trim();
            reg.ReviewedByUserId = userId;
            reg.ReviewedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync(ct);

            await audit.LogAsync(deptId.Value, userId, "hod", "STUDENT_REGISTRATION_REJECTED", "student_registration", reg.Id,
                reason: reg.HodRemarks, after: new { reg.Email, reg.CollegePrn, reg.FullName },
                ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

            return Ok(new { reg.Id, status = reg.Status.ToString(), message = "Registration rejected." });
        }

        // Prevent race-condition duplicates
        var loginId = reg.CollegePrn.ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == reg.Email || u.LoginId == loginId, ct) ||
            await db.Students.AnyAsync(s => s.CollegePrn == reg.CollegePrn, ct))
        {
            return Conflict(new { title = "Duplicate Account", detail = "A user with this email or PRN already exists." });
        }

        var activeSession = await db.AcademicSessions
            .Where(s => s.DepartmentId == deptId && s.IsActive)
            .OrderByDescending(s => s.StartDate)
            .FirstOrDefaultAsync(ct);
        if (activeSession is null)
            return BadRequest(new { title = "No Active Session", detail = "Create or activate an academic session before approving students." });

        var user = new User
        {
            DepartmentId = deptId.Value,
            Role = UserRole.Student,
            LoginId = loginId,
            Email = reg.Email,
            FullName = reg.FullName,
            PasswordHash = reg.PasswordHash,
            MustResetPw = false,
            IsActive = true,
            CreatedBy = userId
        };
        db.Users.Add(user);

        var student = new Student
        {
            User = user,
            DepartmentId = deptId.Value,
            CollegePrn = reg.CollegePrn,
            UniversityPrn = reg.UniversityPrn,
            RollNo = reg.RollNo,
            FullName = reg.FullName,
            Dob = reg.Dob,
            Gender = reg.Gender,
            CohortId = reg.CohortId,
            Batch = reg.Batch,
            AdmissionYear = reg.AdmissionYear,
            EnrolledOn = DateOnly.FromDateTime(DateTime.UtcNow),
            Phone = reg.Phone,
            GuardianName = reg.GuardianName,
            GuardianRelation = reg.GuardianRelation,
            ParentPhone = reg.ParentPhone,
            CreatedBy = userId
        };
        db.Students.Add(student);

        db.StudentEnrolments.Add(new StudentEnrolment
        {
            Student = student,
            SessionId = activeSession.Id,
            CohortId = reg.CohortId,
            Batch = reg.Batch,
            RollNo = reg.RollNo,
            CreatedBy = userId
        });

        reg.Status = RegistrationStatus.Approved;
        reg.HodRemarks = string.IsNullOrWhiteSpace(req.HodRemarks) ? "Verified and approved by HOD." : req.HodRemarks.Trim();
        reg.ReviewedByUserId = userId;
        reg.ReviewedAt = DateTimeOffset.UtcNow;

        await db.SaveChangesAsync(ct);

        await audit.LogAsync(deptId.Value, userId, "hod", "STUDENT_REGISTRATION_APPROVED", "student", student.Id,
            reason: reg.HodRemarks,
            after: new { student.CollegePrn, student.FullName, user.Email, student.CohortId, student.Batch },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { reg.Id, studentId = student.Id, status = reg.Status.ToString(), message = "Student verified and account activated." });
    }
}
