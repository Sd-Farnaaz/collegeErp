using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Infrastructure.Data;

/// <summary>
/// Idempotent seed utility invoked explicitly via `--seed` or env vars (`Seed:HodEmail`, `Seed:HodPassword`).
/// Seeds default Department (CS_APP), 2026-27 Odd Session, starter BCA/BCS Cohorts, and 1 HOD login.
/// </summary>
public static class DevDataSeeder
{
    public static async Task SeedAsync(MacaDbContext db, IPasswordHasher hasher, string hodEmail, string hodPassword, string hodLoginId = "hod001")
    {
        var dept = await db.Departments.FirstOrDefaultAsync(d => d.Code == "CS_APP");
        if (dept is null)
        {
            dept = new Department
            {
                Code = "CS_APP",
                Name = "Department of Computer Science & Applications (BCA & BCS)"
            };
            db.Departments.Add(dept);
            await db.SaveChangesAsync();
        }

        var session = await db.AcademicSessions.FirstOrDefaultAsync(
            s => s.DepartmentId == dept.Id && s.SessionLabel == "2026-27" && s.Term == AcademicTerm.Odd);
        if (session is null)
        {
            session = new AcademicSession
            {
                DepartmentId = dept.Id,
                SessionLabel = "2026-27",
                Term = AcademicTerm.Odd,
                StartDate = new DateOnly(2026, 7, 1),
                EndDate = new DateOnly(2026, 12, 31),
                IsActive = true
            };
            db.AcademicSessions.Add(session);
        }

        var starterCohorts = new[]
        {
            (ProgrammeCode.BCA, StudyYear.FY, (short)1, 'A'),
            (ProgrammeCode.BCA, StudyYear.SY, (short)3, 'A'),
            (ProgrammeCode.BCA, StudyYear.TY, (short)5, 'A'),
            (ProgrammeCode.BCS, StudyYear.TY, (short)5, 'A')
        };

        foreach (var (prog, yr, sem, div) in starterCohorts)
        {
            var exists = await db.Cohorts.AnyAsync(c =>
                c.DepartmentId == dept.Id && c.ProgrammeCode == prog && c.Year == yr && c.Semester == sem && c.Division == div);
            if (!exists)
            {
                db.Cohorts.Add(new Cohort
                {
                    DepartmentId = dept.Id,
                    ProgrammeCode = prog,
                    Year = yr,
                    Semester = sem,
                    Division = div,
                    Batches = ["P1", "P2", "P3"],
                    IntakeCap = 60
                });
            }
        }

        var normEmail = hodEmail.Trim().ToLowerInvariant();
        var normLogin = hodLoginId.Trim().ToLowerInvariant();
        if (!await db.Users.AnyAsync(u => u.Email == normEmail || u.LoginId == normLogin))
        {
            db.Users.Add(new User
            {
                DepartmentId = dept.Id,
                Role = UserRole.Hod,
                LoginId = normLogin,
                Email = normEmail,
                FullName = "Dr. Head of Department",
                PasswordHash = hasher.Hash(hodPassword),
                MustResetPw = false,
                PermissionFlags = ["is_hod"]
            });
        }

        await db.SaveChangesAsync();
    }
}
