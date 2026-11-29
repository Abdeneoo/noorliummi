-- إذاعة نور لأمي: stations, programme schedule, rights register, link health and anonymous listening counts.
-- The radio is virtual: every listener computes the same position on one shared timeline; no audio is relayed or stored.
CREATE TABLE IF NOT EXISTS radio_stations (
  id          bigserial PRIMARY KEY,
  slug        text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{2,40}$'),
  title_ar    text NOT NULL CHECK (char_length(title_ar) BETWEEN 2 AND 80),
  title_en    text NOT NULL DEFAULT '' CHECK (char_length(title_en) <= 80),
  about_ar    text NOT NULL DEFAULT '' CHECK (char_length(about_ar) <= 400),
  category    text NOT NULL CHECK (category IN ('main', 'quran', 'reciter', 'adhkar', 'learning', 'language', 'official')),
  lang        text NOT NULL DEFAULT 'ar',
  kind        text NOT NULL DEFAULT 'virtual' CHECK (kind IN ('virtual', 'external')),
  external_url text NOT NULL DEFAULT '',
  sources     jsonb NOT NULL DEFAULT '[]',   -- library keys (src/data/radio/libraries.json)
  play_order  text NOT NULL DEFAULT 'sequence' CHECK (play_order IN ('sequence', 'shuffle', 'interleave', 'reverse')),
  tz          text NOT NULL DEFAULT 'Asia/Riyadh',
  status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'pending_permission', 'rejected')),
  rights_status text NOT NULL DEFAULT 'verified' CHECK (rights_status IN ('verified', 'open', 'embed_only', 'link_only', 'pending', 'restricted', 'rejected')),
  rights_note text NOT NULL DEFAULT '',
  sort        int NOT NULL DEFAULT 100,
  featured    boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS radio_schedule (
  id          bigserial PRIMARY KEY,
  station_id  bigint NOT NULL REFERENCES radio_stations(id) ON DELETE CASCADE,
  title_ar    text NOT NULL CHECK (char_length(title_ar) BETWEEN 2 AND 80),
  days        int[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}',   -- 0 = Sunday, in the station's time zone
  start_min   int NOT NULL CHECK (start_min BETWEEN 0 AND 1439),
  end_min     int NOT NULL CHECK (end_min BETWEEN 1 AND 1440),
  sources     jsonb NOT NULL DEFAULT '[]',
  play_order  text NOT NULL DEFAULT 'sequence' CHECK (play_order IN ('sequence', 'shuffle', 'interleave', 'reverse')),
  active      boolean NOT NULL DEFAULT true,
  CHECK (end_min > start_min)
);
CREATE INDEX IF NOT EXISTS radio_schedule_station ON radio_schedule (station_id);
-- One row per source family (e.g. 'ih' = IslamHouse); what its licence or permission allows.
CREATE TABLE IF NOT EXISTS radio_rights (
  key         text PRIMARY KEY,
  source      text NOT NULL, owner text NOT NULL DEFAULT '', url text NOT NULL DEFAULT '',
  license     text NOT NULL DEFAULT '', license_url text NOT NULL DEFAULT '', verified_on date,
  status      text NOT NULL CHECK (status IN ('verified', 'open', 'embed_only', 'link_only', 'pending', 'restricted', 'rejected')),
  embed boolean NOT NULL DEFAULT false, live boolean NOT NULL DEFAULT false, continuous boolean NOT NULL DEFAULT false, rehost boolean NOT NULL DEFAULT false,
  download boolean NOT NULL DEFAULT false, modify boolean NOT NULL DEFAULT false, apps boolean NOT NULL DEFAULT false, ads boolean NOT NULL DEFAULT false,
  attribution text NOT NULL DEFAULT '', restrictions text NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS radio_checks (
  url         text PRIMARY KEY,
  ok          boolean NOT NULL, http int NOT NULL DEFAULT 0, ms int NOT NULL DEFAULT 0,
  fails       int NOT NULL DEFAULT 0, last_ok timestamptz, checked_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS radio_listens (
  day date NOT NULL DEFAULT current_date, station text NOT NULL, n int NOT NULL DEFAULT 0, PRIMARY KEY (day, station)
);
