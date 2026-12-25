-- Run ONCE as `neondb_owner` in Neon SQL Editor after `dotnet ef database update`.
-- Replaces <STRONG_32_CHAR_PASSWORD> with a generated secret stored in Fly.io/Render Secrets.

CREATE ROLE maca_app WITH LOGIN PASSWORD '<STRONG_32_CHAR_PASSWORD>';
GRANT CONNECT ON DATABASE neondb TO maca_app;
GRANT USAGE ON SCHEMA public TO maca_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO maca_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO maca_app;

-- Strictly enforce immutable append-only audit ledger (SYS-04)
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE audit_logs FROM maca_app;

-- Ensure future migrations stay accessible to maca_app
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO maca_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO maca_app;
