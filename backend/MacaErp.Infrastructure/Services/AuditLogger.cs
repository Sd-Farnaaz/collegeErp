using System.Text.Json;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;

namespace MacaErp.Infrastructure.Services;

/// <summary>
/// Append-only audit logger writing to immutable `audit_logs` (SYS-04).
/// </summary>
public class AuditLogger(MacaDbContext db) : IAuditLogger
{
    public async Task LogAsync(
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
        CancellationToken ct = default)
    {
        var entry = new AuditLog
        {
            DepartmentId = departmentId,
            ActorUserId = actorUserId,
            ActorRole = actorRole,
            Action = action,
            EntityType = entityType,
            EntityId = entityId,
            Reason = reason,
            BeforeJson = before is null ? null : JsonSerializer.Serialize(before),
            AfterJson = after is null ? null : JsonSerializer.Serialize(after),
            IpAddress = ipAddress,
            CreatedAt = DateTimeOffset.UtcNow
        };

        db.AuditLogs.Add(entry);
        await db.SaveChangesAsync(ct);
    }
}
