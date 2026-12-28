namespace MacaErp.Core.Entities;

// ---- ST-01: Password Reset OTP ----
public class PasswordResetOtp : BaseEntity
{
    public Guid UserId { get; set; }
    public string OtpHash { get; set; } = string.Empty;
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
    public int Attempts { get; set; }

    public User User { get; set; } = null!;
}

// ---- ST-09 & SF-09: LLE Online Assessments ----
public class LleAssessment : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Guid SubjectId { get; set; }
    public Guid CohortId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Instructions { get; set; } = string.Empty;
    public int DurationMinutes { get; set; } = 30;
    public decimal MaxMarks { get; set; } = 25m;
    public bool IsPublished { get; set; }
    public bool ResultsPublished { get; set; }
    public Guid CreatedByFacultyId { get; set; }

    public Department Department { get; set; } = null!;
    public Subject Subject { get; set; } = null!;
    public Cohort Cohort { get; set; } = null!;
    public ICollection<LleQuestion> Questions { get; set; } = [];
    public ICollection<LleAttempt> Attempts { get; set; } = [];
}

public class LleQuestion : BaseEntity
{
    public Guid AssessmentId { get; set; }
    public short OrderNo { get; set; }
    public LleQuestionType Type { get; set; } = LleQuestionType.Mcq;
    public string Prompt { get; set; } = string.Empty;
    public string OptionsJson { get; set; } = "[]";
    public string? CorrectAnswer { get; set; }
    public decimal Marks { get; set; } = 1m;

    public LleAssessment Assessment { get; set; } = null!;
}

public class LleAttempt : BaseEntity
{
    public Guid AssessmentId { get; set; }
    public Guid StudentId { get; set; }
    public DateTimeOffset StartedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? SubmittedAt { get; set; }
    public string AnswersJson { get; set; } = "{}";
    public decimal AutoScore { get; set; }
    public decimal ManualScore { get; set; }
    public decimal TotalScore { get; set; }
    public int TabSwitchCount { get; set; }
    public LleAttemptStatus Status { get; set; } = LleAttemptStatus.InProgress;
    public string? Feedback { get; set; }
    public Guid? GradedByUserId { get; set; }
    public DateTimeOffset? GradedAt { get; set; }

    public LleAssessment Assessment { get; set; } = null!;
    public Student Student { get; set; } = null!;
}

// ---- ST-12: Computer Lab Seat Matrix & Fault Tickets ----
public class LabPc : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public string LabCode { get; set; } = string.Empty;   // e.g. LAB-1, LAB-2, ZITS-LAB-2
    public short SeatNo { get; set; }
    public string Label { get; set; } = string.Empty;     // e.g. LAB1-PC01
    public LabPcStatus Status { get; set; } = LabPcStatus.Working;
    public string? FaultSummary { get; set; }
    public Guid? ReportedByUserId { get; set; }
    public DateTimeOffset? ReportedAt { get; set; }
    public Guid? ResolvedByUserId { get; set; }
    public DateTimeOffset? ResolvedAt { get; set; }
    public string? ResolutionNote { get; set; }

    public Department Department { get; set; } = null!;
}

// ---- SF-15: Staff Leave & Proxy Replacement ----
public class StaffLeaveRequest : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Guid FacultyId { get; set; }
    public StaffLeaveType LeaveType { get; set; } = StaffLeaveType.Casual;
    public DateOnly FromDate { get; set; }
    public DateOnly ToDate { get; set; }
    public string Reason { get; set; } = string.Empty;
    public Guid? ProxyFacultyId { get; set; }
    public Guid? TargetSlotId { get; set; }
    public ProxyResponseStatus ProxyStatus { get; set; } = ProxyResponseStatus.Pending;
    public string? ProxyNote { get; set; }
    public ApprovalStatus HodStatus { get; set; } = ApprovalStatus.Pending;
    public string? HodRemarks { get; set; }
    public Guid? ReviewedByUserId { get; set; }
    public DateTimeOffset? ReviewedAt { get; set; }

    public Department Department { get; set; } = null!;
    public Faculty Faculty { get; set; } = null!;
    public Faculty? ProxyFaculty { get; set; }
    public TimetableSlot? TargetSlot { get; set; }
}

// ---- HD-08 & Public QR Verify: Student Applications ----
public class StudentApplication : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Guid StudentId { get; set; }
    public string RefId { get; set; } = string.Empty;
    public StudentApplicationType Type { get; set; } = StudentApplicationType.Bonafide;
    public string Subject { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public DateOnly? FromDate { get; set; }
    public DateOnly? ToDate { get; set; }
    public ApprovalStatus Status { get; set; } = ApprovalStatus.Pending;
    public string? HodRemarks { get; set; }
    public Guid? ReviewedByUserId { get; set; }
    public DateTimeOffset? ReviewedAt { get; set; }

    public Department Department { get; set; } = null!;
    public Student Student { get; set; } = null!;
}

// ---- HD-09: FYP Groups & OJT Oversight ----
public class FypGroup : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Guid CohortId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Domain { get; set; } = string.Empty;
    public string Abstract { get; set; } = string.Empty;
    public string MemberPrnsJson { get; set; } = "[]";
    public Guid? GuideFacultyId { get; set; }
    public decimal SimilarityScore { get; set; }
    public string? SimilarToTitle { get; set; }
    public FypStatus Status { get; set; } = FypStatus.Pending;
    public string? HodRemarks { get; set; }
    public DateTimeOffset? VivaDate { get; set; }
    public string? VivaRoom { get; set; }
    public decimal? VivaMarks { get; set; }

    public Department Department { get; set; } = null!;
    public Cohort Cohort { get; set; } = null!;
    public Faculty? GuideFaculty { get; set; }
}

public class OjtRecord : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Guid StudentId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string RoleTitle { get; set; } = string.Empty;
    public string? MentorName { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public decimal StipendInr { get; set; }
    public OjtStatus Status { get; set; } = OjtStatus.Ongoing;
    public string? CertificateUrl { get; set; }
    public string? Remarks { get; set; }

    public Department Department { get; set; } = null!;
    public Student Student { get; set; } = null!;
}

// ---- ST-01: One-Time Student Self-Registration (HOD Verification Gate) ----
public class StudentRegistrationRequest : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string CollegePrn { get; set; } = string.Empty;
    public string? UniversityPrn { get; set; }
    public string RollNo { get; set; } = string.Empty;
    public DateOnly Dob { get; set; }
    public Gender Gender { get; set; } = Gender.Male;
    public string Batch { get; set; } = "P1";
    public string AdmissionYear { get; set; } = "2026";
    public Guid CohortId { get; set; }
    public string GuardianName { get; set; } = string.Empty;
    public string GuardianRelation { get; set; } = "Parent";
    public string ParentPhone { get; set; } = string.Empty;
    public string? IdCardPhotoDataUrl { get; set; }
    public RegistrationStatus Status { get; set; } = RegistrationStatus.Pending;
    public string? HodRemarks { get; set; }
    public Guid? ReviewedByUserId { get; set; }
    public DateTimeOffset? ReviewedAt { get; set; }

    public Department Department { get; set; } = null!;
    public Cohort Cohort { get; set; } = null!;
}
