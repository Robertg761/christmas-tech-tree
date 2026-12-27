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

-- A private count per browser and calendar hour. No editing credentials,
-- public owner IDs, addresses, gift IDs or public gift details are copied.
CREATE OR REPLACE FUNCTION unboxed.metrics_id(salt text, owner_id text)
RETURNS bytea LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT sha256(convert_to(salt || '/metrics/' || owner_id, 'UTF8'))
$$;
CREATE OR REPLACE FUNCTION unboxed.gift_hour(item jsonb)
RETURNS text LANGUAGE sql STABLE STRICT AS $$
  SELECT to_char(to_timestamp((item->>'createdAt')::bigint / 1000.0)
    AT TIME ZONE 'America/St_Johns', 'YYYY-MM-DD"T"HH24')
$$;

-- Keep the one-time backfill and installation of the insert trigger in the
-- same transaction. Writes from an older deployment cannot fall in between.
DO $$
BEGIN
  IF to_regclass('unboxed.metrics') IS NULL THEN
    LOCK TABLE unboxed.gifts IN SHARE ROW EXCLUSIVE MODE;
    CREATE TABLE unboxed.metrics (
      bucket text NOT NULL,
      visitor bytea NOT NULL,
      views integer NOT NULL DEFAULT 0,
      gifts integer NOT NULL DEFAULT 0,
      last_page uuid,
      PRIMARY KEY (bucket, visitor)
    );
    INSERT INTO unboxed.metrics(bucket, visitor, gifts)
    SELECT unboxed.gift_hour(gift), unboxed.metrics_id(salt, gift->>'owner'), count(*)
      FROM unboxed.gifts CROSS JOIN unboxed.head
      WHERE gift IS NOT NULL AND gift->>'example' IS DISTINCT FROM 'true'
      GROUP BY 1, 2;
  END IF;
END $$;
REVOKE ALL ON TABLE unboxed.metrics FROM PUBLIC;
CREATE INDEX IF NOT EXISTS metrics_first_view ON unboxed.metrics (bucket) WHERE views > 0;

CREATE OR REPLACE FUNCTION unboxed.count_gift()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.gift IS NOT NULL AND NEW.gift->>'example' IS DISTINCT FROM 'true'
    AND (TG_OP = 'INSERT' OR OLD.gift IS NULL) THEN
    INSERT INTO unboxed.metrics(bucket, visitor, gifts)
      SELECT unboxed.gift_hour(NEW.gift), unboxed.metrics_id(salt, NEW.gift->>'owner'), 1
        FROM unboxed.head WHERE singleton
      ON CONFLICT (bucket, visitor) DO UPDATE SET gifts = unboxed.metrics.gifts + 1;
  END IF;
  RETURN NULL;
END $$;
CREATE OR REPLACE TRIGGER count_gift AFTER INSERT OR UPDATE OF gift ON unboxed.gifts
  FOR EACH ROW EXECUTE FUNCTION unboxed.count_gift();
COMMIT;
