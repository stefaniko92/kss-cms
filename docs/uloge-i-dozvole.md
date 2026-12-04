# Uloge i dozvole u CMS-u: slučajevi korišćenja i rezultati provere

Provereno: 4. decembar 2026, lokalno, automatskim testom `tests/e2e/uloge.e2e.spec.ts` (Playwright + Google Chrome).
Pravila su u kodu: `src/access/roles.ts` (uloge i grupe) i `src/payload.config.ts` (koja kolekcija pripada kojoj grupi).

Test za svaku ulogu napravi privremenog korisnika, proveri dozvole, pokuša upis vesti na svoj i na tuđi sajt, snimi tri ekrana i na kraju obriše korisnika. Ponovno pokretanje (uz pokrenut lokalni CMS):

```bash
npx playwright test tests/e2e/uloge.e2e.spec.ts --reporter=list
```

Snimci se prepisuju u `docs/uloge/`, a sirovi rezultati u `docs/uloge/rezultati.json`. PDF ovog dokumenta: `npm run docs:pdf -- docs/uloge-i-dozvole.md` (pravi `docs/uloge-i-dozvole.pdf`). Test pada ako se dozvole promene u odnosu na očekivane, pa ga treba pokrenuti posle svake izmene uloga.

---

## 1. Kako su uloge složene

- **Globalna uloga:** samo *Super administrator*. Vidi i menja sve na svim sajtovima, jedini upravlja korisnicima.
- **Uloge po sajtu** (`kss` = kss.rs, `lige` = lige.kss.rs): korisnik može imati različite uloge na različitim sajtovima. Upis je dozvoljen samo na sajtu gde korisnik ima ulogu; upis na tuđi sajt vraća grešku 403.
- **Čitanje** u adminu imaju svi članovi sajta; javni sajt čita objavljen sadržaj bez prijave.

## 2. Slučajevi korišćenja (šta svaka uloga treba da radi)

| # | Uloga | Treba da može | Ne sme |
|---|---|---|---|
| UC1 | Super administrator | Sve na oba sajta; pravi korisnike i dodeljuje uloge; menja podešavanja sajtova i izgled admina | (nema ograničenja) |
| UC2 | Administrator sajta | Sav sadržaj svog sajta: vesti, stranice, meni, sponzori, baneri, događaji, dokumenta, reprezentacije, takmičenja, klubovi, redirekcije, podešavanja sajta | Korisnike; bilo šta na drugom sajtu |
| UC3 | Urednik vesti | Vesti, kategorije, oznake, mediji (slike), događaji | Stranice, meni, sponzore, dokumenta, reprezentacije, takmičenja; drugi sajt |
| UC4 | Urednik reprezentacija | Reprezentacije, igrači i treneri, selekcije po sezonama, organi saveza (sa fotografijama) | Vesti, stranice, meni, dokumenta; drugi sajt |
| UC5 | Urednik takmičenja | Takmičenja, sezone, faze, klubovi, dokumenta takmičenja, vesti sa takmičenja | Stranice, meni, sponzore, reprezentacije; drugi sajt |
| UC6 | Urednik dokumenata | Dokumenta (odluke, pravilnici, obrasci) sa PDF prilozima | Vesti, stranice, meni; drugi sajt |
| UC7 | Klub – administrator | (Za buduće sajtove klubova) vesti, stranice, meni, sponzori i baneri svog kluba, podešavanja sajta kluba | Dokumenta saveza, reprezentacije, takmičenja; drugi sajt |
| UC8 | Klub – urednik | Vesti i slike svog kluba | Stranice, meni, sponzore; drugi sajt |

## 3. Rezultat: šta svaka uloga stvarno sme (C = kreira, U = menja, D = briše)

| Kolekcija | Super admin | Admin sajta | Ur. vesti | Ur. reprez. | Ur. takmič. | Ur. dokum. | Klub admin | Klub ur. |
|---|---|---|---|---|---|---|---|---|
| Članci (vesti) | CUD | CUD | CUD | – | CUD | – | CUD | CUD |
| Kategorije, oznake | CUD | CUD | CUD | – | CUD | – | CUD | CUD |
| Mediji (slike, PDF) | CUD | CUD | CUD | **–** | CUD | **–** | CUD | CUD |
| Događaji | CUD | CUD | CUD | – | CUD | – | CUD | CUD |
| Stranice | CUD | CUD | – | – | – | – | CUD | – |
| Meni | CUD | CUD | – | – | – | – | CUD | – |
| Sponzori, baneri | CUD | CUD | – | – | – | – | CUD | – |
| Dokumenta | CUD | CUD | – | – | CUD | CUD | – | – |
| Reprezentacije, osobe, selekcije, organi | CUD | CUD | – | CUD | – | – | – | – |
| Takmičenja, sezone, faze | CUD | CUD | – | – | CUD | – | – | – |
| Klubovi | CUD | CU | – | – | CU | – | – | – |
| Redirekcije | CUD | CUD | – | – | – | – | – | – |
| Korisnici | CUD | – | – | – | – | – | – | – |
| Sajtovi (podešavanja) | CUD | U | – | – | – | – | U | – |

Upis vesti (provera kroz API, bez stvarnog upisa):

| Uloga | Na svom sajtu | Na tuđem sajtu |
|---|---|---|
| Admin sajta, urednik vesti, urednik takmičenja, klub admin, klub urednik | dozvoljeno | **odbijeno (403)** |
| Urednik reprezentacija, urednik dokumenata | odbijeno (403) | odbijeno (403) |

Svih 8 uloga se ponaša onako kako je definisano u kodu. Odstupanja od slučajeva korišćenja su u odeljku 5.

## 4. Ekrani po ulogama

Za svaku ulogu: (1) početna sa menijem levo, (2) glavni posao, (3) pokušaj nečeg što ne sme. Kad uloga nema pristup, admin prikazuje „Ništa nije pronađeno".

### UC1: Super administrator
Meni: Članci, Kategorije, Oznake, Galerije, Stranice, Dokumenta, Mediji, Baneri, Meni, Događaji, Sponzori, Klubovi, Takmičenja, Sezone, Faze takmičenja, Reprezentacije, Osobe, Selekcije, Organi saveza, Korisnici, Sajtovi, Redirekti, Izgled admina. Bira „Svi sajtovi" ili jedan sajt.

![Super administrator, početna](uloge/1-super-admin-1-pocetna.png)
![Super administrator, korisnici](uloge/1-super-admin-2-posao.png)

### UC2: Administrator sajta (kss)
Meni: sve kao super administrator, osim Korisnici i Izgled admina. Vidi samo sajt kss.rs.

![Administrator sajta, početna](uloge/2-admin-sajta-1-pocetna.png)
![Administrator sajta, meni sajta](uloge/2-admin-sajta-2-posao.png)
![Administrator sajta, pokušaj: korisnici](uloge/2-admin-sajta-3-zabranjeno.png)

### UC3: Urednik vesti (kss)
Meni: Članci, Kategorije, Oznake, Galerije, Mediji, Događaji, Klubovi (samo čitanje). Na početnoj ima dugme „Nova vest".

![Urednik vesti, početna](uloge/3-urednik-vesti-1-pocetna.png)
![Urednik vesti, nova vest](uloge/3-urednik-vesti-2-posao.png)
![Urednik vesti, pokušaj: novi sponzor](uloge/3-urednik-vesti-3-zabranjeno.png)

### UC4: Urednik reprezentacija (kss)
Meni: Reprezentacije, Osobe (igrači i treneri), Selekcije (sezone), Organi saveza, Klubovi (samo čitanje).

![Urednik reprezentacija, početna](uloge/4-urednik-reprezentacija-1-pocetna.png)
![Urednik reprezentacija, reprezentacije](uloge/4-urednik-reprezentacija-2-posao.png)
![Urednik reprezentacija, pokušaj: nova vest](uloge/4-urednik-reprezentacija-3-zabranjeno.png)

### UC5: Urednik takmičenja (lige)
Meni: Članci, Kategorije, Oznake, Galerije, Dokumenta, Mediji, Događaji, Klubovi, Takmičenja, Sezone, Faze takmičenja. Radi na sajtu lige.kss.rs.

![Urednik takmičenja, početna](uloge/5-urednik-takmicenja-1-pocetna.png)
![Urednik takmičenja, takmičenja](uloge/5-urednik-takmicenja-2-posao.png)
![Urednik takmičenja, pokušaj: meni sajta](uloge/5-urednik-takmicenja-3-zabranjeno.png)

### UC6: Urednik dokumenata (kss)
Meni: Dokumenta, Klubovi (samo čitanje). Kod polja „Fajl (PDF)" postoji samo „Odaberite iz postojećih", nema otpremanja novog fajla (vidi nalaz 1).

![Urednik dokumenata, početna](uloge/6-urednik-dokumenata-1-pocetna.png)
![Urednik dokumenata, novi dokument](uloge/6-urednik-dokumenata-2-posao.png)
![Urednik dokumenata, pokušaj: otpremanje fajla](uloge/6-urednik-dokumenata-3-zabranjeno.png)

### UC7: Klub – administrator (kss)
Meni: Članci, Kategorije, Oznake, Galerije, Stranice, Mediji, Baneri, Meni, Događaji, Sponzori, Klubovi.

![Klub administrator, početna](uloge/7-klub-admin-1-pocetna.png)
![Klub administrator, sponzori](uloge/7-klub-admin-2-posao.png)
![Klub administrator, pokušaj: novi dokument](uloge/7-klub-admin-3-zabranjeno.png)

### UC8: Klub – urednik (kss)
Meni: Članci, Kategorije, Oznake, Galerije, Mediji, Događaji, Klubovi (samo čitanje).

![Klub urednik, početna](uloge/8-klub-urednik-1-pocetna.png)
![Klub urednik, nova vest](uloge/8-klub-urednik-2-posao.png)
![Klub urednik, pokušaj: nova stranica](uloge/8-klub-urednik-3-zabranjeno.png)

## 5. Nalazi (odstupanja od slučajeva korišćenja) i predlozi

| # | Nalaz | Posledica | Predlog |
|---|---|---|---|
| 1 | **Urednik dokumenata i urednik reprezentacija ne mogu da otpreme fajlove** (Mediji pripadaju grupi „sadržaj", u koju oni ne pišu). | Urednik dokumenata ne može da priloži novi PDF; urednik reprezentacija ne može da doda novu fotografiju igrača ili selekcije. Mogu samo da izaberu nešto što je neko drugi već otpremio. | Dozvoliti otpremanje medija (bez brisanja tuđih) svim urednicima na njihovom sajtu. |
| 2 | **Klub uloge nisu vezane za klub.** Klub – administrator na sajtu `kss` menja vesti, stranice, **meni, sponzore** i **podešavanja celog sajta kss.rs**. | Ako se ove uloge dodele nekome sada, ima skoro administratorska prava na sajtu saveza. | Ne dodeljivati klub uloge na sajtovima `kss` i `lige`. Kada se prave sajtovi klubova, svaki klub dobija svoj sajt, pa uloge važe samo tamo. |
| 3 | **Klubovi se vide svima u meniju**, iako većina uloga može samo da ih čita. | Zbunjuje (otvore listu, ali ne mogu ništa da promene). | Sakriti Klubove iz menija svima osim administratora i urednika takmičenja. |
| 4 | **Galerije** su u meniju svih urednika vesti, a kolekcija se ne prikazuje na sajtu (galerija je sada blok u tekstu vesti). | Zbunjuje. | Sakriti (planirano u sređivanju editora vesti, stavka B). |
| 5 | Zabranjena stranica prikazuje „Ništa nije pronađeno" umesto „Nemate dozvolu". | Korisnik ne zna da li je greška ili nema pravo. | Kozmetika; može kasnije. |
| 6 | Kontrolna tabla svima prikazuje iste brojke (npr. „Dokumenta 389" i uredniku vesti). | Nije problem bezbednosti; samo informacija. | Po želji prilagoditi tablu ulozi. |
| 7 | Administrator sajta i urednik takmičenja mogu da kreiraju i menjaju klubove, ali ne i da ih brišu (samo super administrator). | Namerno: brisanje kluba bi uklonilo logotipe iz rezultata. | Ostaviti. |

Nijedan nalaz ne omogućava upis na tuđi sajt: ta zaštita radi za sve uloge.
