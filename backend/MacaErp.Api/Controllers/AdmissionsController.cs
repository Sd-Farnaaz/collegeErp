using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// HD-12 — Auto Admission Poster Generator.
/// Public read endpoint serves the Landing Page `#admissions` section without login; HOD manages CRUD.
/// </summary>
[ApiController]
[Route("api/v1/admissions/posters")]
public class AdmissionsController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [AllowAnonymous]
    [HttpGet("public")]
    public async Task<IActionResult> ListPublic(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return Ok(Array.Empty<AdmissionPosterDto>());

        var items = await db.AdmissionPosters.AsNoTracking()
            .Where(p => p.IsActive && p.IsPublished)
            .OrderByDescending(p => p.UpdatedAt)
            .Select(p => ToDto(p))
            .ToListAsync(ct);

        return Ok(items);
    }

    [Authorize(Roles = "hod")]
    [HttpGet]
    public async Task<IActionResult> ListAll(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var items = await db.AdmissionPosters.AsNoTracking()
            .Where(p => p.DepartmentId == deptId && p.IsActive)
            .OrderByDescending(p => p.UpdatedAt)
            .Select(p => ToDto(p))
            .ToListAsync(ct);

        return Ok(items);
    }

    [Authorize(Roles = "hod")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] UpsertAdmissionPosterRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var entity = new AdmissionPoster
        {
            DepartmentId = deptId.Value,
            Title = req.Title.Trim(),
            Subtitle = req.Subtitle.Trim(),
            ProgrammeHighlight = req.ProgrammeHighlight.Trim(),
            EligibilityText = req.EligibilityText.Trim(),
            LastDate = req.LastDate,
            ContactPhone = req.ContactPhone.Trim(),
            ContactEmail = req.ContactEmail.Trim(),
            ThemeVariant = req.ThemeVariant.Trim(),
            BannerImageUrl = req.BannerImageUrl?.Trim(),
            IsPublished = req.IsPublished,
            CreatedBy = User.GetUserId()
        };

        db.AdmissionPosters.Add(entity);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(ListAll), new { id = entity.Id }, ToDto(entity));
    }

    [Authorize(Roles = "hod")]
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpsertAdmissionPosterRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var entity = await db.AdmissionPosters.FirstOrDefaultAsync(p => p.Id == id && p.DepartmentId == deptId && p.IsActive, ct);
        if (entity is null) return NotFound();

        entity.Title = req.Title.Trim();
        entity.Subtitle = req.Subtitle.Trim();
        entity.ProgrammeHighlight = req.ProgrammeHighlight.Trim();
        entity.EligibilityText = req.EligibilityText.Trim();
        entity.LastDate = req.LastDate;
        entity.ContactPhone = req.ContactPhone.Trim();
        entity.ContactEmail = req.ContactEmail.Trim();
        entity.ThemeVariant = req.ThemeVariant.Trim();
        entity.BannerImageUrl = req.BannerImageUrl?.Trim();
        entity.IsPublished = req.IsPublished;

        await db.SaveChangesAsync(ct);
        return Ok(ToDto(entity));
    }

    [Authorize(Roles = "hod")]
    [HttpPatch("{id:guid}")]
    public async Task<IActionResult> Patch(Guid id, [FromBody] PatchAdmissionPosterRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var entity = await db.AdmissionPosters.FirstOrDefaultAsync(p => p.Id == id && p.DepartmentId == deptId && p.IsActive, ct);
        if (entity is null) return NotFound();

        if (req.Title is not null) entity.Title = req.Title.Trim();
        if (req.Subtitle is not null) entity.Subtitle = req.Subtitle.Trim();
        if (req.ProgrammeHighlight is not null) entity.ProgrammeHighlight = req.ProgrammeHighlight.Trim();
        if (req.EligibilityText is not null) entity.EligibilityText = req.EligibilityText.Trim();
        if (req.LastDate.HasValue) entity.LastDate = req.LastDate;
        if (req.ContactPhone is not null) entity.ContactPhone = req.ContactPhone.Trim();
        if (req.ContactEmail is not null) entity.ContactEmail = req.ContactEmail.Trim();
        if (req.ThemeVariant is not null) entity.ThemeVariant = req.ThemeVariant.Trim();
        if (req.BannerImageUrl is not null) entity.BannerImageUrl = req.BannerImageUrl.Trim();
        if (req.IsPublished.HasValue) entity.IsPublished = req.IsPublished.Value;

        await db.SaveChangesAsync(ct);
        return Ok(ToDto(entity));
    }

    [Authorize(Roles = "hod")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var entity = await db.AdmissionPosters.FirstOrDefaultAsync(p => p.Id == id && p.DepartmentId == deptId, ct);
        if (entity is null) return NotFound();

        entity.IsActive = false;
        await db.SaveChangesAsync(ct);
        return Ok(new { message = "Admission poster deleted.", entity.Id });
    }

    private static AdmissionPosterDto ToDto(AdmissionPoster p) => new(
        p.Id, p.Title, p.Subtitle, p.ProgrammeHighlight, p.EligibilityText,
        p.LastDate, p.ContactPhone, p.ContactEmail, p.ThemeVariant,
        p.BannerImageUrl, p.IsPublished, p.UpdatedAt);
}
