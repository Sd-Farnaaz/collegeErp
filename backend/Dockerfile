# Multi-stage Dockerfile for ASP.NET Core 8 Web API (Fly.io / Render)
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Restore dependencies first for better layer caching
COPY MacaErp.sln ./
COPY MacaErp.Core/MacaErp.Core.csproj MacaErp.Core/
COPY MacaErp.Infrastructure/MacaErp.Infrastructure.csproj MacaErp.Infrastructure/
COPY MacaErp.Api/MacaErp.Api.csproj MacaErp.Api/
COPY MacaErp.Tests/MacaErp.Tests.csproj MacaErp.Tests/
RUN dotnet restore MacaErp.Api/MacaErp.Api.csproj

# Copy source and publish
COPY . .
WORKDIR /src/MacaErp.Api
RUN dotnet publish -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_ENVIRONMENT=Production
ENV PORT=8080
EXPOSE 8080

COPY --from=build /app/publish .
# Respect Render's dynamic $PORT env var (falls back to 8080)
ENTRYPOINT ["sh", "-c", "exec dotnet MacaErp.Api.dll --urls http://0.0.0.0:${PORT:-8080}"]
