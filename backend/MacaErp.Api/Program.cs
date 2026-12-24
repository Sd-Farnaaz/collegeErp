using MacaErp.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Standard RFC 7807 ProblemDetails for consistent API error responses
builder.Services.AddProblemDetails();
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new()
    {
        Title = "MACA ERP API",
        Version = "v1",
        Description = "Department of Computer Science & Applications (BCA & BCS) — Maulana Azad College, Aurangabad"
    });
});

// Strict CORS allowlist (override via AllowedOrigins env var in production)
var allowedOrigins = builder.Configuration.GetSection("AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:5173", "http://127.0.0.1:5173"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("MacaFrontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// Neon PostgreSQL 16 (uses POOLED `-pooler` connection string for API runtime)
// Registered gracefully if not yet configured so Swagger & /api/v1/health still start during initial setup.
var pooledConnection = builder.Configuration.GetConnectionString("NeonPooled");
if (!string.IsNullOrWhiteSpace(pooledConnection))
{
    builder.Services.AddDbContext<MacaDbContext>(options =>
    {
        options.UseNpgsql(pooledConnection, npgsql =>
        {
            // Critical for Neon serverless: retries cleanly when DB wakes from Scale-to-Zero
            npgsql.EnableRetryOnFailure(maxRetryCount: 4, maxRetryDelay: TimeSpan.FromSeconds(5), errorCodesToAdd: null);
            npgsql.CommandTimeout(30);
        })
        .UseSnakeCaseNamingConvention();
    });
}

var app = builder.Build();

app.UseExceptionHandler();

// Keep Swagger disabled in production unless explicitly enabled
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("EnableSwagger"))
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "MACA ERP API v1");
    });
}

app.UseCors("MacaFrontend");
app.UseAuthorization();
app.MapControllers();

app.Run();

public partial class Program;
