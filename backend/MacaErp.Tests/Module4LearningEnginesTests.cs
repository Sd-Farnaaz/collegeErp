using MacaErp.Core.Engines;
using Xunit;

namespace MacaErp.Tests;

public class Module4LearningEnginesTests
{
    [Fact]
    public void Rubric_Sum_Must_Equal_MaxMarks()
    {
        var valid = new[]
        {
            new RubricCriterion("Logic", 4m),
            new RubricCriterion("UI", 3m),
            new RubricCriterion("Code Quality", 3m)
        };
        Assert.True(AssignmentEngine.ValidateRubricTotal(valid, 10m));
        Assert.False(AssignmentEngine.ValidateRubricTotal(valid, 12m));
    }

    [Fact]
    public void T09_Late_Penalty_Formula_Is_Exact()
    {
        Assert.Equal(10m, AssignmentEngine.ComputeFinalMarks(10m, isLate: false, latePenaltyPct: 20m));
        Assert.Equal(8.50m, AssignmentEngine.ComputeFinalMarks(10m, isLate: true, latePenaltyPct: 15m));
        Assert.Equal(8.00m, AssignmentEngine.ComputeFinalMarks(10m, isLate: true, latePenaltyPct: 20m));
    }

    [Fact]
    public void GitHub_Url_Normalization_Catches_Duplicate_Repos()
    {
        var u1 = AssignmentEngine.NormalizeGithubUrl("https://github.com/StudentA/MacaProject/");
        var u2 = AssignmentEngine.NormalizeGithubUrl("https://GITHUB.COM/studenta/macaproject.git");
        Assert.Equal(u1, u2);
    }

    [Fact]
    public void Syllabus_Completion_Pct_Clamps_At_100()
    {
        Assert.Equal(0m, AssignmentEngine.ComputeSyllabusCompletionPct(0, 10));
        Assert.Equal(50.0m, AssignmentEngine.ComputeSyllabusCompletionPct(5, 10));
        Assert.Equal(100.0m, AssignmentEngine.ComputeSyllabusCompletionPct(12, 10));
    }
}
