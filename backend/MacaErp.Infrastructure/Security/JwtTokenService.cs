using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace MacaErp.Infrastructure.Security;

/// <summary>
/// Generates short-lived (15 min) JWT access tokens carrying Zero-IDOR identity claims
/// (`sub`, `role`, `department_id`, `login_id`, `flags`) and SHA-256 hashed refresh tokens.
/// </summary>
public class JwtTokenService(IConfiguration configuration) : IJwtTokenService
{
    public const string DefaultDevKeyPlaceholder = "DEV_ONLY_REPLACE_VIA_USER_SECRETS_MIN_32_CHARS_MACA_ERP_2026";

    public (string Token, DateTimeOffset ExpiresAtUtc) CreateAccessToken(User user)
    {
        var keyStr = configuration["Jwt:SigningKey"];
        if (string.IsNullOrWhiteSpace(keyStr) || keyStr.Length < 32)
            throw new InvalidOperationException("Jwt:SigningKey must be configured with at least 32 characters.");

        var issuer = configuration["Jwt:Issuer"] ?? "maca-erp-api";
        var audience = configuration["Jwt:Audience"] ?? "maca-erp-web";
        var expiryMinutes = configuration.GetValue("Jwt:AccessTokenMinutes", 120);
        var expiresAt = DateTimeOffset.UtcNow.AddMinutes(expiryMinutes);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Role, user.Role.ToString().ToLowerInvariant()),
            new("department_id", user.DepartmentId.ToString()),
            new("login_id", user.LoginId),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new("must_reset_pw", user.MustResetPw ? "true" : "false"),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        foreach (var flag in user.PermissionFlags)
        {
            claims.Add(new("perm_flag", flag));
        }

        var creds = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(keyStr)),
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: expiresAt.UtcDateTime,
            signingCredentials: creds);

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }

    public string GenerateRefreshTokenRaw()
    {
        var bytes = RandomNumberGenerator.GetBytes(48);
        return Convert.ToBase64String(bytes);
    }

    public string HashToken(string rawToken)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
