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
/// HD-06 / SF-04 / ST-05 — Conflict-Free Master Timetable &amp; Role-Scoped Schedules.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/timetable")]
public class TimetableController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet("me")]
    public async Task<IActionResult> GetMyTimetable([FromQuery] Guid? sessionId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var q = db.TimetableSlots.AsNoTracking()
            .Include(s => s.Allocation).ThenInclude(a => a.Subject)
            .Include(s => s.Allocation).ThenInclude(a => a.Cohort)
            .Include(s => s.Allocation).ThenInclude(a => a.TheoryFaculty)
            .Include(s => s.Allocation).ThenInclude(a => a.LabFaculty)
            .Include(s => s.SubstituteFaculty)
            .Where(s => s.DepartmentId == deptId && s.IsActive);

        if (sessionId.HasValue) q = q.Where(s => s.SessionId == sessionId.Value);

        var role = User.GetRole();
        if (role == "student")
        {
            var student = await db.Students.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == userId, ct);
            if (student is null) return Ok(Array.Empty<TimetableSlotDto>());
            q = q.Where(s =>
                s.Status != TimetableSlotStatus.Draft &&
                s.Allocation.CohortId == student.CohortId &&
                (s.Batch == null || s.Batch == student.Batch));
        }
        else if (role == "staff")
        {
            var faculty = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == userId, ct);
            if (faculty is null) return Ok(Array.Empty<TimetableSlotDto>());
            q = q.Where(s =>
                s.Allocation.TheoryFacultyId == faculty.Id ||
                s.Allocation.LabFacultyId == faculty.Id ||
                s.SubstituteFacultyId == faculty.Id);
        }

        var rows = await q.OrderBy(s => s.DayOfWeek).ThenBy(s => s.StartTime).ToListAsync(ct);
        return Ok(rows.Select(ToDto));
    }

    [HttpGet("slots")]
    public async Task<IActionResult> ListSlots([FromQuery] Guid? sessionId, [FromQuery] Guid? cohortId, [FromQuery] string? roomCode, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.TimetableSlots.AsNoTracking()
            .Include(s => s.Allocation).ThenInclude(a => a.Subject)
            .Include(s => s.Allocation).ThenInclude(a => a.Cohort)
            .Include(s => s.Allocation).ThenInclude(a => a.TheoryFaculty)
            .Include(s => s.Allocation).ThenInclude(a => a.LabFaculty)
            .Include(s => s.SubstituteFaculty)
            .Where(s => s.DepartmentId == deptId && s.IsActive);

        if (sessionId.HasValue) q = q.Where(s => s.SessionId == sessionId.Value);
        if (cohortId.HasValue) q = q.Where(s => s.Allocation.CohortId == cohortId.Value);
        if (!string.IsNullOrWhiteSpace(roomCode)) q = q.Where(s => s.RoomCode == roomCode.Trim());

        var rows = await q.OrderBy(s => s.DayOfWeek).ThenBy(s => s.StartTime).ToListAsync(ct);
        return Ok(rows.Select(ToDto));
    }

    [Authorize(Roles = "hod")]
    [HttpPost("slots")]
    public async Task<IActionResult> CreateSlot([FromBody] CreateTimetableSlotRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        if (req.DayOfWeek is < 1 or > 6)
            return BadRequest(new { title = "DayOfWeek must be 1 (Mon) through 6 (Sat)." });
        if (req.EndTime <= req.StartTime)
            return BadRequest(new { title = "EndTime must be after StartTime." });
        if (req.EffectiveTo < req.EffectiveFrom)
            return BadRequest(new { title = "EffectiveTo cannot precede EffectiveFrom." });

        var alloc = await db.SubjectAllocations
            .Include(a => a.Subject).Include(a => a.Cohort)
            .Include(a => a.TheoryFaculty).Include(a => a.LabFaculty)
            .FirstOrDefaultAsync(a => a.Id == req.AllocationId && a.DepartmentId == deptId && a.IsActive, ct);
        if (alloc is null) return BadRequest(new { title = "Subject allocation not found." });

        var batch = string.IsNullOrWhiteSpace(req.Batch) ? alloc.Batch : req.Batch.Trim().ToUpperInvariant();
        if (req.SessionType == SessionType.Practical && string.IsNullOrWhiteSpace(batch))
            return BadRequest(new { title = "Practical slots require a batch (e.g. P1, P2, P3)." });

        var facultyIds = new[] { alloc.TheoryFacultyId, alloc.LabFacultyId }
            .Where(x => x.HasValue).Select(x => x!.Value).Distinct().ToArray();

        var existingSlots = await db.TimetableSlots.AsNoTracking()
            .Include(s => s.Allocation)
            .Where(s => s.DepartmentId == deptId && s.SessionId == req.SessionId && s.IsActive && s.Status != TimetableSlotStatus.Cancelled)
            .ToListAsync(ct);

        var existingCandidates = existingSlots.Select(s => new SlotCandidate(
            s.Id, s.DayOfWeek, s.StartTime, s.EndTime, s.EffectiveFrom, s.EffectiveTo,
            s.RoomCode, s.Allocation.CohortId, s.Batch,
            new[] { s.Allocation.TheoryFacultyId, s.Allocation.LabFacultyId, s.SubstituteFacultyId }
                .Where(x => x.HasValue).Select(x => x!.Value).Distinct().ToArray())).ToList();

        var blockingHolidays = await db.HolidaysCalendar.AsNoTracking()
            .Where(h => h.DepartmentId == deptId && h.IsActive && h.BlocksLectures)
            .Select(h => h.HolidayDate)
            .ToListAsync(ct);

        var candidate = new SlotCandidate(
            null, req.DayOfWeek, req.StartTime, req.EndTime, req.EffectiveFrom, req.EffectiveTo,
            req.RoomCode.Trim(), alloc.CohortId, batch, facultyIds);

        var conflicts = TimetableConflictEngine.Evaluate(candidate, existingCandidates, blockingHolidays);
        var hardConflicts = conflicts.Where(c => c.Severity == "hard").ToList();
        var softWarnings = conflicts.Where(c => c.Severity == "soft").ToList();

        if (hardConflicts.Count > 0)
        {
            return Conflict(new
            {
                title = "Timetable conflict detected (HTTP 409)",
                hardConflicts,
                softWarnings
            });
        }

        if (softWarnings.Count > 0 && !req.ConfirmSoftWarnings)
        {
            return Conflict(new
            {
                title = "Soft warnings require confirmation",
                detail = "Resubmit with confirmSoftWarnings=true to override.",
                softWarnings
            });
        }

        var slot = new TimetableSlot
        {
            DepartmentId = deptId.Value,
            SessionId = req.SessionId,
            AllocationId = alloc.Id,
            DayOfWeek = req.DayOfWeek,
            StartTime = req.StartTime,
            EndTime = req.EndTime,
            RoomCode = req.RoomCode.Trim().ToUpperInvariant(),
            SessionType = req.SessionType,
            Batch = batch,
            EffectiveFrom = req.EffectiveFrom,
            EffectiveTo = req.EffectiveTo,
            OnlineUrl = string.IsNullOrWhiteSpace(req.OnlineUrl) ? null : req.OnlineUrl.Trim(),
            Status = TimetableSlotStatus.Draft,
            CreatedBy = User.GetUserId()
        };

        db.TimetableSlots.Add(slot);
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "TIMETABLE_SLOT_CREATED", "timetable_slot", slot.Id,
            after: new { slot.DayOfWeek, slot.StartTime, slot.EndTime, slot.RoomCode, slot.Batch },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        slot.Allocation = alloc;
        return CreatedAtAction(nameof(ListSlots), new { id = slot.Id }, new { slot = ToDto(slot), softWarnings });
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPatch("slots/{id:guid}/cancel")]
    public async Task<IActionResult> CancelSlot(Guid id, [FromBody] CancelSlotRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();
        if (string.IsNullOrWhiteSpace(req.Reason))
            return BadRequest(new { title = "Cancellation reason is required." });

        var slot = await db.TimetableSlots.Include(s => s.Allocation)
            .FirstOrDefaultAsync(s => s.Id == id && s.DepartmentId == deptId && s.IsActive, ct);
        if (slot is null) return NotFound();

        if (User.IsInRole("staff"))
        {
            var fac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == User.GetUserId(), ct);
            if (fac is null || (slot.Allocation.TheoryFacultyId != fac.Id && slot.Allocation.LabFacultyId != fac.Id))
                return Forbid();
        }

        slot.Status = TimetableSlotStatus.Cancelled;
        slot.RescheduleNote = req.Reason.Trim();
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), User.GetRole(), "TIMETABLE_SLOT_CANCELLED", "timetable_slot", slot.Id,
            reason: req.Reason.Trim(), ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { message = "Slot cancelled and excluded from attendance denominator.", slot.Id });
    }

    [Authorize(Roles = "hod")]
    [HttpPost("publish")]
    public async Task<IActionResult> Publish([FromQuery] Guid sessionId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var draftSlots = await db.TimetableSlots
            .Where(s => s.DepartmentId == deptId && s.SessionId == sessionId && s.IsActive && s.Status == TimetableSlotStatus.Draft)
            .ToListAsync(ct);

        foreach (var s in draftSlots)
        {
            s.Status = TimetableSlotStatus.Published;
            s.Version++;
        }

        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "TIMETABLE_PUBLISHED", "academic_session", sessionId,
            after: new { PublishedSlots = draftSlots.Count }, ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { publishedCount = draftSlots.Count });
    }

    private static TimetableSlotDto ToDto(TimetableSlot s) => new(
        s.Id, s.SessionId, s.AllocationId, s.Allocation.Subject.Code, s.Allocation.Subject.Name,
        s.Allocation.CohortId,
        $"{s.Allocation.Cohort.ProgrammeCode} {s.Allocation.Cohort.Year} Sem-{s.Allocation.Cohort.Semester} Div-{s.Allocation.Cohort.Division}",
        s.Batch, s.DayOfWeek, s.StartTime, s.EndTime, s.RoomCode, s.SessionType.ToString(),
        s.Allocation.TheoryFaculty?.FullName ?? s.Allocation.LabFaculty?.FullName,
        s.SubstituteFaculty?.FullName,
        s.Status.ToString(), s.EffectiveFrom, s.EffectiveTo, s.OnlineUrl, s.RescheduleNote, s.Version);
}
