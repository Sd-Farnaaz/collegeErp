using MacaErp.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

namespace MacaErp.Api.Controllers;

[ApiController]
[Route("api/v1/health")]
public class HealthController(IServiceProvider serviceProvider) : ControllerBase
{
    /// <summary>
    /// Lightweight health check. Pass `?checkDb=true` to verify Neon connectivity on demand
    /// (kept opt-in so automated uptime monitors don't wake Neon from Scale-to-Zero unnecessarily).
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> Get([FromQuery] bool checkDb = false, CancellationToken ct = default)
    {
        var dbStatus = "skipped";

        if (checkDb)
        {
            var db = serviceProvider.GetService<MacaDbContext>();
            if (db is null)
            {
                dbStatus = "not_configured";
            }
            else
            {
                try
                {
                    var canConnect = await db.Database.CanConnectAsync(ct);
                    dbStatus = canConnect ? "connected" : "unreachable";
                }
                catch (Exception ex)
                {
                    dbStatus = $"unreachable ({ex.GetType().Name})";
                }
            }
        }

        return Ok(new
        {
            status = "ok",
            service = "MACA ERP API",
            version = "v1",
            database = dbStatus,
            timestampUtc = DateTimeOffset.UtcNow
        });
    }
}
