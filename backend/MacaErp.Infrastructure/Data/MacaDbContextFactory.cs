using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace MacaErp.Infrastructure.Data;

/// <summary>
/// Used exclusively by EF Core CLI tools (`dotnet ef migrations add` / `database update`).
/// Always uses the DIRECT (non-pooler) Neon PostgreSQL connection string so DDL
/// statements bypass PgBouncer transaction pooling safely.
/// </summary>
public class MacaDbContextFactory : IDesignTimeDbContextFactory<MacaDbContext>
{
    public MacaDbContext CreateDbContext(string[] args)
    {
        var userSecretsPath = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
            "Microsoft", "UserSecrets", "maca-erp-backend-dev-2026", "secrets.json");

        var config = new ConfigurationBuilder()
            .AddJsonFile(userSecretsPath, optional: true)
            .AddEnvironmentVariables()
            .Build();

        var rawDirect = config.GetConnectionString("NeonDirect")
            ?? config["ConnectionStrings__NeonDirect"];

        var directConnection = ConnectionStringNormalizer.Normalize(rawDirect ?? string.Empty);

        if (string.IsNullOrWhiteSpace(directConnection))
        {
            throw new InvalidOperationException(
                "Missing ConnectionStrings:NeonDirect. " +
                "Set it via `dotnet user-secrets set \"ConnectionStrings:NeonDirect\" \"<DIRECT_URL>\"` inside MacaErp.Api, " +
                "or set the `ConnectionStrings__NeonDirect` environment variable.");
        }

        var options = new DbContextOptionsBuilder<MacaDbContext>()
            .UseNpgsql(directConnection, npgsql =>
            {
                npgsql.EnableRetryOnFailure(maxRetryCount: 4, maxRetryDelay: TimeSpan.FromSeconds(5), errorCodesToAdd: null);
                npgsql.CommandTimeout(60);
            })
            .UseSnakeCaseNamingConvention()
            .Options;

        return new MacaDbContext(options);
    }
}
