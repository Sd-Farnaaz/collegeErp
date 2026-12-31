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
/// SF-05 / SF-06 / ST-06 / HD-07 — Canonical Attendance Marking, 48h Lock Guard, Post-Lock Edit Queue,
/// Exact Recovery Calculator, Zero-IDOR Enforcement &amp; Defaulter Hub.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/attendance")]
public class AttendanceController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    private async Task<DeptSettings> GetOrCreateSettingsAsync(MacaDbContext db, Guid deptId, CancellationToken ct)
    {
        var s = await db.DeptSettings.FirstOrDefaultAsync(x => x.DepartmentId == deptId, ct);
        if (s is not null) return s;

        s = new DeptSettings { DepartmentId = deptId };
        db.DeptSettings.Add(s);
        await db.SaveChangesAsync(ct);
        return s;
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPost("sessions")]
    public async Task<IActionResult> MarkAttendance([FromBody] MarkAttendanceRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (string.IsNullOrWhiteSpace(req.TopicCovered))
            return BadRequest(new { title = "Topic covered is mandatory for every lecture session." });
        if (req.Source == SessionSource.Cancelled)
            return BadRequest(new { title = "Cannot mark attendance for a cancelled session." });

        var slot = await db.TimetableSlots
            .Include(s => s.Allocation)
            .FirstOrDefaultAsync(s => s.Id == req.SlotId && s.DepartmentId == deptId && s.IsActive, ct);
        if (slot is null) return NotFound(new { title = "Timetable slot not found." });

        // T-03: Cancelled slot blocked
        if (slot.Status == TimetableSlotStatus.Cancelled)
            return Conflict(new { title = "Slot is cancelled and excluded from attendance." });

        // T-03: Blocking holiday check
        var isHoliday = await db.HolidaysCalendar.AnyAsync(
            h => h.DepartmentId == deptId && h.IsActive && h.BlocksLectures && h.HolidayDate == req.SessionDate, ct);
        if (isHoliday)
            return Conflict(new { title = $"Date {req.SessionDate:yyyy-MM-dd} is a blocking holiday. Attendance marking is blocked." });

        // Duplicate roll call guard (mirrors DB UNIQUE(slot_id, session_date))
        var duplicate = await db.AttendanceSessions.AnyAsync(
            a => a.SlotId == slot.Id && a.SessionDate == req.SessionDate, ct);
        if (duplicate)
            return Conflict(new { title = "Attendance has already been marked for this slot and date (HTTP 409)." });

        // Resolve faculty ownership (Staff must own slot or be substitute)
        Guid facultyId;
        if (User.IsInRole("staff"))
        {
            var fac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == userId, ct);
            if (fac is null || (slot.Allocation.TheoryFacultyId != fac.Id && slot.Allocation.LabFacultyId != fac.Id && slot.SubstituteFacultyId != fac.Id))
                return Forbid();
            facultyId = fac.Id;
        }
        else
        {
            facultyId = slot.SubstituteFacultyId ?? slot.Allocation.TheoryFacultyId ?? slot.Allocation.LabFacultyId ?? Guid.Empty;
            if (facultyId == Guid.Empty)
                return BadRequest(new { title = "Slot has no assigned faculty." });
        }

        // T-02: Strict Practical Batch Isolation + Mid-semester EnrolledOn bound!
        var eligibleQuery = db.Students.AsNoTracking()
            .Where(st => st.DepartmentId == deptId && st.IsActive &&
                         st.CohortId == slot.Allocation.CohortId &&
                         st.EnrolledOn <= req.SessionDate);

        if (!string.IsNullOrWhiteSpace(slot.Batch))
            eligibleQuery = eligibleQuery.Where(st => st.Batch == slot.Batch);

        var eligibleIds = (await eligibleQuery.Select(st => st.Id).ToListAsync(ct)).ToHashSet();
        var invalidStudents = req.Entries.Where(e => !eligibleIds.Contains(e.StudentId)).Select(e => e.StudentId).ToList();
        if (invalidStudents.Count > 0)
        {
            return BadRequest(new
            {
                title = "Cohort/Batch mismatch detected",
                detail = "Entries include students outside this slot's cohort/practical batch or enrolled after session date.",
                invalidStudentIds = invalidStudents
            });
        }

        var session = new AttendanceSession
        {
            DepartmentId = deptId.Value,
            AcademicSessionId = slot.SessionId,
            SlotId = slot.Id,
            SessionDate = req.SessionDate,
            SubjectId = slot.Allocation.SubjectId,
            CohortId = slot.Allocation.CohortId,
            FacultyId = facultyId,
            Batch = slot.Batch,
            SessionType = slot.SessionType,
            Source = req.Source,
            UnitNo = req.UnitNo,
            TopicCovered = req.TopicCovered.Trim(),
            MarkedAt = DateTimeOffset.UtcNow,
            CreatedBy = userId
        };

        var entryMap = req.Entries.GroupBy(x => x.StudentId).ToDictionary(g => g.Key, g => g.Last().Status);
        foreach (var sid in eligibleIds)
        {
            session.Entries.Add(new AttendanceEntry
            {
                StudentId = sid,
                Status = entryMap.GetValueOrDefault(sid, AttendanceStatus.Present),
                UpdatedBy = userId,
                UpdatedAt = DateTimeOffset.UtcNow
            });
        }

        db.AttendanceSessions.Add(session);

        // SF-03 Real Auto-Sync: Increment syllabus unit completed_hrs when lecture is tagged with UnitNo
        if (req.UnitNo.HasValue && req.Source != SessionSource.Cancelled)
        {
            var unit = await db.SyllabusUnits.FirstOrDefaultAsync(
                u => u.SubjectId == session.SubjectId && u.UnitNo == req.UnitNo.Value && u.IsActive, ct);
            if (unit is not null)
            {
                unit.CompletedHrs++;
            }
        }

        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, userId, User.GetRole(), "ATTENDANCE_MARKED", "attendance_session", session.Id,
            after: new { session.SessionDate, session.Batch, session.TopicCovered, TotalStudents = session.Entries.Count },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return CreatedAtAction(nameof(ListSessions), new { id = session.Id }, new
        {
            session.Id,
            session.SessionDate,
            session.Batch,
            totalEntries = session.Entries.Count,
            present = session.Entries.Count(e => e.Status == AttendanceStatus.Present),
            absent = session.Entries.Count(e => e.Status == AttendanceStatus.Absent),
            dutyLeave = session.Entries.Count(e => e.Status == AttendanceStatus.DutyLeave)
        });
    }

    [Authorize(Roles = "hod,staff")]
    [HttpGet("sessions")]
    public async Task<IActionResult> ListSessions([FromQuery] Guid? cohortId, [FromQuery] Guid? subjectId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var settings = await GetOrCreateSettingsAsync(db, deptId.Value, ct);
        var q = db.AttendanceSessions.AsNoTracking()
            .Include(a => a.Subject).Include(a => a.Cohort).Include(a => a.Entries)
            .Where(a => a.DepartmentId == deptId && a.IsActive);

        if (cohortId.HasValue) q = q.Where(a => a.CohortId == cohortId.Value);
        if (subjectId.HasValue) q = q.Where(a => a.SubjectId == subjectId.Value);

        if (User.IsInRole("staff"))
        {
            var fac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == User.GetUserId(), ct);
            if (fac is null) return Ok(Array.Empty<AttendanceSessionSummaryDto>());
            q = q.Where(a => a.FacultyId == fac.Id);
        }

        var rows = await q.OrderByDescending(a => a.SessionDate).ThenByDescending(a => a.MarkedAt).ToListAsync(ct);
        var now = DateTimeOffset.UtcNow;

        return Ok(rows.Select(a =>
        {
            var lockExp = a.MarkedAt.AddHours(settings.LockWindowHrs);
            var locked = a.IsLocked || now > lockExp;
            return new AttendanceSessionSummaryDto(
                a.Id, a.SlotId, a.SessionDate, a.Subject.Code, a.Subject.Name,
                $"{a.Cohort.ProgrammeCode} {a.Cohort.Year} Sem-{a.Cohort.Semester} Div-{a.Cohort.Division}",
                a.Batch, a.Source.ToString(), a.UnitNo, a.TopicCovered, a.MarkedAt, lockExp, locked,
                a.Entries.Count(e => e.Status == AttendanceStatus.Present),
                a.Entries.Count(e => e.Status == AttendanceStatus.Absent),
                a.Entries.Count(e => e.Status == AttendanceStatus.DutyLeave));
        }));
    }

    /// <summary>
    /// T-05: Direct edit allowed ONLY within 48h open window (or HOD override).
    /// After lock window expires, Faculty receives HTTP 403 and must file a Post-Lock Edit Request.
    /// </summary>
    [Authorize(Roles = "hod,staff")]
    [HttpPut("sessions/{id:guid}/entries")]
    public async Task<IActionResult> EditEntry(Guid id, [FromBody] EditAttendanceEntryRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (string.IsNullOrWhiteSpace(req.Reason))
            return BadRequest(new { title = "Audit reason is mandatory when editing attendance." });

        var settings = await GetOrCreateSettingsAsync(db, deptId.Value, ct);
        var session = await db.AttendanceSessions.Include(a => a.Entries)
            .FirstOrDefaultAsync(a => a.Id == id && a.DepartmentId == deptId, ct);
        if (session is null) return NotFound();

        var isPastLock = session.IsLocked || DateTimeOffset.UtcNow > session.MarkedAt.AddHours(settings.LockWindowHrs);
        if (isPastLock && !User.IsInRole("hod"))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                title = "Attendance session is locked",
                detail = $"The {settings.LockWindowHrs}-hour edit window has expired. Submit a Post-Lock Edit Request for HOD review."
            });
        }

        var entry = session.Entries.FirstOrDefault(e => e.StudentId == req.StudentId);
        if (entry is null) return NotFound(new { title = "Student entry not found in this session." });

        var oldStatus = entry.Status;
        entry.Status = req.NewStatus;
        entry.UpdatedReason = req.Reason.Trim();
        entry.UpdatedBy = userId;
        entry.UpdatedAt = DateTimeOffset.UtcNow;
        session.Version++;

        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, userId, User.GetRole(),
            isPastLock ? "ATTENDANCE_POST_LOCK_EDIT" : "ATTENDANCE_EDITED",
            "attendance_entry", session.Id, req.Reason.Trim(),
            before: new { req.StudentId, Status = oldStatus.ToString() },
            after: new { req.StudentId, Status = req.NewStatus.ToString() },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { message = "Attendance updated.", sessionId = id, studentId = req.StudentId, status = req.NewStatus.ToString() });
    }

    [Authorize(Roles = "staff,student")]
    [HttpPost("sessions/{id:guid}/edit-requests")]
    public async Task<IActionResult> CreateEditRequest(Guid id, [FromBody] CreateAttendanceEditRequestDto req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (string.IsNullOrWhiteSpace(req.Reason))
            return BadRequest(new { title = "Reason is required." });

        var entry = await db.AttendanceEntries
            .Include(e => e.Session)
            .FirstOrDefaultAsync(e => e.SessionId == id && e.StudentId == req.StudentId && e.Session.DepartmentId == deptId, ct);
        if (entry is null) return NotFound();

        var editReq = new AttendanceEditRequest
        {
            DepartmentId = deptId.Value,
            AttendanceSessionId = id,
            StudentId = req.StudentId,
            RequestedByUserId = userId.Value,
            OldStatus = entry.Status,
            NewStatus = req.NewStatus,
            Reason = req.Reason.Trim(),
            CreatedBy = userId
        };

        db.AttendanceEditRequests.Add(editReq);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(ListEditRequests), new { id = editReq.Id }, new { editReq.Id, status = editReq.Status.ToString() });
    }

    [Authorize(Roles = "hod")]
    [HttpGet("edit-requests")]
    public async Task<IActionResult> ListEditRequests([FromQuery] EditRequestStatus? status, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.AttendanceEditRequests.AsNoTracking()
            .Include(r => r.Student).Include(r => r.AttendanceSession).ThenInclude(s => s.Subject)
            .Where(r => r.DepartmentId == deptId);
        if (status.HasValue) q = q.Where(r => r.Status == status.Value);

        var items = await q.OrderByDescending(r => r.CreatedAt)
            .Select(r => new
            {
                r.Id,
                r.AttendanceSessionId,
                r.AttendanceSession.SessionDate,
                Subject = r.AttendanceSession.Subject.Code,
                StudentName = r.Student.FullName,
                r.Student.CollegePrn,
                OldStatus = r.OldStatus.ToString(),
                NewStatus = r.NewStatus.ToString(),
                r.Reason,
                Status = r.Status.ToString(),
                r.HodRemarks,
                r.CreatedAt
            }).ToListAsync(ct);

        return Ok(items);
    }

    [Authorize(Roles = "hod")]
    [HttpPatch("edit-requests/{id:guid}/review")]
    public async Task<IActionResult> ReviewEditRequest(Guid id, [FromBody] ReviewEditRequestDto req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (!req.Approve && string.IsNullOrWhiteSpace(req.HodRemarks))
            return BadRequest(new { title = "Remarks are mandatory when rejecting an edit request." });

        var editReq = await db.AttendanceEditRequests
            .FirstOrDefaultAsync(r => r.Id == id && r.DepartmentId == deptId && r.Status == EditRequestStatus.Pending, ct);
        if (editReq is null) return NotFound();

        editReq.Status = req.Approve ? EditRequestStatus.Approved : EditRequestStatus.Rejected;
        editReq.HodRemarks = req.HodRemarks?.Trim();
        editReq.ReviewedByUserId = userId;
        editReq.ReviewedAt = DateTimeOffset.UtcNow;

        if (req.Approve)
        {
            var entry = await db.AttendanceEntries.FirstOrDefaultAsync(
                e => e.SessionId == editReq.AttendanceSessionId && e.StudentId == editReq.StudentId, ct);
            if (entry is not null)
            {
                entry.Status = editReq.NewStatus;
                entry.UpdatedReason = editReq.Reason;
                entry.UpdatedBy = userId;
                entry.UpdatedAt = DateTimeOffset.UtcNow;
            }
        }

        // Single SaveChangesAsync is atomic and compatible with NpgsqlRetryingExecutionStrategy
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, userId, "hod",
            req.Approve ? "ATTENDANCE_EDIT_APPROVED" : "ATTENDANCE_EDIT_REJECTED",
            "attendance_edit_request", editReq.Id, editReq.HodRemarks ?? editReq.Reason,
            before: new { Status = editReq.OldStatus.ToString() },
            after: new { Status = req.Approve ? editReq.NewStatus.ToString() : editReq.OldStatus.ToString() },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { editReq.Id, status = editReq.Status.ToString() });
    }

    // ---- ST-06: Student Attendance Summary (Formula A/B/C) ----
    [Authorize(Roles = "student")]
    [HttpGet("me")]
    public async Task<IActionResult> GetMyAttendance(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var userId = User.GetUserId();
        var deptId = User.GetDepartmentId();
        if (userId is null || deptId is null) return Forbid();

        var student = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
        if (student is null) return NotFound();

        return Ok(await BuildStudentSummaryAsync(db, deptId.Value, student, ct));
    }

    /// <summary>
    /// SF-06 — Detailed per-student attendance rows for a session (for Attendance History drill-down).
    /// </summary>
    [Authorize(Roles = "hod,staff")]
    [HttpGet("sessions/{id:guid}/entries")]
    public async Task<IActionResult> GetSessionEntries(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var exists = await db.AttendanceSessions.AnyAsync(s => s.Id == id && s.DepartmentId == deptId && s.IsActive, ct);
        if (!exists) return NotFound(new { title = "Attendance session not found." });

        var entries = await db.AttendanceEntries.AsNoTracking()
            .Include(e => e.Student)
            .Where(e => e.SessionId == id && e.Session.DepartmentId == deptId)
            .OrderBy(e => e.Student.RollNo)
            .Select(e => new AttendanceEntryRowDto(
                e.StudentId,
                e.Student.FullName,
                e.Student.RollNo,
                e.Student.CollegePrn,
                e.Student.Batch,
                e.Status.ToString(),
                e.UpdatedReason,
                e.UpdatedAt))
            .ToListAsync(ct);

        return Ok(entries);
    }

    /// <summary>
    /// Zero-IDOR Golden Rule (T-10): If Student A calls GET /students/B/summary, returns HTTP 403 + audit event!
    /// </summary>
    [HttpGet("students/{studentId:guid}/summary")]
    public async Task<IActionResult> GetStudentSummary(Guid studentId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var target = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.Id == studentId && s.DepartmentId == deptId, ct);
        if (target is null) return NotFound();

        if (User.IsInRole("student") && target.UserId != userId)
        {
            await TryGetAudit()!.LogAsync(deptId.Value, userId, "student", "SECURITY_IDOR_BLOCKED", "student_attendance", studentId,
                reason: "Student attempted to read another student's attendance",
                ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);
            return Forbid();
        }

        return Ok(await BuildStudentSummaryAsync(db, deptId.Value, target, ct));
    }

    // ---- HD-07: Live Policy & Defaulter Hub ----
    [HttpGet("policy")]
    public async Task<IActionResult> GetPolicy(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var s = await GetOrCreateSettingsAsync(db, deptId.Value, ct);
        return Ok(new DeptPolicyDto(s.AttendanceThresholdPct, s.CriticalBandPct, s.DlCapEnabled, s.DlCapPct, s.LockWindowHrs, s.AllowUndertaking));
    }

    [Authorize(Roles = "hod")]
    [HttpPut("policy")]
    public async Task<IActionResult> UpdatePolicy([FromBody] UpdateDeptPolicyRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        if (req.AttendanceThresholdPct is <= 0 or > 100 || req.LockWindowHrs < 1)
            return BadRequest(new { title = "Invalid policy values." });

        var s = await GetOrCreateSettingsAsync(db, deptId.Value, ct);
        var before = new { s.AttendanceThresholdPct, s.CriticalBandPct, s.DlCapEnabled, s.DlCapPct, s.LockWindowHrs };

        s.AttendanceThresholdPct = req.AttendanceThresholdPct;
        s.CriticalBandPct = req.CriticalBandPct;
        s.DlCapEnabled = req.DlCapEnabled;
        s.DlCapPct = req.DlCapPct;
        s.LockWindowHrs = req.LockWindowHrs;
        s.AllowUndertaking = req.AllowUndertaking;
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "POLICY_UPDATED", "dept_settings", s.Id,
            before: before, after: req, ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new DeptPolicyDto(s.AttendanceThresholdPct, s.CriticalBandPct, s.DlCapEnabled, s.DlCapPct, s.LockWindowHrs, s.AllowUndertaking));
    }

    [Authorize(Roles = "hod,staff")]
    [HttpGet("defaulters")]
    public async Task<IActionResult> GetDefaulters([FromQuery] Guid? cohortId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.Students.AsNoTracking().Where(s => s.DepartmentId == deptId && s.IsActive);
        if (cohortId.HasValue) q = q.Where(s => s.CohortId == cohortId.Value);

        var students = await q.OrderBy(s => s.RollNo).ToListAsync(ct);
        var defaulters = new List<StudentAttendanceSummaryDto>();
        foreach (var st in students)
        {
            var summary = await BuildStudentSummaryAsync(db, deptId.Value, st, ct);
            if (summary.IsShortage) defaulters.Add(summary);
        }

        return Ok(defaulters.OrderBy(d => d.OverallPercentage));
    }

    private async Task<StudentAttendanceSummaryDto> BuildStudentSummaryAsync(
        MacaDbContext db, Guid deptId, Student student, CancellationToken ct)
    {
        var settings = await GetOrCreateSettingsAsync(db, deptId, ct);

        var entries = await db.AttendanceEntries.AsNoTracking()
            .Include(e => e.Session).ThenInclude(s => s.Subject)
            .Where(e => e.StudentId == student.Id &&
                        e.Session.DepartmentId == deptId &&
                        e.Session.IsActive &&
                        e.Session.Source != SessionSource.Cancelled &&
                        e.Session.SessionDate >= student.EnrolledOn)
            .ToListAsync(ct);

        var overall = AttendanceCalculator.Compute(
            entries.Select(e => e.Status),
            settings.AttendanceThresholdPct,
            settings.CriticalBandPct,
            settings.DlCapEnabled,
            settings.DlCapPct);

        var perSubject = entries
            .GroupBy(e => new { e.Session.SubjectId, e.Session.Subject.Code, e.Session.Subject.Name })
            .OrderBy(g => g.Key.Code)
            .Select(g =>
            {
                var m = AttendanceCalculator.Compute(
                    g.Select(x => x.Status),
                    settings.AttendanceThresholdPct,
                    settings.CriticalBandPct,
                    settings.DlCapEnabled,
                    settings.DlCapPct);
                return new SubjectAttendanceBreakdownDto(
                    g.Key.SubjectId, g.Key.Code, g.Key.Name,
                    m.PresentCount, m.DutyLeaveRawCount, m.DutyLeaveCreditedCount,
                    m.AbsentCount, m.ConductedTotal, m.Percentage, m.IsShortage,
                    m.ClassesNeededForTarget, m.SafeToMissBuffer);
            }).ToList();

        return new StudentAttendanceSummaryDto(
            student.Id, student.CollegePrn, student.FullName,
            settings.AttendanceThresholdPct, settings.DlCapEnabled,
            overall.PresentCount, overall.DutyLeaveRawCount, overall.DutyLeaveCreditedCount,
            overall.AbsentCount, overall.ConductedTotal, overall.Percentage,
            overall.IsShortage, overall.IsCritical, overall.ClassesNeededForTarget,
            overall.SafeToMissBuffer, perSubject);
    }

    /// <summary>
    /// Quick roll-number marking ("1, 2, 3, 5-8") — marks matched Roll Nos Present and rest Absent.
    /// </summary>
    [Authorize(Roles = "hod,staff")]
    [HttpPost("sessions/quick-by-rolls")]
    public async Task<IActionResult> MarkQuickByRolls([FromBody] QuickRollAttendanceRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var slot = await db.TimetableSlots.Include(s => s.Allocation)
            .FirstOrDefaultAsync(s => s.Id == req.SlotId && s.DepartmentId == deptId && s.IsActive, ct);
        if (slot is null) return NotFound(new { title = "Timetable slot not found." });

        var eligibleQuery = db.Students.AsNoTracking()
            .Where(st => st.DepartmentId == deptId && st.IsActive && st.CohortId == slot.Allocation.CohortId);
        if (!string.IsNullOrWhiteSpace(slot.Batch))
            eligibleQuery = eligibleQuery.Where(st => st.Batch == slot.Batch);

        var roster = await eligibleQuery.OrderBy(s => s.RollNo).ToListAsync(ct);
        if (roster.Count == 0)
            return BadRequest(new { title = "No active students enrolled in this slot's cohort/batch." });

        var presentSet = Module5And6Engines.ParsePresentRollNos(req.PresentRollNos);
        var entries = roster.Select(st => new AttendanceEntryInput(
            st.Id,
            Module5And6Engines.RollMatches(st.RollNo, presentSet) ? AttendanceStatus.Present : AttendanceStatus.Absent)).ToList();

        return await MarkAttendance(new MarkAttendanceRequest(req.SlotId, req.SessionDate, req.Source, req.UnitNo, req.TopicCovered, entries), ct);
    }
}
