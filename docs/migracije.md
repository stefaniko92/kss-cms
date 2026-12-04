# Migracije baze (Payload)

Produkcija sama ne menja šemu baze. Svaka izmena kolekcije ili polja traži migraciju.

## Jednokratno podešavanje (već urađeno u kodu)

1. Početna migracija `src/migrations/20261130_224640_baseline.ts` opisuje celu šemu.
2. Na produkcionoj bazi koja je nastala pre migracija pokrenuti `docs/sql/000-registruj-baseline-migraciju.sql`
   (označava početnu migraciju kao izvršenu).
3. U Laravel Cloud, Environment → **Deploy commands**: `npm run payload migrate`.
   Ako migracija ne uspe, Cloud otkazuje objavu i stara verzija ostaje aktivna.

## Svaka naredna izmena šeme

```bash
npm run payload migrate:create naziv-izmene   # pravi src/migrations/<vreme>_naziv-izmene.ts
git add src/migrations && git commit && git push
```

Deploy sam pokreće `payload migrate` pre nego što nova verzija postane aktivna.

## Skripte na serveru

Skripte (`npm run seed:*`, `latin:organs`, `demo:users`…) na serveru **ne menjaju šemu**: „push" je uključen samo za lokalnu bazu (`localhost`). Ranije su menjale šemu i upisivale oznaku „dev", posle čega je `payload migrate` u deploy-u stajao na pitanju o gubitku podataka; stanje je sređeno sa `docs/sql/003-ocisti-dev-oznaku-i-uskladi-migracije.sql`.

Ako se u logu deploy-a ikad pojavi „It looks like you've run Payload in dev mode", migracije **nisu** izvršene: pokrenuti taj SQL pa ponovo deploy.

## Pravila

- Migracije se ne pokreću lokalno (`payload migrate`), jer lokalna baza koristi „push“ u razvoju.
- Ne menjaj i ne brisi već objavljene migracije; napravi novu.
- Ručni SQL u `docs/sql/` je istorija pre uvođenja migracija (001, 002) i više se ne koristi.
