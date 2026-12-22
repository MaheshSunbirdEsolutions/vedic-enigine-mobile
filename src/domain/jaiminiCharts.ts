/**
 * Client-side Jaimini chart calculators from a natal Chart:
 * - 8-Karaka scheme (AK..DK)
 * - Karakamsa Chart (D1 planets plotted with AK's Navamsa sign as Lagna)
 * - Swamsa Chart (D9 planets plotted with AK's Navamsa sign as Lagna)
 * - All 12 Arudha Padas (AL, A2..A11, UL) & dedicated plotted Arudha Chart diagram
 */
import type { Chart } from "@/types/api";
import { charSignLord, jaiminiDegreeInSign } from "./altDashas";
import { PLANET_ORDER, placementsFor, signIndex, SIGNS } from "./chart";

const SIGN_LORD_BY_INDEX = [
  "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
  "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
] as const;

const ISHTA_OCCUPANT_PRIORITY = [
  "Ketu", "Jupiter", "Venus", "Moon", "Sun", "Mercury", "Mars", "Saturn", "Rahu",
];

export const KARAKA_ORDER = [
  {
    code: "AK",
    labelEn: "Atmakaraka",
    labelHi: "आत्मकारक",
    coversEn: "Atmakaraka – the soul, the chart's king",
    coversHi: "आत्मकारक – आत्मा, कुंडली का राजा",
  },
  {
    code: "AmK",
    labelEn: "Amatyakaraka",
    labelHi: "अमात्यकारक",
    coversEn: "Amatyakaraka – career, advisers",
    coversHi: "अमात्यकारक – करियर, सलाहकार",
  },
  {
    code: "BK",
    labelEn: "Bhratrikaraka",
    labelHi: "भ्रातृकारक",
    coversEn: "Bhratrikaraka – siblings, guru",
    coversHi: "भ्रातृकारक – भाई-बहन, गुरु",
  },
  {
    code: "MK",
    labelEn: "Matrikaraka",
    labelHi: "मातृकारक",
    coversEn: "Matrikaraka – mother, education",
    coversHi: "मातृकारक – माता, शिक्षा",
  },
  {
    code: "PiK",
    labelEn: "Pitrikaraka",
    labelHi: "पितृकारक",
    coversEn: "Pitrikaraka – father",
    coversHi: "पितृकारक – पिता",
  },
  {
    code: "PK",
    labelEn: "Putrakaraka",
    labelHi: "पुत्रकारक",
    coversEn: "Putrakaraka – children, creativity",
    coversHi: "पुत्रकारक – संतान, रचनात्मकता",
  },
  {
    code: "GK",
    labelEn: "Gnatikaraka",
    labelHi: "ज्ञाति कारक",
    coversEn: "Gnatikaraka – rivals, obstacles, disease",
    coversHi: "ज्ञाति कारक – प्रतिद्वंद्वी, बाधाएँ, रोग",
  },
  {
    code: "DK",
    labelEn: "Darakaraka",
    labelHi: "दारकारक",
    coversEn: "Darakaraka – spouse",
    coversHi: "दारकारक – जीवनसाथी",
  },
] as const;

const KARAKA_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu"] as const;

export type KarakaRow = {
  code: string;
  labelEn: string;
  labelHi: string;
  coversEn: string;
  coversHi: string;
  planet: string;
  jaiminiDeg: number;
  d1Sign: string;
  d9Sign: string;
};

export type ArudhaPadaRow = {
  pada: string;
  house: number;
  houseSign: string;
  lord: string;
  arudhaSign: string;
  arudhaSignIndex: number; // 0..11
  houseFromLagna: number;  // 1..12
  houseFromAL: number;     // 1..12
  planetsInIt: string[];
};

export type JaiminiChartsResult = {
  karakas: KarakaRow[];
  karakaByPlanet: Record<string, string>;
  atmakaraka: KarakaRow;
  karakamsaSign: string;
  karakamsaSignIndex: number;
  ishtaSign: string;
  ishtaSignIndex: number;
  ishtaPlanet: string;
  /** Karakamsa Chart: AK's D9 sign as Lagna, D1 planets placed by sign index 0..11. */
  karakamsa: { lagna: number; planets: Record<string, number> };
  /** Swamsa Chart: AK's D9 sign as Lagna, D9 planets placed by sign index 0..11. */
  swamsa: { lagna: number; planets: Record<string, number> };
  arudhas: ArudhaPadaRow[];
  alSign: string;
  alSignIndex: number;
  ulSign: string;
  ulSignIndex: number;
  /** Dedicated Arudha Chart labels per sign index 0..11 (e.g. ["AL", "A7"]). */
  arudhaBySign: string[][];
  /** D1 lagna 0..11 for Lagna-referenced Arudha Pada view. */
  d1Lagna: number;
  /** D1 planets mapped 0..11 for "From AL" planet overlay view. */
  d1Planets: Record<string, number>;
};

export function computeJaiminiCharts(chart: Chart): JaiminiChartsResult {
  const scored = KARAKA_PLANETS.filter((p) => Boolean(chart.planets[p])).map((planet) => {
    const pos = chart.planets[planet];
    const jaiminiDeg = jaiminiDegreeInSign(planet, pos.longitude);
    const d9Sign = chart.vargas?.D9?.planets?.[planet] ?? pos.vargas?.D9 ?? pos.sign;
    return { planet, jaiminiDeg, d1Sign: pos.sign, d9Sign };
  });

  scored.sort((a, b) => b.jaiminiDeg - a.jaiminiDeg);

  const karakas: KarakaRow[] = scored.map((item, idx) => {
    const meta = KARAKA_ORDER[idx] ?? KARAKA_ORDER[KARAKA_ORDER.length - 1];
    return {
      code: meta.code,
      labelEn: meta.labelEn,
      labelHi: meta.labelHi,
      coversEn: meta.coversEn,
      coversHi: meta.coversHi,
      ...item,
    };
  });

  const karakaByPlanet: Record<string, string> = {};
  for (const row of karakas) karakaByPlanet[row.planet] = row.code;

  const atmakaraka = karakas[0] ?? {
    code: "AK",
    labelEn: "Atmakaraka",
    labelHi: "आत्मकारक",
    coversEn: KARAKA_ORDER[0].coversEn,
    coversHi: KARAKA_ORDER[0].coversHi,
    planet: "Sun",
    jaiminiDeg: 0,
    d1Sign: chart.lagna.sign,
    d9Sign: chart.lagna.sign,
  };

  const karakamsaSign = atmakaraka.d9Sign;
  const rawKmIdx = signIndex(karakamsaSign);
  const karakamsaSignIndex = rawKmIdx >= 0 ? rawKmIdx : chart.lagna.sign_index - 1;

  const d1 = placementsFor(chart, "D1");
  const d9 = placementsFor(chart, "D9");

  const ishtaSignIndex = (karakamsaSignIndex + 11) % 12;
  const ishtaSign = SIGNS[ishtaSignIndex];
  const ishtaOccupants = Object.entries(d9.planets)
    .filter(([, s]) => s === ishtaSignIndex)
    .map(([p]) => p)
    .sort((a, b) => ISHTA_OCCUPANT_PRIORITY.indexOf(a) - ISHTA_OCCUPANT_PRIORITY.indexOf(b));
  const ishtaPlanet = ishtaOccupants[0] ?? SIGN_LORD_BY_INDEX[ishtaSignIndex];

  // Compute all 12 Arudha Padas (AL, A2..A11, UL)
  const d1Lagna = d1.lagna; // 0..11
  const rawArudhas: Omit<ArudhaPadaRow, "houseFromAL">[] = [];
  for (let h = 1; h <= 12; h++) {
    const houseSign1 = ((d1Lagna + h - 1) % 12) + 1; // 1..12
    const lord = charSignLord(chart, houseSign1);
    const lordSign1 = chart.planets[lord]?.sign_index ?? houseSign1;
    const dist = (lordSign1 - houseSign1 + 12) % 12;
    let arudhaSign1 = ((lordSign1 - 1 + dist) % 12) + 1;

    // Classical exception: if Arudha falls in 1st or 7th from house, take 10th from candidate
    const oppositeSign1 = ((houseSign1 - 1 + 6) % 12) + 1;
    if (arudhaSign1 === houseSign1 || arudhaSign1 === oppositeSign1) {
      arudhaSign1 = ((arudhaSign1 - 1 + 9) % 12) + 1;
    }

    const arudhaSignIndex = arudhaSign1 - 1;
    const houseFromLagna = ((arudhaSignIndex - d1Lagna + 12) % 12) + 1;
    const pada = h === 1 ? "AL" : h === 12 ? "UL" : `A${h}`;
    const planetsInIt = PLANET_ORDER.filter((p) => d1.planets[p] === arudhaSignIndex);

    rawArudhas.push({
      pada,
      house: h,
      houseSign: SIGNS[houseSign1 - 1],
      lord,
      arudhaSign: SIGNS[arudhaSignIndex],
      arudhaSignIndex,
      houseFromLagna,
      planetsInIt,
    });
  }

  const alRow = rawArudhas[0];
  const alSignIndex = alRow.arudhaSignIndex;
  const arudhas: ArudhaPadaRow[] = rawArudhas.map((row) => ({
    ...row,
    houseFromAL: ((row.arudhaSignIndex - alSignIndex + 12) % 12) + 1,
  }));

  const arudhaBySign: string[][] = Array.from({ length: 12 }, () => []);
  for (const row of arudhas) {
    arudhaBySign[row.arudhaSignIndex].push(row.pada);
  }

  const ulRow = arudhas[11];
  return {
    karakas,
    karakaByPlanet,
    atmakaraka,
    karakamsaSign,
    karakamsaSignIndex,
    ishtaSign,
    ishtaSignIndex,
    ishtaPlanet,
    karakamsa: { lagna: karakamsaSignIndex, planets: d1.planets },
    swamsa: { lagna: karakamsaSignIndex, planets: d9.planets },
    arudhas,
    alSign: alRow.arudhaSign,
    alSignIndex,
    ulSign: ulRow.arudhaSign,
    ulSignIndex: ulRow.arudhaSignIndex,
    arudhaBySign,
    d1Lagna,
    d1Planets: d1.planets,
  };
}
