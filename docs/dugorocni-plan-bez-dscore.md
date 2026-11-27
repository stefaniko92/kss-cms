# Dugoročni plan: sportski podaci pod kontrolom KSS-a (bez zavisnosti od DScore-a)

## 1. Zašto

Rezultati, tabele i statistika su srž sajta takmičenja. Danas zavise od spoljne firme (DScore) čiji ostanak i uslovi nisu pod kontrolom KSS-a. Cilj je da **svi podaci o takmičenjima budu u bazi koju drži KSS**, a DScore (ili bilo koji drugi izvor) bude samo jedan od načina da podaci uđu, ne mesto gde oni žive.

Princip: **sajt čita samo našu bazu**. Odakle podaci stižu, može da se menja bez izmena na sajtu.

## 2. Od čega zavisimo danas

| Podatak | Izvor | Posledica ako izvor nestane |
|---|---|---|
| Raspored i rezultati svih liga | DScore | Nema tekuće sezone ni istorije |
| Tabele | Računaju se iz rezultata (naš kod) | Zavisi samo od rezultata |
| Box score, tok utakmice | kss-live (4 lige) | Gubi se statistika tih liga |
| Statistika igrača i timova | kss-live (4 lige) | Isto |
| Timovi i igrači | kss-live (igrači), DScore (timovi) | Nema spiskova |

Napomena: DScore u svojim podacima o ligama ima polja `kss_live_slug` i `kss_statistics_enabled`, što znači da **statistiku za lige sa statistikom zapravo drži kss-live**. kss-live je, dakle, KSS-ov sopstveni sistem i prirodna osnova za dugoročni plan.

## 3. Pokrivenost kss-live sistema

API vraća 4 lige: `ukkls` (Meridianbet KLS), `1zls`, `2mls`, `2zls`. Na starom sajtu postoje kss-live stranice i za `kls`, `jls` i `zkls`, pa treba proveriti da li su i one dostupne preko API-ja.

**Regionalne lige (1. i 2. MRL, ŽRL, 3. MRL…) nisu u kss-live sistemu**, pa za njih danas jedino DScore ima rezultate. To je glavni rizik ovog plana (odeljak 5).

## 4. Faze

**Faza 0, do 24. oktobra (prezentacija):** sajt koristi DScore widgete (iframe) za tabelu i raspored i kss-live za statistiku. Naše su vesti, stranice, reprezentacije, dokumenta. Nikakav rizik za rok.

**Faza 1, čuvanje u našoj bazi:**
- Adapter za DScore `/api/v1` (raspored, rezultati, timovi) i adapter za kss-live (utakmice, box score, statistika) upisuju u Postgres.
- Tabela se računa iz rezultata kod nas.
- Sajt prikazuje samo ono iz baze: radi i kad izvor nije dostupan, a istorija ostaje.
- Rezultat: izvor postaje zamenjiv, ali još nije eliminisan.

**Faza 2, kss-live kao osnova:**
- Za lige koje kss-live pokriva, on postaje jedini izvor (bez DScore-a).
- Dogovor sa onim ko održava kss-live: ko ga hostuje, ko ga razvija, da li može da se proširi na više liga, ugovorni uslovi.

**Faza 3, pokrivanje ostalih liga** (jedna od opcija, videti odeljak 5).

**Faza 4, potpuni izlaz:** unos rezultata (i statistike za lige koje je imaju) ide direktno u KSS sistem. DScore se isključuje.

## 5. Pokrivanje liga koje kss-live nema

Opcije, od najjednostavnije:

| Opcija | Kako | Prednost | Mana |
|---|---|---|---|
| **A. Zadržati DScore samo za njih** | Uvoz rasporeda i rezultata regionalnih liga | Nema novog posla | I dalje zavisimo od DScore-a |
| **B. Unos u našem CMS-u** | Obrazac: kolo, domaćin, gost, rezultat (opciono po četvrtinama); unose komisije ili sekretari regiona; uvoz rasporeda iz Excela | Potpuno pod KSS-om, bez spoljnih troškova | Treba neko ko unosi (≈ 20 liga, 2.000–2.500 utakmica po sezoni) |
| **C. Proširiti kss-live** | Dodati regionalne lige u kss-live | Jedan sistem za sve | Zavisi od njegovog održavaoca i budžeta |
| **D. Sopstvena aplikacija za delegate** | Unos rezultata i statistike uživo | Najbolje rešenje | Veliki projekat |

Preporuka: **A kao prelaz, B kao cilj za regionalne lige**, uz razmatranje C ili D kad se utvrdi budžet i vlasnik kss-live sistema.

## 6. Otvorena pitanja

1. **Ko drži kss-live?** Hosting, domen, kôd, ugovor. Ovo je ključno za celu strategiju.
2. Da li kss-live API pokriva KLS, JLS i ŽKLS, ili samo 4 navedene lige?
3. Da li je moguće proširiti kss-live na regionalne lige, i po kojoj ceni?
4. DScore: uslovi korišćenja, izvoz podataka (cele sezone odjednom), i šta se dešava sa podacima ako prestanu sa radom. Ključ izuzet od Cloudflare provere ili potvrđen limit.
5. Ko u regionima može da unosi rezultate ako izaberemo opciju B?
6. ID lige u DScore-u se menja po sezoni/fazi (2.MLS: 184 u 25/26, 284 u 26/27). U našoj bazi koristimo sopstvene ID-jeve.

## 7. Šta radimo odmah da bi izlaz bio lakši

- Sav rad na sajtu ide preko našeg API sloja (`/api/sports/...`); nijedna stranica ne zove DScore direktno.
- Pretvaramo keš u trajnu bazu (Faza 1) čim završimo prezentaciju.
- Čuvamo sirove odgovore izvora uz normalizovane podatke, da se kasnije mogu uvesti iznova.
