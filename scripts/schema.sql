-- Re-runnable. Public gift details are erased on removal. The ID and last
-- commit number remain so a returning tab can discard its old copy.
BEGIN;
CREATE SCHEMA IF NOT EXISTS unboxed;
CREATE TABLE IF NOT EXISTS unboxed.head (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  revision bigint NOT NULL DEFAULT 0,
  salt text NOT NULL DEFAULT gen_random_uuid()::text
);
INSERT INTO unboxed.head (singleton) VALUES (true) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS unboxed.gifts (
  id uuid PRIMARY KEY,
  revision bigint UNIQUE NOT NULL,
  gift jsonb,
  CHECK (gift IS NULL OR (gift ->> 'id')::uuid = id)
);
CREATE INDEX IF NOT EXISTS gifts_by_owner ON unboxed.gifts
  ((gift->>'owner'), ((gift->>'createdAt')::bigint)) WHERE gift IS NOT NULL;
CREATE TABLE IF NOT EXISTS unboxed.activity (bucket text NOT NULL, at_ms bigint NOT NULL);
CREATE INDEX IF NOT EXISTS activity_by_address ON unboxed.activity (bucket,at_ms);
CREATE INDEX IF NOT EXISTS activity_expiry ON unboxed.activity (at_ms);
COMMIT;
