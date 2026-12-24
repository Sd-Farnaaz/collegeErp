# MACA ERP — Backend (ASP.NET Core 8 + Neon PostgreSQL 16)

Clean layered backend for the **Department of Computer Science & Applications (BCA & BCS)** at **Maulana Azad College, Aurangabad**.

## Structure

- `MacaErp.Api/` — ASP.NET Core 8 Web API, `Program.cs`, Controllers, Swagger, CORS, RFC 7807 `ProblemDetails`
- `MacaErp.Core/` — Entities (`BaseEntity`), DTOs, Interfaces, Business Logic Engines (Attendance, Timetable Conflict, Jaccard Dupe Check)
- `MacaErp.Infrastructure/` — `MacaDbContext` (runtime **Pooled** URL), `MacaDbContextFactory` (migrations **Direct** URL), EF Core migrations
- `MacaErp.Tests/` — xUnit test suite (`T-01` to `T-10`)
- `Dockerfile` — Multi-stage `.NET 8` image ready for Fly.io / Render

## First-Time Setup (Farnaaz)

See `../MACA_ERP_Neon_PostgreSQL_Guide.pdf` for the complete walkthrough.

```bash
cd backend/MacaErp.Api

# Store Neon URLs safely OUTSIDE Git (point to your dev-farnaaz branch first!)
dotnet user-secrets set "ConnectionStrings:NeonPooled" "Host=ep-xxx-pooler.ap-south-1.aws.neon.tech;Port=5432;Database=neondb;Username=neondb_owner;Password=SECRET;SSL Mode=Require;"
dotnet user-secrets set "ConnectionStrings:NeonDirect" "Host=ep-xxx.ap-south-1.aws.neon.tech;Port=5432;Database=neondb;Username=neondb_owner;Password=SECRET;SSL Mode=Require;"

# Run locally
dotnet run
# Swagger UI: https://localhost:<port>/swagger
# Health check: GET /api/v1/health  (or ?checkDb=true to test Neon connectivity)
```

## Migrations (Always Uses Direct URL Automatically)

```bash
cd backend
dotnet ef migrations add InitialMacaSchema --project MacaErp.Infrastructure --startup-project MacaErp.Api
dotnet ef database update --project MacaErp.Infrastructure --startup-project MacaErp.Api
```

## Note on .NET SDK

This solution targets `net8.0` to match Master Blueprint v2.0 and the Docker runtime (`mcr.microsoft.com/dotnet/aspnet:8.0`). Running `dotnet run` directly on a PC requires the `.NET 8 SDK/Runtime` installed (or run via Docker).
