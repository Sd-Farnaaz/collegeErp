using MacaErp.Core.Engines;
using MacaErp.Core.Entities;
using Xunit;

namespace MacaErp.Tests;

public class Module5And6EnginesTests
{
    [Fact]
    public void LleAutoScore_ScoresOnlyMcqCaseInsensitively()
    {
        var q1 = new LleQuestion { Id = Guid.NewGuid(), OrderNo = 1, Type = LleQuestionType.Mcq, CorrectAnswer = "B", Marks = 2m };
        var q2 = new LleQuestion { Id = Guid.NewGuid(), OrderNo = 2, Type = LleQuestionType.Mcq, CorrectAnswer = "Python", Marks = 3m };
        var q3 = new LleQuestion { Id = Guid.NewGuid(), OrderNo = 3, Type = LleQuestionType.Short, CorrectAnswer = "ignored", Marks = 5m };

        var answers = new Dictionary<string, string>
        {
            [q1.Id.ToString()] = "b",
            ["2"] = "python",
            [q3.Id.ToString()] = "ignored"
        };

        var score = Module5And6Engines.ComputeAutoScore([q1, q2, q3], answers);
        Assert.Equal(5m, score);
    }

    [Fact]
    public void TimerLock_RespectsDurationAndGracePeriod()
    {
        var start = new DateTimeOffset(2026, 12, 26, 10, 0, 0, TimeSpan.Zero);
        Assert.True(Module5And6Engines.IsWithinTimer(start, 30, start.AddMinutes(30).AddSeconds(30)));
        Assert.False(Module5And6Engines.IsWithinTimer(start, 30, start.AddMinutes(32)));
    }

    [Fact]
    public void JaccardSimilarity_DetectsNearDuplicateFypTitle()
    {
        var existing = new[] { "AI Attendance Tracking System Using Face Recognition" };
        var (score, match) = Module5And6Engines.FindHighestJaccardSimilarity("Smart AI Attendance Tracking Using Face Recognition", existing);
        Assert.True(score >= 60m);
        Assert.Equal(existing[0], match);
    }

    [Fact]
    public void RollNoParser_SupportsCsvAndRangesAndLeadingZeros()
    {
        var set = Module5And6Engines.ParsePresentRollNos("1, 2, 5-7, 26");
        Assert.True(Module5And6Engines.RollMatches("01", set));
        Assert.True(Module5And6Engines.RollMatches("6", set));
        Assert.True(Module5And6Engines.RollMatches("26", set));
        Assert.False(Module5And6Engines.RollMatches("4", set));
    }
}
