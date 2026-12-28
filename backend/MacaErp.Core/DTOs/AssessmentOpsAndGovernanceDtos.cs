using MacaErp.Core.Entities;

namespace MacaErp.Core.DTOs;

// ---- ST-01 Auth Extras ----
public record ActiveSessionDto(Guid Id, string? DeviceLabel, string? IpAddress, DateTimeOffset CreatedAt, DateTimeOffset ExpiresAt);
public record OtpRequestDto(string Identifier);
public record OtpResetDto(string Identifier, string Otp, string NewPassword);

// ---- HD-03 Semester Rollover ----
public record RolloverRequest(string NewSessionLabel, AcademicTerm NewTerm, DateOnly StartDate, DateOnly EndDate, bool DryRun = true);
public record RolloverActionRow(string FromCohort, string ToCohort, int Count, string Action);
public record RolloverResultDto(bool DryRun, int Promoted, int Graduated, int Held, Guid? NewSessionId, List<RolloverActionRow> Breakdown);

// ---- Quick Attendance by Roll Numbers ----
public record QuickRollAttendanceRequest(Guid SlotId, DateOnly SessionDate, SessionSource Source, short? UnitNo, string TopicCovered, string PresentRollNos);

// ---- ST-09 & SF-09 LLE Online Assessments ----
public record CreateLleAssessmentRequest(
    Guid SubjectId,
    Guid CohortId,
    string Title,
    string Instructions,
    int DurationMinutes,
    decimal MaxMarks,
    bool IsPublished = false);

public record LleQuestionInput(
    short OrderNo,
    LleQuestionType Type,
    string Prompt,
    string[]? Options,
    string? CorrectAnswer,
    decimal Marks);

public record AddLleQuestionsRequest(List<LleQuestionInput> Questions);
public record SubmitLleAttemptRequest(DateTimeOffset? StartedAt, Dictionary<string, string> Answers, int TabSwitchCount = 0);
public record GradeLleAttemptRequest(decimal ManualScore, string? Feedback);
public record PublishLleRequest(bool IsPublished, bool ResultsPublished);

public record LleAssessmentDto(
    Guid Id,
    Guid SubjectId,
    string SubjectCode,
    string SubjectName,
    Guid CohortId,
    string CohortLabel,
    string Title,
    string Instructions,
    int DurationMinutes,
    decimal MaxMarks,
    bool IsPublished,
    bool ResultsPublished,
    int QuestionCount,
    int AttemptCount);

public record LleAttemptDto(
    Guid Id,
    Guid AssessmentId,
    Guid StudentId,
    string StudentName,
    string CollegePrn,
    DateTimeOffset StartedAt,
    DateTimeOffset? SubmittedAt,
    decimal AutoScore,
    decimal ManualScore,
    decimal TotalScore,
    int TabSwitchCount,
    string Status,
    string? Feedback);

// ---- ST-12 Lab PC Grid & Fault Tickets ----
public record ReportLabFaultRequest(string FaultSummary);
public record ResolveLabFaultRequest(string? ResolutionNote, LabPcStatus NewStatus = LabPcStatus.Working);

public record LabPcDto(
    Guid Id,
    string LabCode,
    short SeatNo,
    string Label,
    string Status,
    string? FaultSummary,
    DateTimeOffset? ReportedAt,
    DateTimeOffset? ResolvedAt,
    string? ResolutionNote);

// ---- SF-15 Staff Leave & Proxy Replacement ----
public record CreateStaffLeaveRequest(
    StaffLeaveType LeaveType,
    DateOnly FromDate,
    DateOnly ToDate,
    string Reason,
    Guid? ProxyFacultyId,
    Guid? TargetSlotId);

public record ProxyRespondRequest(bool Accept, string? Note);
public record HodReviewRequest(bool Approve, string? HodRemarks);

public record StaffLeaveDto(
    Guid Id,
    Guid FacultyId,
    string FacultyName,
    string LeaveType,
    DateOnly FromDate,
    DateOnly ToDate,
    string Reason,
    Guid? ProxyFacultyId,
    string? ProxyFacultyName,
    Guid? TargetSlotId,
    string ProxyStatus,
    string? ProxyNote,
    string HodStatus,
    string? HodRemarks,
    DateTimeOffset CreatedAt);

// ---- HD-08 Student Applications & Unified Approval Queue ----
public record CreateStudentApplicationRequest(
    StudentApplicationType Type,
    string Subject,
    string Reason,
    DateOnly? FromDate,
    DateOnly? ToDate);

public record StudentApplicationDto(
    Guid Id,
    string RefId,
    Guid StudentId,
    string StudentName,
    string CollegePrn,
    string Type,
    string Subject,
    string Reason,
    DateOnly? FromDate,
    DateOnly? ToDate,
    string Status,
    string? HodRemarks,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReviewedAt);

// ---- HD-09 FYP & OJT Oversight ----
public record CreateFypGroupRequest(
    Guid CohortId,
    string Title,
    string Domain,
    string Abstract,
    string[] MemberPrns,
    Guid? GuideFacultyId);

public record ScheduleVivaRequest(DateTimeOffset VivaDate, string VivaRoom, decimal? VivaMarks);

public record FypGroupDto(
    Guid Id,
    Guid CohortId,
    string CohortLabel,
    string Title,
    string Domain,
    string Abstract,
    string[] MemberPrns,
    Guid? GuideFacultyId,
    string? GuideFacultyName,
    decimal SimilarityScore,
    string? SimilarToTitle,
    string Status,
    string? HodRemarks,
    DateTimeOffset? VivaDate,
    string? VivaRoom,
    decimal? VivaMarks);

public record CreateOjtRecordRequest(
    Guid StudentId,
    string CompanyName,
    string RoleTitle,
    string? MentorName,
    DateOnly StartDate,
    DateOnly? EndDate,
    decimal StipendInr,
    OjtStatus Status,
    string? CertificateUrl,
    string? Remarks);

public record OjtRecordDto(
    Guid Id,
    Guid StudentId,
    string StudentName,
    string CollegePrn,
    string CompanyName,
    string RoleTitle,
    string? MentorName,
    DateOnly StartDate,
    DateOnly? EndDate,
    decimal StipendInr,
    string Status,
    string? CertificateUrl,
    string? Remarks);

// ---- HD-11 Audit Log Viewer ----
public record AuditLogDto(
    long Id,
    Guid? ActorUserId,
    string ActorRole,
    string Action,
    string EntityType,
    Guid? EntityId,
    string? Reason,
    string? BeforeJson,
    string? AfterJson,
    string? IpAddress,
    DateTimeOffset CreatedAt);

// ---- ST-01 Student Self-Registration & HOD Verification ----
public record PublicCohortDto(
    Guid Id,
    string ProgrammeCode,
    string Year,
    short Semester,
    char Division,
    string Label,
    string[] Batches);

public record RegisterStudentRequest(
    string FullName,
    string Email,
    string Password,
    string Phone,
    string CollegePrn,
    string? UniversityPrn,
    string RollNo,
    DateOnly Dob,
    Gender Gender,
    string Batch,
    string AdmissionYear,
    Guid CohortId,
    string GuardianName,
    string? GuardianRelation,
    string ParentPhone,
    string IdCardPhotoDataUrl);

public record StudentRegistrationDto(
    Guid Id,
    string FullName,
    string Email,
    string Phone,
    string CollegePrn,
    string? UniversityPrn,
    string RollNo,
    DateOnly Dob,
    string Gender,
    string Batch,
    string AdmissionYear,
    Guid CohortId,
    string CohortLabel,
    string GuardianName,
    string GuardianRelation,
    string ParentPhone,
    string? IdCardPhotoDataUrl,
    string Status,
    string? HodRemarks,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReviewedAt);

public record ResetStudentPasswordRequest(string NewPassword, string? Reason);

// ---- ST-09 / SF-09 LLE Detailed Question-by-Question Review & History ----
public record LleQuestionReviewDto(
    Guid QuestionId,
    short OrderNo,
    string Type,
    string Prompt,
    string[] Options,
    string? StudentAnswer,
    string? CorrectAnswer,
    bool? IsCorrect,
    decimal MaxMarks);

public record LleAttemptDetailDto(
    Guid Id,
    Guid AssessmentId,
    string AssessmentTitle,
    string SubjectCode,
    string SubjectName,
    string CohortLabel,
    decimal MaxMarks,
    Guid StudentId,
    string StudentName,
    string CollegePrn,
    DateTimeOffset StartedAt,
    DateTimeOffset? SubmittedAt,
    decimal AutoScore,
    decimal ManualScore,
    decimal TotalScore,
    int TabSwitchCount,
    string Status,
    bool ResultsPublished,
    string? Feedback,
    List<LleQuestionReviewDto> Questions);

public record LleMyAttemptDto(
    Guid Id,
    Guid AssessmentId,
    string AssessmentTitle,
    string SubjectCode,
    string SubjectName,
    string CohortLabel,
    decimal MaxMarks,
    DateTimeOffset StartedAt,
    DateTimeOffset? SubmittedAt,
    decimal? AutoScore,
    decimal? ManualScore,
    decimal? TotalScore,
    string Status,
    bool ResultsPublished,
    string? Feedback);
