# Uloge i dozvole u CMS-u: slučajevi korišćenja i rezultati provere

Provereno: 5. decembar 2026, lokalno, automatskim testom `tests/e2e/uloge.e2e.spec.ts` (Playwright + Google Chrome).
Pravila su u kodu: `src/access/roles.ts` (uloge i grupe) i `src/payload.config.ts` (koja kolekcija pripada kojoj grupi).

Test za svaku ulogu napravi privremenog korisnika, proveri dozvole, pokuša upis vesti na svoj i na tuđi sajt, proveri da podešavanja sajta (slug, domen) ne mogu da se promene, snimi ekrane i na kraju obriše korisnika. Ponovno pokretanje (uz pokrenut lokalni CMS):

```bash
npx playwright test tests/e2e/uloge.e2e.spec.ts --reporter=list
```

Snimci se prepisuju u `docs/uloge/`, a sirovi rezultati u `docs/uloge/rezultati.json`. Test pada ako se dozvole promene u odnosu na očekivane, pa ga treba pokrenuti posle svake izmene uloga. PDF ovog dokumenta: `npm run docs:pdf -- docs/uloge-i-dozvole.md`.

---

## 1. Kako su uloge složene

- **Globalna uloga:** samo *Super administrator*. Vidi i menja sve na svim sajtovima, jedini upravlja korisnicima.
- **Uloge po sajtu** (`kss` = kss.rs, `lige` = lige.kss.rs): korisnik može imati različite uloge na različitim sajtovima. Upis je dozvoljen samo na sajtu gde korisnik ima ulogu; upis na tuđi sajt vraća grešku 403.
- **Čitanje** u adminu imaju svi članovi sajta; javni sajt čita objavljen sadržaj bez prijave.
- **Meni admina** svakome prikazuje samo kolekcije u koje može da piše.
- **Kontrolna tabla** (početna) svakome prikazuje brojke, poslednje izmene i stavke „za doradu" samo za ono što uređuje.

## 2. Slučajevi korišćenja (šta svaka uloga treba da radi)

| # | Uloga | Treba da može | Ne sme |
|---|---|---|---|
| UC1 | Super administrator | Sve na oba sajta; pravi korisnike i dodeljuje uloge; menja slug i domen sajta i izgled admina | (nema ograničenja) |
| UC2 | Administrator sajta | Sav sadržaj svog sajta: vesti, stranice, meni, sponzori, baneri, događaji, dokumenta, reprezentacije, organi saveza, takmičenja, klubovi, redirekcije; naziv i boje sajta | Korisnike; slug i domen sajta; bilo šta na drugom sajtu |
| UC3 | Urednik vesti | Vesti, kategorije, oznake, slike, događaji | Stranice, meni, sponzore, dokumenta, reprezentacije, takmičenja; drugi sajt |
| UC4 | Urednik reprezentacija | Reprezentacije, igrači i treneri, selekcije po sezonama, uz otpremanje fotografija | Organe saveza, vesti, stranice, meni, dokumenta; drugi sajt |
| UC5 | Urednik saveza (nova uloga) | Organi saveza (predsednik, potpredsednici, upravni odbor, skupština, komisije), uz otpremanje fotografija | Vesti, reprezentacije, stranice, meni, dokumenta; drugi sajt |
| UC6 | Urednik takmičenja | Takmičenja, sezone, faze, klubovi, dokumenta takmičenja, vesti sa takmičenja | Stranice, meni, sponzore, reprezentacije; drugi sajt |
| UC7 | Urednik dokumenata | Dokumenta (odluke, pravilnici, obrasci), uz otpremanje PDF-a | Vesti, stranice, meni; drugi sajt |
| UC8 | Klub – administrator | (Za buduće sajtove klubova) vesti, stranice, meni, sponzori i baneri svog kluba, naziv sajta kluba | Dokumenta saveza, reprezentacije, takmičenja; drugi sajt |
| UC9 | Klub – urednik | Vesti i slike svog kluba | Stranice, meni, sponzore; drugi sajt |

## 3. Rezultat: šta svaka uloga stvarno sme (C = kreira, U = menja, D = briše)

| Kolekcija | Super admin | Admin sajta | Ur. vesti | Ur. reprez. | Ur. saveza | Ur. takmič. | Ur. dokum. | Klub admin | Klub ur. |
|---|---|---|---|---|---|---|---|---|---|
| Članci (vesti) | CUD | CUD | CUD | – | – | CUD | – | CUD | CUD |
| Kategorije, oznake | CUD | CUD | CUD | – | – | CUD | – | CUD | CUD |
| Mediji (slike, PDF) | CUD | CUD | CUD | CUD | CUD | CUD | CUD | CUD | CUD |
| Događaji | CUD | CUD | CUD | – | – | CUD | – | CUD | CUD |
| Stranice | CUD | CUD | – | – | – | – | – | CUD | – |
| Meni | CUD | CUD | – | – | – | – | – | CUD | – |
| Sponzori, baneri | CUD | CUD | – | – | – | – | – | CUD | – |
| Dokumenta | CUD | CUD | – | – | – | CUD | CUD | – | – |
| Reprezentacije, osobe, selekcije | CUD | CUD | – | CUD | – | – | – | – | – |
| Organi saveza | CUD | CUD | – | – | CUD | – | – | – | – |
| Takmičenja, sezone, faze | CUD | CUD | – | – | – | CUD | – | – | – |
| Klubovi | CUD | CU | – | – | – | CU | – | – | – |
| Redirekcije | CUD | CUD | – | – | – | – | – | – | – |
| Korisnici | CUD | – | – | – | – | – | – | – | – |
| Sajtovi (podešavanja) | CUD | U (bez sluga i domena) | – | – | – | – | – | U (bez sluga i domena) | – |

Upis vesti (provera kroz API, bez stvarnog upisa):

| Uloga | Na svom sajtu | Na tuđem sajtu |
|---|---|---|
| Admin sajta, urednik vesti, urednik takmičenja, klub admin, klub urednik | dozvoljeno | **odbijeno (403)** |
| Urednik reprezentacija, urednik saveza, urednik dokumenata | odbijeno (403) | odbijeno (403) |

Podešavanja sajta: administrator sajta i klub administrator pokušali su da promene slug i domen; promena je zanemarena (ostali su `kss` / `kss.rs`).

Svih 9 uloga se ponaša onako kako je opisano u slučajevima korišćenja.

## 4. Ekrani po ulogama

Za svaku ulogu: (1) početna sa menijem levo, (2) glavni posao, (3) pokušaj nečeg što ne sme (prikazan je samo vrh stranice). Kad uloga nema pristup, admin prikazuje „Stranica nije dostupna" sa uputstvom da se obrati administratoru sajta.

<!-- pagebreak -->

### UC1: Super administrator
Meni: Članci, Kategorije, Oznake, Galerije (stari model, samo super administrator), Stranice, Dokumenta, Mediji, Baneri, Meni, Događaji, Sponzori, Klubovi, Takmičenja, Sezone, Faze takmičenja, Reprezentacije, Osobe, Selekcije, Organi saveza, Korisnici, Sajtovi, Redirekcije, Izgled admina. Bira „Svi sajtovi" ili jedan sajt.

![Super administrator, početna](uloge/1-super-admin-1-pocetna.png)
![Super administrator, korisnici (na listi su i privremeni test nalozi „e2e-uloga-…", koje test posle briše)](uloge/1-super-admin-2-posao.png)

<!-- pagebreak -->

### UC2: Administrator sajta (kss)
Meni: Članci, Kategorije, Oznake, Stranice, Dokumenta, Mediji, Baneri, Meni, Događaji, Sponzori, Klubovi, Takmičenja, Sezone, Faze takmičenja, Reprezentacije, Osobe, Selekcije, Organi saveza, Sajtovi, Redirekcije. Vidi samo sajt kss.rs.

![Administrator sajta, početna](uloge/2-admin-sajta-1-pocetna.png)
![Administrator sajta, meni sajta](uloge/2-admin-sajta-2-posao.png)
![Administrator sajta, pokušaj: korisnici](uloge/2-admin-sajta-3-zabranjeno.png)

<!-- pagebreak -->

### UC3: Urednik vesti (kss)
Meni: Članci, Kategorije, Oznake, Mediji, Događaji. Na početnoj ima dugme „Nova vest".

![Urednik vesti, početna](uloge/3-urednik-vesti-1-pocetna.png)
![Urednik vesti, nova vest](uloge/3-urednik-vesti-2-posao.png)
![Urednik vesti, pokušaj: novi sponzor](uloge/3-urednik-vesti-3-zabranjeno.png)

<!-- pagebreak -->

### UC4: Urednik reprezentacija (kss)
Meni: Mediji, Reprezentacije, Osobe (igrači i treneri), Selekcije (sezone).

![Urednik reprezentacija, početna](uloge/4-urednik-reprezentacija-1-pocetna.png)
![Urednik reprezentacija, reprezentacije](uloge/4-urednik-reprezentacija-2-posao.png)
![Urednik reprezentacija, pokušaj: organi saveza](uloge/4-urednik-reprezentacija-3-zabranjeno.png)

<!-- pagebreak -->

### UC5: Urednik saveza (kss)
Meni: Mediji, Organi saveza (nova grupa „Savez").

![Urednik saveza, početna](uloge/5-urednik-saveza-1-pocetna.png)
![Urednik saveza, organi saveza](uloge/5-urednik-saveza-2-posao.png)
![Urednik saveza, pokušaj: nova vest](uloge/5-urednik-saveza-3-zabranjeno.png)

<!-- pagebreak -->

### UC6: Urednik takmičenja (lige)
Meni: Članci, Kategorije, Oznake, Dokumenta, Mediji, Događaji, Klubovi, Takmičenja, Sezone, Faze takmičenja. Radi na sajtu lige.kss.rs.

![Urednik takmičenja, početna](uloge/6-urednik-takmicenja-1-pocetna.png)
![Urednik takmičenja, takmičenja](uloge/6-urednik-takmicenja-2-posao.png)
![Urednik takmičenja, pokušaj: meni sajta](uloge/6-urednik-takmicenja-3-zabranjeno.png)

<!-- pagebreak -->

### UC7: Urednik dokumenata (kss)
Meni: Dokumenta, Mediji. Kod polja „Fajl (PDF)" sada postoji i „Kreiraj novo" (otpremanje ili prevlačenje fajla).

![Urednik dokumenata, početna](uloge/7-urednik-dokumenata-1-pocetna.png)
![Urednik dokumenata, novi dokument](uloge/7-urednik-dokumenata-2-posao.png)
![Urednik dokumenata, pokušaj: nova vest](uloge/7-urednik-dokumenata-3-zabranjeno.png)

<!-- pagebreak -->

### UC8: Klub – administrator (kss)
Meni: Članci, Kategorije, Oznake, Stranice, Mediji, Baneri, Meni, Događaji, Sponzori.

![Klub administrator, početna](uloge/8-klub-admin-1-pocetna.png)
![Klub administrator, sponzori](uloge/8-klub-admin-2-posao.png)
![Klub administrator, pokušaj: novi dokument](uloge/8-klub-admin-3-zabranjeno.png)

<!-- pagebreak -->

### UC9: Klub – urednik (kss)
Meni: Članci, Kategorije, Oznake, Mediji, Događaji.

![Klub urednik, početna](uloge/9-klub-urednik-1-pocetna.png)
![Klub urednik, nova vest](uloge/9-klub-urednik-2-posao.png)
![Klub urednik, pokušaj: nova stranica](uloge/9-klub-urednik-3-zabranjeno.png)

<!-- pagebreak -->

## 5. Nalazi i stanje

### Rešeno (4. i 5. decembar 2026)

| # | Nalaz | Rešenje |
|---|---|---|
| 1 | Urednik dokumenata i urednik reprezentacija nisu mogli da otpreme fajlove | Mediji su posebna grupa: otpremaju svi urednici na svom sajtu |
| 2 | Urednik reprezentacija je uređivao Organe saveza | Nova uloga **Urednik saveza**; Organi saveza su u novoj grupi „Savez" |
| 3 | Administrator sajta je mogao da promeni slug i domen sajta | Slug, tip, domen i prefiks menja samo super administrator; naziv i boje može i administrator sajta |
| 4 | Klubovi su bili u meniju svima | Vide ih samo administrator sajta i urednik takmičenja |
| 5 | Galerije (stari model) u meniju urednika i polje „Galerija" ispod teksta vesti | Sakriveno; galerija je blok u tekstu vesti |
| 6 | Dugme „API" u formama | Sakriveno za sve kolekcije |
| 7 | Kartica „Za doradu" izlazila van ekrana | Popravljen raspored kontrolne table |
| 8 | Prevodi: „Kreiranje novog Dokument", „Dodaj Attachment", „1-10 Od 17", „Dodaj Stavka", „<Nema Grupa>" | „Novo: Dokument", „Dodaj Prilog", „1-10 od 17", „Dodaj: Stavka", „–" |
| 9 | Datum „decembar 1, 2026, 4:42 PM" | „01.12.2026. 16:42" |
| 10 | „Redirekti" | „Redirekcije" |
| 11 | Lista sponzora u adminu mešala nivoe (isti redosled 0, 10… u više nivoa) | Lista ide po nivou, pa po redosledu (isto kao na sajtu) |
| 12 | Kontrolna tabla je bila ista za sve uloge | Tabla po ulozi: brojke, rečenica ispod pozdrava, dugmad, „Poslednje izmene" i „Za doradu" samo za ono što korisnik uređuje; grafikoni samo za one koji pišu vesti; rezultati utakmica samo za urednike takmičenja |
| 13 | „Članci bez naslovne slike: 11.998" (stare uvezene vesti) | „Nove vesti bez naslovne slike": samo poslednjih 6 meseci |
| 14 | „Poslednje izmene" ćirilicom | Prikaz latinicom |
| 15 | Zabranjena stranica: „Ništa nije pronađeno" | „Stranica nije dostupna" + „obratite se administratoru sajta" |
| 16 | Organi saveza: imena i funkcije ćirilicom (uvezeno sa starog sajta) | Prebačeno u latinicu (`npm run latin:organs`); ćirilično ime ostaje u „Drugi oblici imena"; uvoz sa starog sajta ubuduće upisuje latinicom |

### Ostaje

| # | Nalaz | Predlog / odluka |
|---|---|---|
| 17 | **Klub uloge nisu vezane za klub.** Klub – administrator na sajtu `kss` menja vesti, stranice, meni i sponzore sajta saveza. | Ne dodeljivati klub uloge na sajtovima `kss` i `lige`; kada se prave sajtovi klubova, svaki klub dobija svoj sajt. |
| 18 | Mediji: urednik sme da obriše i sliku koju je otpremio neko drugi (na svom sajtu). | **Odluka: ostaje tako** (urednici sami održavaju biblioteku slika). |

Nijedna uloga ne može da upisuje na tuđi sajt.
