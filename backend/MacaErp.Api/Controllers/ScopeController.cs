using MacaErp.Core.DTOs;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// Institutional scope endpoints (departments &amp; academic sessions).
/// Scoped strictly by the verified JWT `department_id` claim (Zero-IDOR).
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/scope")]
public class ScopeController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();

    private Guid? GetJwtDepartmentId()
    {
        var val = User.FindFirst("department_id")?.Value;
        return Guid.TryParse(val, out var id) ? id : null;
    }

    [HttpGet("department")]
    public async Task<IActionResult> GetCurrentDepartment(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null)
            return Problem(statusCode: 503, title: "Database not configured");

        var deptId = GetJwtDepartmentId();
        if (deptId is null) return Forbid();

        var dept = await db.Departments.AsNoTracking()
            .Where(x => x.Id == deptId && x.IsActive)
            .Select(x => new DepartmentDto(x.Id, x.Code, x.Name))
            .FirstOrDefaultAsync(ct);

        return dept is null ? NotFound() : Ok(dept);
    }

    [HttpGet("sessions")]
    public async Task<IActionResult> GetSessions(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null)
            return Problem(statusCode: 503, title: "Database not configured");

        var deptId = GetJwtDepartmentId();
        if (deptId is null) return Forbid();

        var sessions = await db.AcademicSessions.AsNoTracking()
            .Where(x => x.DepartmentId == deptId)
            .OrderByDescending(x => x.StartDate)
            .Select(x => new AcademicSessionDto(x.Id, x.SessionLabel, x.Term.ToString(), x.StartDate, x.EndDate, x.IsActive))
            .ToListAsync(ct);

        return Ok(sessions);
    }
}
