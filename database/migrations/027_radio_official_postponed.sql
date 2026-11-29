-- Cairo and Saudi Quran radios: postponed until a direct, permitted stream exists (no link-out to external players).
-- Kept in the rights register; an admin can re-enable them from the radio console.
UPDATE radio_stations SET status = 'paused', updated_at = now() WHERE slug IN ('cairo', 'saudi') AND status = 'pending_permission';
