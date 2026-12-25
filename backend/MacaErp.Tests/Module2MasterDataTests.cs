using MacaErp.Core.Engines;
using MacaErp.Infrastructure.Security;
using Xunit;

namespace MacaErp.Tests;

public class Module2MasterDataTests
{
    [Theory]
    [InlineData(0, 16, "ok")]
    [InlineData(12, 16, "ok")]
    [InlineData(14, 16, "ok")]       // 87.5%
    [InlineData(15, 16, "amber")]    // >= ceil(14.4) = 15 (93.75%)
    [InlineData(16, 16, "amber")]    // 100%
    [InlineData(17, 16, "overloaded")]
    public void WorkloadEvaluator_Flags_Ok_Amber_And_Overloaded(int current, int max, string expected)
    {
        Assert.Equal(expected, WorkloadEvaluator.GetLoadStatus(current, max));
    }

    [Fact]
    public void TempPasswordGenerator_Creates_Strong_Unique_Passwords()
    {
        var p1 = TempPasswordGenerator.Generate();
        var p2 = TempPasswordGenerator.Generate();

        Assert.True(p1.Length >= 10);
        Assert.NotEqual(p1, p2);
        Assert.Contains(p1, char.IsUpper);
        Assert.Contains(p1, char.IsLower);
        Assert.Contains(p1, char.IsDigit);
    }
}
