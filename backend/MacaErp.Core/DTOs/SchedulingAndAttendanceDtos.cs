using MacaErp.Core.Entities;

namespace MacaErp.Core.DTOs;

// ---- HD-10: Holidays Calendar ----
public record CreateHolidayRequest(DateOnly HolidayDate, string Label, CalendarEventType EventType, bool BlocksLectures = true);

public record HolidayDto(Guid Id, DateOnly HolidayDate, string Label, string EventType, bool BlocksLectures, int AffectedSlotsCount);

// ---- HD-06 / SF-04 / ST-05: Timetable ----
public record CreateTimetableSlotRequest(
    Guid SessionId,
    Guid AllocationId,
    short DayOfWeek,
    TimeOnly StartTime,
    TimeOnly EndTime,
    string RoomCode,
    SessionType SessionType,
    string? Batch,
    DateOnly EffectiveFrom,
    DateOnly EffectiveTo,
    string? OnlineUrl,
    bool ConfirmSoftWarnings = false,
    bool IsExtra = false,
    bool PublishImmediately = false);

public record CreateClassSwapRequest(
    Guid FromSlotId,
    Guid? ToSlotId,
    Guid TargetFacultyId,
    DateOnly SwapDate,
    string Reason);

public record RespondClassSwapRequest(bool Accept, string? Note);

public record ClassSwapDto(
    Guid Id,
    Guid FromSlotId,
    string FromSubjectCode,
    string FromSubjectName,
    string FromCohortLabel,
    short FromDayOfWeek,
    TimeOnly FromStartTime,
    TimeOnly FromEndTime,
    string FromRoomCode,
    Guid? ToSlotId,
    Guid RequestedByFacultyId,
    string RequestedByFacultyName,
    Guid TargetFacultyId,
    string TargetFacultyName,
    DateOnly SwapDate,
    string Reason,
    string TargetStatus,
    string HodStatus,
    string? HodRemarks,
    DateTimeOffset CreatedAt);

public record AttendanceEntryRowDto(
    Guid StudentId,
    string FullName,
    string RollNo,
    string CollegePrn,
    string Batch,
    string Status,
    string? UpdatedReason,
    DateTimeOffset UpdatedAt);

public record CancelSlotRequest(string Reason);

public record TimetableSlotDto(
    Guid Id,
    Guid SessionId,
    Guid AllocationId,
    string SubjectCode,
    string SubjectName,
    Guid CohortId,
    string CohortLabel,
    string? Batch,
    short DayOfWeek,
    TimeOnly StartTime,
    TimeOnly EndTime,
    string RoomCode,
    string SessionType,
    string? FacultyName,
    string? SubstituteFacultyName,
    string Status,
    DateOnly EffectiveFrom,
    DateOnly EffectiveTo,
    string? OnlineUrl,
    string? RescheduleNote,
    int Version);

// ---- SF-05 / SF-06 / ST-06 / HD-07: Attendance ----
public record AttendanceEntryInput(Guid StudentId, AttendanceStatus Status);

public record MarkAttendanceRequest(
    Guid SlotId,
    DateOnly SessionDate,
    SessionSource Source,
    short? UnitNo,
    string TopicCovered,
    List<AttendanceEntryInput> Entries);

public record EditAttendanceEntryRequest(Guid StudentId, AttendanceStatus NewStatus, string Reason);

public record CreateAttendanceEditRequestDto(Guid StudentId, AttendanceStatus NewStatus, string Reason);

public record ReviewEditRequestDto(bool Approve, string? HodRemarks);

public record UpdateDeptPolicyRequest(
    decimal AttendanceThresholdPct,
    decimal CriticalBandPct,
    bool DlCapEnabled,
    decimal DlCapPct,
    int LockWindowHrs,
    bool AllowUndertaking);

public record DeptPolicyDto(
    decimal AttendanceThresholdPct,
    decimal CriticalBandPct,
    bool DlCapEnabled,
    decimal DlCapPct,
    int LockWindowHrs,
    bool AllowUndertaking);

public record SubjectAttendanceBreakdownDto(
    Guid SubjectId,
    string SubjectCode,
    string SubjectName,
    int Present,
    int DutyLeaveRaw,
    int DutyLeaveCredited,
    int Absent,
    int Conducted,
    decimal Percentage,
    bool IsShortage,
    int? ClassesNeededForTarget,
    int SafeToMissBuffer);

public record StudentAttendanceSummaryDto(
    Guid StudentId,
    string CollegePrn,
    string FullName,
    decimal ThresholdPct,
    bool DlCapEnabled,
    int OverallPresent,
    int OverallDutyLeaveRaw,
    int OverallDutyLeaveCredited,
    int OverallAbsent,
    int OverallConducted,
    decimal OverallPercentage,
    bool IsShortage,
    bool IsCritical,
    int? ClassesNeededForTarget,
    int SafeToMissBuffer,
    List<SubjectAttendanceBreakdownDto> Subjects);

public record AttendanceSessionSummaryDto(
    Guid Id,
    Guid SlotId,
    DateOnly SessionDate,
    string SubjectCode,
    string SubjectName,
    string CohortLabel,
    string? Batch,
    string Source,
    short? UnitNo,
    string TopicCovered,
    DateTimeOffset MarkedAt,
    DateTimeOffset LockExpiresAtUtc,
    bool IsLocked,
    int PresentCount,
    int AbsentCount,
    int DutyLeaveCount);
