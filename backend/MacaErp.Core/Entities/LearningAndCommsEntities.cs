namespace MacaErp.Core.Entities;

/// <summary>
/// SF-03 &amp; ST-04 — Digital Teaching Plan &amp; Unit-wise Syllabus Tracker.
/// CompletedHrs auto-syncs whenever a lecture session tagged with UnitNo is marked.
/// </summary>
public class SyllabusUnit : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;
    public Guid SubjectId { get; set; }
    public Subject Subject { get; set; } = null!;

    public short UnitNo { get; set; }
    public string Title { get; set; } = string.Empty;
    public string TopicsJson { get; set; } = "[]";         // jsonb array of topic strings
    public short PlannedHrs { get; set; }
    public short CompletedHrs { get; set; }
    public string? Pedagogy { get; set; }                  // Board | PPT | Lab | Demo
    public short? TargetWeek { get; set; }
    public string? Remarks { get; set; }
}

/// <summary>
/// ST-07 &amp; SF-07 — Study Materials Vault with versioning &amp; download analytics.
/// </summary>
public class StudyMaterial : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;
    public Guid SubjectId { get; set; }
    public Subject Subject { get; set; } = null!;

    public short? UnitNo { get; set; }
    public MaterialCategory Category { get; set; } = MaterialCategory.Notes;
    public string Title { get; set; } = string.Empty;
    public string? FileKey { get; set; }                   // Private R2/S3 object key
    public string? ExternalUrl { get; set; }               // YouTube / Drive HTTPS link
    public string? MimeType { get; set; }
    public long SizeBytes { get; set; }
    public string? Sha256 { get; set; }
    public short VersionNo { get; set; } = 1;
    public bool IsPublished { get; set; } = true;
    public int DownloadsCount { get; set; }
    public Guid UploadedByUserId { get; set; }
}

/// <summary>
/// ST-08 &amp; SF-08 — Assignments &amp; Practical Journals with custom rubric JSON.
/// </summary>
public class Assignment : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;
    public Guid SubjectId { get; set; }
    public Subject Subject { get; set; } = null!;
    public Guid CohortId { get; set; }
    public Cohort Cohort { get; set; } = null!;
    public string? Batch { get; set; }                     // NULL = whole division

    public AssignmentType Type { get; set; } = AssignmentType.Assignment;
    public string Title { get; set; } = string.Empty;
    public string Instructions { get; set; } = string.Empty;
    public string? AttachmentUrl { get; set; }
    public decimal MaxMarks { get; set; }
    public DateTimeOffset DueAt { get; set; }
    public string RubricJson { get; set; } = "[]";         // Sum(maxMarks) == Assignment.MaxMarks
    public bool AllowLate { get; set; } = true;
    public decimal LatePenaltyPct { get; set; } = 10m;     // e.g. 10%
    public bool AllowResubmission { get; set; } = true;
    public short MaxAttempts { get; set; } = 3;
    public AssignmentStatus Status { get; set; } = AssignmentStatus.Published;
    public Guid CreatedByFacultyId { get; set; }

    public ICollection<AssignmentSubmission> Submissions { get; set; } = [];
}

/// <summary>
/// Versioned submission history (T-09): UNIQUE(assignment_id, student_id, attempt_no).
/// Uploading attempt v2 keeps v1 intact and sets v2 is_latest = true.
/// </summary>
public class AssignmentSubmission : BaseEntity
{
    public Guid AssignmentId { get; set; }
    public Assignment Assignment { get; set; } = null!;
    public Guid StudentId { get; set; }
    public Student Student { get; set; } = null!;

    public short AttemptNo { get; set; } = 1;
    public bool IsLatest { get; set; } = true;
    public string? FileKey { get; set; }
    public string? GithubUrl { get; set; }
    public string? NormalizedGithubUrl { get; set; }       // Used for duplicate detection
    public string? StudentNote { get; set; }
    public DateTimeOffset SubmittedAt { get; set; } = DateTimeOffset.UtcNow;
    public bool IsLate { get; set; }
    public bool DupeUrlFlag { get; set; }
    public decimal? RawMarks { get; set; }
    public decimal? FinalMarks { get; set; }
    public string? RubricScoresJson { get; set; }
    public string? Feedback { get; set; }
    public SubmissionStatus Status { get; set; } = SubmissionStatus.Submitted;
    public Guid? EvaluatedByUserId { get; set; }
    public DateTimeOffset? EvaluatedAt { get; set; }
}

/// <summary>
/// ST-15 &amp; HD-10 — Targeted Digital Circulars with per-user read receipts.
/// </summary>
public class Notice : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
    public NoticeCategory Category { get; set; } = NoticeCategory.Academic;
    public string AudienceFilterJson { get; set; } = "{}"; // { programme, year, div, batch, role }
    public bool Pinned { get; set; }
    public string? AttachmentUrl { get; set; }
    public DateOnly? ExpiresAt { get; set; }
    public DateTimeOffset PublishedAt { get; set; } = DateTimeOffset.UtcNow;
    public Guid PublishedByUserId { get; set; }

    public ICollection<NoticeReadReceipt> ReadReceipts { get; set; } = [];
}

public class NoticeReadReceipt
{
    public Guid NoticeId { get; set; }
    public Notice Notice { get; set; } = null!;
    public Guid UserId { get; set; }
    public DateTimeOffset ReadAt { get; set; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// HD-12 — Auto Admission Poster Generator (served publicly on Landing Page #admissions).
/// </summary>
public class AdmissionPoster : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public string Title { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
    public string ProgrammeHighlight { get; set; } = "BCA & BCS";
    public string EligibilityText { get; set; } = string.Empty;
    public DateOnly? LastDate { get; set; }
    public string ContactPhone { get; set; } = "+91 240 2381102";
    public string ContactEmail { get; set; } = "macprincipal@gmail.com";
    public string ThemeVariant { get; set; } = "maroon-gold";
    public string? BannerImageUrl { get; set; }
    public bool IsPublished { get; set; } = true;
}
