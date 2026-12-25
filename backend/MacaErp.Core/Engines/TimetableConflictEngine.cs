namespace MacaErp.Core.Engines;

public record SlotCandidate(
    Guid? SlotId,
    short DayOfWeek,
    TimeOnly StartTime,
    TimeOnly EndTime,
    DateOnly EffectiveFrom,
    DateOnly EffectiveTo,
    string RoomCode,
    Guid CohortId,
    string? Batch,
    Guid[] FacultyIds);

public record TimetableConflict(string Code, string Severity, string Message, Guid? ConflictingSlotId = null);

/// <summary>
/// Automated Timetable Conflict Detection Engine (Master Blueprint v2.0 Page 14).
/// Core overlap: (A.day == B.day) &amp;&amp; (A.range overlaps B.range) &amp;&amp; (A.start &lt; B.end &amp;&amp; B.start &lt; A.end).
/// Back-to-back adjacent slots (10:00–11:00 &amp; 11:00–12:00) evaluate FALSE -&gt; ALLOWED!
/// </summary>
public static class TimetableConflictEngine
{
    public static bool Overlaps(SlotCandidate a, SlotCandidate b)
    {
        if (a.DayOfWeek != b.DayOfWeek) return false;
        var dateRangeOverlaps = a.EffectiveFrom <= b.EffectiveTo && b.EffectiveFrom <= a.EffectiveTo;
        if (!dateRangeOverlaps) return false;
        return a.StartTime < b.EndTime && b.StartTime < a.EndTime;
    }

    public static List<TimetableConflict> Evaluate(
        SlotCandidate candidate,
        IEnumerable<SlotCandidate> existingActiveSlots,
        IEnumerable<DateOnly> blockingHolidays,
        IReadOnlyDictionary<Guid, (string Name, int MaxWeeklyLoad, int CurrentWeeklyHours)>? facultyLoad = null,
        int candidateHours = 1)
    {
        var conflicts = new List<TimetableConflict>();

        foreach (var ex in existingActiveSlots)
        {
            if (candidate.SlotId.HasValue && ex.SlotId == candidate.SlotId)
                continue;

            if (!Overlaps(candidate, ex))
                continue;

            // 1. Faculty Clash (Hard Block)
            var sharedFaculty = candidate.FacultyIds.Intersect(ex.FacultyIds).ToList();
            if (sharedFaculty.Count > 0)
            {
                conflicts.Add(new(
                    "FACULTY_CLASH",
                    "hard",
                    $"Faculty is already scheduled on day {ex.DayOfWeek} ({ex.StartTime:HH:mm}–{ex.EndTime:HH:mm}) in room {ex.RoomCode}.",
                    ex.SlotId));
            }

            // 2. Room / Lab Clash (Hard Block)
            if (string.Equals(candidate.RoomCode.Trim(), ex.RoomCode.Trim(), StringComparison.OrdinalIgnoreCase))
            {
                conflicts.Add(new(
                    "ROOM_CLASH",
                    "hard",
                    $"Room/Lab '{ex.RoomCode}' is already booked ({ex.StartTime:HH:mm}–{ex.EndTime:HH:mm}).",
                    ex.SlotId));
            }

            // 3. Division / Batch Clash (Hard Block) — Smart Batch Parallelism (T-06)
            // Whole-division (Batch == null) clashes with ALL batches P1–P3;
            // Parallel different batches (P1 in Lab-1 & P2 in Lab-2) are ALLOWED!
            if (candidate.CohortId == ex.CohortId)
            {
                var bothWholeDiv = string.IsNullOrWhiteSpace(candidate.Batch) && string.IsNullOrWhiteSpace(ex.Batch);
                var oneWholeDiv = string.IsNullOrWhiteSpace(candidate.Batch) || string.IsNullOrWhiteSpace(ex.Batch);
                var sameBatch = !string.IsNullOrWhiteSpace(candidate.Batch) &&
                                string.Equals(candidate.Batch.Trim(), ex.Batch?.Trim(), StringComparison.OrdinalIgnoreCase);

                if (bothWholeDiv || oneWholeDiv || sameBatch)
                {
                    var label = string.IsNullOrWhiteSpace(ex.Batch) ? "whole division" : $"Batch {ex.Batch}";
                    conflicts.Add(new(
                        "DIVISION_BATCH_CLASH",
                        "hard",
                        $"Cohort already has an overlapping slot for {label} ({ex.StartTime:HH:mm}–{ex.EndTime:HH:mm}).",
                        ex.SlotId));
                }
            }
        }

        // 4. Single-day slot landing directly on a blocking Holiday (Hard Block)
        if (candidate.EffectiveFrom == candidate.EffectiveTo && blockingHolidays.Contains(candidate.EffectiveFrom))
        {
            conflicts.Add(new(
                "HOLIDAY_BLOCK",
                "hard",
                $"Date {candidate.EffectiveFrom:yyyy-MM-dd} is marked as a blocking holiday in the department calendar."));
        }

        // 5. Soft Warnings: Fatigue (>3 consecutive lectures) & Weekly Overload
        foreach (var fid in candidate.FacultyIds.Distinct())
        {
            var sameDayFacultySlots = existingActiveSlots
                .Where(s => s.DayOfWeek == candidate.DayOfWeek && s.FacultyIds.Contains(fid) &&
                            s.EffectiveFrom <= candidate.EffectiveTo && candidate.EffectiveFrom <= s.EffectiveTo &&
                            (!candidate.SlotId.HasValue || s.SlotId != candidate.SlotId))
                .Append(candidate)
                .OrderBy(s => s.StartTime)
                .ToList();

            var maxStreak = ComputeMaxConsecutiveStreak(sameDayFacultySlots);
            if (maxStreak > 3)
            {
                conflicts.Add(new(
                    "FATIGUE_WARNING",
                    "soft",
                    $"Faculty has {maxStreak} consecutive lectures without a break on day {candidate.DayOfWeek}."));
            }

            if (facultyLoad is not null && facultyLoad.TryGetValue(fid, out var info))
            {
                var projected = info.CurrentWeeklyHours + candidateHours;
                if (projected > info.MaxWeeklyLoad)
                {
                    conflicts.Add(new(
                        "WEEKLY_OVERLOAD",
                        "soft",
                        $"{info.Name} would reach {projected}/{info.MaxWeeklyLoad} hrs/week."));
                }
            }
        }

        return conflicts;
    }

    private static int ComputeMaxConsecutiveStreak(List<SlotCandidate> orderedSlots)
    {
        if (orderedSlots.Count == 0) return 0;
        var max = 1;
        var streak = 1;
        for (var i = 1; i < orderedSlots.Count; i++)
        {
            if (orderedSlots[i].StartTime <= orderedSlots[i - 1].EndTime)
            {
                streak++;
                max = Math.Max(max, streak);
            }
            else
            {
                streak = 1;
            }
        }
        return max;
    }
}
