namespace MacaErp.Core.Entities;

public class Subject : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public string Code { get; set; } = string.Empty;       // e.g. BCA-301 (UNIQUE per dept)
    public string Name { get; set; } = string.Empty;
    public string ShortName { get; set; } = string.Empty;
    public ProgrammeCode ProgrammeCode { get; set; }
    public StudyYear Year { get; set; }
    public short Semester { get; set; }                      // 1..6
    public decimal Credits { get; set; }                     // e.g. 2.0 / 4.0
    public SubjectType SubjectType { get; set; }
    public NepCategory NepCategory { get; set; }
    public short TheoryHrsPerWeek { get; set; }
    public short PracticalHrsPerWeek { get; set; }
}

public class Faculty : BaseEntity
{
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public string EmployeeId { get; set; } = string.Empty;   // UNIQUE
    public string FullName { get; set; } = string.Empty;
    public string Designation { get; set; } = string.Empty;  // e.g. Assistant Professor
    public string? OfficeRoom { get; set; }
    public string Qualification { get; set; } = string.Empty;
    public string Specialization { get; set; } = string.Empty;
    public DateOnly JoiningDate { get; set; }
    public short MaxWeeklyLoad { get; set; } = 16;           // default 16 hrs/wk
    public string[] PermissionFlags { get; set; } = [];      // lab_incharge, class_coordinator, project_coord, event_coord
    public string Phone { get; set; } = string.Empty;
    public FacultyStatus Status { get; set; } = FacultyStatus.Active;
}

public class Student : BaseEntity
{
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public string CollegePrn { get; set; } = string.Empty;   // UNIQUE
    public string? UniversityPrn { get; set; }               // nullable for FY
    public string RollNo { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public DateOnly Dob { get; set; }
    public Gender Gender { get; set; }
    public string? BloodGroup { get; set; }
    public Guid CohortId { get; set; }
    public Cohort Cohort { get; set; } = null!;
    public string Batch { get; set; } = "P1";                // P1 | P2 | P3
    public string AdmissionYear { get; set; } = "2026";
    public DateOnly EnrolledOn { get; set; }                 // Prevents unfair past absences on mid-sem join
    public string Phone { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? City { get; set; }
    public string GuardianName { get; set; } = string.Empty;
    public string GuardianRelation { get; set; } = "Parent";
    public string ParentPhone { get; set; } = string.Empty;  // Masked unless HOD / Class Coord
    public string? AbcApaarIdEncrypted { get; set; }         // Optional, sensitive
    public string? FundingType { get; set; }
    public StudentStatus Status { get; set; } = StudentStatus.Active;

    public ICollection<StudentEnrolment> Enrolments { get; set; } = [];
}

/// <summary>
/// Preserves historical cohort membership per academic session (Blueprint Page 11).
/// Never overwrite past enrolments during semester promotion!
/// </summary>
public class StudentEnrolment : BaseEntity
{
    public Guid StudentId { get; set; }
    public Student Student { get; set; } = null!;
    public Guid SessionId { get; set; }
    public AcademicSession Session { get; set; } = null!;
    public Guid CohortId { get; set; }
    public Cohort Cohort { get; set; } = null!;
    public string Batch { get; set; } = "P1";
    public string RollNo { get; set; } = string.Empty;
    public StudentStatus Status { get; set; } = StudentStatus.Active;
}

public class SubjectAllocation : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;
    public Guid SessionId { get; set; }
    public AcademicSession Session { get; set; } = null!;
    public Guid SubjectId { get; set; }
    public Subject Subject { get; set; } = null!;
    public Guid CohortId { get; set; }
    public Cohort Cohort { get; set; } = null!;
    public string? Batch { get; set; }                       // NULL = whole division Theory
    public Guid? TheoryFacultyId { get; set; }
    public Faculty? TheoryFaculty { get; set; }
    public Guid? LabFacultyId { get; set; }
    public Faculty? LabFaculty { get; set; }
    public short WeeklyHrs { get; set; }
    public string? OverrideNote { get; set; }                // Required if weekly load > max_weekly_load
}
