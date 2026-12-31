namespace MacaErp.Core.Entities;

/// <summary>
/// Live departmental attendance &amp; policy configuration (HD-07). 1 row per department.
/// </summary>
public class DeptSettings : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public decimal AttendanceThresholdPct { get; set; } = 75.00m;
    public decimal CriticalBandPct { get; set; } = 65.00m;
    public bool DlCapEnabled { get; set; } = false;
    public decimal DlCapPct { get; set; } = 15.00m;
    public int LockWindowHrs { get; set; } = 48;
    public bool AllowUndertaking { get; set; } = true;
}

/// <summary>
/// Master Timetable Slot (HD-06 / SF-04 / ST-05).
/// Batch == NULL means whole-division Theory lecture (conflicts with all P1–P3 practical batches).
/// </summary>
public class TimetableSlot : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;
    public Guid SessionId { get; set; }                      // Academic Session
    public AcademicSession Session { get; set; } = null!;
    public Guid AllocationId { get; set; }
    public SubjectAllocation Allocation { get; set; } = null!;

    public short DayOfWeek { get; set; }                     // 1=Mon .. 6=Sat
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = string.Empty;     // e.g. CS-101, Lab-1
    public SessionType SessionType { get; set; } = SessionType.Theory;
    public string? Batch { get; set; }                       // NULL = full division
    public DateOnly EffectiveFrom { get; set; }
    public DateOnly EffectiveTo { get; set; }
    public TimetableSlotStatus Status { get; set; } = TimetableSlotStatus.Draft;
    public Guid? SubstituteFacultyId { get; set; }
    public Faculty? SubstituteFaculty { get; set; }
    public string? OnlineUrl { get; set; }
    public string? RescheduleNote { get; set; }
    public int Version { get; set; } = 1;
}

/// <summary>
/// One conducted lecture/practical roll-call session (SF-05 / SF-06).
/// UNIQUE(slot_id, session_date) prevents duplicate attendance marking (HTTP 409).
/// </summary>
public class AttendanceSession : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;
    public Guid AcademicSessionId { get; set; }
    public AcademicSession AcademicSession { get; set; } = null!;
    public Guid SlotId { get; set; }
    public TimetableSlot Slot { get; set; } = null!;
    public DateOnly SessionDate { get; set; }

    // Snapshot fields prevent historical drift if faculty/subject reallocates later
    public Guid SubjectId { get; set; }
    public Subject Subject { get; set; } = null!;
    public Guid CohortId { get; set; }
    public Cohort Cohort { get; set; } = null!;
    public Guid FacultyId { get; set; }
    public Faculty Faculty { get; set; } = null!;
    public string? Batch { get; set; }
    public SessionType SessionType { get; set; }
    public SessionSource Source { get; set; } = SessionSource.Regular;
    public short? UnitNo { get; set; }
    public string TopicCovered { get; set; } = string.Empty;

    public DateTimeOffset MarkedAt { get; set; } = DateTimeOffset.UtcNow;
    public bool IsLocked { get; set; }
    public DateTimeOffset? LockedAt { get; set; }
    public int Version { get; set; } = 1;

    public ICollection<AttendanceEntry> Entries { get; set; } = [];
}

/// <summary>
/// Individual student mark inside an AttendanceSession. Composite PK(session_id, student_id).
/// </summary>
public class AttendanceEntry
{
    public Guid SessionId { get; set; }
    public AttendanceSession Session { get; set; } = null!;
    public Guid StudentId { get; set; }
    public Student Student { get; set; } = null!;

    public AttendanceStatus Status { get; set; }
    public Guid? LinkedAppId { get; set; }                   // Duty Leave approval reference
    public string? UpdatedReason { get; set; }
    public Guid? UpdatedBy { get; set; }
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Formal post-lock attendance edit request routed to HOD queue after 48h auto-lock (SF-06 / HD-08).
/// </summary>
public class AttendanceEditRequest : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Guid AttendanceSessionId { get; set; }
    public AttendanceSession AttendanceSession { get; set; } = null!;
    public Guid StudentId { get; set; }
    public Student Student { get; set; } = null!;
    public Guid RequestedByUserId { get; set; }

    public AttendanceStatus OldStatus { get; set; }
    public AttendanceStatus NewStatus { get; set; }
    public string Reason { get; set; } = string.Empty;
    public EditRequestStatus Status { get; set; } = EditRequestStatus.Pending;
    public string? HodRemarks { get; set; }
    public Guid? ReviewedByUserId { get; set; }
    public DateTimeOffset? ReviewedAt { get; set; }
}

/// <summary>
/// Faculty Class Swap Request — routed through target faculty &amp; HOD approval.
/// Approved swaps surface automatically inside student &amp; staff GET /api/v1/timetable/me.
/// </summary>
public class ClassSwapRequest : BaseEntity
{
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;
    public Guid FromSlotId { get; set; }
    public TimetableSlot FromSlot { get; set; } = null!;
    public Guid? ToSlotId { get; set; }
    public TimetableSlot? ToSlot { get; set; }
    public Guid RequestedByFacultyId { get; set; }
    public Faculty RequestedByFaculty { get; set; } = null!;
    public Guid TargetFacultyId { get; set; }
    public Faculty TargetFaculty { get; set; } = null!;
    public DateOnly SwapDate { get; set; }
    public string Reason { get; set; } = string.Empty;
    public ProxyResponseStatus TargetStatus { get; set; } = ProxyResponseStatus.Pending;
    public ApprovalStatus HodStatus { get; set; } = ApprovalStatus.Pending;
    public string? HodRemarks { get; set; }
    public Guid? ReviewedByUserId { get; set; }
    public DateTimeOffset? ReviewedAt { get; set; }
}
