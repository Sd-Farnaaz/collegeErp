using System.Text.Json;
using MacaErp.Core.DTOs;
using MacaErp.Core.Engines;
using MacaErp.Core.Entities;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// HD-09 — Final Year Project (FYP) Oversight with Jaccard Title Similarity + OJT Tracking.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1")]
public class OversightController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet("fyp/groups")]
    public async Task<IActionResult> ListFyp(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var rows = await db.FypGroups.AsNoTracking()
            .Include(f => f.Cohort).Include(f => f.GuideFaculty)
            .Where(f => f.DepartmentId == deptId && f.IsActive)
            .OrderByDescending(f => f.CreatedAt)
            .ToListAsync(ct);

        return Ok(rows.Select(f => new FypGroupDto(
            f.Id, f.CohortId, $"{f.Cohort.ProgrammeCode} {f.Cohort.Year} Sem-{f.Cohort.Semester}",
            f.Title, f.Domain, f.Abstract,
            JsonSerializer.Deserialize<string[]>(f.MemberPrnsJson) ?? [],
            f.GuideFacultyId, f.GuideFaculty?.FullName,
            f.SimilarityScore, f.SimilarToTitle, f.Status.ToString(),
            f.HodRemarks, f.VivaDate, f.VivaRoom, f.VivaMarks)));
    }

    [HttpPost("fyp/groups")]
    public async Task<IActionResult> CreateFyp([FromBody] CreateFypGroupRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var existingTitles = await db.FypGroups.AsNoTracking()
            .Where(f => f.DepartmentId == deptId && f.IsActive)
            .Select(f => f.Title)
            .ToListAsync(ct);

        var (score, closest) = Module5And6Engines.FindHighestJaccardSimilarity(req.Title, existingTitles);

        var entity = new FypGroup
        {
            DepartmentId = deptId.Value,
            CohortId = req.CohortId,
            Title = req.Title.Trim(),
            Domain = req.Domain.Trim(),
            Abstract = req.Abstract.Trim(),
            MemberPrnsJson = JsonSerializer.Serialize(req.MemberPrns ?? []),
            GuideFacultyId = req.GuideFacultyId,
            SimilarityScore = score,
            SimilarToTitle = closest,
            Status = FypStatus.Pending,
            CreatedBy = User.GetUserId()
        };
        db.FypGroups.Add(entity);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(ListFyp), new { id = entity.Id }, new
        {
            entity.Id,
            entity.Title,
            entity.SimilarityScore,
            entity.SimilarToTitle,
            warning = score >= 60m ? "High title similarity detected against an existing FYP group." : null
        });
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPatch("fyp/groups/{id:guid}/viva")]
    public async Task<IActionResult> ScheduleViva(Guid id, [FromBody] ScheduleVivaRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var group = await db.FypGroups.FirstOrDefaultAsync(f => f.Id == id && f.DepartmentId == deptId && f.IsActive, ct);
        if (group is null) return NotFound();

        group.VivaDate = req.VivaDate.ToUniversalTime();
        group.VivaRoom = req.VivaRoom.Trim();
        group.VivaMarks = req.VivaMarks;
        await db.SaveChangesAsync(ct);

        return Ok(new { group.Id, group.VivaDate, group.VivaRoom, group.VivaMarks });
    }

    [HttpGet("ojt")]
    public async Task<IActionResult> ListOjt(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var q = db.OjtRecords.AsNoTracking().Include(o => o.Student)
            .Where(o => o.DepartmentId == deptId && o.IsActive);

        if (User.IsInRole("student"))
        {
            var st = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
            if (st is null) return Ok(Array.Empty<OjtRecordDto>());
            q = q.Where(o => o.StudentId == st.Id);
        }

        var items = await q.OrderByDescending(o => o.CreatedAt)
            .Select(o => new OjtRecordDto(
                o.Id, o.StudentId, o.Student.FullName, o.Student.CollegePrn,
                o.CompanyName, o.RoleTitle, o.MentorName, o.StartDate, o.EndDate,
                o.StipendInr, o.Status.ToString(), o.CertificateUrl, o.Remarks))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpPost("ojt")]
    public async Task<IActionResult> CreateOjt([FromBody] CreateOjtRecordRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var studentId = req.StudentId;
        if (User.IsInRole("student"))
        {
            var st = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
            if (st is null) return Forbid();
            studentId = st.Id; // Zero-IDOR: students can only log their own OJT
        }

        var entity = new OjtRecord
        {
            DepartmentId = deptId.Value,
            StudentId = studentId,
            CompanyName = req.CompanyName.Trim(),
            RoleTitle = req.RoleTitle.Trim(),
            MentorName = req.MentorName?.Trim(),
            StartDate = req.StartDate,
            EndDate = req.EndDate,
            StipendInr = Math.Max(0m, req.StipendInr),
            Status = req.Status,
            CertificateUrl = req.CertificateUrl?.Trim(),
            Remarks = req.Remarks?.Trim(),
            CreatedBy = userId
        };
        db.OjtRecords.Add(entity);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(ListOjt), new { id = entity.Id }, new { entity.Id, entity.CompanyName, status = entity.Status.ToString() });
    }
}
