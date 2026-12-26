using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// SF-15 — Staff Leave &amp; Peer Proxy Replacement Workflow.
/// </summary>
[ApiController]
[Authorize(Roles = "hod,staff")]
[Route("api/v1/leaves")]
public class LeavesController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var q = db.StaffLeaveRequests.AsNoTracking()
            .Include(l => l.Faculty).Include(l => l.ProxyFaculty)
            .Where(l => l.DepartmentId == deptId && l.IsActive);

        if (User.IsInRole("staff"))
        {
            var fac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == userId, ct);
            if (fac is null) return Ok(Array.Empty<StaffLeaveDto>());
            q = q.Where(l => l.FacultyId == fac.Id || l.ProxyFacultyId == fac.Id);
        }

        var items = await q.OrderByDescending(l => l.CreatedAt)
            .Select(l => new StaffLeaveDto(
                l.Id, l.FacultyId, l.Faculty.FullName, l.LeaveType.ToString(),
                l.FromDate, l.ToDate, l.Reason, l.ProxyFacultyId,
                l.ProxyFaculty != null ? l.ProxyFaculty.FullName : null,
                l.TargetSlotId, l.ProxyStatus.ToString(), l.ProxyNote,
                l.HodStatus.ToString(), l.HodRemarks, l.CreatedAt))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateStaffLeaveRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (req.ToDate < req.FromDate)
            return BadRequest(new { title = "ToDate cannot precede FromDate." });

        var fac = await db.Faculty.FirstOrDefaultAsync(f => f.UserId == userId && f.IsActive, ct);
        if (fac is null) return NotFound(new { title = "Faculty profile not found." });

        var entity = new StaffLeaveRequest
        {
            DepartmentId = deptId.Value,
            FacultyId = fac.Id,
            LeaveType = req.LeaveType,
            FromDate = req.FromDate,
            ToDate = req.ToDate,
            Reason = req.Reason.Trim(),
            ProxyFacultyId = req.ProxyFacultyId,
            TargetSlotId = req.TargetSlotId,
            ProxyStatus = req.ProxyFacultyId.HasValue ? ProxyResponseStatus.Pending : ProxyResponseStatus.Accepted,
            CreatedBy = userId
        };

        db.StaffLeaveRequests.Add(entity);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(List), new { id = entity.Id }, new { entity.Id, proxyStatus = entity.ProxyStatus.ToString(), hodStatus = entity.HodStatus.ToString() });
    }

    [HttpPatch("{id:guid}/proxy-respond")]
    public async Task<IActionResult> ProxyRespond(Guid id, [FromBody] ProxyRespondRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var fac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == userId && f.IsActive, ct);
        var leave = await db.StaffLeaveRequests.FirstOrDefaultAsync(l => l.Id == id && l.DepartmentId == deptId && l.IsActive, ct);
        if (leave is null) return NotFound();

        if (!User.IsInRole("hod") && (fac is null || leave.ProxyFacultyId != fac.Id))
            return Forbid();

        leave.ProxyStatus = req.Accept ? ProxyResponseStatus.Accepted : ProxyResponseStatus.Declined;
        leave.ProxyNote = req.Note?.Trim();
        await db.SaveChangesAsync(ct);

        return Ok(new { leave.Id, proxyStatus = leave.ProxyStatus.ToString() });
    }

    [Authorize(Roles = "hod")]
    [HttpPatch("{id:guid}/hod-review")]
    public async Task<IActionResult> HodReview(Guid id, [FromBody] HodReviewRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var leave = await db.StaffLeaveRequests.FirstOrDefaultAsync(l => l.Id == id && l.DepartmentId == deptId && l.IsActive, ct);
        if (leave is null) return NotFound();

        leave.HodStatus = req.Approve ? ApprovalStatus.Approved : ApprovalStatus.Rejected;
        leave.HodRemarks = req.HodRemarks?.Trim();
        leave.ReviewedByUserId = userId;
        leave.ReviewedAt = DateTimeOffset.UtcNow;

        // If approved with an accepted proxy & target slot, automatically assign substitute_faculty_id
        if (req.Approve && leave.ProxyStatus == ProxyResponseStatus.Accepted && leave.ProxyFacultyId.HasValue && leave.TargetSlotId.HasValue)
        {
            var slot = await db.TimetableSlots.FirstOrDefaultAsync(s => s.Id == leave.TargetSlotId.Value && s.DepartmentId == deptId, ct);
            if (slot is not null)
            {
                slot.SubstituteFacultyId = leave.ProxyFacultyId;
                slot.Status = TimetableSlotStatus.Rescheduled;
                slot.RescheduleNote = "Proxy assigned via approved leave request.";
            }
        }

        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, userId, "hod", req.Approve ? "STAFF_LEAVE_APPROVED" : "STAFF_LEAVE_REJECTED",
            "staff_leave_request", leave.Id, reason: leave.HodRemarks, ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { leave.Id, hodStatus = leave.HodStatus.ToString() });
    }
}
