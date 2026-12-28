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
/// ST-09 &amp; SF-09 — LLE Online Assessments, Bulk Question Studio, Auto-Score &amp; Timer Lock.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/lle")]
public class LleController(IServiceProvider sp) : ControllerBase
{
    private MacaDbContext? TryGetDb() => sp.GetService<MacaDbContext>();
    private IAuditLogger? TryGetAudit() => sp.GetService<IAuditLogger>();
    private ObjectResult DbMissing() => Problem(statusCode: 503, title: "Database not configured");

    [HttpGet("assessments")]
    public async Task<IActionResult> ListAssessments([FromQuery] Guid? subjectId, [FromQuery] Guid? cohortId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var q = db.LleAssessments.AsNoTracking()
            .Include(a => a.Subject).Include(a => a.Cohort)
            .Include(a => a.Questions).Include(a => a.Attempts)
            .Where(a => a.DepartmentId == deptId && a.IsActive);

        if (User.IsInRole("student"))
        {
            var st = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
            if (st is null) return Ok(Array.Empty<LleAssessmentDto>());
            q = q.Where(a => a.IsPublished && a.CohortId == st.CohortId);
        }

        if (subjectId.HasValue) q = q.Where(a => a.SubjectId == subjectId.Value);
        if (cohortId.HasValue) q = q.Where(a => a.CohortId == cohortId.Value);

        var rows = await q.OrderByDescending(a => a.CreatedAt).ToListAsync(ct);
        return Ok(rows.Select(a => new LleAssessmentDto(
            a.Id, a.SubjectId, a.Subject.Code, a.Subject.Name, a.CohortId,
            $"{a.Cohort.ProgrammeCode} {a.Cohort.Year} Sem-{a.Cohort.Semester}",
            a.Title, a.Instructions, a.DurationMinutes, a.MaxMarks,
            a.IsPublished, a.ResultsPublished, a.Questions.Count(x => x.IsActive), a.Attempts.Count)));
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPost("assessments")]
    public async Task<IActionResult> CreateAssessment([FromBody] CreateLleAssessmentRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        if (req.DurationMinutes <= 0 || req.MaxMarks <= 0)
            return BadRequest(new { title = "DurationMinutes and MaxMarks must be greater than 0." });

        var subject = await db.Subjects.FirstOrDefaultAsync(s => s.Id == req.SubjectId && s.DepartmentId == deptId && s.IsActive, ct);
        var cohort = await db.Cohorts.FirstOrDefaultAsync(c => c.Id == req.CohortId && c.DepartmentId == deptId && c.IsActive, ct);
        if (subject is null || cohort is null)
            return BadRequest(new { title = "Subject or cohort not found." });

        var fac = await db.Faculty.AsNoTracking().FirstOrDefaultAsync(f => f.UserId == userId, ct);

        var entity = new LleAssessment
        {
            DepartmentId = deptId.Value,
            SubjectId = req.SubjectId,
            CohortId = req.CohortId,
            Title = req.Title.Trim(),
            Instructions = req.Instructions.Trim(),
            DurationMinutes = req.DurationMinutes,
            MaxMarks = req.MaxMarks,
            IsPublished = req.IsPublished,
            CreatedByFacultyId = fac?.Id ?? Guid.Empty,
            CreatedBy = userId
        };
        db.LleAssessments.Add(entity);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(ListAssessments), new { id = entity.Id }, new LleAssessmentDto(
            entity.Id, subject.Id, subject.Code, subject.Name, cohort.Id,
            $"{cohort.ProgrammeCode} {cohort.Year} Sem-{cohort.Semester}",
            entity.Title, entity.Instructions, entity.DurationMinutes, entity.MaxMarks,
            entity.IsPublished, entity.ResultsPublished, 0, 0));
    }

    [HttpGet("assessments/{id:guid}/questions")]
    public async Task<IActionResult> ListQuestions(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var assessment = await db.LleAssessments.AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == id && a.DepartmentId == deptId && a.IsActive, ct);
        if (assessment is null) return NotFound();

        var isStudent = User.IsInRole("student");
        if (isStudent)
        {
            var userId = User.GetUserId();
            var st = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
            if (st is null || !assessment.IsPublished || assessment.CohortId != st.CohortId)
                return Forbid();
        }

        var questions = await db.LleQuestions.AsNoTracking()
            .Where(q => q.AssessmentId == id && q.IsActive)
            .OrderBy(q => q.OrderNo)
            .Select(q => new
            {
                q.Id, q.OrderNo, Type = q.Type.ToString(), q.Prompt, q.OptionsJson, q.Marks,
                CorrectAnswer = isStudent && !assessment.ResultsPublished ? null : q.CorrectAnswer
            })
            .ToListAsync(ct);

        return Ok(questions);
    }

    /// <summary>
    /// Adds 1 or bulk 25+ questions atomically to an LLE assessment.
    /// </summary>
    [Authorize(Roles = "hod,staff")]
    [HttpPost("assessments/{id:guid}/questions")]
    public async Task<IActionResult> AddQuestions(Guid id, [FromBody] AddLleQuestionsRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        if (req.Questions is null || req.Questions.Count == 0)
            return BadRequest(new { title = "Provide at least one question." });

        var assessment = await db.LleAssessments.FirstOrDefaultAsync(a => a.Id == id && a.DepartmentId == deptId && a.IsActive, ct);
        if (assessment is null) return NotFound();

        var nextOrder = (short)(await db.LleQuestions.Where(q => q.AssessmentId == id).Select(q => (int?)q.OrderNo).MaxAsync(ct) ?? 0);
        foreach (var q in req.Questions)
        {
            nextOrder++;
            db.LleQuestions.Add(new LleQuestion
            {
                AssessmentId = id,
                OrderNo = q.OrderNo > 0 ? q.OrderNo : nextOrder,
                Type = q.Type,
                Prompt = q.Prompt.Trim(),
                OptionsJson = JsonSerializer.Serialize(q.Options ?? []),
                CorrectAnswer = q.CorrectAnswer?.Trim(),
                Marks = q.Marks > 0 ? q.Marks : 1m,
                CreatedBy = User.GetUserId()
            });
        }

        await db.SaveChangesAsync(ct);
        var total = await db.LleQuestions.CountAsync(q => q.AssessmentId == id && q.IsActive, ct);
        return Ok(new { added = req.Questions.Count, totalQuestions = total });
    }

    [Authorize(Roles = "student")]
    [HttpPost("assessments/{id:guid}/submit")]
    public async Task<IActionResult> SubmitAttempt(Guid id, [FromBody] SubmitLleAttemptRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var student = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId && s.IsActive, ct);
        if (student is null) return NotFound(new { title = "Student profile not found." });

        var assessment = await db.LleAssessments.Include(a => a.Questions)
            .FirstOrDefaultAsync(a => a.Id == id && a.DepartmentId == deptId && a.IsActive && a.IsPublished, ct);
        if (assessment is null) return NotFound(new { title = "Published assessment not found." });
        if (assessment.CohortId != student.CohortId) return Forbid();

        var existing = await db.LleAttempts.FirstOrDefaultAsync(x => x.AssessmentId == id && x.StudentId == student.Id, ct);
        if (existing is not null && existing.Status != LleAttemptStatus.InProgress)
            return Conflict(new { title = "Assessment already submitted." });

        var now = DateTimeOffset.UtcNow;
        var started = req.StartedAt?.ToUniversalTime() ?? now;
        var withinTimer = Module5And6Engines.IsWithinTimer(started, assessment.DurationMinutes, now, graceSeconds: 60);
        var autoScore = Module5And6Engines.ComputeAutoScore(assessment.Questions.Where(q => q.IsActive), req.Answers ?? new Dictionary<string, string>());
        var hasSubjective = assessment.Questions.Any(q => q.IsActive && q.Type != LleQuestionType.Mcq);

        var attempt = existing ?? new LleAttempt
        {
            AssessmentId = id,
            StudentId = student.Id,
            StartedAt = started,
            CreatedBy = userId
        };
        attempt.SubmittedAt = now;
        attempt.AnswersJson = JsonSerializer.Serialize(req.Answers ?? new Dictionary<string, string>());
        attempt.AutoScore = autoScore;
        attempt.TotalScore = Math.Min(assessment.MaxMarks, autoScore + attempt.ManualScore);
        attempt.TabSwitchCount = Math.Max(0, req.TabSwitchCount);
        attempt.Status = hasSubjective ? LleAttemptStatus.Submitted : LleAttemptStatus.Graded;

        if (existing is null) db.LleAttempts.Add(attempt);
        await db.SaveChangesAsync(ct);

        return Ok(new
        {
            attempt.Id,
            withinTimer,
            status = attempt.Status.ToString(),
            autoScore = assessment.ResultsPublished ? attempt.AutoScore : (decimal?)null,
            totalScore = assessment.ResultsPublished ? attempt.TotalScore : (decimal?)null,
            resultsPublished = assessment.ResultsPublished
        });
    }

    [Authorize(Roles = "hod,staff")]
    [HttpGet("assessments/{id:guid}/attempts")]
    public async Task<IActionResult> ListAttempts(Guid id, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var rows = await db.LleAttempts.AsNoTracking()
            .Include(x => x.Student).Include(x => x.Assessment)
            .Where(x => x.AssessmentId == id && x.Assessment.DepartmentId == deptId)
            .OrderByDescending(x => x.SubmittedAt)
            .Select(x => new LleAttemptDto(
                x.Id, x.AssessmentId, x.StudentId, x.Student.FullName, x.Student.CollegePrn,
                x.StartedAt, x.SubmittedAt, x.AutoScore, x.ManualScore, x.TotalScore,
                x.TabSwitchCount, x.Status.ToString(), x.Feedback))
            .ToListAsync(ct);

        return Ok(rows);
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPatch("attempts/{attemptId:guid}/grade")]
    public async Task<IActionResult> GradeAttempt(Guid attemptId, [FromBody] GradeLleAttemptRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var attempt = await db.LleAttempts.Include(x => x.Assessment)
            .FirstOrDefaultAsync(x => x.Id == attemptId && x.Assessment.DepartmentId == deptId, ct);
        if (attempt is null) return NotFound();

        attempt.ManualScore = Math.Max(0m, req.ManualScore);
        attempt.TotalScore = Math.Min(attempt.Assessment.MaxMarks, attempt.AutoScore + attempt.ManualScore);
        attempt.Feedback = req.Feedback?.Trim();
        attempt.Status = LleAttemptStatus.Graded;
        attempt.GradedByUserId = userId;
        attempt.GradedAt = DateTimeOffset.UtcNow;

        await db.SaveChangesAsync(ct);
        await TryGetAudit()!.LogAsync(deptId.Value, userId, User.GetRole(), "LLE_ATTEMPT_GRADED", "lle_attempt", attempt.Id,
            after: new { attempt.AutoScore, attempt.ManualScore, attempt.TotalScore },
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString(), ct: ct);

        return Ok(new { attempt.Id, attempt.AutoScore, attempt.ManualScore, attempt.TotalScore, status = attempt.Status.ToString() });
    }

    [Authorize(Roles = "hod,staff")]
    [HttpPatch("assessments/{id:guid}/publish")]
    public async Task<IActionResult> Publish(Guid id, [FromBody] PublishLleRequest req, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        if (deptId is null) return Forbid();

        var assessment = await db.LleAssessments.FirstOrDefaultAsync(a => a.Id == id && a.DepartmentId == deptId && a.IsActive, ct);
        if (assessment is null) return NotFound();

        assessment.IsPublished = req.IsPublished;
        assessment.ResultsPublished = req.ResultsPublished;
        await db.SaveChangesAsync(ct);

        return Ok(new { assessment.Id, assessment.IsPublished, assessment.ResultsPublished });
    }

    /// <summary>
    /// Student's complete persistent history across all LLE assessments.
    /// </summary>
    [Authorize(Roles = "student")]
    [HttpGet("attempts/me")]
    public async Task<IActionResult> MyAttempts(CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var userId = User.GetUserId();
        if (userId is null) return Forbid();

        var student = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
        if (student is null) return Ok(Array.Empty<LleMyAttemptDto>());

        var rows = await db.LleAttempts.AsNoTracking()
            .Include(x => x.Assessment).ThenInclude(a => a.Subject)
            .Include(x => x.Assessment).ThenInclude(a => a.Cohort)
            .Where(x => x.StudentId == student.Id)
            .OrderByDescending(x => x.SubmittedAt ?? x.StartedAt)
            .ToListAsync(ct);

        return Ok(rows.Select(x => new LleMyAttemptDto(
            x.Id, x.AssessmentId, x.Assessment.Title, x.Assessment.Subject.Code, x.Assessment.Subject.Name,
            $"{x.Assessment.Cohort.ProgrammeCode} {x.Assessment.Cohort.Year} Sem-{x.Assessment.Cohort.Semester}",
            x.Assessment.MaxMarks, x.StartedAt, x.SubmittedAt,
            x.Assessment.ResultsPublished ? x.AutoScore : null,
            x.Assessment.ResultsPublished ? x.ManualScore : null,
            x.Assessment.ResultsPublished ? x.TotalScore : null,
            x.Status.ToString(), x.Assessment.ResultsPublished,
            x.Assessment.ResultsPublished ? x.Feedback : null)));
    }

    /// <summary>
    /// Question-by-question Right/Wrong review for teachers (any dept attempt) and students (own published attempt only).
    /// </summary>
    [HttpGet("attempts/{attemptId:guid}/review")]
    public async Task<IActionResult> ReviewAttempt(Guid attemptId, CancellationToken ct)
    {
        var db = TryGetDb();
        if (db is null) return DbMissing();
        var deptId = User.GetDepartmentId();
        var userId = User.GetUserId();
        if (deptId is null || userId is null) return Forbid();

        var attempt = await db.LleAttempts.AsNoTracking()
            .Include(x => x.Student)
            .Include(x => x.Assessment).ThenInclude(a => a.Subject)
            .Include(x => x.Assessment).ThenInclude(a => a.Cohort)
            .Include(x => x.Assessment).ThenInclude(a => a.Questions)
            .FirstOrDefaultAsync(x => x.Id == attemptId && x.Assessment.DepartmentId == deptId, ct);
        if (attempt is null) return NotFound();

        if (User.IsInRole("student"))
        {
            if (attempt.Student.UserId != userId || !attempt.Assessment.ResultsPublished)
                return Forbid();
        }

        Dictionary<string, string> answers;
        try
        {
            answers = JsonSerializer.Deserialize<Dictionary<string, string>>(attempt.AnswersJson) ?? new();
        }
        catch
        {
            answers = new();
        }

        var breakdown = attempt.Assessment.Questions
            .Where(q => q.IsActive)
            .OrderBy(q => q.OrderNo)
            .Select(q =>
            {
                string[] opts;
                try { opts = JsonSerializer.Deserialize<string[]>(q.OptionsJson) ?? []; }
                catch { opts = []; }

                var studentAns = Module5And6Engines.GetSubmittedAnswer(q, answers);
                bool? isCorrect = q.Type == LleQuestionType.Mcq
                    ? Module5And6Engines.IsCorrectMcqAnswer(q, studentAns)
                    : null;

                return new LleQuestionReviewDto(
                    q.Id, q.OrderNo, q.Type.ToString(), q.Prompt, opts,
                    studentAns, q.CorrectAnswer, isCorrect, q.Marks);
            })
            .ToList();

        return Ok(new LleAttemptDetailDto(
            attempt.Id, attempt.AssessmentId, attempt.Assessment.Title,
            attempt.Assessment.Subject.Code, attempt.Assessment.Subject.Name,
            $"{attempt.Assessment.Cohort.ProgrammeCode} {attempt.Assessment.Cohort.Year} Sem-{attempt.Assessment.Cohort.Semester}",
            attempt.Assessment.MaxMarks, attempt.StudentId, attempt.Student.FullName, attempt.Student.CollegePrn,
            attempt.StartedAt, attempt.SubmittedAt, attempt.AutoScore, attempt.ManualScore, attempt.TotalScore,
            attempt.TabSwitchCount, attempt.Status.ToString(), attempt.Assessment.ResultsPublished,
            attempt.Feedback, breakdown));
    }
}
