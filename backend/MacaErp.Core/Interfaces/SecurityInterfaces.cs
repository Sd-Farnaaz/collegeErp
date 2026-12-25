using MacaErp.Core.Entities;

namespace MacaErp.Core.Interfaces;

public interface IPasswordHasher
{
    string Hash(string plainPassword);
    bool Verify(string plainPassword, string hashedPassword);
}

public interface IJwtTokenService
{
    (string Token, DateTimeOffset ExpiresAtUtc) CreateAccessToken(User user);
    string GenerateRefreshTokenRaw();
    string HashToken(string rawToken);
}

public interface IAuditLogger
{
    Task LogAsync(
        Guid departmentId,
        Guid? actorUserId,
        string actorRole,
        string action,
        string entityType,
        Guid? entityId = null,
        string? reason = null,
        object? before = null,
        object? after = null,
        string? ipAddress = null,
        CancellationToken ct = default);
}
