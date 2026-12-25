using System.IdentityModel.Tokens.Jwt;
using MacaErp.Core.Entities;
using MacaErp.Infrastructure.Security;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace MacaErp.Tests;

public class Module1SecurityTests
{
    [Fact]
    public void Argon2id_Hash_And_Verify_Works()
    {
        var hasher = new Argon2PasswordHasher();
        var hash = hasher.Hash("Maca@2026!");

        Assert.StartsWith("$argon2id$", hash);
        Assert.True(hasher.Verify("Maca@2026!", hash));
        Assert.False(hasher.Verify("WrongPass", hash));
    }

    [Fact]
    public void JwtToken_Contains_ZeroIdor_Identity_Claims()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:SigningKey"] = JwtTokenService.DefaultDevKeyPlaceholder,
                ["Jwt:Issuer"] = "maca-erp-api",
                ["Jwt:Audience"] = "maca-erp-web",
                ["Jwt:AccessTokenMinutes"] = "15"
            })
            .Build();

        var service = new JwtTokenService(config);
        var user = new User
        {
            DepartmentId = Guid.NewGuid(),
            Role = UserRole.Staff,
            LoginId = "emp101",
            Email = "faculty@maca.ac.in",
            FullName = "Prof. Demo",
            PermissionFlags = ["is_class_coordinator"]
        };

        var (token, exp) = service.CreateAccessToken(user);
        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(token);

        Assert.True(exp > DateTimeOffset.UtcNow.AddMinutes(14));
        Assert.Equal(user.Id.ToString(), jwt.Claims.First(c => c.Type == JwtRegisteredClaimNames.Sub).Value);
        Assert.Equal(user.DepartmentId.ToString(), jwt.Claims.First(c => c.Type == "department_id").Value);
        Assert.Contains(jwt.Claims, c => c.Type == "perm_flag" && c.Value == "is_class_coordinator");
    }

    [Fact]
    public void RefreshToken_Hash_Is_Deterministic_Sha256_64Hex()
    {
        var config = new ConfigurationBuilder().Build();
        var service = new JwtTokenService(config);
        var raw = service.GenerateRefreshTokenRaw();

        var h1 = service.HashToken(raw);
        var h2 = service.HashToken(raw);

        Assert.Equal(64, h1.Length);
        Assert.Equal(h1, h2);
        Assert.NotEqual(raw, h1);
    }

    [Fact]
    public void ConnectionStringNormalizer_Converts_Neon_Uri_To_Npgsql()
    {
        var uri = "postgresql://neondb_owner:my%40pass@ep-test-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
        var normalized = MacaErp.Infrastructure.Data.ConnectionStringNormalizer.Normalize(uri);

        Assert.Contains("Host=ep-test-pooler.ap-southeast-1.aws.neon.tech;", normalized);
        Assert.Contains("Database=neondb;", normalized);
        Assert.Contains("Username=neondb_owner;", normalized);
        Assert.Contains("Password=my@pass;", normalized);
        Assert.Contains("SSL Mode=Require;", normalized);
        Assert.DoesNotContain("channel_binding", normalized);
    }
}
