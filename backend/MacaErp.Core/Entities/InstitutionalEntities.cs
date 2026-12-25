namespace MacaErp.Core.Entities;

public class Department : BaseEntity
{
    public string Code { get; set; } = string.Empty; // e.g. CS_APP (UNIQUE)
    public string Name { get; set; } = string.Empty; // Dept. of Computer Science & Applications

    public ICollection<AcademicSession> AcademicSessions { get; set; } = [];
    public ICollection<Cohort> Cohorts { get; set; } = [];
    public ICollection<User> Users { get; set; } = [];
}

public class AcademicSession : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public string SessionLabel { get; set; } = string.Empty; // e.g. 2026-27
    public AcademicTerm Term { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
}

public class Cohort : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public ProgrammeCode ProgrammeCode { get; set; }
    public StudyYear Year { get; set; }
    public short Semester { get; set; }         // 1..6
    public char Division { get; set; }          // A / B
    public string[] Batches { get; set; } = ["P1", "P2", "P3"];
    public int IntakeCap { get; set; } = 60;
    public Guid? CoordinatorId { get; set; }
}

public class HolidayCalendarEntry : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public DateOnly HolidayDate { get; set; }
    public string Label { get; set; } = string.Empty;
    public CalendarEventType EventType { get; set; } = CalendarEventType.Holiday;
    public bool BlocksLectures { get; set; } = true;
}
