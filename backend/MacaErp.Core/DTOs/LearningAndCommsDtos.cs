using MacaErp.Core.Engines;
using MacaErp.Core.Entities;

namespace MacaErp.Core.DTOs;

// ---- SF-03 / ST-04: Teaching Plan & Syllabus ----
public record CreateSyllabusUnitRequest(
    Guid SubjectId,
    short UnitNo,
    string Title,
    string[]? Topics,
    short PlannedHrs,
    string? Pedagogy,
    short? TargetWeek,
    string? Remarks);

public record UpdateSyllabusUnitRequest(
    string Title,
    string[]? Topics,
    short PlannedHrs,
    short CompletedHrs,
    string? Pedagogy,
    short? TargetWeek,
    string? Remarks);

public record SyllabusUnitDto(
    Guid Id,
    Guid SubjectId,
    string SubjectCode,
    string SubjectName,
    short UnitNo,
    string Title,
    string[] Topics,
    short PlannedHrs,
    short CompletedHrs,
    decimal CompletionPct,
    string? Pedagogy,
    short? TargetWeek,
    string? Remarks);

// ---- ST-07 / SF-07: Study Materials Vault ----
public record CreateMaterialRequest(
    Guid SubjectId,
    short? UnitNo,
    MaterialCategory Category,
    string Title,
    string? FileKey,
    string? ExternalUrl,
    string? MimeType,
    long SizeBytes,
    bool IsPublished = true);

public record UpdateMaterialRequest(
    string? Title = null,
    MaterialCategory? Category = null,
    short? UnitNo = null,
    string? ExternalUrl = null,
    bool? IsPublished = null);

public record MaterialDto(
    Guid Id,
    Guid SubjectId,
    string SubjectCode,
    short? UnitNo,
    string Category,
    string Title,
    string? FileKey,
    string? ExternalUrl,
    string? MimeType,
    long SizeBytes,
    short VersionNo,
    bool IsPublished,
    int DownloadsCount,
    DateTimeOffset CreatedAt);

// ---- ST-08 / SF-08: Assignments & Rubrics ----
public record CreateAssignmentRequest(
    Guid SubjectId,
    Guid CohortId,
    string? Batch,
    AssignmentType Type,
    string Title,
    string Instructions,
    string? AttachmentUrl,
    decimal MaxMarks,
    DateTimeOffset DueAt,
    List<RubricCriterion>? Rubric,
    bool AllowLate = true,
    decimal LatePenaltyPct = 10m,
    bool AllowResubmission = true,
    short MaxAttempts = 3,
    AssignmentStatus Status = AssignmentStatus.Published);

public record SubmitAssignmentRequest(string? FileKey, string? GithubUrl, string? StudentNote);

public record EvaluateSubmissionRequest(
    decimal RawMarks,
    Dictionary<string, decimal>? RubricScores,
    string? Feedback,
    bool RequestResubmission = false);

public record AssignmentDto(
    Guid Id,
    Guid SubjectId,
    string SubjectCode,
    string SubjectName,
    Guid CohortId,
    string CohortLabel,
    string? Batch,
    string Type,
    string Title,
    string Instructions,
    string? AttachmentUrl,
    decimal MaxMarks,
    DateTimeOffset DueAt,
    string RubricJson,
    bool AllowLate,
    decimal LatePenaltyPct,
    bool AllowResubmission,
    short MaxAttempts,
    string Status,
    int SubmissionCount);

public record SubmissionDto(
    Guid Id,
    Guid AssignmentId,
    Guid StudentId,
    string StudentName,
    string CollegePrn,
    short AttemptNo,
    bool IsLatest,
    string? FileKey,
    string? GithubUrl,
    string? StudentNote,
    DateTimeOffset SubmittedAt,
    bool IsLate,
    bool DupeUrlFlag,
    decimal? RawMarks,
    decimal? FinalMarks,
    string? RubricScoresJson,
    string? Feedback,
    string Status);

// ---- ST-15: Notices & Read Receipts ----
public record CreateNoticeRequest(
    string Title,
    string Body,
    NoticeCategory Category,
    string? AudienceFilterJson,
    bool Pinned = false,
    string? AttachmentUrl = null,
    DateOnly? ExpiresAt = null);

public record NoticeDto(
    Guid Id,
    string Title,
    string Body,
    string Category,
    string AudienceFilterJson,
    bool Pinned,
    string? AttachmentUrl,
    DateOnly? ExpiresAt,
    DateTimeOffset PublishedAt,
    bool IsRead,
    int ReadCount,
    string? PublishedByName = null,
    string? PublishedByRole = null);

// ---- HD-12: Auto Admission Poster Generator ----
public record UpsertAdmissionPosterRequest(
    string Title,
    string Subtitle,
    string ProgrammeHighlight,
    string EligibilityText,
    DateOnly? LastDate,
    string ContactPhone,
    string ContactEmail,
    string ThemeVariant,
    string? BannerImageUrl,
    bool IsPublished = true);

public record PatchAdmissionPosterRequest(
    string? Title = null,
    string? Subtitle = null,
    string? ProgrammeHighlight = null,
    string? EligibilityText = null,
    DateOnly? LastDate = null,
    string? ContactPhone = null,
    string? ContactEmail = null,
    string? ThemeVariant = null,
    string? BannerImageUrl = null,
    bool? IsPublished = null);

public record AdmissionPosterDto(
    Guid Id,
    string Title,
    string Subtitle,
    string ProgrammeHighlight,
    string EligibilityText,
    DateOnly? LastDate,
    string ContactPhone,
    string ContactEmail,
    string ThemeVariant,
    string? BannerImageUrl,
    bool IsPublished,
    DateTimeOffset UpdatedAt);
