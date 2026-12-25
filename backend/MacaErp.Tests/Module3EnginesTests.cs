using MacaErp.Core.Engines;
using MacaErp.Core.Entities;
using Xunit;

namespace MacaErp.Tests;

/// <summary>
/// Real mathematical &amp; conflict verification tests matching Master Blueprint v2.0 Page 19 (T-01..T-06).
/// </summary>
public class Module3EnginesTests
{
    [Fact]
    public void T01_Overall_Attendance_Uses_Totals_Never_Average_Of_Subject_Pcts()
    {
        // Blueprint example: Sub A 18/20 + Sub B 10/20 + Sub C 2/2 = 30/42 = 71.43% (NOT naive 80%)
        var entries = new List<AttendanceStatus>();
        entries.AddRange(Enumerable.Repeat(AttendanceStatus.Present, 18 + 10 + 2));
        entries.AddRange(Enumerable.Repeat(AttendanceStatus.Absent, 2 + 10 + 0));

        var m = AttendanceCalculator.Compute(entries, thresholdPct: 75m);

        Assert.Equal(42, m.ConductedTotal);
        Assert.Equal(30, m.CreditedTotal);
        Assert.Equal(71.43m, m.Percentage);
        Assert.True(m.IsShortage);
        // Recovery for 75% on 30/42: ceil((0.75*42 - 30)/0.25) = ceil(6) = 6 -> 36/48 = 75.00%
        Assert.Equal(6, m.ClassesNeededForTarget);
        Assert.Equal(0, m.SafeToMissBuffer);
    }

    [Fact]
    public void Attendance_Recovery_And_SafeBuffer_Match_Blueprint_Worked_Example()
    {
        // Sub A 18/20 + Sub B 10/20 = 28/40 = 70.00%, recovery for 75% = 8 consecutive classes
        var entries = Enumerable.Repeat(AttendanceStatus.Present, 28)
            .Concat(Enumerable.Repeat(AttendanceStatus.Absent, 12));

        var m = AttendanceCalculator.Compute(entries, thresholdPct: 75m);
        Assert.Equal(70.00m, m.Percentage);
        Assert.Equal(8, m.ClassesNeededForTarget);

        // 36/48 = 75.00% exact
        var recovered = Enumerable.Repeat(AttendanceStatus.Present, 36)
            .Concat(Enumerable.Repeat(AttendanceStatus.Absent, 12));
        var rm = AttendanceCalculator.Compute(recovered, thresholdPct: 75m);
        Assert.Equal(75.00m, rm.Percentage);
        Assert.False(rm.IsShortage);
        Assert.Equal(0, rm.ClassesNeededForTarget);
        Assert.Equal(0, rm.SafeToMissBuffer);
    }

    [Fact]
    public void Attendance_DlCap_Enforced_When_Enabled()
    {
        // 10 P + 6 DL + 4 A = 20 conducted; 15% cap -> floor(0.15*20) = 3 DL credited -> 13/20 = 65%
        var entries = Enumerable.Repeat(AttendanceStatus.Present, 10)
            .Concat(Enumerable.Repeat(AttendanceStatus.DutyLeave, 6))
            .Concat(Enumerable.Repeat(AttendanceStatus.Absent, 4));

        var m = AttendanceCalculator.Compute(entries, thresholdPct: 75m, dlCapEnabled: true, dlCapPct: 15m);
        Assert.Equal(6, m.DutyLeaveRawCount);
        Assert.Equal(3, m.DutyLeaveCreditedCount);
        Assert.Equal(65.00m, m.Percentage);
    }

    [Fact]
    public void T06_Parallel_Batches_Allowed_WholeDiv_Overlapping_Batch_Blocked()
    {
        var cohort = Guid.NewGuid();
        var from = new DateOnly(2026, 7, 1);
        var to = new DateOnly(2026, 12, 31);

        var p1Lab = new SlotCandidate(Guid.NewGuid(), 2, new TimeOnly(11, 0), new TimeOnly(13, 0), from, to, "Lab-1", cohort, "P1", [Guid.NewGuid()]);

        // P2 in Lab-2 at the exact same time with another faculty -> ALLOWED!
        var p2Lab = new SlotCandidate(null, 2, new TimeOnly(11, 0), new TimeOnly(13, 0), from, to, "Lab-2", cohort, "P2", [Guid.NewGuid()]);
        Assert.DoesNotContain(TimetableConflictEngine.Evaluate(p2Lab, [p1Lab], []), c => c.Severity == "hard");

        // Whole-division theory (batch = null) overlapping P1 -> BLOCKED!
        var wholeDiv = new SlotCandidate(null, 2, new TimeOnly(11, 0), new TimeOnly(12, 0), from, to, "CR-101", cohort, null, [Guid.NewGuid()]);
        Assert.Contains(TimetableConflictEngine.Evaluate(wholeDiv, [p1Lab], []), c => c.Code == "DIVISION_BATCH_CLASH");
    }

    [Fact]
    public void Adjacent_BackToBack_Slots_Do_Not_Conflict()
    {
        var cohort = Guid.NewGuid();
        var fac = Guid.NewGuid();
        var from = new DateOnly(2026, 7, 1);
        var to = new DateOnly(2026, 12, 31);

        var s1 = new SlotCandidate(Guid.NewGuid(), 1, new TimeOnly(10, 0), new TimeOnly(11, 0), from, to, "CR-101", cohort, null, [fac]);
        var s2 = new SlotCandidate(null, 1, new TimeOnly(11, 0), new TimeOnly(12, 0), from, to, "CR-101", cohort, null, [fac]);

        Assert.False(TimetableConflictEngine.Overlaps(s1, s2));
        Assert.Empty(TimetableConflictEngine.Evaluate(s2, [s1], []));
    }

    [Fact]
    public void Faculty_Clash_And_Holiday_Block_And_Fatigue_Detected()
    {
        var fac = Guid.NewGuid();
        var from = new DateOnly(2026, 7, 1);
        var to = new DateOnly(2026, 12, 31);

        var existing = new[]
        {
            new SlotCandidate(Guid.NewGuid(), 3, new TimeOnly(9, 0), new TimeOnly(10, 0), from, to, "R1", Guid.NewGuid(), null, [fac]),
            new SlotCandidate(Guid.NewGuid(), 3, new TimeOnly(10, 0), new TimeOnly(11, 0), from, to, "R1", Guid.NewGuid(), null, [fac]),
            new SlotCandidate(Guid.NewGuid(), 3, new TimeOnly(11, 0), new TimeOnly(12, 0), from, to, "R1", Guid.NewGuid(), null, [fac]),
        };

        // 4th consecutive lecture triggers soft FATIGUE_WARNING
        var fourth = new SlotCandidate(null, 3, new TimeOnly(12, 0), new TimeOnly(13, 0), from, to, "R1", Guid.NewGuid(), null, [fac]);
        Assert.Contains(TimetableConflictEngine.Evaluate(fourth, existing, []), c => c.Code == "FATIGUE_WARNING" && c.Severity == "soft");

        // Single-day extra class on holiday triggers HOLIDAY_BLOCK
        var holidayDate = new DateOnly(2026, 8, 15);
        var onHoliday = new SlotCandidate(null, 6, new TimeOnly(10, 0), new TimeOnly(11, 0), holidayDate, holidayDate, "R2", Guid.NewGuid(), null, [Guid.NewGuid()]);
        Assert.Contains(TimetableConflictEngine.Evaluate(onHoliday, [], [holidayDate]), c => c.Code == "HOLIDAY_BLOCK" && c.Severity == "hard");
    }
}
