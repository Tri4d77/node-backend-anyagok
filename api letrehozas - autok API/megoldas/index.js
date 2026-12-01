// ===========================================================================
//  Auto API — a feladatlap mintamegoldása
//
//  Egyetlen fájl, az adatok a memóriában: újraindításkor visszaáll a
//  kezdeti 15 autó.
//
//  Indítás:  npm install, majd npm run dev
// ===========================================================================

import express from "express";

const app = express();
const PORT = 3000;

app.use(express.json());

// ---------------------------------------------------------------------------
//  Az adatok
// ---------------------------------------------------------------------------

const UZEMANYAGOK = ["benzin", "dízel", "hibrid", "elektromos"];

const adatok = {
  kovetkezoId: 16,
  autok: [
    { id: 1, marka: "Suzuki", modell: "Swift", evjarat: 2019,
      uzemanyag: "benzin", ar: 3990000, eladva: false },
    { id: 2, marka: "Suzuki", modell: "Vitara", evjarat: 2021,
      uzemanyag: "hibrid", ar: 7490000, eladva: false },
    { id: 3, marka: "Toyota", modell: "Corolla", evjarat: 2020,
      uzemanyag: "hibrid", ar: 7290000, eladva: true },
    { id: 4, marka: "Toyota", modell: "Yaris", evjarat: 2017,
      uzemanyag: "benzin", ar: 3650000, eladva: false },
    { id: 5, marka: "Opel", modell: "Astra", evjarat: 2016,
      uzemanyag: "dízel", ar: 2990000, eladva: false },
    { id: 6, marka: "Opel", modell: "Corsa-e", evjarat: 2022,
      uzemanyag: "elektromos", ar: 8900000, eladva: false },
    { id: 7, marka: "Volkswagen", modell: "Golf", evjarat: 2018,
      uzemanyag: "dízel", ar: 4850000, eladva: true },
    { id: 8, marka: "Volkswagen", modell: "Polo", evjarat: 2015,
      uzemanyag: "benzin", ar: 2450000, eladva: false },
    { id: 9, marka: "Skoda", modell: "Octavia", evjarat: 2019,
      uzemanyag: "dízel", ar: 5690000, eladva: false },
    { id: 10, marka: "Skoda", modell: "Fabia", evjarat: 2014,
      uzemanyag: "benzin", ar: 1790000, eladva: false },
    { id: 11, marka: "Ford", modell: "Focus", evjarat: 2017,
      uzemanyag: "benzin", ar: 3290000, eladva: true },
    { id: 12, marka: "Renault", modell: "Clio", evjarat: 2020,
      uzemanyag: "benzin", ar: 3890000, eladva: false },
    { id: 13, marka: "Tesla", modell: "Model 3", evjarat: 2021,
      uzemanyag: "elektromos", ar: 13900000, eladva: false },
    { id: 14, marka: "BMW", modell: "320d", evjarat: 2016,
      uzemanyag: "dízel", ar: 6490000, eladva: false },
    { id: 15, marka: "Dacia", modell: "Duster", evjarat: 2023,
      uzemanyag: "benzin", ar: 7190000, eladva: false },
  ],
};

// ---------------------------------------------------------------------------
//  Az adatok ellenőrzése — a POST, a PUT és a PATCH közös szabályai
// ---------------------------------------------------------------------------

const KOTELEZO = ["marka", "modell", "evjarat", "uzemanyag", "ar"];

/** Az első hiba szövege, vagy null, ha minden rendben. */
function adatHiba(torzs, mindKotelezo) {
  const { marka, modell, evjarat, uzemanyag, ar, eladva } = torzs;

  if (mindKotelezo) {
    const hianyzik = KOTELEZO.filter((mezo) => torzs[mezo] === undefined);
    if (hianyzik.length > 0) {
      return `Hiányzó mező: ${hianyzik.join(", ")}.`;
    }
  }

  if (marka !== undefined && (typeof marka !== "string" || marka.trim() === "")) {
    return "A márka nem üres szöveg legyen.";
  }
  if (modell !== undefined && (typeof modell !== "string" || modell.trim() === "")) {
    return "A modell nem üres szöveg legyen.";
  }
  if (evjarat !== undefined && !Number.isInteger(evjarat)) {
    return "Az évjárat egész szám legyen.";
  }
  if (uzemanyag !== undefined && !UZEMANYAGOK.includes(uzemanyag)) {
    return `Az üzemanyag csak ${UZEMANYAGOK.join(", ")} lehet.`;
  }
  if (ar !== undefined && (typeof ar !== "number" || ar < 0)) {
    return "Az ár nem negatív szám legyen.";
  }
  if (eladva !== undefined && typeof eladva !== "boolean") {
    return "Az eladva csak true vagy false lehet.";
  }

  return null;
}

// ---------------------------------------------------------------------------
//  Olvasás
// ---------------------------------------------------------------------------

const RENDEZESEK = ["ar", "-ar", "evjarat", "-evjarat"];

app.get("/api/autok", (req, res) => {
  const { marka, uzemanyag, maxAr, rendezes } = req.query;
  let lista = adatok.autok;

  if (maxAr !== undefined) {
    const hatar = Number(maxAr);
    if (maxAr === "" || Number.isNaN(hatar)) {
      return res.status(400).json({ hiba: "A maxAr szám legyen." });
    }
    lista = lista.filter((a) => a.ar <= hatar);
  }

  if (marka) {
    lista = lista.filter((a) => a.marka.toLowerCase() === marka.toLowerCase());
  }

  if (uzemanyag) {
    lista = lista.filter((a) => a.uzemanyag === uzemanyag);
  }

  // Szorgalmi 3: rendezés. Másolatot rendezünk, hogy a tárolt sorrend ne változzon.
  if (rendezes !== undefined) {
    if (!RENDEZESEK.includes(rendezes)) {
      return res.status(400).json({ hiba: `A rendezes értékei: ${RENDEZESEK.join(", ")}.` });
    }
    const csokkeno = rendezes.startsWith("-");
    const mezo = csokkeno ? rendezes.slice(1) : rendezes;
    lista = [...lista].sort((a, b) => (csokkeno ? b[mezo] - a[mezo] : a[mezo] - b[mezo]));
  }

  res.json(lista);
});

app.get("/api/autok/:id", (req, res) => {
  const id = Number(req.params.id);
  const auto = adatok.autok.find((a) => a.id === id);

  if (!auto) {
    return res.status(404).json({ hiba: "Nincs ilyen azonosítójú autó." });
  }

  res.json(auto);
});

// ---------------------------------------------------------------------------
//  Írás
// ---------------------------------------------------------------------------

app.post("/api/autok", (req, res) => {
  const hiba = adatHiba(req.body, true);
  if (hiba) {
    return res.status(400).json({ hiba });
  }

  const { marka, modell, evjarat, uzemanyag, ar, eladva } = req.body;
  const uj = {
    id: adatok.kovetkezoId,
    marka,
    modell,
    evjarat,
    uzemanyag,
    ar,
    eladva: eladva ?? false,
  };

  adatok.kovetkezoId += 1;
  adatok.autok.push(uj);

  res.status(201).json(uj);
});

app.put("/api/autok/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = adatok.autok.findIndex((a) => a.id === id);

  if (index === -1) {
    return res.status(404).json({ hiba: "Nincs ilyen azonosítójú autó." });
  }

  const hiba = adatHiba(req.body, true);
  if (hiba) {
    return res.status(400).json({ hiba });
  }

  const { marka, modell, evjarat, uzemanyag, ar, eladva } = req.body;
  const csere = { id, marka, modell, evjarat, uzemanyag, ar, eladva: eladva ?? false };

  adatok.autok[index] = csere;
  res.json(csere);
});

app.patch("/api/autok/:id", (req, res) => {
  const id = Number(req.params.id);
  const auto = adatok.autok.find((a) => a.id === id);

  if (!auto) {
    return res.status(404).json({ hiba: "Nincs ilyen azonosítójú autó." });
  }

  const hiba = adatHiba(req.body, false);
  if (hiba) {
    return res.status(400).json({ hiba });
  }

  const { marka, modell, evjarat, uzemanyag, ar, eladva } = req.body;

  if (marka !== undefined) auto.marka = marka;
  if (modell !== undefined) auto.modell = modell;
  if (evjarat !== undefined) auto.evjarat = evjarat;
  if (uzemanyag !== undefined) auto.uzemanyag = uzemanyag;
  if (ar !== undefined) auto.ar = ar;
  if (eladva !== undefined) auto.eladva = eladva;

  res.json(auto);
});

app.delete("/api/autok/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = adatok.autok.findIndex((a) => a.id === id);

  if (index === -1) {
    return res.status(404).json({ hiba: "Nincs ilyen azonosítójú autó." });
  }

  adatok.autok.splice(index, 1);
  res.status(204).end();
});

// ---------------------------------------------------------------------------
//  Szorgalmi feladatok
// ---------------------------------------------------------------------------

// Szorgalmi 1: statisztika
app.get("/api/statisztika", (req, res) => {
  const osszes = adatok.autok.length;
  const eladott = adatok.autok.filter((a) => a.eladva).length;
  const arak = adatok.autok.reduce((osszeg, a) => osszeg + a.ar, 0);

  res.json({
    osszes,
    eladott,
    elerheto: osszes - eladott,
    atlagar: osszes === 0 ? 0 : Math.round(arak / osszes),
  });
});

// Szorgalmi 2: a márkák listája, ábécérendben, ismétlődés nélkül
app.get("/api/markak", (req, res) => {
  const markak = [...new Set(adatok.autok.map((a) => a.marka))].sort();
  res.json(markak);
});

// ---------------------------------------------------------------------------
//  Indítás — mindig a fájl végén
// ---------------------------------------------------------------------------

app.listen(PORT, (hiba) => {
  if (hiba) throw hiba;
  console.log(`A szerver fut: http://localhost:${PORT}`);
});
