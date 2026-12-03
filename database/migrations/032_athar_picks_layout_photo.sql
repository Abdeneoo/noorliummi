-- Athar pages: chosen duas and hadiths from the site's own collections, the owner's order of sections, and an optional photo
-- that is shown only after the site owner approves it.
ALTER TABLE memorial_page_content DROP CONSTRAINT IF EXISTS memorial_page_content_kind_check;
ALTER TABLE memorial_page_content ADD CONSTRAINT memorial_page_content_kind_check CHECK (kind IN ('surah', 'dhikr', 'reciter', 'dua', 'hadith'));
ALTER TABLE memorial_pages ADD COLUMN IF NOT EXISTS layout text NOT NULL DEFAULT '';
ALTER TABLE memorial_pages ADD COLUMN IF NOT EXISTS photo_status text NOT NULL DEFAULT 'none';
ALTER TABLE memorial_pages ADD COLUMN IF NOT EXISTS photo_v integer NOT NULL DEFAULT 0;
ALTER TABLE memorial_pages DROP CONSTRAINT IF EXISTS memorial_pages_layout_check;
ALTER TABLE memorial_pages ADD CONSTRAINT memorial_pages_layout_check CHECK (char_length(layout) <= 120);
ALTER TABLE memorial_pages DROP CONSTRAINT IF EXISTS memorial_pages_photo_status_check;
ALTER TABLE memorial_pages ADD CONSTRAINT memorial_pages_photo_status_check CHECK (photo_status IN ('none', 'pending', 'approved'));
