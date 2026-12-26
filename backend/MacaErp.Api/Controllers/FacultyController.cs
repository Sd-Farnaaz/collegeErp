using MacaErp.Core.DTOs;
using MacaErp.Core.Engines;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using MacaErp.Infrastructure.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// HD-04 — Faculty Directory, HOD-only Login Provisioning &amp; Weekly Load Caps.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/faculty")]
public class FacultyController(IServiceProvider sp, IPasswordHasher hasher, IConfiguration config) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] Guid? sessionId, [FromQuery] string? search, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();
        var isHod = User.IsInRole("hod");

        var q = db.Faculty.AsNoTracking().Include(x => x.User).Where(x => x.DepartmentId == deptId);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            q = q.Where(x => x.FullName.ToLower().Contains(term) || x.EmployeeId.ToLower().Contains(term));
        }

        var facultyList = await q.OrderBy(x => x.FullName).ToListAsync(ct);

        // Compute live weekly load if sessionId supplied (otherwise active session or 0)
        var targetSessionId = sessionId ?? await db.AcademicSessions.AsNoTracking()
            .Where(s => s.DepartmentId == deptId && s.IsActive)
            .OrderByDescending(s => s.StartDate)
            .Select(s => (Guid?)s.Id)
            .FirstOrDefaultAsync(ct);

        var loadMap = new Dictionary<Guid, int>();
        if (targetSessionId.HasValue)
        {
            var allocs = await db.SubjectAllocations.AsNoTracking()
                .Where(a => a.DepartmentId == deptId && a.SessionId == targetSessionId && a.IsActive)
                .Select(a => new { a.TheoryFacultyId, a.LabFacultyId, a.WeeklyHrs })
                .ToListAsync(ct);

            foreach (var a in allocs)
            {
                if (a.TheoryFacultyId.HasValue)
                    loadMap[a.TheoryFacultyId.Value] = loadMap.GetValueOrDefault(a.TheoryFacultyId.Value) + a.WeeklyHrs;
                if (a.LabFacultyId.HasValue && a.LabFacultyId != a.TheoryFacultyId)
                    loadMap[a.LabFacultyId.Value] = loadMap.GetValueOrDefault(a.LabFacultyId.Value) + a.WeeklyHrs;
            }
        }

        var result = facultyList.Select(f =>
        {
            var currentLoad = loadMap.GetValueOrDefault(f.Id);
            return new FacultyDto(
                f.Id, f.UserId, f.EmployeeId, f.FullName, f.User.Email, f.Designation, f.OfficeRoom,
                f.Qualification, f.Specialization, f.JoiningDate, f.MaxWeeklyLoad, currentLoad,
                WorkloadEvaluator.GetLoadStatus(currentLoad, f.MaxWeeklyLoad),
                f.PermissionFlags,
                isHod ? f.Phone : "Restricted",
                f.Status.ToString(), f.IsActive);
        });

        return Ok(result);
    }

    [Authorize(Roles = "hod")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateFacultyRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var empId = req.EmployeeId.Trim().ToLowerInvariant();
        var email = req.Email.Trim().ToLowerInvariant();

        if (await db.Users.AnyAsync(u => u.LoginId == empId || u.Email == email, ct) ||
            await db.Faculty.AnyAsync(f => f.EmployeeId == req.EmployeeId.Trim().ToUpperInvariant(), ct))
        {
            return Conflict(new { title = "Duplicate Employee ID or Email." });
        }

        var tempPassword = TempPasswordGenerator.Generate();
        var flags = req.PermissionFlags?.Select(p => p.Trim().ToLowerInvariant()).Distinct().ToArray() ?? [];

        var user = new User
        {
            DepartmentId = deptId.Value,
            Role = UserRole.Staff,
            LoginId = empId,
            Email = email,
            FullName = req.FullName.Trim(),
            PasswordHash = hasher.Hash(tempPassword),
            MustResetPw = config.GetValue("Auth:RequireFirstLoginReset", false),
            PermissionFlags = flags,
            CreatedBy = User.GetUserId()
        };
        db.Users.Add(user);

        var faculty = new Faculty
        {
            User = user,
            DepartmentId = deptId.Value,
            EmployeeId = req.EmployeeId.Trim().ToUpperInvariant(),
            FullName = req.FullName.Trim(),
            Designation = req.Designation.Trim(),
            OfficeRoom = req.OfficeRoom?.Trim(),
            Qualification = req.Qualification.Trim(),
            Specialization = req.Specialization.Trim(),
            JoiningDate = req.JoiningDate,
            MaxWeeklyLoad = req.MaxWeeklyLoad > 0 ? req.MaxWeeklyLoad : (short)16,
            PermissionFlags = flags,
            Phone = req.Phone.Trim(),
            CreatedBy = User.GetUserId()
        };
        db.Faculty.Add(faculty);
        // Single SaveChangesAsync is atomic and compatible with NpgsqlRetryingExecutionStrategy
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "FACULTY_CREATED", "faculty", faculty.Id,
            after: new { faculty.EmployeeId, faculty.FullName, user.Email, faculty.PermissionFlags },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        var dto = new FacultyDto(
            faculty.Id, user.Id, faculty.EmployeeId, faculty.FullName, user.Email, faculty.Designation,
            faculty.OfficeRoom, faculty.Qualification, faculty.Specialization, faculty.JoiningDate,
            faculty.MaxWeeklyLoad, 0, "ok", faculty.PermissionFlags, faculty.Phone, faculty.Status.ToString(), faculty.IsActive);

        return CreatedAtAction(nameof(List), new { id = faculty.Id }, new CreatedAccountResponse<FacultyDto>(dto, tempPassword, true));
    }

    [Authorize(Roles = "hod")]
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateFacultyRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var faculty = await db.Faculty.Include(f => f.User).FirstOrDefaultAsync(f => f.Id == id && f.DepartmentId == deptId, ct);
        if (faculty is null) return NotFound();

        var flags = req.PermissionFlags?.Select(p => p.Trim().ToLowerInvariant()).Distinct().ToArray() ?? [];
        var before = new { faculty.Designation, faculty.MaxWeeklyLoad, faculty.PermissionFlags, Status = faculty.Status.ToString() };

        faculty.Designation = req.Designation.Trim();
        faculty.OfficeRoom = req.OfficeRoom?.Trim();
        faculty.Qualification = req.Qualification.Trim();
        faculty.Specialization = req.Specialization.Trim();
        faculty.MaxWeeklyLoad = req.MaxWeeklyLoad > 0 ? req.MaxWeeklyLoad : faculty.MaxWeeklyLoad;
        faculty.PermissionFlags = flags;
        faculty.User.PermissionFlags = flags;
        faculty.Phone = req.Phone.Trim();
        faculty.Status = req.Status;

        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "FACULTY_UPDATED", "faculty", faculty.Id,
            before: before,
            after: new { faculty.Designation, faculty.MaxWeeklyLoad, faculty.PermissionFlags, Status = faculty.Status.ToString() },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        var currentLoad = await db.SubjectAllocations.AsNoTracking()
            .Where(a => a.DepartmentId == deptId && a.IsActive && (a.TheoryFacultyId == faculty.Id || a.LabFacultyId == faculty.Id))
            .SumAsync(a => (int)a.WeeklyHrs, ct);

        var updatedDto = new FacultyDto(
            faculty.Id, faculty.UserId, faculty.EmployeeId, faculty.FullName, faculty.User.Email,
            faculty.Designation, faculty.OfficeRoom, faculty.Qualification, faculty.Specialization,
            faculty.JoiningDate, faculty.MaxWeeklyLoad, currentLoad,
            WorkloadEvaluator.GetLoadStatus(currentLoad, faculty.MaxWeeklyLoad),
            faculty.PermissionFlags, faculty.Phone, faculty.Status.ToString(), faculty.IsActive);

        return Ok(updatedDto);
    }

    [Authorize(Roles = "hod")]
    [HttpPatch("{id:guid}/deactivate")]
    public async Task<IActionResult> Deactivate(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var faculty = await db.Faculty.Include(f => f.User).FirstOrDefaultAsync(f => f.Id == id && f.DepartmentId == deptId, ct);
        if (faculty is null) return NotFound();

        // Blueprint rule: cannot deactivate until active subject allocations are reassigned
        var hasActiveAllocations = await db.SubjectAllocations.AnyAsync(
            a => a.IsActive && (a.TheoryFacultyId == id || a.LabFacultyId == id), ct);
        if (hasActiveAllocations)
            return Conflict(new { title = "Active allocations exist", detail = "Reallocate active subjects before deactivating this faculty member." });

        faculty.IsActive = false;
        faculty.Status = FacultyStatus.Relieved;
        faculty.User.IsActive = false;
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "FACULTY_DEACTIVATED", "faculty", faculty.Id,
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { message = "Faculty deactivated.", faculty.Id });
    }
}
