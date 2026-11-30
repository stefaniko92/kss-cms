-- Jednokratno, na produkcionoj bazi koja je napravljena pre migracija:
-- označava početnu migraciju kao već izvršenu (tabele već postoje), da je `payload migrate` ne bi pokušao ponovo.
INSERT INTO payload_migrations (name, batch, updated_at, created_at)
SELECT '20261130_224640_baseline', 1, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM payload_migrations WHERE name = '20261130_224640_baseline');
