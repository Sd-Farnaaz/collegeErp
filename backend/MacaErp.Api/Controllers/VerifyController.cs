using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// Public QR Slip Verification (`/verify/:refId`) — Zero PII Leak.
/// </summary>
[ApiController]
[AllowAnonymous]
[Route("api/v1/verify")]
public class VerifyController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();

    [HttpGet("{refId}")]
    public async Task<IActionResult> VerifySlip(string refId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return Problem(statusCode: 503, title: "Database not configured");

        var clean = refId.Trim().ToUpperInvariant();
        var app = await db.StudentApplications.AsNoTracking()
            .Include(a => a.Student).ThenInclude(s => s.Cohort)
            .FirstOrDefaultAsync(a => a.RefId == clean && a.IsActive, ct);

        if (app is null)
            return NotFound(new { valid = false, refId = clean, message = "No matching certificate or application slip found." });

        return Ok(new
        {
            valid = app.Status == Core.Entities.ApprovalStatus.Approved,
            refId = app.RefId,
            type = app.Type.ToString(),
            status = app.Status.ToString(),
            holderName = app.Student.FullName,
            programme = $"{app.Student.Cohort.ProgrammeCode} {app.Student.Cohort.Year} (Sem {app.Student.Cohort.Semester})",
            issuedAtUtc = app.ReviewedAt ?? app.CreatedAt
        });
    }
}
