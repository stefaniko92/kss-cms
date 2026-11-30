-- Kalendar: kolekcija Događaji
DO $$ BEGIN CREATE TYPE enum_events_type AS ENUM ('match', 'competition', 'event'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE enum_events_venue AS ENUM ('home', 'away'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS events (
  id serial PRIMARY KEY,
  tenant_id integer REFERENCES tenants(id) ON DELETE SET NULL,
  title varchar NOT NULL,
  slug varchar,
  date timestamp(3) with time zone NOT NULL,
  end_date timestamp(3) with time zone,
  "time" varchar,
  place varchar,
  type enum_events_type NOT NULL DEFAULT 'event',
  venue enum_events_venue,
  link varchar,
  excerpt varchar,
  image_id integer REFERENCES media(id) ON DELETE SET NULL,
  body jsonb,
  updated_at timestamp(3) with time zone NOT NULL DEFAULT now(),
  created_at timestamp(3) with time zone NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_created_at_idx ON events (created_at);
CREATE INDEX IF NOT EXISTS events_image_idx ON events (image_id);
CREATE INDEX IF NOT EXISTS events_slug_idx ON events (slug);
CREATE INDEX IF NOT EXISTS events_tenant_idx ON events (tenant_id);
CREATE INDEX IF NOT EXISTS events_updated_at_idx ON events (updated_at);

-- veza sa zaključanim dokumentima u adminu
ALTER TABLE payload_locked_documents_rels ADD COLUMN IF NOT EXISTS events_id integer;
CREATE INDEX IF NOT EXISTS payload_locked_documents_rels_events_id_idx ON payload_locked_documents_rels (events_id);
DO $$ BEGIN
  ALTER TABLE payload_locked_documents_rels ADD CONSTRAINT payload_locked_documents_rels_events_fk FOREIGN KEY (events_id) REFERENCES events(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
