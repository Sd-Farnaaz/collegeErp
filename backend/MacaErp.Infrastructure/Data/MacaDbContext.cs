using MacaErp.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace MacaErp.Infrastructure.Data;

/// <summary>
/// Primary EF Core 8 DbContext for MACA ERP (Neon PostgreSQL 16).
/// Module 1: Scope, Calendar, Users, Refresh Tokens, Immutable Audit Logs.
/// Module 2: Subjects, Faculty, Students, Student Enrolments, Subject Allocations.
/// </summary>
public class MacaDbContext(DbContextOptions<MacaDbContext> options) : DbContext(options)
{
    // Module 1
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<AcademicSession> AcademicSessions => Set<AcademicSession>();
    public DbSet<Cohort> Cohorts => Set<Cohort>();
    public DbSet<HolidayCalendarEntry> HolidaysCalendar => Set<HolidayCalendarEntry>();
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    // Module 2
    public DbSet<Subject> Subjects => Set<Subject>();
    public DbSet<Faculty> Faculty => Set<Faculty>();
    public DbSet<Student> Students => Set<Student>();
    public DbSet<StudentEnrolment> StudentEnrolments => Set<StudentEnrolment>();
    public DbSet<SubjectAllocation> SubjectAllocations => Set<SubjectAllocation>();

    // Module 3
    public DbSet<DeptSettings> DeptSettings => Set<DeptSettings>();
    public DbSet<TimetableSlot> TimetableSlots => Set<TimetableSlot>();
    public DbSet<AttendanceSession> AttendanceSessions => Set<AttendanceSession>();
    public DbSet<AttendanceEntry> AttendanceEntries => Set<AttendanceEntry>();
    public DbSet<AttendanceEditRequest> AttendanceEditRequests => Set<AttendanceEditRequest>();
    public DbSet<ClassSwapRequest> ClassSwapRequests => Set<ClassSwapRequest>();

    // Module 4
    public DbSet<SyllabusUnit> SyllabusUnits => Set<SyllabusUnit>();
    public DbSet<StudyMaterial> StudyMaterials => Set<StudyMaterial>();
    public DbSet<Assignment> Assignments => Set<Assignment>();
    public DbSet<AssignmentSubmission> AssignmentSubmissions => Set<AssignmentSubmission>();
    public DbSet<Notice> Notices => Set<Notice>();
    public DbSet<NoticeReadReceipt> NoticeReadReceipts => Set<NoticeReadReceipt>();
    public DbSet<AdmissionPoster> AdmissionPosters => Set<AdmissionPoster>();

    // Modules 5 & 6
    public DbSet<PasswordResetOtp> PasswordResetOtps => Set<PasswordResetOtp>();
    public DbSet<LleAssessment> LleAssessments => Set<LleAssessment>();
    public DbSet<LleQuestion> LleQuestions => Set<LleQuestion>();
    public DbSet<LleAttempt> LleAttempts => Set<LleAttempt>();
    public DbSet<LabPc> LabPcs => Set<LabPc>();
    public DbSet<StaffLeaveRequest> StaffLeaveRequests => Set<StaffLeaveRequest>();
    public DbSet<StudentApplication> StudentApplications => Set<StudentApplication>();
    public DbSet<FypGroup> FypGroups => Set<FypGroup>();
    public DbSet<OjtRecord> OjtRecords => Set<OjtRecord>();
    public DbSet<StudentRegistrationRequest> StudentRegistrationRequests => Set<StudentRegistrationRequest>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);

        // 1. departments
        b.Entity<Department>(e =>
        {
            e.ToTable("departments");
            e.Property(x => x.Code).HasMaxLength(20).IsRequired();
            e.Property(x => x.Name).HasMaxLength(120).IsRequired();
            e.HasIndex(x => x.Code).IsUnique();
        });

        // 2. academic_sessions
        b.Entity<AcademicSession>(e =>
        {
            e.ToTable("academic_sessions");
            e.Property(x => x.SessionLabel).HasMaxLength(20).IsRequired();
            e.Property(x => x.Term).HasConversion<string>().HasMaxLength(10);
            e.HasIndex(x => new { x.DepartmentId, x.SessionLabel, x.Term }).IsUnique();
            e.HasOne(x => x.Department).WithMany(d => d.AcademicSessions).HasForeignKey(x => x.DepartmentId);
        });

        // 3. cohorts
        b.Entity<Cohort>(e =>
        {
            e.ToTable("cohorts");
            e.Property(x => x.ProgrammeCode).HasConversion<string>().HasMaxLength(10);
            e.Property(x => x.Year).HasConversion<string>().HasMaxLength(5);
            e.HasIndex(x => new { x.DepartmentId, x.ProgrammeCode, x.Year, x.Semester, x.Division }).IsUnique();
            e.HasOne(x => x.Department).WithMany(d => d.Cohorts).HasForeignKey(x => x.DepartmentId);
        });

        // 4. holidays_calendar
        b.Entity<HolidayCalendarEntry>(e =>
        {
            e.ToTable("holidays_calendar");
            e.Property(x => x.Label).HasMaxLength(100).IsRequired();
            e.Property(x => x.EventType).HasConversion<string>().HasMaxLength(15);
            e.HasIndex(x => new { x.DepartmentId, x.HolidayDate }).IsUnique();
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
        });

        // 5. users
        b.Entity<User>(e =>
        {
            e.ToTable("users");
            e.Property(x => x.Role).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.LoginId).HasMaxLength(40).IsRequired();
            e.Property(x => x.Email).HasMaxLength(160).IsRequired();
            e.Property(x => x.FullName).HasMaxLength(120).IsRequired();
            e.Property(x => x.PasswordHash).IsRequired();
            e.HasIndex(x => x.LoginId).IsUnique();
            e.HasIndex(x => x.Email).IsUnique();
            e.HasOne(x => x.Department).WithMany(d => d.Users).HasForeignKey(x => x.DepartmentId);
        });

        // 6. refresh_tokens
        b.Entity<RefreshToken>(e =>
        {
            e.ToTable("refresh_tokens");
            e.Property(x => x.TokenHash).HasMaxLength(64).IsRequired();
            e.Property(x => x.DeviceLabel).HasMaxLength(160);
            e.Property(x => x.IpAddress).HasMaxLength(64);
            e.HasIndex(x => x.TokenHash).IsUnique();
            e.HasIndex(x => new { x.UserId, x.ExpiresAt });
            e.HasOne(x => x.User).WithMany(u => u.RefreshTokens).HasForeignKey(x => x.UserId);
        });

        // 7. audit_logs (APPEND-ONLY · IMMUTABLE)
        b.Entity<AuditLog>(e =>
        {
            e.ToTable("audit_logs");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).UseIdentityByDefaultColumn();
            e.Property(x => x.ActorRole).HasMaxLength(20).IsRequired();
            e.Property(x => x.Action).HasMaxLength(60).IsRequired();
            e.Property(x => x.EntityType).HasMaxLength(50).IsRequired();
            e.Property(x => x.IpAddress).HasMaxLength(64);
            e.Property(x => x.Reason).HasMaxLength(300);
            e.Property(x => x.BeforeJson).HasColumnType("jsonb");
            e.Property(x => x.AfterJson).HasColumnType("jsonb");
            e.HasIndex(x => new { x.EntityType, x.EntityId, x.CreatedAt });
        });

        // 8. subjects (HD-02)
        b.Entity<Subject>(e =>
        {
            e.ToTable("subjects");
            e.Property(x => x.Code).HasMaxLength(20).IsRequired();
            e.Property(x => x.Name).HasMaxLength(120).IsRequired();
            e.Property(x => x.ShortName).HasMaxLength(20).IsRequired();
            e.Property(x => x.ProgrammeCode).HasConversion<string>().HasMaxLength(10);
            e.Property(x => x.Year).HasConversion<string>().HasMaxLength(5);
            e.Property(x => x.SubjectType).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.NepCategory).HasConversion<string>().HasMaxLength(10);
            e.Property(x => x.Credits).HasPrecision(4, 1);
            e.HasIndex(x => new { x.DepartmentId, x.Code }).IsUnique();
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
        });

        // 9. faculty (HD-04)
        b.Entity<Faculty>(e =>
        {
            e.ToTable("faculty");
            e.Property(x => x.EmployeeId).HasMaxLength(25).IsRequired();
            e.Property(x => x.FullName).HasMaxLength(120).IsRequired();
            e.Property(x => x.Designation).HasMaxLength(80).IsRequired();
            e.Property(x => x.OfficeRoom).HasMaxLength(30);
            e.Property(x => x.Qualification).HasMaxLength(160);
            e.Property(x => x.Specialization).HasMaxLength(200);
            e.Property(x => x.Phone).HasMaxLength(15).IsRequired();
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(15);
            e.HasIndex(x => x.EmployeeId).IsUnique();
            e.HasIndex(x => x.UserId).IsUnique();
            e.HasOne(x => x.User).WithOne().HasForeignKey<Faculty>(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
        });

        // 10. students (HD-03)
        b.Entity<Student>(e =>
        {
            e.ToTable("students");
            e.Property(x => x.CollegePrn).HasMaxLength(30).IsRequired();
            e.Property(x => x.UniversityPrn).HasMaxLength(30);
            e.Property(x => x.RollNo).HasMaxLength(15).IsRequired();
            e.Property(x => x.FullName).HasMaxLength(120).IsRequired();
            e.Property(x => x.Gender).HasConversion<string>().HasMaxLength(12);
            e.Property(x => x.BloodGroup).HasMaxLength(6);
            e.Property(x => x.Batch).HasMaxLength(4).IsRequired();
            e.Property(x => x.AdmissionYear).HasMaxLength(4).IsRequired();
            e.Property(x => x.Phone).HasMaxLength(15).IsRequired();
            e.Property(x => x.City).HasMaxLength(80);
            e.Property(x => x.GuardianName).HasMaxLength(100);
            e.Property(x => x.GuardianRelation).HasMaxLength(30);
            e.Property(x => x.ParentPhone).HasMaxLength(15);
            e.Property(x => x.FundingType).HasMaxLength(40);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(15);
            e.HasIndex(x => x.CollegePrn).IsUnique();
            e.HasIndex(x => x.UserId).IsUnique();
            e.HasIndex(x => new { x.DepartmentId, x.CohortId, x.Batch });
            e.HasOne(x => x.User).WithOne().HasForeignKey<Student>(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Cohort).WithMany().HasForeignKey(x => x.CohortId).OnDelete(DeleteBehavior.Restrict);
        });

        // 11. student_enrolments (Historical preservation per session)
        b.Entity<StudentEnrolment>(e =>
        {
            e.ToTable("student_enrolments");
            e.Property(x => x.Batch).HasMaxLength(4).IsRequired();
            e.Property(x => x.RollNo).HasMaxLength(15).IsRequired();
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(15);
            e.HasIndex(x => new { x.StudentId, x.SessionId }).IsUnique();
            e.HasOne(x => x.Student).WithMany(s => s.Enrolments).HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Session).WithMany().HasForeignKey(x => x.SessionId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Cohort).WithMany().HasForeignKey(x => x.CohortId).OnDelete(DeleteBehavior.Restrict);
        });

        // 12. subject_allocations (HD-05)
        b.Entity<SubjectAllocation>(e =>
        {
            e.ToTable("subject_allocations");
            e.Property(x => x.Batch).HasMaxLength(4);
            e.Property(x => x.OverrideNote).HasMaxLength(300);
            // Distinct index including nullable batch (PostgreSQL NULLS NOT DISTINCT via SQL or filtered indexes)
            e.HasIndex(x => new { x.SessionId, x.SubjectId, x.CohortId, x.Batch }).IsUnique();
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Session).WithMany().HasForeignKey(x => x.SessionId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Subject).WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Cohort).WithMany().HasForeignKey(x => x.CohortId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.TheoryFaculty).WithMany().HasForeignKey(x => x.TheoryFacultyId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.LabFaculty).WithMany().HasForeignKey(x => x.LabFacultyId).OnDelete(DeleteBehavior.Restrict);
        });

        // 13. dept_settings (HD-07)
        b.Entity<DeptSettings>(e =>
        {
            e.ToTable("dept_settings");
            e.Property(x => x.AttendanceThresholdPct).HasPrecision(5, 2);
            e.Property(x => x.CriticalBandPct).HasPrecision(5, 2);
            e.Property(x => x.DlCapPct).HasPrecision(5, 2);
            e.HasIndex(x => x.DepartmentId).IsUnique();
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
        });

        // 14. timetable_slots (HD-06)
        b.Entity<TimetableSlot>(e =>
        {
            e.ToTable("timetable_slots");
            e.Property(x => x.RoomCode).HasMaxLength(25).IsRequired();
            e.Property(x => x.SessionType).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.Batch).HasMaxLength(4);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.RescheduleNote).HasMaxLength(250);
            e.HasIndex(x => new { x.SessionId, x.DayOfWeek, x.RoomCode });
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Session).WithMany().HasForeignKey(x => x.SessionId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Allocation).WithMany().HasForeignKey(x => x.AllocationId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.SubstituteFaculty).WithMany().HasForeignKey(x => x.SubstituteFacultyId).OnDelete(DeleteBehavior.Restrict);
        });

        // 15. attendance_sessions (SF-05 / SF-06)
        b.Entity<AttendanceSession>(e =>
        {
            e.ToTable("attendance_sessions");
            e.Property(x => x.Batch).HasMaxLength(4);
            e.Property(x => x.SessionType).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.Source).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.TopicCovered).HasMaxLength(200).IsRequired();
            // Blueprint guard: prevents double roll call on same slot + date (HTTP 409)
            e.HasIndex(x => new { x.SlotId, x.SessionDate }).IsUnique();
            e.HasIndex(x => new { x.CohortId, x.SubjectId, x.SessionDate });
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.AcademicSession).WithMany().HasForeignKey(x => x.AcademicSessionId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Slot).WithMany().HasForeignKey(x => x.SlotId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Subject).WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Cohort).WithMany().HasForeignKey(x => x.CohortId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Faculty).WithMany().HasForeignKey(x => x.FacultyId).OnDelete(DeleteBehavior.Restrict);
        });

        // 16. attendance_entries (Composite PK)
        b.Entity<AttendanceEntry>(e =>
        {
            e.ToTable("attendance_entries");
            e.HasKey(x => new { x.SessionId, x.StudentId });
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.UpdatedReason).HasMaxLength(250);
            e.HasIndex(x => new { x.StudentId, x.SessionId });
            e.HasOne(x => x.Session).WithMany(s => s.Entries).HasForeignKey(x => x.SessionId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
        });

        // 17. attendance_edit_requests (Post-Lock HOD Queue)
        b.Entity<AttendanceEditRequest>(e =>
        {
            e.ToTable("attendance_edit_requests");
            e.Property(x => x.OldStatus).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.NewStatus).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.Reason).HasMaxLength(300).IsRequired();
            e.Property(x => x.HodRemarks).HasMaxLength(300);
            e.HasOne(x => x.AttendanceSession).WithMany().HasForeignKey(x => x.AttendanceSessionId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
        });

        // 18. syllabus_units (SF-03 / ST-04)
        b.Entity<SyllabusUnit>(e =>
        {
            e.ToTable("syllabus_units");
            e.Property(x => x.Title).HasMaxLength(160).IsRequired();
            e.Property(x => x.TopicsJson).HasColumnType("jsonb");
            e.Property(x => x.Pedagogy).HasMaxLength(40);
            e.Property(x => x.Remarks).HasMaxLength(300);
            e.HasIndex(x => new { x.SubjectId, x.UnitNo }).IsUnique();
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Subject).WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Cascade);
        });

        // 19. study_materials (ST-07 / SF-07)
        b.Entity<StudyMaterial>(e =>
        {
            e.ToTable("study_materials");
            e.Property(x => x.Category).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.Title).HasMaxLength(180).IsRequired();
            e.Property(x => x.MimeType).HasMaxLength(120);
            e.Property(x => x.Sha256).HasMaxLength(64);
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Subject).WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Cascade);
        });

        // 20. assignments (ST-08 / SF-08)
        b.Entity<Assignment>(e =>
        {
            e.ToTable("assignments");
            e.Property(x => x.Batch).HasMaxLength(4);
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.Title).HasMaxLength(180).IsRequired();
            e.Property(x => x.MaxMarks).HasPrecision(6, 2);
            e.Property(x => x.LatePenaltyPct).HasPrecision(5, 2);
            e.Property(x => x.RubricJson).HasColumnType("jsonb");
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Subject).WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Cohort).WithMany().HasForeignKey(x => x.CohortId).OnDelete(DeleteBehavior.Restrict);
        });

        // 21. assignment_submissions (Versioned History T-09)
        b.Entity<AssignmentSubmission>(e =>
        {
            e.ToTable("assignment_submissions");
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(25);
            e.Property(x => x.RawMarks).HasPrecision(6, 2);
            e.Property(x => x.FinalMarks).HasPrecision(6, 2);
            e.Property(x => x.RubricScoresJson).HasColumnType("jsonb");
            e.Property(x => x.NormalizedGithubUrl).HasMaxLength(300);
            // Blueprint guard: never overwrite attempt N-1
            e.HasIndex(x => new { x.AssignmentId, x.StudentId, x.AttemptNo }).IsUnique();
            e.HasIndex(x => new { x.AssignmentId, x.IsLatest });
            e.HasOne(x => x.Assignment).WithMany(a => a.Submissions).HasForeignKey(x => x.AssignmentId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
        });

        // 22. notices & 23. notice_read_receipts (ST-15)
        b.Entity<Notice>(e =>
        {
            e.ToTable("notices");
            e.Property(x => x.Category).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.Property(x => x.AudienceFilterJson).HasColumnType("jsonb");
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
        });

        b.Entity<NoticeReadReceipt>(e =>
        {
            e.ToTable("notice_read_receipts");
            e.HasKey(x => new { x.NoticeId, x.UserId });
            e.HasOne(x => x.Notice).WithMany(n => n.ReadReceipts).HasForeignKey(x => x.NoticeId).OnDelete(DeleteBehavior.Cascade);
        });

        // 24. admission_posters (HD-12)
        b.Entity<AdmissionPoster>(e =>
        {
            e.ToTable("admission_posters");
            e.Property(x => x.Title).HasMaxLength(180).IsRequired();
            e.Property(x => x.Subtitle).HasMaxLength(240);
            e.Property(x => x.ProgrammeHighlight).HasMaxLength(80);
            e.Property(x => x.ContactPhone).HasMaxLength(25);
            e.Property(x => x.ContactEmail).HasMaxLength(120);
            e.Property(x => x.ThemeVariant).HasMaxLength(40);
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
        });

        // 25. password_reset_otps (ST-01)
        b.Entity<PasswordResetOtp>(e =>
        {
            e.ToTable("password_reset_otps");
            e.Property(x => x.OtpHash).HasMaxLength(64).IsRequired();
            e.HasIndex(x => new { x.UserId, x.ExpiresAt });
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // 26. lle_assessments / 27. lle_questions / 28. lle_attempts (ST-09 & SF-09)
        b.Entity<LleAssessment>(e =>
        {
            e.ToTable("lle_assessments");
            e.Property(x => x.Title).HasMaxLength(180).IsRequired();
            e.Property(x => x.MaxMarks).HasPrecision(6, 2);
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Subject).WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Cohort).WithMany().HasForeignKey(x => x.CohortId).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<LleQuestion>(e =>
        {
            e.ToTable("lle_questions");
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(15);
            e.Property(x => x.OptionsJson).HasColumnType("jsonb");
            e.Property(x => x.Marks).HasPrecision(5, 2);
            e.HasIndex(x => new { x.AssessmentId, x.OrderNo });
            e.HasOne(x => x.Assessment).WithMany(a => a.Questions).HasForeignKey(x => x.AssessmentId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<LleAttempt>(e =>
        {
            e.ToTable("lle_attempts");
            e.Property(x => x.AnswersJson).HasColumnType("jsonb");
            e.Property(x => x.AutoScore).HasPrecision(6, 2);
            e.Property(x => x.ManualScore).HasPrecision(6, 2);
            e.Property(x => x.TotalScore).HasPrecision(6, 2);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(x => new { x.AssessmentId, x.StudentId }).IsUnique();
            e.HasOne(x => x.Assessment).WithMany(a => a.Attempts).HasForeignKey(x => x.AssessmentId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
        });

        // 29. lab_pcs (ST-12)
        b.Entity<LabPc>(e =>
        {
            e.ToTable("lab_pcs");
            e.Property(x => x.LabCode).HasMaxLength(25).IsRequired();
            e.Property(x => x.Label).HasMaxLength(40).IsRequired();
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.FaultSummary).HasMaxLength(300);
            e.Property(x => x.ResolutionNote).HasMaxLength(300);
            e.HasIndex(x => new { x.DepartmentId, x.LabCode, x.SeatNo }).IsUnique();
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
        });

        // 30. staff_leave_requests (SF-15)
        b.Entity<StaffLeaveRequest>(e =>
        {
            e.ToTable("staff_leave_requests");
            e.Property(x => x.LeaveType).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.ProxyStatus).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.HodStatus).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Reason).HasMaxLength(400).IsRequired();
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Faculty).WithMany().HasForeignKey(x => x.FacultyId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.ProxyFaculty).WithMany().HasForeignKey(x => x.ProxyFacultyId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.TargetSlot).WithMany().HasForeignKey(x => x.TargetSlotId).OnDelete(DeleteBehavior.SetNull);
        });

        // 31. student_applications (HD-08 & QR Verify)
        b.Entity<StudentApplication>(e =>
        {
            e.ToTable("student_applications");
            e.Property(x => x.RefId).HasMaxLength(35).IsRequired();
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Subject).HasMaxLength(160).IsRequired();
            e.Property(x => x.Reason).HasMaxLength(500).IsRequired();
            e.HasIndex(x => x.RefId).IsUnique();
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
        });

        // 32. fyp_groups & 33. ojt_records (HD-09)
        b.Entity<FypGroup>(e =>
        {
            e.ToTable("fyp_groups");
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.Property(x => x.Domain).HasMaxLength(80);
            e.Property(x => x.MemberPrnsJson).HasColumnType("jsonb");
            e.Property(x => x.SimilarityScore).HasPrecision(5, 2);
            e.Property(x => x.VivaMarks).HasPrecision(6, 2);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(25);
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Cohort).WithMany().HasForeignKey(x => x.CohortId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.GuideFaculty).WithMany().HasForeignKey(x => x.GuideFacultyId).OnDelete(DeleteBehavior.SetNull);
        });

        b.Entity<OjtRecord>(e =>
        {
            e.ToTable("ojt_records");
            e.Property(x => x.CompanyName).HasMaxLength(160).IsRequired();
            e.Property(x => x.RoleTitle).HasMaxLength(120).IsRequired();
            e.Property(x => x.StipendInr).HasPrecision(10, 2);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
        });

        // 34. student_registration_requests (ST-01 One-Time Self-Registration w/ HOD Verification Gate)
        b.Entity<StudentRegistrationRequest>(e =>
        {
            e.ToTable("student_registration_requests");
            e.Property(x => x.FullName).HasMaxLength(120).IsRequired();
            e.Property(x => x.Email).HasMaxLength(160).IsRequired();
            e.Property(x => x.PasswordHash).IsRequired();
            e.Property(x => x.Phone).HasMaxLength(15).IsRequired();
            e.Property(x => x.CollegePrn).HasMaxLength(30).IsRequired();
            e.Property(x => x.UniversityPrn).HasMaxLength(30);
            e.Property(x => x.RollNo).HasMaxLength(15).IsRequired();
            e.Property(x => x.Gender).HasConversion<string>().HasMaxLength(12);
            e.Property(x => x.Batch).HasMaxLength(4).IsRequired();
            e.Property(x => x.AdmissionYear).HasMaxLength(4).IsRequired();
            e.Property(x => x.GuardianName).HasMaxLength(100).IsRequired();
            e.Property(x => x.GuardianRelation).HasMaxLength(30).IsRequired();
            e.Property(x => x.ParentPhone).HasMaxLength(15).IsRequired();
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.HodRemarks).HasMaxLength(400);
            e.HasIndex(x => new { x.DepartmentId, x.Status, x.CreatedAt });
            e.HasIndex(x => x.Email);
            e.HasIndex(x => x.CollegePrn);
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.Cohort).WithMany().HasForeignKey(x => x.CohortId).OnDelete(DeleteBehavior.Restrict);
        });

        // 35. class_swap_requests (SF-04 / HD-06 / ST-05 Class Swap Workflow)
        b.Entity<ClassSwapRequest>(e =>
        {
            e.ToTable("class_swap_requests");
            e.Property(x => x.TargetStatus).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.HodStatus).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Reason).HasMaxLength(400).IsRequired();
            e.Property(x => x.HodRemarks).HasMaxLength(400);
            e.HasIndex(x => new { x.DepartmentId, x.SwapDate, x.HodStatus });
            e.HasOne(x => x.Department).WithMany().HasForeignKey(x => x.DepartmentId);
            e.HasOne(x => x.FromSlot).WithMany().HasForeignKey(x => x.FromSlotId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.ToSlot).WithMany().HasForeignKey(x => x.ToSlotId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.RequestedByFaculty).WithMany().HasForeignKey(x => x.RequestedByFacultyId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.TargetFaculty).WithMany().HasForeignKey(x => x.TargetFacultyId).OnDelete(DeleteBehavior.Restrict);
        });
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAt = now;
                entry.Entity.UpdatedAt = now;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
            }
        }

        foreach (var entry in ChangeTracker.Entries<AuditLog>())
        {
            if (entry.State is EntityState.Modified or EntityState.Deleted)
            {
                throw new InvalidOperationException("audit_logs is strictly append-only and cannot be modified or deleted.");
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}
