namespace MacaErp.Core.Entities;

public class User : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public UserRole Role { get; set; }
    public string LoginId { get; set; } = string.Empty;     // College PRN / Employee ID (UNIQUE lowercase)
    public string Email { get; set; } = string.Empty;       // UNIQUE lowercase
    public string FullName { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty; // Argon2id PHC string (never returned)
    public bool MustResetPw { get; set; } = true;
    public short FailedAttempts { get; set; }
    public DateTimeOffset? LockedUntil { get; set; }
    public string[] PermissionFlags { get; set; } = [];     // e.g. is_lab_incharge, is_class_coordinator

    public ICollection<RefreshToken> RefreshTokens { get; set; } = [];
}

public class RefreshToken
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public string TokenHash { get; set; } = string.Empty;   // SHA-256 hex (64 chars)
    public string DeviceLabel { get; set; } = string.Empty;
    public string? IpAddress { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Strictly append-only immutable audit ledger (SYS-04).
/// PostgreSQL role `maca_app` has UPDATE, DELETE, TRUNCATE revoked on this table.
/// </summary>
public class AuditLog
{
    public long Id { get; set; } // BIGSERIAL
    public Guid DepartmentId { get; set; }
    public Guid? ActorUserId { get; set; }
    public string ActorRole { get; set; } = string.Empty;
    public string? IpAddress { get; set; }
    public string Action { get; set; } = string.Empty;      // e.g. AUTH_LOGIN_SUCCESS, AUTH_LOCKOUT
    public string EntityType { get; set; } = string.Empty;  // e.g. user, attendance_session
    public Guid? EntityId { get; set; }
    public string? Reason { get; set; }
    public string? BeforeJson { get; set; }                 // PostgreSQL jsonb
    public string? AfterJson { get; set; }                  // PostgreSQL jsonb
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
