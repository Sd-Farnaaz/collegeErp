using System.Text.RegularExpressions;
using MacaErp.Core.DTOs;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using MacaErp.Infrastructure.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// HD-03 — Student Master, HOD-only Login Provisioning &amp; Bulk CSV Import (Dry-Run + ACID Commit).
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/students")]
public partial class StudentsController(IServiceProvider sp, IPasswordHasher hasher, IConfiguration config) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [GeneratedRegex(@"^[6-9]\d{9}$")]
    private static partial Regex IndianMobileRegex();

    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$")]
    private static partial Regex SimpleEmailRegex();

    [HttpGet]
    public async Task<IActionResult> List(
        [FromQuery] Guid? cohortId,
        [FromQuery] string? batch,
        [FromQuery] string? search,
        CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var canViewSensitive = User.IsInRole("hod") || User.HasPermissionFlag("is_class_coordinator");

        var q = db.Students.AsNoTracking().Include(x => x.User).Where(x => x.DepartmentId == deptId);
        if (cohortId.HasValue) q = q.Where(x => x.CohortId == cohortId.Value);
        if (!string.IsNullOrWhiteSpace(batch)) q = q.Where(x => x.Batch == batch.Trim().ToUpperInvariant());
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            q = q.Where(x => x.FullName.ToLower().Contains(term) || x.CollegePrn.ToLower().Contains(term) || x.RollNo.ToLower().Contains(term));
        }

        var items = await q.OrderBy(x => x.RollNo)
            .Select(s => new StudentDto(
                s.Id, s.UserId, s.CollegePrn, s.UniversityPrn, s.RollNo, s.FullName, s.User.Email,
                s.CohortId, s.Batch, s.AdmissionYear, s.EnrolledOn,
                canViewSensitive ? s.Phone : MaskPhone(s.Phone),
                canViewSensitive ? s.GuardianName : "Restricted",
                canViewSensitive ? s.ParentPhone : "Restricted",
                s.Status.ToString(), s.IsActive))
            .ToListAsync(ct);

        return Ok(items);
    }

    private static string MaskPhone(string phone)
        => phone.Length >= 4 ? $"XXXXXX{phone[^4..]}" : "XXXXXX";

    [Authorize(Roles = "hod,staff")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateStudentRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var prn = req.CollegePrn.Trim().ToUpperInvariant();
        var loginId = prn.ToLowerInvariant();
        var email = req.Email.Trim().ToLowerInvariant();
        var batch = req.Batch.Trim().ToUpperInvariant();

        if (!IndianMobileRegex().IsMatch(req.Phone.Trim()))
            return BadRequest(new { title = "Invalid phone", detail = "Phone must be a valid 10-digit Indian mobile number." });

        var cohort = await db.Cohorts.FirstOrDefaultAsync(c => c.Id == req.CohortId && c.DepartmentId == deptId, ct);
        if (cohort is null) return BadRequest(new { title = "Cohort not found." });
        if (!cohort.Batches.Contains(batch))
            return BadRequest(new { title = "Invalid batch", detail = $"Allowed batches: {string.Join(", ", cohort.Batches)}" });

        var sessionExists = await db.AcademicSessions.AnyAsync(s => s.Id == req.SessionId && s.DepartmentId == deptId, ct);
        if (!sessionExists) return BadRequest(new { title = "Academic session not found." });

        if (await db.Users.AnyAsync(u => u.LoginId == loginId || u.Email == email, ct) ||
            await db.Students.AnyAsync(s => s.CollegePrn == prn, ct))
        {
            return Conflict(new { title = "Duplicate PRN or Email." });
        }

        var tempPassword = TempPasswordGenerator.Generate();

        var user = new User
        {
            DepartmentId = deptId.Value,
            Role = UserRole.Student,
            LoginId = loginId,
            Email = email,
            FullName = req.FullName.Trim(),
            PasswordHash = hasher.Hash(tempPassword),
            MustResetPw = config.GetValue("Auth:RequireFirstLoginReset", false),
            CreatedBy = User.GetUserId()
        };
        db.Users.Add(user);

        var student = new Student
        {
            User = user,
            DepartmentId = deptId.Value,
            CollegePrn = prn,
            UniversityPrn = string.IsNullOrWhiteSpace(req.UniversityPrn) ? null : req.UniversityPrn.Trim().ToUpperInvariant(),
            RollNo = req.RollNo.Trim().ToUpperInvariant(),
            FullName = req.FullName.Trim(),
            Dob = req.Dob,
            Gender = req.Gender,
            BloodGroup = req.BloodGroup?.Trim().ToUpperInvariant(),
            CohortId = cohort.Id,
            Batch = batch,
            AdmissionYear = req.AdmissionYear.Trim(),
            EnrolledOn = req.EnrolledOn ?? DateOnly.FromDateTime(DateTime.UtcNow),
            Phone = req.Phone.Trim(),
            Address = req.Address?.Trim(),
            City = req.City?.Trim(),
            GuardianName = req.GuardianName.Trim(),
            GuardianRelation = req.GuardianRelation.Trim(),
            ParentPhone = req.ParentPhone.Trim(),
            FundingType = req.FundingType?.Trim(),
            CreatedBy = User.GetUserId()
        };
        db.Students.Add(student);

        db.StudentEnrolments.Add(new StudentEnrolment
        {
            Student = student,
            SessionId = req.SessionId,
            CohortId = cohort.Id,
            Batch = batch,
            RollNo = student.RollNo,
            CreatedBy = User.GetUserId()
        });

        // Single SaveChangesAsync is atomic and compatible with NpgsqlRetryingExecutionStrategy
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "STUDENT_CREATED", "student", student.Id,
            after: new { student.CollegePrn, student.FullName, user.Email, student.CohortId, student.Batch },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        var dto = new StudentDto(
            student.Id, user.Id, student.CollegePrn, student.UniversityPrn, student.RollNo, student.FullName,
            user.Email, student.CohortId, student.Batch, student.AdmissionYear, student.EnrolledOn,
            student.Phone, student.GuardianName, student.ParentPhone, student.Status.ToString(), student.IsActive);

        return CreatedAtAction(nameof(List), new { id = student.Id }, new CreatedAccountResponse<StudentDto>(dto, tempPassword, true));
    }

    /// <summary>
    /// Transactional Bulk CSV Import (HD-03).
    /// Expected header: prn,roll_no,full_name,email,phone,parent_phone,guardian_name,programme,year,semester,division,batch,admission_year,gender,dob
    /// Pass `dryRun=true` (default) to preview validation errors without inserting anything.
    /// </summary>
    [Authorize(Roles = "hod")]
    [HttpPost("import")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> ImportCsv(
        IFormFile file,
        [FromQuery] Guid sessionId,
        [FromQuery] bool dryRun = true,
        CancellationToken ct = default)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        if (file is null || file.Length == 0)
            return BadRequest(new { title = "CSV file is required." });

        var sessionExists = await db.AcademicSessions.AnyAsync(s => s.Id == sessionId && s.DepartmentId == deptId, ct);
        if (!sessionExists) return BadRequest(new { title = "Academic session not found." });

        var cohorts = await db.Cohorts.AsNoTracking()
            .Where(c => c.DepartmentId == deptId && c.IsActive)
            .ToListAsync(ct);

        var existingPrns = (await db.Students.AsNoTracking().Select(s => s.CollegePrn).ToListAsync(ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var existingEmails = (await db.Users.AsNoTracking().Select(u => u.Email).ToListAsync(ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var seenPrns = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var seenEmails = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var errors = new List<CsvImportRowError>();
        var parsedRows = new List<(string Prn, string Roll, string Name, string Email, string Phone, string ParentPhone, string Guardian, Cohort Cohort, string Batch, string AdmYr, Gender Gender, DateOnly Dob)>();

        using var reader = new StreamReader(file.OpenReadStream());
        var header = await reader.ReadLineAsync(ct);
        if (string.IsNullOrWhiteSpace(header))
            return BadRequest(new { title = "CSV file is empty." });

        var rowNum = 1;
        while (!reader.EndOfStream)
        {
            var line = await reader.ReadLineAsync(ct);
            if (string.IsNullOrWhiteSpace(line)) continue;
            rowNum++;

            var cols = line.Split(',').Select(c => c.Trim()).ToArray();
            if (cols.Length < 13)
            {
                errors.Add(new(rowNum, cols.ElementAtOrDefault(0) ?? "?", "row", "Expected at least 13 comma-separated columns."));
                continue;
            }

            var prn = cols[0].ToUpperInvariant();
            var roll = cols[1].ToUpperInvariant();
            var name = cols[2];
            var email = cols[3].ToLowerInvariant();
            var phone = cols[4];
            var parentPhone = cols[5];
            var guardian = cols[6];
            var progStr = cols[7].ToUpperInvariant();
            var yrStr = cols[8].ToUpperInvariant();
            var semStr = cols[9];
            var divStr = cols[10].ToUpperInvariant();
            var batch = cols[11].ToUpperInvariant();
            var admYr = cols[12];
            var genderStr = cols.ElementAtOrDefault(13) ?? "Other";
            var dobStr = cols.ElementAtOrDefault(14) ?? "2005-01-01";

            var rowErrStart = errors.Count;
            if (string.IsNullOrWhiteSpace(prn)) errors.Add(new(rowNum, prn, "prn", "PRN is required."));
            else if (existingPrns.Contains(prn) || !seenPrns.Add(prn)) errors.Add(new(rowNum, prn, "prn", "Duplicate PRN."));

            if (!SimpleEmailRegex().IsMatch(email)) errors.Add(new(rowNum, prn, "email", "Invalid email format."));
            else if (existingEmails.Contains(email) || !seenEmails.Add(email)) errors.Add(new(rowNum, prn, "email", "Duplicate email."));

            if (!IndianMobileRegex().IsMatch(phone)) errors.Add(new(rowNum, prn, "phone", "Must be 10-digit Indian mobile number."));
            if (!IndianMobileRegex().IsMatch(parentPhone)) errors.Add(new(rowNum, prn, "parent_phone", "Must be 10-digit Indian mobile number."));

            Cohort? matchedCohort = null;
            if (Enum.TryParse<ProgrammeCode>(progStr, true, out var prog) &&
                Enum.TryParse<StudyYear>(yrStr, true, out var yr) &&
                short.TryParse(semStr, out var sem) &&
                divStr.Length == 1)
            {
                matchedCohort = cohorts.FirstOrDefault(c =>
                    c.ProgrammeCode == prog && c.Year == yr && c.Semester == sem && c.Division == divStr[0]);
            }

            if (matchedCohort is null)
                errors.Add(new(rowNum, prn, "cohort", $"No active cohort matches {progStr}/{yrStr}/Sem-{semStr}/Div-{divStr}."));
            else if (!matchedCohort.Batches.Contains(batch))
                errors.Add(new(rowNum, prn, "batch", $"Invalid batch '{batch}'. Allowed: {string.Join("/", matchedCohort.Batches)}"));

            var gender = Enum.TryParse<Gender>(genderStr, true, out var g) ? g : Gender.Other;
            var dob = DateOnly.TryParse(dobStr, out var d) ? d : new DateOnly(2005, 1, 1);

            if (errors.Count == rowErrStart && matchedCohort is not null)
                parsedRows.Add((prn, roll, name, email, phone, parentPhone, guardian, matchedCohort, batch, admYr, gender, dob));
        }

        var credentials = new List<CreatedStudentCredential>();
        if (!dryRun && errors.Count == 0 && parsedRows.Count > 0)
        {
            foreach (var r in parsedRows)
            {
                var tempPw = TempPasswordGenerator.Generate();
                var user = new User
                {
                    DepartmentId = deptId.Value,
                    Role = UserRole.Student,
                    LoginId = r.Prn.ToLowerInvariant(),
                    Email = r.Email,
                    FullName = r.Name,
                    PasswordHash = hasher.Hash(tempPw),
                    MustResetPw = true,
                    CreatedBy = User.GetUserId()
                };
                db.Users.Add(user);

                var student = new Student
                {
                    User = user,
                    DepartmentId = deptId.Value,
                    CollegePrn = r.Prn,
                    RollNo = r.Roll,
                    FullName = r.Name,
                    Dob = r.Dob,
                    Gender = r.Gender,
                    CohortId = r.Cohort.Id,
                    Batch = r.Batch,
                    AdmissionYear = r.AdmYr,
                    EnrolledOn = DateOnly.FromDateTime(DateTime.UtcNow),
                    Phone = r.Phone,
                    GuardianName = r.Guardian,
                    ParentPhone = r.ParentPhone,
                    CreatedBy = User.GetUserId()
                };
                db.Students.Add(student);

                db.StudentEnrolments.Add(new StudentEnrolment
                {
                    Student = student,
                    SessionId = sessionId,
                    CohortId = r.Cohort.Id,
                    Batch = r.Batch,
                    RollNo = r.Roll,
                    CreatedBy = User.GetUserId()
                });

                credentials.Add(new(r.Prn, r.Email, tempPw));
            }
            // Single SaveChangesAsync is atomic and compatible with NpgsqlRetryingExecutionStrategy
            await db.SaveChangesAsync(ct);

            await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "STUDENTS_BULK_IMPORT", "student",
                reason: $"Imported {parsedRows.Count} students via CSV", ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);
        }

        return Ok(new CsvImportPreviewResult(dryRun, rowNum - 1, parsedRows.Count, errors.Count, errors, credentials));
    }

    [Authorize(Roles = "hod")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Deactivate(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var student = await db.Students.Include(s => s.User)
            .FirstOrDefaultAsync(s => s.Id == id && s.DepartmentId == deptId, ct);
        if (student is null) return NotFound();

        student.IsActive = false;
        student.User.IsActive = false;
        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, User.GetUserId(), "hod", "STUDENT_DEACTIVATED", "student", student.Id,
            after: new { student.CollegePrn, student.FullName, IsActive = false },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { message = "Student deactivated and login disabled.", student.Id });
    }

    /// <summary>
    /// HD-03 — HOD-only physical-visit student password reset (students have no online self-reset).
    /// </summary>
    [Authorize(Roles = "hod")]
    [HttpPatch("{id:guid}/reset-password")]
    public async Task<IActionResult> ResetStudentPassword(Guid id, [FromBody] ResetStudentPasswordRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var hodUserId = User.GetUserId();
        if (deptId is null || hodUserId is null) return Forbid();

        if (string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length < 8)
            return BadRequest(new { title = "Weak Password", detail = "New password must be at least 8 characters long." });

        var student = await db.Students.Include(s => s.User)
            .FirstOrDefaultAsync(s => s.Id == id && s.DepartmentId == deptId && s.IsActive, ct);
        if (student is null) return NotFound(new { title = "Student not found." });

        student.User.PasswordHash = hasher.Hash(req.NewPassword);
        student.User.MustResetPw = false;
        student.User.FailedAttempts = 0;
        student.User.LockedUntil = null;

        // Revoke active refresh tokens so old sessions must re-authenticate
        var activeTokens = await db.RefreshTokens
            .Where(t => t.UserId == student.UserId && t.RevokedAt == null)
            .ToListAsync(ct);
        foreach (var t in activeTokens) t.RevokedAt = DateTimeOffset.UtcNow;

        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, hodUserId, "hod", "STUDENT_PASSWORD_RESET_BY_HOD", "student", student.Id,
            reason: string.IsNullOrWhiteSpace(req.Reason) ? "In-person verification at HOD office" : req.Reason.Trim(),
            after: new { student.CollegePrn, student.FullName, student.User.Email, RevokedSessions = activeTokens.Count },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { message = $"Password updated for {student.FullName}. Active sessions revoked.", student.Id });
    }

    /// <summary>
    /// HD-03 — ACID Semester Rollover (FY→SY→TY→Alumni; holds Detained; snapshots history).
    /// </summary>
    [Authorize(Roles = "hod")]
    [HttpPost("rollover")]
    public async Task<IActionResult> Rollover([FromBody] RolloverRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (req.EndDate <= req.StartDate)
            return BadRequest(new { title = "EndDate must be after StartDate." });

        var cohorts = await db.Cohorts.Where(c => c.DepartmentId == deptId && c.IsActive).ToListAsync(ct);
        var cohortById = cohorts.ToDictionary(c => c.Id);
        var students = await db.Students.Where(s => s.DepartmentId == deptId && s.IsActive && s.Status != StudentStatus.Alumni).ToListAsync(ct);

        int promoted = 0, graduated = 0, held = 0;
        var buckets = new Dictionary<string, RolloverActionRow>();

        void Bump(string fromLabel, string toLabel, string action)
        {
            var key = $"{fromLabel}->{toLabel}|{action}";
            if (buckets.TryGetValue(key, out var existing))
                buckets[key] = existing with { Count = existing.Count + 1 };
            else
                buckets[key] = new RolloverActionRow(fromLabel, toLabel, 1, action);
        }

        Guid? newSessionId = null;
        if (!req.DryRun)
        {
            var activeSessions = await db.AcademicSessions.Where(s => s.DepartmentId == deptId && s.IsActive).ToListAsync(ct);
            foreach (var s in activeSessions) s.IsActive = false;

            var newSession = new AcademicSession
            {
                DepartmentId = deptId.Value,
                SessionLabel = req.NewSessionLabel.Trim(),
                Term = req.NewTerm,
                StartDate = req.StartDate,
                EndDate = req.EndDate,
                IsActive = true,
                CreatedBy = userId
            };
            db.AcademicSessions.Add(newSession);
            newSessionId = newSession.Id;
        }

        foreach (var stu in students)
        {
            if (!cohortById.TryGetValue(stu.CohortId, out var c)) continue;
            var fromLabel = $"{c.ProgrammeCode} {c.Year} Sem-{c.Semester}";

            if (stu.Status == StudentStatus.Detained)
            {
                held++;
                Bump(fromLabel, fromLabel, "Hold");
                continue;
            }

            if (c.Semester >= 6)
            {
                graduated++;
                Bump(fromLabel, "Alumni", "Graduate");
                if (!req.DryRun) stu.Status = StudentStatus.Alumni;
                continue;
            }

            var nextSem = (short)(c.Semester + 1);
            var nextYear = nextSem <= 2 ? StudyYear.FY : nextSem <= 4 ? StudyYear.SY : StudyYear.TY;
            var target = cohorts.FirstOrDefault(x => x.ProgrammeCode == c.ProgrammeCode && x.Semester == nextSem && x.Division == c.Division)
                         ?? cohorts.FirstOrDefault(x => x.ProgrammeCode == c.ProgrammeCode && x.Semester == nextSem);

            var toLabel = $"{c.ProgrammeCode} {nextYear} Sem-{nextSem}";
            promoted++;
            Bump(fromLabel, toLabel, "Promote");

            if (!req.DryRun && newSessionId.HasValue)
            {
                if (target is null)
                {
                    target = new Cohort
                    {
                        DepartmentId = deptId.Value,
                        ProgrammeCode = c.ProgrammeCode,
                        Year = nextYear,
                        Semester = nextSem,
                        Division = c.Division,
                        Batches = c.Batches,
                        IntakeCap = c.IntakeCap,
                        CreatedBy = userId
                    };
                    db.Cohorts.Add(target);
                    cohorts.Add(target);
                }

                db.StudentEnrolments.Add(new StudentEnrolment
                {
                    StudentId = stu.Id,
                    SessionId = newSessionId.Value,
                    CohortId = target.Id,
                    Batch = stu.Batch,
                    RollNo = stu.RollNo,
                    Status = stu.Status,
                    CreatedBy = userId
                });
                stu.CohortId = target.Id;
            }
        }

        if (!req.DryRun)
        {
            await db.SaveChangesAsync(ct);
            await TryGetAudit()!.LogAsync(deptId.Value, userId, "hod", "SEMESTER_ROLLOVER", "academic_session", newSessionId,
                reason: $"Promoted={promoted}, Graduated={graduated}, Held={held}",
                ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);
        }

        return Ok(new RolloverResultDto(req.DryRun, promoted, graduated, held, newSessionId, buckets.Values.ToList()));
    }
}
