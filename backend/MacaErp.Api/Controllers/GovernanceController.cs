using System.Text;
using MacaErp.Core.DTOs;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// HD-11 — Read-Only Immutable Audit Log Viewer &amp; NAAC Dossier Export (JSON / CSV).
/// </summary>
[ApiController]
[Authorize(Roles = "hod")]
[Route("api/v1")]
public class GovernanceController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet("audit-logs")]
    public async Task<IActionResult> ListAuditLogs(
        [FromQuery] string? action,
        [FromQuery] string? entityType,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken ct = default)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 200);

        var q = db.AuditLogs.AsNoTracking().Where(a => a.DepartmentId == deptId);
        if (!string.IsNullOrWhiteSpace(action)) q = q.Where(a => a.Action.ToLower().Contains(action.Trim().ToLowerInvariant()));
        if (!string.IsNullOrWhiteSpace(entityType)) q = q.Where(a => a.EntityType.ToLower() == entityType.Trim().ToLowerInvariant());
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            q = q.Where(a => a.Action.ToLower().Contains(term) || (a.Reason != null && a.Reason.ToLower().Contains(term)));
        }

        var total = await q.CountAsync(ct);
        var items = await q.OrderByDescending(a => a.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(a => new AuditLogDto(
                a.Id, a.ActorUserId, a.ActorRole, a.Action, a.EntityType,
                a.EntityId, a.Reason, a.BeforeJson, a.AfterJson, a.IpAddress, a.CreatedAt))
            .ToListAsync(ct);

        return Ok(new { page, pageSize, total, items });
    }

    [HttpGet("naac/export")]
    public async Task<IActionResult> ExportNaac([FromQuery] string format = "json", CancellationToken ct = default)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var dept = await db.Departments.AsNoTracking().FirstOrDefaultAsync(d => d.Id == deptId, ct);
        var metrics = new (string Metric, int Count)[]
        {
            ("Active Faculty", await db.Faculty.CountAsync(f => f.DepartmentId == deptId && f.IsActive, ct)),
            ("Active Students", await db.Students.CountAsync(s => s.DepartmentId == deptId && s.IsActive, ct)),
            ("Academic Sessions", await db.AcademicSessions.CountAsync(s => s.DepartmentId == deptId, ct)),
            ("NEP Subjects", await db.Subjects.CountAsync(s => s.DepartmentId == deptId && s.IsActive, ct)),
            ("Timetable Slots", await db.TimetableSlots.CountAsync(s => s.DepartmentId == deptId && s.IsActive, ct)),
            ("Attendance Sessions Conducted", await db.AttendanceSessions.CountAsync(s => s.DepartmentId == deptId && s.IsActive, ct)),
            ("Syllabus Units Tracked", await db.SyllabusUnits.CountAsync(s => s.DepartmentId == deptId && s.IsActive, ct)),
            ("Study Materials Published", await db.StudyMaterials.CountAsync(s => s.DepartmentId == deptId && s.IsActive && s.IsPublished, ct)),
            ("Assignments Published", await db.Assignments.CountAsync(s => s.DepartmentId == deptId && s.IsActive, ct)),
            ("LLE Assessments", await db.LleAssessments.CountAsync(s => s.DepartmentId == deptId && s.IsActive, ct)),
            ("FYP Groups", await db.FypGroups.CountAsync(s => s.DepartmentId == deptId && s.IsActive, ct)),
            ("OJT Records", await db.OjtRecords.CountAsync(s => s.DepartmentId == deptId && s.IsActive, ct)),
            ("Notices Issued", await db.Notices.CountAsync(s => s.DepartmentId == deptId && s.IsActive, ct)),
            ("Immutable Audit Events", await db.AuditLogs.CountAsync(s => s.DepartmentId == deptId, ct))
        };

        if (string.Equals(format, "csv", StringComparison.OrdinalIgnoreCase))
        {
            var sb = new StringBuilder();
            sb.AppendLine("Metric,Value");
            foreach (var (m, c) in metrics) sb.AppendLine($"\"{m}\",{c}");
            return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", $"MACA_NAAC_Dossier_{DateTime.UtcNow:yyyyMMdd}.csv");
        }

        return Ok(new
        {
            department = dept?.Name ?? "BCA & BCS",
            generatedAtUtc = DateTimeOffset.UtcNow,
            dossier = metrics.ToDictionary(x => x.Metric, x => x.Count)
        });
    }
}
