using MacaErp.Core.Entities;

namespace MacaErp.Core.Engines;

public record AttendanceMetrics(
    int PresentCount,
    int DutyLeaveRawCount,
    int DutyLeaveCreditedCount,
    int AbsentCount,
    int CreditedTotal,
    int ConductedTotal,
    decimal Percentage,
    bool IsShortage,
    bool IsCritical,
    int? ClassesNeededForTarget,
    int SafeToMissBuffer);

/// <summary>
/// Canonical Attendance Calculation Engine (Master Blueprint v2.0 Page 14).
///
/// Formula A: Overall % = (P + DL_credited) / Conducted  — NEVER unweighted avg of subject %s!
/// Formula B: Recovery  x = max(0, ceil((t*T - A) / (1 - t)))  (null if t >= 1)
/// Formula C: Buffer    y = max(0, floor((A / t) - T))          (only when % >= threshold)
/// </summary>
public static class AttendanceCalculator
{
    public static AttendanceMetrics Compute(
        IEnumerable<AttendanceStatus> statuses,
        decimal thresholdPct = 75.00m,
        decimal criticalBandPct = 65.00m,
        bool dlCapEnabled = false,
        decimal dlCapPct = 15.00m)
    {
        var present = 0;
        var dlRaw = 0;
        var absent = 0;

        foreach (var s in statuses)
        {
            switch (s)
            {
                case AttendanceStatus.Present: present++; break;
                case AttendanceStatus.DutyLeave: dlRaw++; break;
                case AttendanceStatus.Absent: absent++; break;
                // Excused entries are excluded from both numerator & denominator
            }
        }

        var conducted = present + dlRaw + absent;
        var dlCredited = dlCapEnabled && conducted > 0
            ? Math.Min(dlRaw, (int)Math.Floor((dlCapPct / 100m) * conducted))
            : dlRaw;

        var credited = present + dlCredited;
        var pct = conducted == 0
            ? 100.00m
            : Math.Round((credited / (decimal)conducted) * 100m, 2, MidpointRounding.AwayFromZero);

        var t = thresholdPct / 100m;
        int? needed = null;
        if (t < 1m)
        {
            var rawNeeded = (t * conducted - credited) / (1m - t);
            needed = rawNeeded <= 0m ? 0 : (int)Math.Ceiling(rawNeeded);
        }

        var buffer = 0;
        if (t > 0m && pct >= thresholdPct && conducted > 0)
        {
            buffer = Math.Max(0, (int)Math.Floor((credited / t) - conducted));
        }

        return new AttendanceMetrics(
            PresentCount: present,
            DutyLeaveRawCount: dlRaw,
            DutyLeaveCreditedCount: dlCredited,
            AbsentCount: absent,
            CreditedTotal: credited,
            ConductedTotal: conducted,
            Percentage: pct,
            IsShortage: conducted > 0 && pct < thresholdPct,
            IsCritical: conducted > 0 && pct < criticalBandPct,
            ClassesNeededForTarget: needed,
            SafeToMissBuffer: buffer);
    }
}
