namespace MacaErp.Core.Entities;

public enum UserRole
{
    Student,
    Staff,
    Hod
}

public enum AcademicTerm
{
    Odd,
    Even
}

public enum ProgrammeCode
{
    BCA,
    BCS
}

public enum StudyYear
{
    FY,
    SY,
    TY
}

public enum CalendarEventType
{
    Holiday,
    Exam,
    Event
}

public enum SubjectType
{
    Theory,
    Practical,
    Both
}

public enum NepCategory
{
    Major,
    Minor,
    OE,
    VSC,
    SEC,
    AEC,
    IKS,
    CC,
    OJT,
    FP
}

public enum Gender
{
    Male,
    Female,
    Other
}

public enum StudentStatus
{
    Active,
    Probation,
    Detained,
    Alumni
}

public enum FacultyStatus
{
    Active,
    OnLeave,
    Relieved
}

public enum TimetableSlotStatus
{
    Draft,
    Published,
    Cancelled,
    Rescheduled
}

public enum SessionSource
{
    Regular,
    Extra,
    Makeup,
    Cancelled
}

public enum SessionType
{
    Theory,
    Practical
}

public enum AttendanceStatus
{
    Present,
    Absent,
    DutyLeave,
    Excused
}

public enum EditRequestStatus
{
    Pending,
    Approved,
    Rejected
}

public enum MaterialCategory
{
    Notes,
    Syllabus,
    Manual,
    PYQ,
    PPT,
    Link
}

public enum AssignmentType
{
    Assignment,
    Practical,
    LabJournal
}

public enum AssignmentStatus
{
    Draft,
    Published,
    Closed
}

public enum SubmissionStatus
{
    Submitted,
    Evaluated,
    ResubmissionRequired
}

public enum NoticeCategory
{
    Pinned,
    Academic,
    Attendance,
    Timetable,
    Assignment,
    Exam,
    Event
}

// Module 5 & 6 enums
public enum LleQuestionType
{
    Mcq,
    Short,
    Code
}

public enum LleAttemptStatus
{
    InProgress,
    Submitted,
    Graded
}

public enum LabPcStatus
{
    Working,
    Faulty,
    UnderRepair
}

public enum StaffLeaveType
{
    Casual,
    Medical,
    Duty,
    Earned
}

public enum ProxyResponseStatus
{
    Pending,
    Accepted,
    Declined
}

public enum ApprovalStatus
{
    Pending,
    Approved,
    Rejected
}

public enum StudentApplicationType
{
    Bonafide,
    DutyLeave,
    Leave
}

public enum FypStatus
{
    Pending,
    Approved,
    RevisionRequired
}

public enum OjtStatus
{
    Applied,
    Ongoing,
    Completed
}

public enum RegistrationStatus
{
    Pending,
    Approved,
    Rejected
}
