using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using FluentValidation;
using MacaErp.Api.Middleware;
using MacaErp.Api.Serialization;
using MacaErp.Api.Validators;
using MacaErp.Core.Interfaces;
using MacaErp.Infrastructure.Data;
using MacaErp.Infrastructure.Security;
using MacaErp.Infrastructure.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

// Ensure .NET ThreadPool can smoothly absorb up to 120 concurrent login bursts without stalling
ThreadPool.SetMinThreads(120, 120);

var builder = WebApplication.CreateBuilder(args);

// Bounded concurrency limiter for CPU/memory-heavy Argon2id logins:
// permits 6 parallel hashes while safely queueing up to 120 concurrent login requests (prevents OOM crashes!)
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddConcurrencyLimiter("login-concurrency", limiter =>
    {
        limiter.PermitLimit = 6;
        limiter.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        limiter.QueueLimit = 120;
    });
});

// RFC 7807 ProblemDetails + FluentValidation
builder.Services.AddProblemDetails();
builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        o.JsonSerializerOptions.Converters.Add(new FlexibleTimeOnlyConverter());
    });
builder.Services.AddValidatorsFromAssemblyContaining<LoginRequestValidator>();

// Security & Domain Services
builder.Services.AddSingleton<IPasswordHasher, Argon2PasswordHasher>();
builder.Services.AddSingleton<IJwtTokenService, JwtTokenService>();

// JWT Authentication (15-min access token; strict issuer/audience/lifetime validation)
var jwtKey = builder.Configuration["Jwt:SigningKey"];
if (string.IsNullOrWhiteSpace(jwtKey))
{
    if (!builder.Environment.IsDevelopment())
        throw new InvalidOperationException("Jwt:SigningKey must be configured in production!");
    jwtKey = JwtTokenService.DefaultDevKeyPlaceholder;
    builder.Configuration["Jwt:SigningKey"] = jwtKey;
}

var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "maca-erp-api";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "maca-erp-web";

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(15),
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization();

// Swagger / OpenAPI with Bearer JWT padlock
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new()
    {
        Title = "MACA ERP API",
        Version = "v1",
        Description = "Department of Computer Science & Applications (BCA & BCS) — Maulana Azad College, Aurangabad"
    });
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Enter JWT access token: Bearer {token}",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT"
    });
    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            []
        }
    });
});

// Strict CORS allowlist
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

// Neon PostgreSQL 16 (POOLED `-pooler` string for runtime; tuned pool size for 120 concurrent users)
var rawPooled = ConnectionStringNormalizer.Normalize(
    builder.Configuration.GetConnectionString("NeonPooled") ?? string.Empty);
var pooledConnection = string.IsNullOrWhiteSpace(rawPooled)
    ? string.Empty
    : rawPooled.Contains("Maximum Pool Size", StringComparison.OrdinalIgnoreCase)
        ? rawPooled
        : $"{rawPooled.TrimEnd(';')};Maximum Pool Size=40;Minimum Pool Size=2;Timeout=30";
if (!string.IsNullOrWhiteSpace(pooledConnection))
{
    builder.Services.AddDbContext<MacaDbContext>(options =>
    {
        options.UseNpgsql(pooledConnection, npgsql =>
        {
            npgsql.EnableRetryOnFailure(maxRetryCount: 4, maxRetryDelay: TimeSpan.FromSeconds(5), errorCodesToAdd: null);
            npgsql.CommandTimeout(30);
        })
        .UseSnakeCaseNamingConvention();
    });
    builder.Services.AddScoped<IAuditLogger, AuditLogger>();
}

var app = builder.Build();

app.UseExceptionHandler();
app.UseMiddleware<SecurityHeadersMiddleware>();

if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("EnableSwagger"))
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "MACA ERP API v1");
    });
}

app.UseCors("MacaFrontend");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// Optional idempotent HOD/starter-structure seed (ONLY runs when Seed:HodEmail & Seed:HodPassword are configured)
var seedEmail = app.Configuration["Seed:HodEmail"];
var seedPw = app.Configuration["Seed:HodPassword"];
if (!string.IsNullOrWhiteSpace(pooledConnection) && !string.IsNullOrWhiteSpace(seedEmail) && !string.IsNullOrWhiteSpace(seedPw))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<MacaDbContext>();
    var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();
    await DevDataSeeder.SeedAsync(db, hasher, seedEmail, seedPw, app.Configuration["Seed:HodLoginId"] ?? "hod001");
}

app.Run();

public partial class Program;
