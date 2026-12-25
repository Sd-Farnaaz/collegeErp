namespace MacaErp.Core.Engines;

public record RubricCriterion(string Name, decimal MaxMarks);

/// <summary>
/// Pure business-logic helpers for Assignments (SF-08 / ST-08 / T-09) &amp; Syllabus tracking (SF-03).
/// </summary>
public static class AssignmentEngine
{
    public static bool ValidateRubricTotal(IEnumerable<RubricCriterion> criteria, decimal maxMarks)
    {
        var list = criteria.ToList();
        if (list.Count == 0) return maxMarks > 0; // Empty rubric allowed if simple marks used
        if (list.Any(c => c.MaxMarks <= 0 || string.IsNullOrWhiteSpace(c.Name))) return false;
        return list.Sum(c => c.MaxMarks) == maxMarks;
    }

    public static decimal ComputeFinalMarks(decimal rawMarks, bool isLate, decimal latePenaltyPct)
    {
        if (rawMarks <= 0) return 0m;
        if (!isLate || latePenaltyPct <= 0) return Math.Round(rawMarks, 2, MidpointRounding.AwayFromZero);
        var clampedPenalty = Math.Clamp(latePenaltyPct, 0m, 100m);
        return Math.Round(rawMarks * (1m - (clampedPenalty / 100m)), 2, MidpointRounding.AwayFromZero);
    }

    public static string? NormalizeGithubUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return null;
        var clean = url.Trim().ToLowerInvariant().TrimEnd('/');
        if (clean.EndsWith(".git", StringComparison.Ordinal))
            clean = clean[..^4];
        return clean;
    }

    public static decimal ComputeSyllabusCompletionPct(int completedHrs, int plannedHrs)
    {
        if (plannedHrs <= 0) return 0m;
        var pct = Math.Round((completedHrs / (decimal)plannedHrs) * 100m, 1, MidpointRounding.AwayFromZero);
        return Math.Clamp(pct, 0m, 100m);
    }
}
