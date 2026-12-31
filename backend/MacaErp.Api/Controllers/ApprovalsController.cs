using System.Security.Cryptography;
using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// HD-08 — Unified HOD Approval Queue (all 5 queues) + Student Applications (Bonafide / DL / Leave).
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1")]
public class ApprovalsController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [Authorize(Roles = "student")]
    [HttpPost("applications")]
    public async Task<IActionResult> SubmitApplication([FromBody] CreateStudentApplicationRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var student = await db.Students.FirstOrDefaultAsync(s => s.UserId == userId && s.IsActive, ct);
        if (student is null) return NotFound(new { title = "Student profile not found." });

        var code = Convert.ToHexString(RandomNumberGenerator.GetBytes(3));
        var refId = $"MACA-{req.Type.ToString()[..3].ToUpperInvariant()}-{DateTime.UtcNow:yyyy}-{code}";

        var app = new StudentApplication
        {
            DepartmentId = deptId.Value,
            StudentId = student.Id,
            RefId = refId,
            Type = req.Type,
            Subject = req.Subject.Trim(),
            Reason = req.Reason.Trim(),
            FromDate = req.FromDate,
            ToDate = req.ToDate,
            CreatedBy = userId
        };
        db.StudentApplications.Add(app);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(MyApplications), new { id = app.Id }, new StudentApplicationDto(
            app.Id, app.RefId, student.Id, student.FullName, student.CollegePrn,
            app.Type.ToString(), app.Subject, app.Reason, app.FromDate, app.ToDate,
            app.Status.ToString(), app.HodRemarks, app.CreatedAt, app.ReviewedAt));
    }

    [Authorize(Roles = "student")]
    [HttpGet("applications/me")]
    public async Task<IActionResult> MyApplications(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var userId = User.GetUserId();
        if (userId is null) return Forbid();

        var student = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
        if (student is null) return Ok(Array.Empty<StudentApplicationDto>());

        var items = await db.StudentApplications.AsNoTracking()
            .Where(a => a.StudentId == student.Id && a.IsActive)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new StudentApplicationDto(
                a.Id, a.RefId, student.Id, student.FullName, student.CollegePrn,
                a.Type.ToString(), a.Subject, a.Reason, a.FromDate, a.ToDate,
                a.Status.ToString(), a.HodRemarks, a.CreatedAt, a.ReviewedAt))
            .ToListAsync(ct);

        return Ok(items);
    }

    /// <summary>
    /// Edit a Pending student application (Duty Leave / Bonafide / Leave). Blocked once Approved/Rejected.
    /// </summary>
    [Authorize(Roles = "student")]
    [HttpPut("applications/{id:guid}")]
    public async Task<IActionResult> UpdateApplication(Guid id, [FromBody] CreateStudentApplicationRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var student = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId && s.IsActive, ct);
        if (student is null) return NotFound(new { title = "Student profile not found." });

        var app = await db.StudentApplications.FirstOrDefaultAsync(a => a.Id == id && a.DepartmentId == deptId && a.IsActive, ct);
        if (app is null) return NotFound();
        if (app.StudentId != student.Id) return Forbid();
        if (app.Status != ApprovalStatus.Pending)
            return Conflict(new { title = "Cannot Edit", detail = $"Only Pending applications can be edited (current status: {app.Status})." });

        app.Type = req.Type;
        app.Subject = req.Subject.Trim();
        app.Reason = req.Reason.Trim();
        app.FromDate = req.FromDate;
        app.ToDate = req.ToDate;
        await db.SaveChangesAsync(ct);

        return Ok(new StudentApplicationDto(
            app.Id, app.RefId, student.Id, student.FullName, student.CollegePrn,
            app.Type.ToString(), app.Subject, app.Reason, app.FromDate, app.ToDate,
            app.Status.ToString(), app.HodRemarks, app.CreatedAt, app.ReviewedAt));
    }

    /// <summary>
    /// Withdraw/delete a Pending student application. Blocked once Approved/Rejected.
    /// </summary>
    [Authorize(Roles = "student")]
    [HttpDelete("applications/{id:guid}")]
    public async Task<IActionResult> DeleteApplication(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var student = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId && s.IsActive, ct);
        if (student is null) return NotFound(new { title = "Student profile not found." });

        var app = await db.StudentApplications.FirstOrDefaultAsync(a => a.Id == id && a.DepartmentId == deptId && a.IsActive, ct);
        if (app is null) return NotFound();
        if (app.StudentId != student.Id) return Forbid();
        if (app.Status != ApprovalStatus.Pending)
            return Conflict(new { title = "Cannot Delete", detail = $"Only Pending applications can be deleted (current status: {app.Status})." });

        app.IsActive = false;
        await db.SaveChangesAsync(ct);

        return Ok(new { message = "Pending application withdrawn.", app.Id });
    }

    /// <summary>
    /// Unified 5-queue approval inbox for HOD.
    /// </summary>
    [Authorize(Roles = "hod")]
    [HttpGet("approvals")]
    public async Task<IActionResult> GetUnifiedQueue(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var attendanceEditRequests = await db.AttendanceEditRequests.AsNoTracking()
            .Include(r => r.Student)
            .Where(r => r.AttendanceSession.DepartmentId == deptId && r.Status == EditRequestStatus.Pending)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new { r.Id, StudentName = r.Student.FullName, OldStatus = r.OldStatus.ToString(), NewStatus = r.NewStatus.ToString(), r.Reason, r.CreatedAt })
            .ToListAsync(ct);

        var studentApplications = await db.StudentApplications.AsNoTracking()
            .Include(a => a.Student)
            .Where(a => a.DepartmentId == deptId && a.IsActive && a.Status == ApprovalStatus.Pending)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new { a.Id, a.RefId, StudentName = a.Student.FullName, a.Student.CollegePrn, Type = a.Type.ToString(), a.Subject, a.Reason, a.CreatedAt })
            .ToListAsync(ct);

        var staffLeaves = await db.StaffLeaveRequests.AsNoTracking()
            .Include(l => l.Faculty).Include(l => l.ProxyFaculty)
            .Where(l => l.DepartmentId == deptId && l.IsActive && l.HodStatus == ApprovalStatus.Pending)
            .OrderByDescending(l => l.CreatedAt)
            .Select(l => new { l.Id, FacultyName = l.Faculty.FullName, LeaveType = l.LeaveType.ToString(), l.FromDate, l.ToDate, ProxyName = l.ProxyFaculty != null ? l.ProxyFaculty.FullName : null, ProxyStatus = l.ProxyStatus.ToString(), l.Reason })
            .ToListAsync(ct);

        var fypTitles = await db.FypGroups.AsNoTracking()
            .Include(f => f.Cohort)
            .Where(f => f.DepartmentId == deptId && f.IsActive && f.Status == FypStatus.Pending)
            .OrderByDescending(f => f.CreatedAt)
            .Select(f => new { f.Id, f.Title, f.Domain, f.SimilarityScore, f.SimilarToTitle, CohortLabel = $"{f.Cohort.ProgrammeCode} {f.Cohort.Year}" })
            .ToListAsync(ct);

        var labRepairs = await db.LabPcs.AsNoTracking()
            .Where(p => p.DepartmentId == deptId && p.IsActive && p.Status != LabPcStatus.Working)
            .OrderByDescending(p => p.ReportedAt)
            .Select(p => new { p.Id, p.LabCode, p.Label, Status = p.Status.ToString(), p.FaultSummary, p.ReportedAt })
            .ToListAsync(ct);

        var studentRegistrations = await db.StudentRegistrationRequests.AsNoTracking()
            .Include(r => r.Cohort)
            .Where(r => r.DepartmentId == deptId && r.IsActive && r.Status == RegistrationStatus.Pending)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new
            {
                r.Id, r.FullName, r.Email, r.Phone, r.CollegePrn, r.RollNo,
                r.Batch, r.AdmissionYear, r.GuardianName, r.ParentPhone,
                r.Dob, Gender = r.Gender.ToString(),
                CohortLabel = $"{r.Cohort.ProgrammeCode} {r.Cohort.Year} Sem-{r.Cohort.Semester}",
                r.IdCardPhotoDataUrl, r.CreatedAt
            })
            .ToListAsync(ct);

        return Ok(new
        {
            totalPending = attendanceEditRequests.Count + studentApplications.Count + staffLeaves.Count + fypTitles.Count + labRepairs.Count + studentRegistrations.Count,
            attendanceEditRequests,
            studentApplications,
            staffLeaves,
            fypTitles,
            labRepairs,
            studentRegistrations
        });
    }

    [Authorize(Roles = "hod")]
    [HttpPatch("approvals/applications/{id:guid}/review")]
    public async Task<IActionResult> ReviewApplication(Guid id, [FromBody] HodReviewRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var app = await db.StudentApplications.FirstOrDefaultAsync(a => a.Id == id && a.DepartmentId == deptId && a.IsActive, ct);
        if (app is null) return NotFound();

        app.Status = req.Approve ? ApprovalStatus.Approved : ApprovalStatus.Rejected;
        app.HodRemarks = req.HodRemarks?.Trim();
        app.ReviewedByUserId = userId;
        app.ReviewedAt = DateTimeOffset.UtcNow;

        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, userId, "hod", req.Approve ? "STUDENT_APP_APPROVED" : "STUDENT_APP_REJECTED",
            "student_application", app.Id, reason: app.HodRemarks, ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { app.Id, app.RefId, status = app.Status.ToString() });
    }

    [Authorize(Roles = "hod")]
    [HttpPatch("approvals/fyp/{id:guid}/review")]
    public async Task<IActionResult> ReviewFyp(Guid id, [FromBody] HodReviewRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var group = await db.FypGroups.FirstOrDefaultAsync(f => f.Id == id && f.DepartmentId == deptId && f.IsActive, ct);
        if (group is null) return NotFound();

        group.Status = req.Approve ? FypStatus.Approved : FypStatus.RevisionRequired;
        group.HodRemarks = req.HodRemarks?.Trim();
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, userId, "hod", req.Approve ? "FYP_APPROVED" : "FYP_REVISION_REQUIRED",
            "fyp_group", group.Id, reason: group.HodRemarks, ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { group.Id, status = group.Status.ToString() });
    }
}
