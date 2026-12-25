using MacaErp.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Infrastructure.Data;

/// <summary>
/// Primary EF Core 8 DbContext for MACA ERP (Neon PostgreSQL 16).
/// Module 1 includes: Institutional Scope, Calendar, Users, Refresh Tokens &amp; Immutable Audit Logs.
/// </summary>
public class MacaDbContext(DbContextOptions<MacaDbContext> options) : DbContext(options)
{
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<AcademicSession> AcademicSessions => Set<AcademicSession>();
    public DbSet<Cohort> Cohorts => Set<Cohort>();
    public DbSet<HolidayCalendarEntry> HolidaysCalendar => Set<HolidayCalendarEntry>();
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);

        // 1. departments
        b.Entity<Department>(e =>
        {
            e.ToTable("departments");
            e.Property(x => x.Code).HasMaxLength(20).IsRequired();
            e.Property(x => x.Name).HasMaxLength(120).IsRequired();
            e.HasIndex(x => x.Code).IsUnique();
        });

        // 2. academic_sessions
        b.Entity<AcademicSession>(e =>
        {
            e.ToTable("academic_sessions");
            e.Property(x => x.SessionLabel).HasMaxLength(20).IsRequired();
            e.Property(x => x.Term).HasConversion<string>().HasMaxLength(10);
            e.HasIndex(x => new { x.DepartmentId, x.SessionLabel, x.Term }).IsUnique();
            e.HasOne(x => x.Department).WithMany(d => d.AcademicSessions).HasForeignKey(x => x.DepartmentId);
        });

        // 3. cohorts (programmes & cohorts)
        b.Entity<Cohort>(e =>
        {
            e.ToTable("cohorts");
            e.Property(x => x.ProgrammeCode).HasConversion<string>().HasMaxLength(10);
            e.Property(x => x.Year).HasConversion<string>().HasMaxLength(5);
            e.HasIndex(x => new { x.DepartmentId, x.ProgrammeCode, x.Year, x.Semester, x.Division }).IsUnique();
            e.HasOne(x => x.Department).WithMany(d => d.Cohorts).HasForeignKey(x => x.DepartmentId);
        });

        // 4. holidays_calendar
        b.Entity<HolidayCalendarEntry>(e =>
        {
            e.ToTable("holidays_calendar");
            e.Property(x => x.Label).HasMaxLength(100).IsRequired();
            e.Property(x => x.EventType).HasConversion<string>().HasMaxLength(15);
            e.HasIndex(x => new { x.DepartmentId, x.HolidayDate }).IsUnique();
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
        });

        // 5. users
        b.Entity<User>(e =>
        {
            e.ToTable("users");
            e.Property(x => x.Role).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.LoginId).HasMaxLength(40).IsRequired();
            e.Property(x => x.Email).HasMaxLength(160).IsRequired();
            e.Property(x => x.FullName).HasMaxLength(120).IsRequired();
            e.Property(x => x.PasswordHash).IsRequired();
            e.HasIndex(x => x.LoginId).IsUnique();
            e.HasIndex(x => x.Email).IsUnique();
            e.HasOne(x => x.Department).WithMany(d => d.Users).HasForeignKey(x => x.DepartmentId);
        });

        // 6. refresh_tokens
        b.Entity<RefreshToken>(e =>
        {
            e.ToTable("refresh_tokens");
            e.Property(x => x.TokenHash).HasMaxLength(64).IsRequired();
            e.Property(x => x.DeviceLabel).HasMaxLength(160);
            e.Property(x => x.IpAddress).HasMaxLength(64);
            e.HasIndex(x => x.TokenHash).IsUnique();
            e.HasIndex(x => new { x.UserId, x.ExpiresAt });
            e.HasOne(x => x.User).WithMany(u => u.RefreshTokens).HasForeignKey(x => x.UserId);
        });

        // 7. audit_logs (APPEND-ONLY · IMMUTABLE)
        b.Entity<AuditLog>(e =>
        {
            e.ToTable("audit_logs");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).UseIdentityByDefaultColumn();
            e.Property(x => x.ActorRole).HasMaxLength(20).IsRequired();
            e.Property(x => x.Action).HasMaxLength(60).IsRequired();
            e.Property(x => x.EntityType).HasMaxLength(50).IsRequired();
            e.Property(x => x.IpAddress).HasMaxLength(64);
            e.Property(x => x.Reason).HasMaxLength(300);
            e.Property(x => x.BeforeJson).HasColumnType("jsonb");
            e.Property(x => x.AfterJson).HasColumnType("jsonb");
            e.HasIndex(x => new { x.EntityType, x.EntityId, x.CreatedAt });
        });
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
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

        // Application-level guard reinforcing DB REVOKE UPDATE/DELETE on audit_logs
        foreach (var entry in ChangeTracker.Entries<AuditLog>())
        {
            if (entry.State is EntityState.Modified or EntityState.Deleted)
            {
                throw new InvalidOperationException("audit_logs is strictly append-only and cannot be modified or deleted.");
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}
