using System.Text.Json;
using MacaErp.Core.DTOs;
using MacaErp.Core.Engines;
using MacaErp.Core.Entities;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Api.Controllers;

/// <summary>
/// ST-08 &amp; SF-08 — Assignments, Practical Journals, Custom Rubrics,
/// Versioned Submissions (T-09) &amp; Duplicate GitHub URL Detection.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/assignments")]
public class AssignmentsController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] Guid? subjectId, [FromQuery] Guid? cohortId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var q = db.Assignments.AsNoTracking()
            .Include(a => a.Subject).Include(a => a.Cohort).Include(a => a.Submissions)
            .Where(a => a.DepartmentId == deptId && a.IsActive);

        if (User.IsInRole("student"))
        {
            var st = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
            if (st is null) return Ok(Array.Empty<AssignmentDto>());
            q = q.Where(a => a.Status != AssignmentStatus.Draft && a.CohortId == st.CohortId && (a.Batch == null || a.Batch == st.Batch));
        }

        if (subjectId.HasValue) q = q.Where(a => a.SubjectId == subjectId.Value);
        if (cohortId.HasValue) q = q.Where(a => a.CohortId == cohortId.Value);

        var rows = await q.OrderByDescending(a => a.DueAt).ToListAsync(ct);
        return Ok(rows.Select(ToDto));
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateAssignmentRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (req.MaxMarks <= 0)
            return BadRequest(new { title = "MaxMarks must be greater than 0." });

        // Blueprint rule: Sum(rubric.maxMarks) == MaxMarks
        if (req.Rubric is { Count: > 0 } && !AssignmentEngine.ValidateRubricTotal(req.Rubric, req.MaxMarks))
            return BadRequest(new { title = "Rubric mismatch", detail = "Sum of rubric criteria MaxMarks must equal assignment MaxMarks." });

        var subject = await db.Subjects.FirstOrDefaultAsync(s => s.Id == req.SubjectId && s.DepartmentId == deptId && s.IsActive, ct);
        var cohort = await db.Cohorts.FirstOrDefaultAsync(c => c.Id == req.CohortId && c.DepartmentId == deptId && c.IsActive, ct);
        if (subject is null || cohort is null)
            return BadRequest(new { title = "Subject or cohort not found." });

        var fac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == userId, ct);

        var entity = new Assignment
        {
            DepartmentId = deptId.Value,
            SubjectId = req.SubjectId,
            CohortId = req.CohortId,
            Batch = string.IsNullOrWhiteSpace(req.Batch) ? null : req.Batch.Trim().ToUpperInvariant(),
            Type = req.Type,
            Title = req.Title.Trim(),
            Instructions = req.Instructions.Trim(),
            AttachmentUrl = req.AttachmentUrl?.Trim(),
            MaxMarks = req.MaxMarks,
            DueAt = req.DueAt.ToUniversalTime(),
            RubricJson = JsonSerializer.Serialize(req.Rubric ?? []),
            AllowLate = req.AllowLate,
            LatePenaltyPct = Math.Clamp(req.LatePenaltyPct, 0m, 100m),
            AllowResubmission = req.AllowResubmission,
            MaxAttempts = req.MaxAttempts > 0 ? req.MaxAttempts : (short)1,
            Status = req.Status,
            CreatedByFacultyId = fac?.Id ?? Guid.Empty,
            CreatedBy = userId
        };

        db.Assignments.Add(entity);
        await db.SaveChangesAsync(ct);

        entity.Subject = subject;
        entity.Cohort = cohort;
        return CreatedAtAction(nameof(List), new { id = entity.Id }, ToDto(entity));
    }

    /// <summary>
    /// T-09: Versioned submission — preserves attempt N-1 forever, flips is_latest,
    /// calculates is_late server-side, and flags duplicate GitHub URLs across different students.
    /// </summary>
    [Authorize(Roles = "student")]
    [HttpPost("{id:guid}/submit")]
    public async Task<IActionResult> Submit(Guid id, [FromBody] SubmitAssignmentRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (string.IsNullOrWhiteSpace(req.FileKey) && string.IsNullOrWhiteSpace(req.GithubUrl))
            return BadRequest(new { title = "Provide either a fileKey or GitHub repository URL." });

        var student = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId && s.IsActive, ct);
        if (student is null) return NotFound(new { title = "Student profile not found." });

        var assignment = await db.Assignments.FirstOrDefaultAsync(a => a.Id == id && a.DepartmentId == deptId && a.IsActive, ct);
        if (assignment is null) return NotFound();
        if (assignment.Status != AssignmentStatus.Published)
            return Conflict(new { title = "Assignment is not open for submissions." });
        if (assignment.CohortId != student.CohortId || (assignment.Batch is not null && assignment.Batch != student.Batch))
            return Forbid();

        var now = DateTimeOffset.UtcNow;
        var isLate = now > assignment.DueAt;
        if (isLate && !assignment.AllowLate)
            return Conflict(new { title = "Past deadline — late submissions are disabled for this assignment." });

        var previous = await db.AssignmentSubmissions
            .Where(s => s.AssignmentId == id && s.StudentId == student.Id)
            .OrderByDescending(s => s.AttemptNo)
            .ToListAsync(ct);

        var nextAttempt = (short)(previous.Count == 0 ? 1 : previous[0].AttemptNo + 1);
        if (nextAttempt > assignment.MaxAttempts)
            return Conflict(new { title = $"Maximum attempts ({assignment.MaxAttempts}) reached." });

        foreach (var prev in previous) prev.IsLatest = false; // Keep v1 intact forever!

        var normGit = AssignmentEngine.NormalizeGithubUrl(req.GithubUrl);
        var isDuplicateGit = false;
        if (!string.IsNullOrWhiteSpace(normGit))
        {
            isDuplicateGit = await db.AssignmentSubmissions.AnyAsync(
                s => s.AssignmentId == id && s.StudentId != student.Id && s.NormalizedGithubUrl == normGit, ct);
        }

        var sub = new AssignmentSubmission
        {
            AssignmentId = id,
            StudentId = student.Id,
            AttemptNo = nextAttempt,
            IsLatest = true,
            FileKey = req.FileKey?.Trim(),
            GithubUrl = req.GithubUrl?.Trim(),
            NormalizedGithubUrl = normGit,
            StudentNote = req.StudentNote?.Trim(),
            SubmittedAt = now,
            IsLate = isLate,
            DupeUrlFlag = isDuplicateGit,
            Status = SubmissionStatus.Submitted,
            CreatedBy = userId
        };

        db.AssignmentSubmissions.Add(sub);
        await db.SaveChangesAsync(ct);

        return Ok(new SubmissionDto(
            sub.Id, sub.AssignmentId, student.Id, student.FullName, student.CollegePrn,
            sub.AttemptNo, sub.IsLatest, sub.FileKey, sub.GithubUrl, sub.StudentNote,
            sub.SubmittedAt, sub.IsLate, sub.DupeUrlFlag, sub.RawMarks, sub.FinalMarks,
            sub.RubricScoresJson, sub.Feedback, sub.Status.ToString()));
    }

    [HttpGet("{id:guid}/submissions")]
    public async Task<IActionResult> ListSubmissions(Guid id, [FromQuery] bool latestOnly = false, CancellationToken ct = default)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var q = db.AssignmentSubmissions.AsNoTracking()
            .Include(s => s.Student).Include(s => s.Assignment)
            .Where(s => s.AssignmentId == id && s.Assignment.DepartmentId == deptId);

        if (User.IsInRole("student"))
        {
            var st = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
            if (st is null) return Ok(Array.Empty<SubmissionDto>());
            q = q.Where(s => s.StudentId == st.Id);
        }

        if (latestOnly) q = q.Where(s => s.IsLatest);

        var rows = await q.OrderByDescending(s => s.SubmittedAt).ToListAsync(ct);
        return Ok(rows.Select(s => new SubmissionDto(
            s.Id, s.AssignmentId, s.StudentId, s.Student.FullName, s.Student.CollegePrn,
            s.AttemptNo, s.IsLatest, s.FileKey, s.GithubUrl, s.StudentNote,
            s.SubmittedAt, s.IsLate, s.DupeUrlFlag, s.RawMarks, s.FinalMarks,
            s.RubricScoresJson, s.Feedback, s.Status.ToString())));
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPost("submissions/{submissionId:guid}/evaluate")]
    public async Task<IActionResult> Evaluate(Guid submissionId, [FromBody] EvaluateSubmissionRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var sub = await db.AssignmentSubmissions
            .Include(s => s.Assignment).Include(s => s.Student)
            .FirstOrDefaultAsync(s => s.Id == submissionId && s.Assignment.DepartmentId == deptId, ct);
        if (sub is null) return NotFound();

        if (sub.Assignment.Status == AssignmentStatus.Draft)
            return Conflict(new { title = "Cannot evaluate submissions on a Draft assignment." });
        if (req.RawMarks < 0 || req.RawMarks > sub.Assignment.MaxMarks)
            return BadRequest(new { title = $"RawMarks must be between 0 and {sub.Assignment.MaxMarks}." });

        var finalMarks = AssignmentEngine.ComputeFinalMarks(req.RawMarks, sub.IsLate, sub.Assignment.LatePenaltyPct);

        sub.RawMarks = req.RawMarks;
        sub.FinalMarks = req.RequestResubmission ? null : finalMarks;
        sub.RubricScoresJson = req.RubricScores is null ? null : JsonSerializer.Serialize(req.RubricScores);
        sub.Feedback = req.Feedback?.Trim();
        sub.Status = req.RequestResubmission ? SubmissionStatus.ResubmissionRequired : SubmissionStatus.Evaluated;
        sub.EvaluatedByUserId = userId;
        sub.EvaluatedAt = DateTimeOffset.UtcNow;

        await db.SaveChangesAsync(ct);

        await TryGetAudit()!.LogAsync(deptId.Value, userId, User.GetRole(), "SUBMISSION_EVALUATED", "assignment_submission", sub.Id,
            after: new { sub.RawMarks, sub.FinalMarks, sub.IsLate, Status = sub.Status.ToString() },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { sub.Id, sub.RawMarks, sub.FinalMarks, sub.IsLate, status = sub.Status.ToString() });
    }

    private static AssignmentDto ToDto(Assignment a) => new(
        a.Id, a.SubjectId, a.Subject.Code, a.Subject.Name, a.CohortId,
        $"{a.Cohort.ProgrammeCode} {a.Cohort.Year} Sem-{a.Cohort.Semester} Div-{a.Cohort.Division}",
        a.Batch, a.Type.ToString(), a.Title, a.Instructions, a.AttachmentUrl,
        a.MaxMarks, a.DueAt, a.RubricJson, a.AllowLate, a.LatePenaltyPct,
        a.AllowResubmission, a.MaxAttempts, a.Status.ToString(),
        a.Submissions.Count(s => s.IsLatest));
}
