# Stanje projekta (CMS)

Glavni dokument sa celom slikom projekta (repozitorijumi, hosting, šta je urađeno, otvoreni zadaci, odluke) je u frontend repou:

**`../ksss/docs/STANJE-PROJEKTA.md`** (repo `stefaniko92/ksss`, grana `next-migration`, fajl `docs/STANJE-PROJEKTA.md`).

Ovde je samo ono što je specifično za CMS.

## Pokretanje

- `npm install`, pa `npm run dev` (port 3000, admin: http://localhost:3000/admin).
- Tajne: `.env` (baza, `PAYLOAD_SECRET`) i `.env.local` (DScore, kss-live). Šablon: `.env.example`. Prenose se ručno, nikad kroz git.
- Lokalna baza koristi „push" šeme. `payload migrate` se **ne** pokreće lokalno; na serveru ga pokreće deploy.
- Posle izmene kolekcija: `npm run payload migrate:create naziv-izmene`, `npm run generate:types`, a za nove admin komponente `npm run generate:importmap`. Vidi `docs/migracije.md`.

## Skripte (`npm run …`)

| Skripta | Šta radi | Gde se pokreće |
|---|---|---|
| `import:wp`, `import:pages` | uvoz vesti i stranica sa starog kss.rs | lokalno (jednom) |
| `import:organs`, `import:documents`, `import:team-photos` | organi saveza, dokumenta, fotografije reprezentacija | lokalno ili server |
| `sync:missing` | dopuna onoga što fali na serveru u odnosu na lokal | server |
| `media:to-s3` | prenos lokalnih medija u bucket | lokalno, sa S3 promenljivama |
| `seed:sponsors` | sponzori i baneri (`data/sponsors-seed.json`, `data/banners/`) | server (urađeno) |
| `seed:events` | početni događaji u kalendaru | server (urađeno) |
| `seed:navigation` | dosadašnji meni u kolekciju Meni | server, posle migracije `meni` |
| `export:clubs` | klubovi i logotipi iz keša DScore rasporeda → `data/clubs.json`, `data/club-logos/` | **samo lokalno** (server ne vidi javni DScore) |
| `latin:organs` | organi saveza (funkcije, grupe, imena, biografije) u latinicu | server (jednom) |
| `demo:users` | test nalozi za svaku ulogu (`test.<uloga>@kss.rs`), lozinka iz `DEMO_PASSWORD`; `DEMO_REMOVE=1` ih briše | server (za probu uloga) |
| `seed:clubs` | upis klubova i logotipa iz `data/` | server, posle migracije `klubovi` |
| `sync:sports` | ručno punjenje sportskog keša / statistike | oprezno (DScore limiti) |
| `verify:access` | provera pravila pristupa po ulogama | lokalno |

Sve `seed:*` skripte preskaču ono što već postoji, pa su bezbedne za ponavljanje.

## Sportski API (`/api/sports/...`)

- `leagues` (grupe za meni), `leagues/:id` (liga, timovi, `updatedAt`, `stale`), `leagues/:id/schedule`, `leagues/:id/standings`, `leagues/:id/leaders`, `matches/:id`.
- Kod: `src/sports/service.ts` (ulaz), `src/sports/dscore/` (javni API i `v1.ts`), `src/sports/ksslive/` (Meridianbet KLS, liga 9001), `src/sports/clubs.ts` (logotipi iz kolekcije Klubovi), `src/sports/cache.ts` (keš u bazi, `stale` kad izvor ne odgovori).

## Uloge

- `docs/uloge-i-dozvole.md`: slučajevi korišćenja po ulozi, matrica dozvola, ekrani i nalazi.
- Test: `npx playwright test tests/e2e/uloge.e2e.spec.ts --reporter=list` (lokalni CMS mora da radi; koristi instalirani Google Chrome; sam pravi i briše test korisnike, snimke prepisuje u `docs/uloge/`).

## Admin komponente (`src/admin/components/`)

- `GalleryField.tsx`: polje „Fotografije" u bloku Galerija (zona za prevlačenje, izbor iz biblioteke, redosled).
- `NavRowLabel.tsx`: nazivi redova u Meniju.
- Ostalo: tema, logo, prekidač sajta, kontrolna tabla.
