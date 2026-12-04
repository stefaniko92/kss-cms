-- Jednokratno na produkciji (5.12.2026): skripte pokrenute na serveru su radile „push" šeme (dev režim) i upisale
-- oznaku „dev" (batch = -1), pa `payload migrate` pita za gubitak podataka i ne izvršava migracije.
-- Ovo: (1) briše oznaku „dev", (2) beleži kao izvršene one migracije čije su tabele/vrednosti već napravljene „push"-om,
-- da ih `payload migrate` ne bi pravio ponovo. Ono što još ne postoji ostaje za `payload migrate`.
-- Bezbedno za ponavljanje.

DELETE FROM payload_migrations WHERE batch = -1;

INSERT INTO payload_migrations (name, batch, updated_at, created_at)
SELECT '20261201_154146_meni', 2, now(), now()
WHERE to_regclass('public.navigation') IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM payload_migrations WHERE name = '20261201_154146_meni');

INSERT INTO payload_migrations (name, batch, updated_at, created_at)
SELECT '20261201_221419_klubovi', 2, now(), now()
WHERE to_regclass('public.clubs') IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM payload_migrations WHERE name = '20261201_221419_klubovi');

INSERT INTO payload_migrations (name, batch, updated_at, created_at)
SELECT '20261204_224031_uloga_urednik_saveza', 2, now(), now()
WHERE EXISTS (
    SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'enum_users_tenants_roles' AND e.enumlabel = 'federation-editor'
  )
  AND NOT EXISTS (SELECT 1 FROM payload_migrations WHERE name = '20261204_224031_uloga_urednik_saveza');

-- provera: treba da budu baseline, meni, klubovi i (ako je već napravljena) uloga_urednik_saveza, bez reda sa batch = -1
SELECT name, batch FROM payload_migrations ORDER BY created_at;
