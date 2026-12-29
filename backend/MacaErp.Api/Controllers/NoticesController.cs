using System.Text.Json;
using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// ST-15 &amp; HD-10 — Targeted Digital Notices with sender identity, cohort isolation &amp; read receipts.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/notices")]
public class NoticesController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    private static Guid? ExtractTargetCohortId(string? audienceJson)
    {
        if (string.IsNullOrWhiteSpace(audienceJson)) return null;
        try
        {
            using var doc = JsonDocument.Parse(audienceJson);
            if (doc.RootElement.ValueKind == JsonValueKind.Object &&
                doc.RootElement.TryGetProperty("cohortId", out var prop) &&
                prop.ValueKind == JsonValueKind.String &&
                Guid.TryParse(prop.GetString(), out var gid))
            {
                return gid;
            }
        }
        catch { /* ignore malformed json */ }
        return null;
    }

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] NoticeCategory? category, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        Guid? studentCohortId = null;
        var isStudent = User.IsInRole("student");
        if (isStudent)
        {
            var st = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
            studentCohortId = st?.CohortId;
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var q = db.Notices.AsNoTracking().Include(n => n.ReadReceipts)
            .Where(n => n.DepartmentId == deptId && n.IsActive && (n.ExpiresAt == null || n.ExpiresAt >= today));

        if (category.HasValue) q = q.Where(n => n.Category == category.Value);

        var rows = await q.OrderByDescending(n => n.Pinned).ThenByDescending(n => n.PublishedAt).ToListAsync(ct);

        // Strict class targeting for students: if a notice/meeting specifies cohortId, ONLY that class sees it
        if (isStudent)
        {
            rows = rows.Where(n =>
            {
                var target = ExtractTargetCohortId(n.AudienceFilterJson);
                return target is null || (studentCohortId.HasValue && target == studentCohortId.Value);
            }).ToList();
        }

        var publisherIds = rows.Select(n => n.PublishedByUserId).Distinct().ToList();
        var publishers = await db.Users.AsNoTracking()
            .Where(u => publisherIds.Contains(u.Id))
            .Select(u => new { u.Id, u.FullName, Role = u.Role.ToString() })
            .ToDictionaryAsync(u => u.Id, ct);

        var items = rows.Select(n =>
        {
            publishers.TryGetValue(n.PublishedByUserId, out var pub);
            var roleLabel = pub?.Role == "Hod" ? "HOD" : pub?.Role == "Staff" ? "Professor" : pub?.Role;
            return new NoticeDto(
                n.Id, n.Title, n.Body, n.Category.ToString(), n.AudienceFilterJson,
                n.Pinned, n.AttachmentUrl, n.ExpiresAt, n.PublishedAt,
                n.ReadReceipts.Any(r => r.UserId == userId),
                n.ReadReceipts.Count,
                pub?.FullName ?? "Department Office",
                roleLabel);
        }).ToList();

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

        var pub = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId.Value, ct);
        var roleLabel = pub?.Role == UserRole.Hod ? "HOD" : "Professor";

        return CreatedAtAction(nameof(List), new { id = entity.Id }, new NoticeDto(
            entity.Id, entity.Title, entity.Body, entity.Category.ToString(),
            entity.AudienceFilterJson, entity.Pinned, entity.AttachmentUrl,
            entity.ExpiresAt, entity.PublishedAt, false, 0,
            pub?.FullName ?? "Department Office", roleLabel));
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
