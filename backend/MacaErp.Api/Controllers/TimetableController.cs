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

        // Apply latest approved Class Swaps cleanly onto returned slots so students & staff see them immediately
        var slotIds = rows.Select(r => r.Id).ToList();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        if (slotIds.Count > 0)
        {
            var approvedSwaps = await db.ClassSwapRequests.AsNoTracking()
                .Include(sw => sw.TargetFaculty)
                .Where(sw => sw.DepartmentId == deptId && sw.IsActive &&
                             sw.HodStatus == ApprovalStatus.Approved &&
                             sw.SwapDate >= today &&
                             slotIds.Contains(sw.FromSlotId))
                .OrderByDescending(sw => sw.SwapDate)
                .ToListAsync(ct);

            var swapBySlot = approvedSwaps.GroupBy(x => x.FromSlotId).ToDictionary(g => g.Key, g => g.Last());
            foreach (var r in rows)
            {
                if (swapBySlot.TryGetValue(r.Id, out var sw))
                {
                    r.SubstituteFaculty = sw.TargetFaculty;
                    r.SubstituteFacultyId = sw.TargetFacultyId;
                    r.RescheduleNote = $"Swapped on {sw.SwapDate:yyyy-MM-dd} — {sw.Reason}";
                }
            }
        }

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

        // Apply latest approved Class Swaps cleanly onto returned slots so students & staff see them immediately
        var slotIds = rows.Select(r => r.Id).ToList();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        if (slotIds.Count > 0)
        {
            var approvedSwaps = await db.ClassSwapRequests.AsNoTracking()
                .Include(sw => sw.TargetFaculty)
                .Where(sw => sw.DepartmentId == deptId && sw.IsActive &&
                             sw.HodStatus == ApprovalStatus.Approved &&
                             sw.SwapDate >= today &&
                             slotIds.Contains(sw.FromSlotId))
                .OrderByDescending(sw => sw.SwapDate)
                .ToListAsync(ct);

            var swapBySlot = approvedSwaps.GroupBy(x => x.FromSlotId).ToDictionary(g => g.Key, g => g.Last());
            foreach (var r in rows)
            {
                if (swapBySlot.TryGetValue(r.Id, out var sw))
                {
                    r.SubstituteFaculty = sw.TargetFaculty;
                    r.SubstituteFacultyId = sw.TargetFacultyId;
                    r.RescheduleNote = $"Swapped on {sw.SwapDate:yyyy-MM-dd} — {sw.Reason}";
                }
            }
        }

        return Ok(rows.Select(ToDto));
    }

    [Authorize(Roles = "hod,staff")]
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
            Status = (req.PublishImmediately || req.IsExtra) ? TimetableSlotStatus.Published : TimetableSlotStatus.Draft,
            RescheduleNote = req.IsExtra ? "Extra Class" : null,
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

    // ---- Class Swap Workflow (SF-04 / HD-06 / ST-05) ----
    [HttpGet("swaps")]
    public async Task<IActionResult> ListSwaps(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var q = db.ClassSwapRequests.AsNoTracking()
            .Include(sw => sw.FromSlot).ThenInclude(s => s.Allocation).ThenInclude(a => a.Subject)
            .Include(sw => sw.FromSlot).ThenInclude(s => s.Allocation).ThenInclude(a => a.Cohort)
            .Include(sw => sw.RequestedByFaculty)
            .Include(sw => sw.TargetFaculty)
            .Where(sw => sw.DepartmentId == deptId && sw.IsActive);

        if (User.IsInRole("student"))
        {
            var st = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
            if (st is null) return Ok(Array.Empty<ClassSwapDto>());
            q = q.Where(sw => sw.HodStatus == ApprovalStatus.Approved && sw.FromSlot.Allocation.CohortId == st.CohortId);
        }
        else if (User.IsInRole("staff"))
        {
            var fac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == userId, ct);
            if (fac is null) return Ok(Array.Empty<ClassSwapDto>());
            q = q.Where(sw => sw.RequestedByFacultyId == fac.Id || sw.TargetFacultyId == fac.Id);
        }

        var rows = await q.OrderByDescending(sw => sw.SwapDate).ThenByDescending(sw => sw.CreatedAt)
            .Select(sw => new ClassSwapDto(
                sw.Id, sw.FromSlotId,
                sw.FromSlot.Allocation.Subject.Code,
                sw.FromSlot.Allocation.Subject.Name,
                $"{sw.FromSlot.Allocation.Cohort.ProgrammeCode} {sw.FromSlot.Allocation.Cohort.Year} Sem-{sw.FromSlot.Allocation.Cohort.Semester}",
                sw.FromSlot.DayOfWeek, sw.FromSlot.StartTime, sw.FromSlot.EndTime, sw.FromSlot.RoomCode,
                sw.ToSlotId, sw.RequestedByFacultyId, sw.RequestedByFaculty.FullName,
                sw.TargetFacultyId, sw.TargetFaculty.FullName,
                sw.SwapDate, sw.Reason, sw.TargetStatus.ToString(), sw.HodStatus.ToString(),
                sw.HodRemarks, sw.CreatedAt))
            .ToListAsync(ct);

        return Ok(rows);
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPost("swaps")]
    public async Task<IActionResult> CreateSwap([FromBody] CreateClassSwapRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (string.IsNullOrWhiteSpace(req.Reason))
            return BadRequest(new { title = "Reason is required for a class swap." });

        var fromSlot = await db.TimetableSlots
            .Include(s => s.Allocation).ThenInclude(a => a.Subject)
            .Include(s => s.Allocation).ThenInclude(a => a.Cohort)
            .FirstOrDefaultAsync(s => s.Id == req.FromSlotId && s.DepartmentId == deptId && s.IsActive, ct);
        if (fromSlot is null) return NotFound(new { title = "Source timetable slot not found." });

        var targetFac = await db.Faculty.AsNoTracking()
            .FirstOrDefaultAsync(f => f.Id == req.TargetFacultyId && f.DepartmentId == deptId && f.IsActive, ct);
        if (targetFac is null) return BadRequest(new { title = "Target faculty not found." });

        Guid reqFacId;
        var reqFac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == userId, ct);
        if (reqFac is not null)
        {
            reqFacId = reqFac.Id;
        }
        else if (User.IsInRole("hod"))
        {
            reqFacId = fromSlot.Allocation.TheoryFacultyId ?? fromSlot.Allocation.LabFacultyId ?? targetFac.Id;
        }
        else
        {
            return BadRequest(new { title = "Faculty profile not linked to your account." });
        }

        var entity = new ClassSwapRequest
        {
            DepartmentId = deptId.Value,
            FromSlotId = fromSlot.Id,
            ToSlotId = req.ToSlotId,
            RequestedByFacultyId = reqFacId,
            TargetFacultyId = targetFac.Id,
            SwapDate = req.SwapDate,
            Reason = req.Reason.Trim(),
            TargetStatus = ProxyResponseStatus.Pending,
            HodStatus = User.IsInRole("hod") ? ApprovalStatus.Approved : ApprovalStatus.Pending,
            ReviewedByUserId = User.IsInRole("hod") ? userId : null,
            ReviewedAt = User.IsInRole("hod") ? DateTimeOffset.UtcNow : null,
            CreatedBy = userId
        };

        db.ClassSwapRequests.Add(entity);
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, userId, User.GetRole(), "CLASS_SWAP_REQUESTED", "class_swap", entity.Id,
            reason: entity.Reason, after: new { entity.FromSlotId, entity.TargetFacultyId, entity.SwapDate },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return CreatedAtAction(nameof(ListSwaps), new { id = entity.Id }, new
        {
            entity.Id,
            targetStatus = entity.TargetStatus.ToString(),
            hodStatus = entity.HodStatus.ToString(),
            message = User.IsInRole("hod") ? "Class swap approved and active for students." : "Class swap request sent to target professor and HOD."
        });
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPatch("swaps/{id:guid}/respond")]
    public async Task<IActionResult> RespondSwap(Guid id, [FromBody] RespondClassSwapRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var swap = await db.ClassSwapRequests.FirstOrDefaultAsync(s => s.Id == id && s.DepartmentId == deptId && s.IsActive, ct);
        if (swap is null) return NotFound();

        if (User.IsInRole("staff"))
        {
            var fac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == userId, ct);
            if (fac is null || swap.TargetFacultyId != fac.Id) return Forbid();
        }

        swap.TargetStatus = req.Accept ? ProxyResponseStatus.Accepted : ProxyResponseStatus.Declined;
        if (!string.IsNullOrWhiteSpace(req.Note)) swap.HodRemarks = req.Note.Trim();
        await db.SaveChangesAsync(ct);

        return Ok(new { swap.Id, targetStatus = swap.TargetStatus.ToString(), hodStatus = swap.HodStatus.ToString() });
    }

    [Authorize(Roles = "hod")]
    [HttpPatch("swaps/{id:guid}/review")]
    public async Task<IActionResult> ReviewSwap(Guid id, [FromBody] HodReviewRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var swap = await db.ClassSwapRequests.FirstOrDefaultAsync(s => s.Id == id && s.DepartmentId == deptId && s.IsActive, ct);
        if (swap is null) return NotFound();

        swap.HodStatus = req.Approve ? ApprovalStatus.Approved : ApprovalStatus.Rejected;
        swap.HodRemarks = req.HodRemarks?.Trim();
        swap.ReviewedByUserId = userId;
        swap.ReviewedAt = DateTimeOffset.UtcNow;
        if (req.Approve && swap.TargetStatus == ProxyResponseStatus.Pending)
            swap.TargetStatus = ProxyResponseStatus.Accepted;

        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, userId, "hod",
            req.Approve ? "CLASS_SWAP_APPROVED" : "CLASS_SWAP_REJECTED",
            "class_swap", swap.Id, reason: swap.HodRemarks,
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { swap.Id, hodStatus = swap.HodStatus.ToString(), targetStatus = swap.TargetStatus.ToString() });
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
