using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// HD-10 — Holiday &amp; Academic Calendar Master.
/// Adding a sudden blocking holiday automatically excludes matching timetable slots from attendance denominators.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/holidays")]
public class HolidaysController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] int? year, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var q = db.HolidaysCalendar.AsNoTracking().Where(h => h.DepartmentId == deptId && h.IsActive);
        if (year.HasValue) q = q.Where(h => h.HolidayDate.Year == year.Value);

        var rows = await q.OrderBy(h => h.HolidayDate)
            .Select(h => new HolidayDto(h.Id, h.HolidayDate, h.Label, h.EventType.ToString(), h.BlocksLectures, 0))
            .ToListAsync(ct);

        return Ok(rows);
    }

    [Authorize(Roles = "hod")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateHolidayRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var exists = await db.HolidaysCalendar.AnyAsync(
            h => h.DepartmentId == deptId && h.HolidayDate == req.HolidayDate && h.IsActive, ct);
        if (exists) return Conflict(new { title = $"Holiday already recorded on {req.HolidayDate:yyyy-MM-dd}." });

        var entity = new HolidayCalendarEntry
        {
            DepartmentId = deptId.Value,
            HolidayDate = req.HolidayDate,
            Label = req.Label.Trim(),
            EventType = req.EventType,
            BlocksLectures = req.BlocksLectures,
            CreatedBy = User.GetUserId()
        };

        db.HolidaysCalendar.Add(entity);
        await db.SaveChangesAsync(ct);

        // Compute how many active slots fall on this weekday (ISO Mon=1..Sat=6)
        var dow = req.HolidayDate.DayOfWeek == DayOfWeek.Sunday ? (short)7 : (short)req.HolidayDate.DayOfWeek;
        var affected = req.BlocksLectures && dow <= 6
            ? await db.TimetableSlots.CountAsync(s =>
                s.DepartmentId == deptId && s.IsActive && s.Status != TimetableSlotStatus.Cancelled &&
                s.DayOfWeek == dow && s.EffectiveFrom <= req.HolidayDate && req.HolidayDate <= s.EffectiveTo, ct)
            : 0;

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "HOLIDAY_CREATED", "holiday", entity.Id,
            after: new { entity.HolidayDate, entity.Label, entity.BlocksLectures, AffectedSlots = affected },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return CreatedAtAction(nameof(List), new { id = entity.Id },
            new HolidayDto(entity.Id, entity.HolidayDate, entity.Label, entity.EventType.ToString(), entity.BlocksLectures, affected));
    }

    [Authorize(Roles = "hod")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var entity = await db.HolidaysCalendar.FirstOrDefaultAsync(h => h.Id == id && h.DepartmentId == deptId, ct);
        if (entity is null) return NotFound();

        entity.IsActive = false;
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "HOLIDAY_REMOVED", "holiday", entity.Id,
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { message = "Holiday removed.", entity.Id });
    }
}
