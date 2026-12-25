using MacaErp.Core.DTOs;
using MacaErp.Core.Engines;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// HD-05 — Subject-to-Faculty Allocation with live Weekly Load Cap check (amber ≥90%, red >max).
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/allocations")]
public class AllocationsController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] Guid? sessionId, [FromQuery] Guid? cohortId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.SubjectAllocations.AsNoTracking()
            .Include(a => a.Subject)
            .Include(a => a.Cohort)
            .Include(a => a.TheoryFaculty)
            .Include(a => a.LabFaculty)
            .Where(a => a.DepartmentId == deptId && a.IsActive);

        if (sessionId.HasValue) q = q.Where(a => a.SessionId == sessionId.Value);
        if (cohortId.HasValue) q = q.Where(a => a.CohortId == cohortId.Value);

        var items = await q.OrderBy(a => a.Cohort.ProgrammeCode).ThenBy(a => a.Cohort.Semester).ThenBy(a => a.Subject.Code)
            .Select(a => new AllocationDto(
                a.Id, a.SessionId, a.SubjectId, a.Subject.Code, a.Subject.Name,
                a.CohortId, $"{a.Cohort.ProgrammeCode} {a.Cohort.Year} Sem-{a.Cohort.Semester} Div-{a.Cohort.Division}",
                a.Batch, a.TheoryFacultyId, a.TheoryFaculty != null ? a.TheoryFaculty.FullName : null,
                a.LabFacultyId, a.LabFaculty != null ? a.LabFaculty.FullName : null,
                a.WeeklyHrs, a.OverrideNote, a.IsActive))
            .ToListAsync(ct);

        return Ok(items);
    }

    [Authorize(Roles = "hod")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateAllocationRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        if (req.WeeklyHrs <= 0)
            return BadRequest(new { title = "WeeklyHrs must be greater than 0." });
        if (!req.TheoryFacultyId.HasValue && !req.LabFacultyId.HasValue)
            return BadRequest(new { title = "At least one faculty (Theory or Lab) is required." });

        var batch = string.IsNullOrWhiteSpace(req.Batch) ? null : req.Batch.Trim().ToUpperInvariant();

        var exists = await db.SubjectAllocations.AnyAsync(a =>
            a.IsActive && a.SessionId == req.SessionId && a.SubjectId == req.SubjectId &&
            a.CohortId == req.CohortId && a.Batch == batch, ct);
        if (exists) return Conflict(new { title = "Allocation already exists for this subject/cohort/batch." });

        // Check faculty weekly load cap (requires explicit overrideNote if > max_weekly_load)
        var facultyIds = new[] { req.TheoryFacultyId, req.LabFacultyId }
            .Where(x => x.HasValue).Select(x => x!.Value).Distinct().ToList();

        var warnings = new List<object>();
        foreach (var fid in facultyIds)
        {
            var fac = await db.Faculty.FirstOrDefaultAsync(f => f.Id == fid && f.DepartmentId == deptId && f.IsActive, ct);
            if (fac is null) return BadRequest(new { title = $"Faculty {fid} not found or inactive." });

            var currentHrs = await db.SubjectAllocations.AsNoTracking()
                .Where(a => a.IsActive && a.SessionId == req.SessionId && (a.TheoryFacultyId == fid || a.LabFacultyId == fid))
                .SumAsync(a => (int)a.WeeklyHrs, ct);

            var projected = currentHrs + req.WeeklyHrs;
            var status = WorkloadEvaluator.GetLoadStatus(projected, fac.MaxWeeklyLoad);
            if (status == "overloaded" && string.IsNullOrWhiteSpace(req.OverrideNote))
            {
                return Conflict(new
                {
                    title = "Faculty load cap exceeded",
                    detail = $"{fac.FullName} would reach {projected}/{fac.MaxWeeklyLoad} hrs/wk. Provide an explicit overrideNote to proceed.",
                    facultyId = fid,
                    projectedHours = projected,
                    maxWeeklyLoad = fac.MaxWeeklyLoad
                });
            }
            warnings.Add(new { facultyId = fid, fac.FullName, projectedHours = projected, fac.MaxWeeklyLoad, status });
        }

        var entity = new SubjectAllocation
        {
            DepartmentId = deptId.Value,
            SessionId = req.SessionId,
            SubjectId = req.SubjectId,
            CohortId = req.CohortId,
            Batch = batch,
            TheoryFacultyId = req.TheoryFacultyId,
            LabFacultyId = req.LabFacultyId,
            WeeklyHrs = req.WeeklyHrs,
            OverrideNote = string.IsNullOrWhiteSpace(req.OverrideNote) ? null : req.OverrideNote.Trim(),
            CreatedBy = User.GetUserId()
        };

        db.SubjectAllocations.Add(entity);
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "ALLOCATION_CREATED", "subject_allocation", entity.Id,
            reason: entity.OverrideNote, after: new { entity.SubjectId, entity.CohortId, entity.Batch, entity.WeeklyHrs },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        var full = await db.SubjectAllocations.AsNoTracking()
            .Include(a => a.Subject).Include(a => a.Cohort)
            .Include(a => a.TheoryFaculty).Include(a => a.LabFaculty)
            .FirstAsync(a => a.Id == entity.Id, ct);

        var dto = new AllocationDto(
            full.Id, full.SessionId, full.SubjectId, full.Subject.Code, full.Subject.Name,
            full.CohortId, $"{full.Cohort.ProgrammeCode} {full.Cohort.Year} Sem-{full.Cohort.Semester} Div-{full.Cohort.Division}",
            full.Batch, full.TheoryFacultyId, full.TheoryFaculty?.FullName,
            full.LabFacultyId, full.LabFaculty?.FullName,
            full.WeeklyHrs, full.OverrideNote, full.IsActive);

        return CreatedAtAction(nameof(List), new { id = entity.Id }, new { id = entity.Id, allocation = dto, workloadChecks = warnings });
    }

    [Authorize(Roles = "hod")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Deactivate(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var entity = await db.SubjectAllocations.FirstOrDefaultAsync(a => a.Id == id && a.DepartmentId == deptId, ct);
        if (entity is null) return NotFound();

        entity.IsActive = false;
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "ALLOCATION_REMOVED", "subject_allocation", entity.Id,
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { message = "Allocation deactivated.", entity.Id });
    }
}
