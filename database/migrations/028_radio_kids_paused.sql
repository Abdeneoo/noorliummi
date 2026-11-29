-- The children's Quran station used the teaching mushaf (each verse repeated, stop-and-continue).
-- The radio is for continuous recitation only (owner decision 29-11-2026); the admin can re-enable it.
UPDATE radio_stations SET status = 'paused', updated_at = now() WHERE slug = 'kids' AND status = 'active';
