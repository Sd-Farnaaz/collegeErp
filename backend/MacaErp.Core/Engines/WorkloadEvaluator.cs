namespace MacaErp.Core.Engines;

/// <summary>
/// Pure helper logic for faculty weekly load cap checks (HD-05)
/// — amber at >=90%, overloaded when strictly > maxWeeklyLoad.
/// </summary>
public static class WorkloadEvaluator
{
    public static string GetLoadStatus(int currentHours, int maxHours)
    {
        if (maxHours <= 0) return currentHours > 0 ? "overloaded" : "ok";
        if (currentHours > maxHours) return "overloaded";
        if (currentHours >= Math.Ceiling(maxHours * 0.9m)) return "amber";
        return "ok";
    }
}
