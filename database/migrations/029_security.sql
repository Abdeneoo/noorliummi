-- Security hardening (audit of 30 Nov 2026).
-- 1) Admin sessions: the admin cookie carries a random session id (stored only as a SHA-256 hash), never the server token.
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
-- 2) Optional second step for the admin area (TOTP from an authenticator app). One row at most.
CREATE TABLE IF NOT EXISTS admin_totp (
  id         int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  secret     text NOT NULL,
  confirmed  boolean NOT NULL DEFAULT false,
  last_step  bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- 3) Rate limits for sensitive routes kept in the database, so a restart does not clear them.
CREATE TABLE IF NOT EXISTS rate_hits (
  bucket text NOT NULL,
  who    text NOT NULL,
  at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_hits_idx ON rate_hits (bucket, who, at DESC);
-- 4) Email confirmation for new accounts (accounts that existed before this stay active).
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_status_check;
ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('active', 'blocked', 'pending'));
ALTER TABLE login_links DROP CONSTRAINT IF EXISTS login_links_purpose_check;
ALTER TABLE login_links ADD CONSTRAINT login_links_purpose_check CHECK (purpose IN ('login', 'reset', 'verify'));
-- 5) Wrong-password lock per address *and* network address, so nobody can lock another person's account from afar.
ALTER TABLE login_failures ADD COLUMN IF NOT EXISTS ip text NOT NULL DEFAULT '';
