using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// HD-02 — Academic Structure &amp; NEP Matrix (Sessions, Cohorts, Subjects).
/// Read allowed for all authenticated dept users; write strictly HOD only.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/structure")]
public class AcademicStructureController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    // ---- Sessions ----
    [HttpGet("sessions")]
    public async Task<IActionResult> GetSessions(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var items = await db.AcademicSessions.AsNoTracking()
            .Where(x => x.DepartmentId == deptId)
            .OrderByDescending(x => x.StartDate)
            .Select(x => new AcademicSessionDto(x.Id, x.SessionLabel, x.Term.ToString(), x.StartDate, x.EndDate, x.IsActive))
            .ToListAsync(ct);

        return Ok(items);
    }

    [Authorize(Roles = "hod")]
    [HttpPost("sessions")]
    public async Task<IActionResult> CreateSession([FromBody] CreateSessionRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        if (req.EndDate <= req.StartDate)
            return BadRequest(new { title = "Invalid date range", detail = "EndDate must be after StartDate." });

        var label = req.SessionLabel.Trim();
        var exists = await db.AcademicSessions.AnyAsync(
            x => x.DepartmentId == deptId && x.SessionLabel == label && x.Term == req.Term, ct);
        if (exists) return Conflict(new { title = "Academic session already exists." });

        var entity = new AcademicSession
        {
            DepartmentId = deptId.Value,
            SessionLabel = label,
            Term = req.Term,
            StartDate = req.StartDate,
            EndDate = req.EndDate,
            CreatedBy = User.GetUserId()
        };

        db.AcademicSessions.Add(entity);
        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "SESSION_CREATED", "academic_session", entity.Id,
            after: new { entity.SessionLabel, Term = entity.Term.ToString(), entity.StartDate, entity.EndDate },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return CreatedAtAction(nameof(GetSessions), new { id = entity.Id },
            new AcademicSessionDto(entity.Id, entity.SessionLabel, entity.Term.ToString(), entity.StartDate, entity.EndDate, entity.IsActive));
    }

    // ---- Cohorts ----
    [HttpGet("cohorts")]
    public async Task<IActionResult> GetCohorts([FromQuery] ProgrammeCode? programme, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.Cohorts.AsNoTracking().Where(x => x.DepartmentId == deptId);
        if (programme.HasValue) q = q.Where(x => x.ProgrammeCode == programme.Value);

        var items = await q
            .OrderBy(x => x.ProgrammeCode).ThenBy(x => x.Semester).ThenBy(x => x.Division)
            .Select(x => new CohortDto(x.Id, x.ProgrammeCode.ToString(), x.Year.ToString(), x.Semester, x.Division, x.Batches, x.IntakeCap, x.CoordinatorId, x.IsActive))
            .ToListAsync(ct);

        return Ok(items);
    }

    [Authorize(Roles = "hod")]
    [HttpPost("cohorts")]
    public async Task<IActionResult> CreateCohort([FromBody] CreateCohortRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        if (req.Semester is < 1 or > 6)
            return BadRequest(new { title = "Semester must be between 1 and 6." });
        if (req.IntakeCap <= 0)
            return BadRequest(new { title = "IntakeCap must be greater than 0." });

        var div = char.ToUpperInvariant(req.Division);
        var exists = await db.Cohorts.AnyAsync(x =>
            x.DepartmentId == deptId &&
            x.ProgrammeCode == req.ProgrammeCode &&
            x.Year == req.Year &&
            x.Semester == req.Semester &&
            x.Division == div, ct);
        if (exists) return Conflict(new { title = "Cohort already exists." });

        var entity = new Cohort
        {
            DepartmentId = deptId.Value,
            ProgrammeCode = req.ProgrammeCode,
            Year = req.Year,
            Semester = req.Semester,
            Division = div,
            Batches = req.Batches is { Length: > 0 } ? req.Batches.Select(b => b.Trim().ToUpperInvariant()).Distinct().ToArray() : ["P1", "P2", "P3"],
            IntakeCap = req.IntakeCap,
            CoordinatorId = req.CoordinatorId,
            CreatedBy = User.GetUserId()
        };

        db.Cohorts.Add(entity);
        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "COHORT_CREATED", "cohort", entity.Id,
            after: new { entity.ProgrammeCode, entity.Year, entity.Semester, entity.Division, entity.Batches },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return CreatedAtAction(nameof(GetCohorts), new { id = entity.Id },
            new CohortDto(entity.Id, entity.ProgrammeCode.ToString(), entity.Year.ToString(), entity.Semester, entity.Division, entity.Batches, entity.IntakeCap, entity.CoordinatorId, entity.IsActive));
    }

    [Authorize(Roles = "hod")]
    [HttpPatch("cohorts/{id:guid}/toggle-active")]
    public async Task<IActionResult> ToggleCohortActive(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var cohort = await db.Cohorts.FirstOrDefaultAsync(x => x.Id == id && x.DepartmentId == deptId, ct);
        if (cohort is null) return NotFound();

        cohort.IsActive = !cohort.IsActive; // Soft-deactivate only — never deletes history
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "COHORT_STATUS_TOGGLED", "cohort", cohort.Id,
            after: new { cohort.IsActive }, ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { cohort.Id, cohort.IsActive });
    }

    // ---- NEP Subjects ----
    [HttpGet("subjects")]
    public async Task<IActionResult> GetSubjects([FromQuery] ProgrammeCode? programme, [FromQuery] short? semester, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.Subjects.AsNoTracking().Where(x => x.DepartmentId == deptId && x.IsActive);

        // Strict class/year isolation: students only receive subjects for their own enrolled programme & semester
        if (User.IsInRole("student"))
        {
            var userId = User.GetUserId();
            var st = await db.Students.AsNoTracking().Include(s => s.Cohort)
                .FirstOrDefaultAsync(s => s.UserId == userId, ct);
            if (st is null) return Ok(Array.Empty<SubjectDto>());
            q = q.Where(x => x.ProgrammeCode == st.Cohort.ProgrammeCode && x.Semester == st.Cohort.Semester);
        }
        else
        {
            if (programme.HasValue) q = q.Where(x => x.ProgrammeCode == programme.Value);
            if (semester.HasValue) q = q.Where(x => x.Semester == semester.Value);
        }

        var items = await q.OrderBy(x => x.ProgrammeCode).ThenBy(x => x.Semester).ThenBy(x => x.Code)
            .Select(x => new SubjectDto(
                x.Id, x.Code, x.Name, x.ShortName, x.ProgrammeCode.ToString(), x.Year.ToString(),
                x.Semester, x.Credits, x.SubjectType.ToString(), x.NepCategory.ToString(),
                x.TheoryHrsPerWeek, x.PracticalHrsPerWeek, x.IsActive))
            .ToListAsync(ct);

        return Ok(items);
    }

    [Authorize(Roles = "hod")]
    [HttpPost("subjects")]
    public async Task<IActionResult> CreateSubject([FromBody] CreateSubjectRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var code = req.Code.Trim().ToUpperInvariant();
        if (req.Semester is < 1 or > 6 || req.Credits <= 0)
            return BadRequest(new { title = "Invalid semester or credits." });

        var exists = await db.Subjects.AnyAsync(x => x.DepartmentId == deptId && x.Code == code, ct);
        if (exists) return Conflict(new { title = $"Subject code '{code}' already exists." });

        var entity = new Subject
        {
            DepartmentId = deptId.Value,
            Code = code,
            Name = req.Name.Trim(),
            ShortName = req.ShortName.Trim(),
            ProgrammeCode = req.ProgrammeCode,
            Year = req.Year,
            Semester = req.Semester,
            Credits = req.Credits,
            SubjectType = req.SubjectType,
            NepCategory = req.NepCategory,
            TheoryHrsPerWeek = req.TheoryHrsPerWeek,
            PracticalHrsPerWeek = req.PracticalHrsPerWeek,
            CreatedBy = User.GetUserId()
        };

        db.Subjects.Add(entity);
        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "SUBJECT_CREATED", "subject", entity.Id,
            after: new { entity.Code, entity.Name, entity.Credits, NepCategory = entity.NepCategory.ToString() },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return CreatedAtAction(nameof(GetSubjects), new { id = entity.Id },
            new SubjectDto(entity.Id, entity.Code, entity.Name, entity.ShortName, entity.ProgrammeCode.ToString(),
                entity.Year.ToString(), entity.Semester, entity.Credits, entity.SubjectType.ToString(),
                entity.NepCategory.ToString(), entity.TheoryHrsPerWeek, entity.PracticalHrsPerWeek, entity.IsActive));
    }

    [Authorize(Roles = "hod")]
    [HttpDelete("subjects/{id:guid}")]
    public async Task<IActionResult> DeactivateSubject(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var subject = await db.Subjects.FirstOrDefaultAsync(x => x.Id == id && x.DepartmentId == deptId, ct);
        if (subject is null) return NotFound();

        var hasActiveAllocations = await db.SubjectAllocations.AnyAsync(
            a => a.SubjectId == id && a.DepartmentId == deptId && a.IsActive, ct);
        if (hasActiveAllocations)
            return Conflict(new { title = "Active allocations exist", detail = "Remove active subject allocations before deleting this subject." });

        subject.IsActive = false;
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "SUBJECT_DEACTIVATED", "subject", subject.Id,
            after: new { subject.Code, subject.Name, IsActive = false },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { message = "Subject deactivated.", subject.Id });
    }
}
