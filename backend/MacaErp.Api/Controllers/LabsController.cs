using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// ST-12 — Computer Lab Seat Matrix &amp; Fault Reporting Lifecycle.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/labs/pcs")]
public class LabsController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? labCode, [FromQuery] LabPcStatus? status, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.LabPcs.AsNoTracking().Where(p => p.DepartmentId == deptId && p.IsActive);
        if (!string.IsNullOrWhiteSpace(labCode)) q = q.Where(p => p.LabCode == labCode.Trim().ToUpperInvariant());
        if (status.HasValue) q = q.Where(p => p.Status == status.Value);

        var items = await q.OrderBy(p => p.LabCode).ThenBy(p => p.SeatNo)
            .Select(p => new LabPcDto(p.Id, p.LabCode, p.SeatNo, p.Label, p.Status.ToString(), p.FaultSummary, p.ReportedAt, p.ResolvedAt, p.ResolutionNote))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpPost("{id:guid}/report")]
    public async Task<IActionResult> ReportFault(Guid id, [FromBody] ReportLabFaultRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (string.IsNullOrWhiteSpace(req.FaultSummary))
            return BadRequest(new { title = "FaultSummary is required." });

        var pc = await db.LabPcs.FirstOrDefaultAsync(p => p.Id == id && p.DepartmentId == deptId && p.IsActive, ct);
        if (pc is null) return NotFound();

        pc.Status = LabPcStatus.Faulty;
        pc.FaultSummary = req.FaultSummary.Trim();
        pc.ReportedByUserId = userId;
        pc.ReportedAt = DateTimeOffset.UtcNow;
        pc.ResolvedAt = null;
        pc.ResolutionNote = null;

        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, userId, User.GetRole(), "LAB_FAULT_REPORTED", "lab_pc", pc.Id,
            reason: pc.FaultSummary, ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new LabPcDto(pc.Id, pc.LabCode, pc.SeatNo, pc.Label, pc.Status.ToString(), pc.FaultSummary, pc.ReportedAt, pc.ResolvedAt, pc.ResolutionNote));
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPatch("{id:guid}/resolve")]
    public async Task<IActionResult> ResolveFault(Guid id, [FromBody] ResolveLabFaultRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (!User.IsInRole("hod") && !User.HasPermissionFlag("is_lab_incharge"))
            return Forbid();

        var pc = await db.LabPcs.FirstOrDefaultAsync(p => p.Id == id && p.DepartmentId == deptId && p.IsActive, ct);
        if (pc is null) return NotFound();

        pc.Status = req.NewStatus;
        pc.ResolvedByUserId = userId;
        pc.ResolvedAt = DateTimeOffset.UtcNow;
        pc.ResolutionNote = req.ResolutionNote?.Trim();
        if (req.NewStatus == LabPcStatus.Working) pc.FaultSummary = null;

        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, userId, User.GetRole(), "LAB_FAULT_RESOLVED", "lab_pc", pc.Id,
            reason: pc.ResolutionNote, ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new LabPcDto(pc.Id, pc.LabCode, pc.SeatNo, pc.Label, pc.Status.ToString(), pc.FaultSummary, pc.ReportedAt, pc.ResolvedAt, pc.ResolutionNote));
    }
}
