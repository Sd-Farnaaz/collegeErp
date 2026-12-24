using Microsoft.EntityFrameworkCore;

namespace MacaErp.Infrastructure.Data;

/// <summary>
/// Primary EF Core 8 DbContext for MACA ERP (Neon PostgreSQL 16).
/// Phase 1 entities (departments, academic_sessions, users, students, faculty, audit_logs, etc.)
/// are added as DbSets here.
/// </summary>
public class MacaDbContext(DbContextOptions<MacaDbContext> options) : DbContext(options)
{
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Register entity configurations and composite UNIQUE indexes here.
        // Example:
        // modelBuilder.ApplyConfigurationsFromAssembly(typeof(MacaDbContext).Assembly);
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;
        foreach (var entry in ChangeTracker.Entries<Core.Entities.BaseEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAt = now;
                entry.Entity.UpdatedAt = now;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}
