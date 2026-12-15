-- APP2 schema. Idempotent: safe to run on every deploy (scripts/db-setup.mjs).

CREATE TABLE IF NOT EXISTS app_meta (
  key        text PRIMARY KEY,
  value      text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Sprint 1: accounts.
CREATE TABLE IF NOT EXISTS users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL,
  display_name  text NOT NULL,
  password_hash text NOT NULL,
  -- Bumped on sign-out-everywhere / password change: older session cookies stop working.
  session_version integer NOT NULL DEFAULT 1,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));

-- Failed sign-ins, for throttling (kept 1 day).
CREATE TABLE IF NOT EXISTS login_failures (
  id         bigserial PRIMARY KEY,
  email      text NOT NULL,
  ip         text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_failures_email_idx ON login_failures (lower(email), created_at);
CREATE INDEX IF NOT EXISTS login_failures_ip_idx ON login_failures (ip, created_at);

-- Sprint 1: uploaded photos. The bytes live in object storage under storage_key;
-- the stored copy is re-encoded (location and camera data removed).
CREATE TABLE IF NOT EXISTS photos (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('room', 'exterior')),
  storage_key text NOT NULL UNIQUE,
  width       integer NOT NULL,
  height      integer NOT NULL,
  bytes       integer NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS photos_user_idx ON photos (user_id, created_at DESC);

DELETE FROM login_failures WHERE created_at < now() - interval '1 day';

INSERT INTO app_meta (key, value) VALUES ('schema_version', '2')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
