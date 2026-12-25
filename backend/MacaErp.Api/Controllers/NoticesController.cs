using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// ST-15 &amp; HD-10 — Targeted Digital Notices with per-user Read Receipts.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/notices")]
public class NoticesController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] NoticeCategory? category, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var q = db.Notices.AsNoTracking().Include(n => n.ReadReceipts)
            .Where(n => n.DepartmentId == deptId && n.IsActive && (n.ExpiresAt == null || n.ExpiresAt >= today));

        if (category.HasValue) q = q.Where(n => n.Category == category.Value);

        var items = await q.OrderByDescending(n => n.Pinned).ThenByDescending(n => n.PublishedAt)
            .Select(n => new NoticeDto(
                n.Id, n.Title, n.Body, n.Category.ToString(), n.AudienceFilterJson,
                n.Pinned, n.AttachmentUrl, n.ExpiresAt, n.PublishedAt,
                n.ReadReceipts.Any(r => r.UserId == userId),
                n.ReadReceipts.Count))
            .ToListAsync(ct);

        return Ok(items);
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateNoticeRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var entity = new Notice
        {
            DepartmentId = deptId.Value,
            Title = req.Title.Trim(),
            Body = req.Body.Trim(),
            Category = req.Category,
            AudienceFilterJson = string.IsNullOrWhiteSpace(req.AudienceFilterJson) ? "{}" : req.AudienceFilterJson,
            Pinned = User.IsInRole("hod") && req.Pinned,
            AttachmentUrl = req.AttachmentUrl?.Trim(),
            ExpiresAt = req.ExpiresAt,
            PublishedByUserId = userId.Value,
            PublishedAt = DateTimeOffset.UtcNow,
            CreatedBy = userId
        };

        db.Notices.Add(entity);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(List), new { id = entity.Id }, new NoticeDto(
            entity.Id, entity.Title, entity.Body, entity.Category.ToString(),
            entity.AudienceFilterJson, entity.Pinned, entity.AttachmentUrl,
            entity.ExpiresAt, entity.PublishedAt, false, 0));
    }

    [HttpPost("{id:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var userId = User.GetUserId();
        var deptId = User.GetDepartmentId();
        if (userId is null || deptId is null) return Forbid();

        var existsNotice = await db.Notices.AnyAsync(n => n.Id == id && n.DepartmentId == deptId, ct);
        if (!existsNotice) return NotFound();

        var already = await db.NoticeReadReceipts.AnyAsync(r => r.NoticeId == id && r.UserId == userId, ct);
        if (!already)
        {
            db.NoticeReadReceipts.Add(new NoticeReadReceipt { NoticeId = id, UserId = userId.Value, ReadAt = DateTimeOffset.UtcNow });
            await db.SaveChangesAsync(ct);
        }

        return Ok(new { noticeId = id, read = true });
    }

    [Authorize(Roles = "hod,staff")]
    [HttpGet("{id:guid}/receipts")]
    public async Task<IActionResult> GetReceipts(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var existsNotice = await db.Notices.AnyAsync(n => n.Id == id && n.DepartmentId == deptId, ct);
        if (!existsNotice) return NotFound();

        var totalUsers = await db.Users.CountAsync(u => u.DepartmentId == deptId && u.IsActive, ct);
        var readCount = await db.NoticeReadReceipts.CountAsync(r => r.NoticeId == id, ct);
        return Ok(new { noticeId = id, readCount, totalDeptUsers = totalUsers });
    }

    [Authorize(Roles = "hod,staff")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var notice = await db.Notices.FirstOrDefaultAsync(n => n.Id == id && n.DepartmentId == deptId && n.IsActive, ct);
        if (notice is null) return NotFound();

        if (!User.IsInRole("hod") && notice.PublishedByUserId != userId)
            return Forbid();

        notice.IsActive = false;
        await db.SaveChangesAsync(ct);
        return Ok(new { message = "Notice deleted.", notice.Id });
    }
}
