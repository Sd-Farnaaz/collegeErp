namespace MacaErp.Core.Entities;

/// <summary>
/// Base audit columns applied to all MACA ERP entities (Master Blueprint v2.0).
/// All timestamps are stored as UTC (PostgreSQL TIMESTAMPTZ).
/// </summary>
public abstract class BaseEntity
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public Guid? CreatedBy { get; set; }
    public bool IsActive { get; set; } = true;
}
