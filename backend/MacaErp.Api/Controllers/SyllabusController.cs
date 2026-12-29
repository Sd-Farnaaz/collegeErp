using System.Text.Json;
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
/// SF-03 &amp; ST-04 — Digital Teaching Plan &amp; Unit-wise Syllabus Tracker.
/// Auto-syncs completed hours from locked/marked attendance sessions.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/syllabus")]
public class SyllabusController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] Guid? subjectId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.SyllabusUnits.AsNoTracking().Include(u => u.Subject)
            .Where(u => u.DepartmentId == deptId && u.IsActive);

        // Strict class/year isolation: students only see syllabus units for their enrolled programme & semester
        if (User.IsInRole("student"))
        {
            var userId = User.GetUserId();
            var st = await db.Students.AsNoTracking().Include(s => s.Cohort)
                .FirstOrDefaultAsync(s => s.UserId == userId, ct);
            if (st is null) return Ok(Array.Empty<SyllabusUnitDto>());
            q = q.Where(u => u.Subject.ProgrammeCode == st.Cohort.ProgrammeCode &&
                             u.Subject.Semester == st.Cohort.Semester);
        }

        if (subjectId.HasValue) q = q.Where(u => u.SubjectId == subjectId.Value);

        var rows = await q.OrderBy(u => u.Subject.Code).ThenBy(u => u.UnitNo).ToListAsync(ct);
        return Ok(rows.Select(ToDto));
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPost("units")]
    public async Task<IActionResult> CreateUnit([FromBody] CreateSyllabusUnitRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var subject = await db.Subjects.FirstOrDefaultAsync(s => s.Id == req.SubjectId && s.DepartmentId == deptId && s.IsActive, ct);
        if (subject is null) return BadRequest(new { title = "Subject not found." });

        if (req.UnitNo <= 0 || req.PlannedHrs <= 0)
            return BadRequest(new { title = "UnitNo and PlannedHrs must be greater than 0." });

        var exists = await db.SyllabusUnits.AnyAsync(u => u.SubjectId == req.SubjectId && u.UnitNo == req.UnitNo && u.IsActive, ct);
        if (exists) return Conflict(new { title = $"Unit {req.UnitNo} already exists for this subject." });

        var entity = new SyllabusUnit
        {
            DepartmentId = deptId.Value,
            SubjectId = req.SubjectId,
            UnitNo = req.UnitNo,
            Title = req.Title.Trim(),
            TopicsJson = JsonSerializer.Serialize(req.Topics ?? []),
            PlannedHrs = req.PlannedHrs,
            CompletedHrs = 0,
            Pedagogy = req.Pedagogy?.Trim(),
            TargetWeek = req.TargetWeek,
            Remarks = req.Remarks?.Trim(),
            CreatedBy = User.GetUserId()
        };

        db.SyllabusUnits.Add(entity);
        await db.SaveChangesAsync(ct);
        entity.Subject = subject;

        return CreatedAtAction(nameof(List), new { subjectId = entity.SubjectId }, ToDto(entity));
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPut("units/{id:guid}")]
    public async Task<IActionResult> UpdateUnit(Guid id, [FromBody] UpdateSyllabusUnitRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var unit = await db.SyllabusUnits.Include(u => u.Subject)
            .FirstOrDefaultAsync(u => u.Id == id && u.DepartmentId == deptId && u.IsActive, ct);
        if (unit is null) return NotFound();

        unit.Title = req.Title.Trim();
        unit.TopicsJson = JsonSerializer.Serialize(req.Topics ?? []);
        unit.PlannedHrs = req.PlannedHrs > 0 ? req.PlannedHrs : unit.PlannedHrs;
        unit.CompletedHrs = req.CompletedHrs >= 0 ? req.CompletedHrs : unit.CompletedHrs;
        unit.Pedagogy = req.Pedagogy?.Trim();
        unit.TargetWeek = req.TargetWeek;
        unit.Remarks = req.Remarks?.Trim();

        await db.SaveChangesAsync(ct);
        return Ok(ToDto(unit));
    }

    /// <summary>
    /// Recomputes exact `completed_hrs` directly from live non-cancelled `attendance_sessions`.
    /// </summary>
    [Authorize(Roles = "hod,staff")]
    [HttpPost("recalculate")]
    public async Task<IActionResult> Recalculate([FromQuery] Guid? subjectId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var uq = db.SyllabusUnits.Where(u => u.DepartmentId == deptId && u.IsActive);
        if (subjectId.HasValue) uq = uq.Where(u => u.SubjectId == subjectId.Value);
        var units = await uq.ToListAsync(ct);

        var sessionCounts = await db.AttendanceSessions.AsNoTracking()
            .Where(a => a.DepartmentId == deptId && a.IsActive && a.Source != SessionSource.Cancelled && a.UnitNo != null)
            .GroupBy(a => new { a.SubjectId, UnitNo = a.UnitNo!.Value })
            .Select(g => new { g.Key.SubjectId, g.Key.UnitNo, Count = g.Count() })
            .ToListAsync(ct);

        var countMap = sessionCounts.ToDictionary(x => (x.SubjectId, x.UnitNo), x => x.Count);
        foreach (var unit in units)
        {
            unit.CompletedHrs = (short)countMap.GetValueOrDefault((unit.SubjectId, unit.UnitNo), 0);
        }
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), User.GetRole(), "SYLLABUS_RECALCULATED", "syllabus_unit",
            reason: $"Synced {units.Count} units from attendance_sessions", ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { updatedUnits = units.Count });
    }

    private static SyllabusUnitDto ToDto(SyllabusUnit u) => new(
        u.Id, u.SubjectId, u.Subject.Code, u.Subject.Name, u.UnitNo, u.Title,
        JsonSerializer.Deserialize<string[]>(u.TopicsJson) ?? [],
        u.PlannedHrs, u.CompletedHrs,
        AssignmentEngine.ComputeSyllabusCompletionPct(u.CompletedHrs, u.PlannedHrs),
        u.Pedagogy, u.TargetWeek, u.Remarks);
}
