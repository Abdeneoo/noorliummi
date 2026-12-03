-- Featured athar pages: the site owner marks a page so it is pinned first in the directory and suggested on other athar pages.
ALTER TABLE memorial_pages ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS memorial_pages_featured_idx ON memorial_pages (created_at DESC) WHERE featured AND status = 'active';
