using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// ST-07 &amp; SF-07 — Study Materials Vault with versioning &amp; download analytics.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/materials")]
public class MaterialsController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet]
    public async Task<IActionResult> List(
        [FromQuery] Guid? subjectId,
        [FromQuery] short? unitNo,
        [FromQuery] MaterialCategory? category,
        CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.StudyMaterials.AsNoTracking().Include(m => m.Subject)
            .Where(m => m.DepartmentId == deptId && m.IsActive);

        if (User.IsInRole("student"))
        {
            var userId = User.GetUserId();
            var st = await db.Students.AsNoTracking().Include(s => s.Cohort)
                .FirstOrDefaultAsync(s => s.UserId == userId, ct);
            if (st is null) return Ok(Array.Empty<MaterialDto>());

            q = q.Where(m => m.IsPublished &&
                             m.Subject.ProgrammeCode == st.Cohort.ProgrammeCode &&
                             m.Subject.Semester == st.Cohort.Semester);
        }
        if (subjectId.HasValue) q = q.Where(m => m.SubjectId == subjectId.Value);
        if (unitNo.HasValue) q = q.Where(m => m.UnitNo == unitNo.Value);
        if (category.HasValue) q = q.Where(m => m.Category == category.Value);

        var items = await q.OrderByDescending(m => m.CreatedAt)
            .Select(m => new MaterialDto(
                m.Id, m.SubjectId, m.Subject.Code, m.UnitNo, m.Category.ToString(), m.Title,
                m.FileKey, m.ExternalUrl, m.MimeType, m.SizeBytes, m.VersionNo, m.IsPublished,
                m.DownloadsCount, m.CreatedAt))
            .ToListAsync(ct);

        return Ok(items);
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateMaterialRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (string.IsNullOrWhiteSpace(req.FileKey) && string.IsNullOrWhiteSpace(req.ExternalUrl))
            return BadRequest(new { title = "Provide either fileKey or externalUrl." });
        if (!string.IsNullOrWhiteSpace(req.ExternalUrl) && !req.ExternalUrl.Trim().StartsWith("https://", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { title = "External URL must start with https://." });
        if (req.SizeBytes > 25 * 1024 * 1024)
            return BadRequest(new { title = "Max allowed file size is 25 MB." });

        var subject = await db.Subjects.FirstOrDefaultAsync(s => s.Id == req.SubjectId && s.DepartmentId == deptId && s.IsActive, ct);
        if (subject is null) return BadRequest(new { title = "Subject not found." });

        var entity = new StudyMaterial
        {
            DepartmentId = deptId.Value,
            SubjectId = req.SubjectId,
            UnitNo = req.UnitNo,
            Category = req.Category,
            Title = req.Title.Trim(),
            FileKey = req.FileKey?.Trim(),
            ExternalUrl = req.ExternalUrl?.Trim(),
            MimeType = req.MimeType?.Trim(),
            SizeBytes = req.SizeBytes,
            IsPublished = req.IsPublished,
            UploadedByUserId = userId.Value,
            CreatedBy = userId
        };

        db.StudyMaterials.Add(entity);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(List), new { id = entity.Id }, new MaterialDto(
            entity.Id, entity.SubjectId, subject.Code, entity.UnitNo, entity.Category.ToString(),
            entity.Title, entity.FileKey, entity.ExternalUrl, entity.MimeType, entity.SizeBytes,
            entity.VersionNo, entity.IsPublished, entity.DownloadsCount, entity.CreatedAt));
    }

    [HttpPost("{id:guid}/download")]
    public async Task<IActionResult> TrackDownload(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var item = await db.StudyMaterials.FirstOrDefaultAsync(m => m.Id == id && m.DepartmentId == deptId && m.IsActive, ct);
        if (item is null) return NotFound();

        item.DownloadsCount++;
        await db.SaveChangesAsync(ct);

        return Ok(new { item.Id, item.DownloadsCount, item.FileKey, item.ExternalUrl });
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

        var item = await db.StudyMaterials.FirstOrDefaultAsync(m => m.Id == id && m.DepartmentId == deptId && m.IsActive, ct);
        if (item is null) return NotFound();

        if (!User.IsInRole("hod") && item.UploadedByUserId != userId)
            return Forbid();

        item.IsActive = false;
        await db.SaveChangesAsync(ct);
        return Ok(new { message = "Study material removed.", item.Id });
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateMaterialRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var item = await db.StudyMaterials.Include(m => m.Subject)
            .FirstOrDefaultAsync(m => m.Id == id && m.DepartmentId == deptId && m.IsActive, ct);
        if (item is null) return NotFound();

        if (!User.IsInRole("hod") && item.UploadedByUserId != userId)
            return Forbid();

        if (req.ExternalUrl is not null)
        {
            var trimmed = req.ExternalUrl.Trim();
            if (trimmed.Length > 0 && !trimmed.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                return BadRequest(new { title = "External URL must start with https://." });
            item.ExternalUrl = trimmed.Length == 0 ? null : trimmed;
        }

        if (!string.IsNullOrWhiteSpace(req.Title)) item.Title = req.Title.Trim();
        if (req.Category.HasValue) item.Category = req.Category.Value;
        if (req.UnitNo.HasValue) item.UnitNo = req.UnitNo.Value > 0 ? req.UnitNo.Value : null;
        if (req.IsPublished.HasValue) item.IsPublished = req.IsPublished.Value;
        item.VersionNo++;

        await db.SaveChangesAsync(ct);

        return Ok(new MaterialDto(
            item.Id, item.SubjectId, item.Subject.Code, item.UnitNo, item.Category.ToString(),
            item.Title, item.FileKey, item.ExternalUrl, item.MimeType, item.SizeBytes,
            item.VersionNo, item.IsPublished, item.DownloadsCount, item.CreatedAt));
    }
}
