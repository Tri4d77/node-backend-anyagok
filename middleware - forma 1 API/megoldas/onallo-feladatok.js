// ===========================================================================
//  Forma–1 API — a mintamegoldás, kiegészítve az ÖNÁLLÓ FELADATOKKAL
//
//  Az index.js-hez képest három változás, mindegyik „Önálló” megjegyzéssel:
//    1) szamlalo   — új, minden kérésnél lefutó middleware
//    2) adatTisztito — harmadik middleware a POST láncában
//    3) az apiKulcs az egy versenyzőt lekérő végpont elé is bekerült
//
//  Indítás:  node onallo-feladatok.js
// ===========================================================================

import express from "express";

const app = express();
const PORT = 3000;

// ---------------------------------------------------------------------------
//  Az adatok
// ---------------------------------------------------------------------------

const adatok = {
  kovetkezoId: 16,
  versenyzok: [
    { id: 1, nev: "Juan Manuel Fangio", nemzetiseg: "argentin", cimek: 5, elsoCim: 1951 },
    { id: 2, nev: "Alberto Ascari", nemzetiseg: "olasz", cimek: 2, elsoCim: 1952 },
    { id: 3, nev: "Jack Brabham", nemzetiseg: "ausztrál", cimek: 3, elsoCim: 1959 },
    { id: 4, nev: "Jim Clark", nemzetiseg: "brit", cimek: 2, elsoCim: 1963 },
    { id: 5, nev: "Jackie Stewart", nemzetiseg: "brit", cimek: 3, elsoCim: 1969 },
    { id: 6, nev: "Emerson Fittipaldi", nemzetiseg: "brazil", cimek: 2, elsoCim: 1972 },
    { id: 7, nev: "Niki Lauda", nemzetiseg: "osztrák", cimek: 3, elsoCim: 1975 },
    { id: 8, nev: "Nelson Piquet", nemzetiseg: "brazil", cimek: 3, elsoCim: 1981 },
    { id: 9, nev: "Alain Prost", nemzetiseg: "francia", cimek: 4, elsoCim: 1985 },
    { id: 10, nev: "Ayrton Senna", nemzetiseg: "brazil", cimek: 3, elsoCim: 1988 },
    { id: 11, nev: "Nigel Mansell", nemzetiseg: "brit", cimek: 1, elsoCim: 1992 },
    { id: 12, nev: "Michael Schumacher", nemzetiseg: "német", cimek: 7, elsoCim: 1994 },
    { id: 13, nev: "Mika Häkkinen", nemzetiseg: "finn", cimek: 2, elsoCim: 1998 },
    { id: 14, nev: "Kimi Räikkönen", nemzetiseg: "finn", cimek: 1, elsoCim: 2007 },
    { id: 15, nev: "Sebastian Vettel", nemzetiseg: "német", cimek: 4, elsoCim: 2010 },
  ],
};

// ---------------------------------------------------------------------------
//  A middleware-ek
// ---------------------------------------------------------------------------

// Minden kérésnél lefut: kiírja az időt, a metódust és a címet.
function naplozo(req, res, next) {
  const ido = new Date().toLocaleTimeString("hu-HU");
  console.log(`${ido} ${req.method} ${req.originalUrl}`);
  next();
}

// Az :id ellenőrzése; a számmá alakított értéket a kérésre teszi.
function ervenyesId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ hiba: "Az azonosító pozitív egész szám legyen." });
  }
  req.versenyzoId = id;
  next();
}

// Megkeresi a versenyzőt; a talált objektumot a kérésre teszi.
function versenyzoKeresese(req, res, next) {
  const versenyzo = adatok.versenyzok.find((v) => v.id === req.versenyzoId);
  if (!versenyzo) {
    return res.status(404).json({ hiba: "Nincs ilyen azonosítójú versenyző." });
  }
  req.versenyzo = versenyzo;
  next();
}

// Csak az mehet tovább, aki a helyes kulcsot küldi az X-Api-Kulcs fejlécben.
function apiKulcs(req, res, next) {
  if (req.get("X-Api-Kulcs") !== "pitstop") {
    return res.status(401).json({ hiba: "Hiányzó vagy hibás API-kulcs." });
  }
  next();
}

// Önálló 1: minden kérésnél eggyel nő, és kiírja a sorszámot.
let keresekSzama = 0;

function szamlalo(req, res, next) {
  keresekSzama += 1;
  console.log(`${keresekSzama}. kérés`);
  next();
}

// Önálló 2: levágja a szóközöket a szöveges mezők elejéről és végéről.
function adatTisztito(req, res, next) {
  if (typeof req.body.nev === "string") req.body.nev = req.body.nev.trim();
  if (typeof req.body.nemzetiseg === "string") req.body.nemzetiseg = req.body.nemzetiseg.trim();
  next();
}

// Az új versenyző adatainak ellenőrzése.
function ervenyesVersenyzo(req, res, next) {
  const { nev, nemzetiseg, cimek, elsoCim } = req.body;
  if (!nev || !nemzetiseg || !Number.isInteger(cimek) || !Number.isInteger(elsoCim)) {
    return res.status(400).json({ hiba: "A nev, a nemzetiseg, a cimek és az elsoCim kötelező." });
  }
  next();
}

app.use(szamlalo);
app.use(naplozo);
app.use(express.json());

// ---------------------------------------------------------------------------
//  A végpontok
// ---------------------------------------------------------------------------

app.get("/api/versenyzok", (req, res) => {
  res.json(adatok.versenyzok);
});

// Önálló 3: előbb a kulcs, csak utána az azonosító és a keresés.
app.get("/api/versenyzok/:id", apiKulcs, ervenyesId, versenyzoKeresese, (req, res) => {
  res.json(req.versenyzo);
});

// Önálló 2: a tisztítás az ellenőrzés ELŐTT, hogy a csak szóközből álló név ne menjen át.
app.post("/api/versenyzok", apiKulcs, adatTisztito, ervenyesVersenyzo, (req, res) => {
  const { nev, nemzetiseg, cimek, elsoCim } = req.body;
  const uj = { id: adatok.kovetkezoId, nev, nemzetiseg, cimek, elsoCim };

  adatok.kovetkezoId += 1;
  adatok.versenyzok.push(uj);

  res.status(201).json(uj);
});

// ---------------------------------------------------------------------------
//  Indítás — mindig a fájl végén
// ---------------------------------------------------------------------------

app.listen(PORT, (hiba) => {
  if (hiba) throw hiba;
  console.log(`A szerver fut: http://localhost:${PORT}`);
});
