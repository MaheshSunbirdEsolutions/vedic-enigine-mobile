/**
 * Classical BPHS Shadbala (6-fold planetary strength: Sthana, Dig, Kala, Cheshta,
 * Naisargika, Drik) and Bhavabala (12-house strength: Bhavadhipati, Dig, Drishti),
 * measured in Virupas (Shashtiamshas; 60 Virupas = 1 Rupa).
 */
import { BAV_PLANETS, type BavPlanet } from "./ashtakavarga";
import { angularDistance } from "./bhavMadhyaAspects";
import { SIGNS, signIndex } from "./chart";
import { compoundRelation, naturalRelation, temporaryRelation } from "./friendship";
import type { Chart } from "@/types/api";

export type ShadBalaRow = {
  planet: BavPlanet;
  sthana: number;
  dig: number;
  kala: number;
  cheshta: number;
  naisargika: number;
  drik: number;
  totalVirupas: number;
  totalRupas: number;
  requiredVirupas: number;
  requiredRupas: number;
  ratio: number;
  rank: number;
  strong: boolean;
};

export type BhavBalaRow = {
  house: number;
  sign: string;
  lord: string;
  adhipati: number;
  dig: number;
  drishti: number;
  totalVirupas: number;
  totalRupas: number;
  rank: number;
};

export type ShadBhavBalaResult = {
  planets: ShadBalaRow[];
  houses: BhavBalaRow[];
};

const DEEP_EXALTATION_DEG: Record<BavPlanet, number> = {
  Sun: 10,
  Moon: 33,
  Mars: 298,
  Mercury: 165,
  Jupiter: 95,
  Venus: 357,
  Saturn: 200,
};

const NAISARGIKA_VIRUPAS: Record<BavPlanet, number> = {
  Sun: 60,
  Moon: 51.43,
  Mars: 17.14,
  Mercury: 25.71,
  Jupiter: 34.29,
  Venus: 42.86,
  Saturn: 8.57,
};

const REQUIRED_VIRUPAS: Record<BavPlanet, number> = {
  Sun: 390,
  Moon: 360,
  Mars: 300,
  Mercury: 420,
  Jupiter: 390,
  Venus: 330,
  Saturn: 300,
};

const SIGN_LORDS: readonly BavPlanet[] = [
  "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
  "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
];

const OWN_SIGNS: Record<BavPlanet, readonly number[]> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
};

const MOOLATRIKONA_SIGN: Record<BavPlanet, number> = {
  Sun: 4,
  Moon: 1,
  Mars: 0,
  Mercury: 5,
  Jupiter: 8,
  Venus: 6,
  Saturn: 10,
};

const SAPTAVARGAS = ["D1", "D2", "D3", "D7", "D9", "D12", "D30"] as const;
const VARA_LORDS: readonly BavPlanet[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const CHALDEAN_ORDER: readonly BavPlanet[] = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon"];
const FEMALE_PLANETS = new Set<BavPlanet>(["Moon", "Venus"]);

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;
const round2 = (n: number) => Math.round(n * 100) / 100;

function parashariDrishti(planet: BavPlanet, targetLon: number, planetLon: number): number {
  const d = norm360(targetLon - planetLon);
  if (d < 30 || d >= 300) return 0;
  let base = 0;
  if (d < 60) base = (d - 30) / 2;
  else if (d < 90) base = 15 + (d - 60);
  else if (d < 120) base = 45 - (d - 90) / 2;
  else if (d < 150) base = 30 - (d - 120);
  else if (d < 180) base = (d - 150) * 2;
  else base = (300 - d) / 2;

  let special = 0;
  if (planet === "Saturn" && ((d >= 60 && d < 90) || (d >= 270 && d < 300))) special = 45;
  else if (planet === "Mars" && ((d >= 90 && d < 120) || (d >= 210 && d < 240))) special = 45;
  else if (planet === "Jupiter" && ((d >= 120 && d < 150) || (d >= 240 && d < 270))) special = 30;
  return Math.min(60, base + special);
}

function saptavargajaBala(chart: Chart, planet: BavPlanet): number {
  const pos = chart.planets[planet];
  const d1Sign = pos.sign_index - 1;
  let total = 0;

  for (const v of SAPTAVARGAS) {
    const signName = v === "D1" ? pos.sign : pos.vargas?.[v];
    const sIdx = signName ? signIndex(signName) : d1Sign;
    const validIdx = sIdx >= 0 ? sIdx : d1Sign;

    if (v === "D1" && validIdx === MOOLATRIKONA_SIGN[planet] && pos.dignity === "moolatrikona") {
      total += 45;
      continue;
    }
    if (OWN_SIGNS[planet].includes(validIdx)) {
      total += 30;
      continue;
    }
    const lord = SIGN_LORDS[validIdx];
    const nat = naturalRelation(planet, lord);
    const lordSignIdx = (chart.planets[lord]?.sign_index ?? 1) - 1;
    const tmp = temporaryRelation(d1Sign + 1, lordSignIdx + 1, planet === lord);
    const rel = compoundRelation(nat, tmp);
    if (rel === "best_friend") total += 22.5;
    else if (rel === "friend") total += 15;
    else if (rel === "neutral") total += 7.5;
    else if (rel === "enemy") total += 3.75;
    else total += 1.875;
  }
  return total;
}

function parseBirthClock(birthIso?: string): { hour: number; dow: number } {
  if (!birthIso) return { hour: 12, dow: 0 };
  const d = new Date(birthIso);
  if (Number.isNaN(d.getTime())) return { hour: 12, dow: 0 };
  const hh = Number(birthIso.slice(11, 13));
  const mm = Number(birthIso.slice(14, 16));
  const hour = Number.isFinite(hh) ? hh + (Number.isFinite(mm) ? mm / 60 : 0) : d.getHours();
  return { hour, dow: d.getDay() };
}

function bhavaDigBala(house: number, signIdx: number, midDegInSign: number): number {
  // Nara peaks H1 (0), Jalachara peaks H4 (90), Chatushpada peaks H10 (270), Keeta peaks H7 (180)
  let peakHouse = 1;
  if (signIdx === 2 || signIdx === 5 || signIdx === 6 || signIdx === 10 || (signIdx === 8 && midDegInSign < 15)) {
    peakHouse = 1;
  } else if (signIdx === 3 || signIdx === 11 || (signIdx === 9 && midDegInSign >= 15)) {
    peakHouse = 4;
  } else if (signIdx === 7) {
    peakHouse = 7;
  } else {
    peakHouse = 10;
  }
  const zeroHouse = ((peakHouse - 1 + 6) % 12) + 1;
  const distDeg = angularDistance((house - 1) * 30, (zeroHouse - 1) * 30);
  return distDeg / 3;
}

/** Computes Shadbala for the 7 classical grahas and Bhavabala for all 12 houses. */
export function computeShadBhavBala(chart: Chart, birthIso?: string): ShadBhavBalaResult {
  const lagnaLon = chart.lagna.longitude;
  const sunLon = chart.planets.Sun.longitude;
  const moonLon = chart.planets.Moon.longitude;
  const phaseDeg = angularDistance(moonLon, sunLon); // 0..180
  const isWaxing = norm360(moonLon - sunLon) < 180;
  const effectiveBirth = birthIso ?? (chart as Chart & { input?: { datetime_local?: string } }).input?.datetime_local;
  const { hour, dow } = parseBirthClock(effectiveBirth);
  const isDay = hour >= 6 && hour < 18;
  const varaLord = VARA_LORDS[dow] ?? "Sun";
  const horaIdx = (VARA_LORDS.indexOf(varaLord) * 24 + Math.floor((hour + 18) % 24)) % 7;
  const horaLord = CHALDEAN_ORDER[horaIdx] ?? "Sun";
  const ayanDeg = chart.ayanamsa.value ?? 23.59;

  const isBenefic = (p: BavPlanet) => p === "Jupiter" || p === "Venus" || p === "Mercury" || (p === "Moon" && isWaxing);

  const rawPlanets = BAV_PLANETS.map((planet) => {
    const pos = chart.planets[planet];
    const lon = pos.longitude;
    const degInSign = norm360(lon) % 30;
    const d1Idx = pos.sign_index - 1;
    const d9Idx = Math.max(0, signIndex(pos.vargas?.D9 ?? pos.sign));

    // 1. Sthana Bala
    const debilLon = norm360(DEEP_EXALTATION_DEG[planet] + 180);
    const uchcha = angularDistance(lon, debilLon) / 3;
    const sapta = saptavargajaBala(chart, planet);
    const wantEven = FEMALE_PLANETS.has(planet);
    const ojayugma = ((d1Idx % 2 === 1) === wantEven ? 15 : 0) + ((d9Idx % 2 === 1) === wantEven ? 15 : 0);
    const kendradi = pos.house % 3 === 1 ? 60 : pos.house % 3 === 2 ? 30 : 15;
    const drekPart = Math.floor(degInSign / 10);
    const drekkana =
      (drekPart === 0 && (planet === "Sun" || planet === "Mars" || planet === "Jupiter")) ||
      (drekPart === 1 && (planet === "Mercury" || planet === "Saturn")) ||
      (drekPart === 2 && wantEven)
        ? 15
        : 0;
    const sthana = uchcha + sapta + ojayugma + kendradi + drekkana;

    // 2. Dig Bala
    const nadirOffset =
      planet === "Sun" || planet === "Mars"
        ? 90
        : planet === "Jupiter" || planet === "Mercury"
          ? 180
          : planet === "Moon" || planet === "Venus"
            ? 270
            : 0;
    const dig = angularDistance(lon, norm360(lagnaLon + nadirOffset)) / 3;

    // 3. Kala Bala
    const distNoonHours = Math.abs(hour - 12); // 0 at noon, 12 at midnight
    const nathonnatha =
      planet === "Mercury"
        ? 60
        : planet === "Sun" || planet === "Jupiter" || planet === "Venus"
          ? ((12 - distNoonHours) / 12) * 60
          : (distNoonHours / 12) * 60;
    const paksha = isBenefic(planet) ? phaseDeg / 3 : (180 - phaseDeg) / 3;
    const tribhagaSlot = Math.floor(((isDay ? hour - 6 : (hour + 18) % 24) / 12) * 3);
    const dayRulers: BavPlanet[] = ["Mercury", "Sun", "Saturn"];
    const nightRulers: BavPlanet[] = ["Moon", "Venus", "Mars"];
    const tribhaga =
      planet === "Jupiter" || (isDay ? dayRulers[tribhagaSlot] : nightRulers[tribhagaSlot]) === planet ? 60 : 0;
    const varaBala = planet === varaLord ? 45 : 0;
    const horaBala = planet === horaLord ? 60 : 0;
    const tropSin = Math.sin(((lon + ayanDeg) * Math.PI) / 180);
    const ayana = planet === "Sun" ? 30 * (1 + tropSin) : 30 * (1 + (wantEven || planet === "Saturn" ? -tropSin : tropSin) * 0.8);
    const kala = nathonnatha + paksha + tribhaga + varaBala + horaBala + Math.max(0, ayana);

    // 4. Cheshta Bala
    const cheshta =
      planet === "Sun"
        ? Math.max(0, ayana)
        : planet === "Moon"
          ? paksha
          : pos.retrograde
            ? 60
            : Math.max(15, angularDistance(lon, sunLon) / 3);

    // 5. Naisargika Bala
    const naisargika = NAISARGIKA_VIRUPAS[planet];

    // 6. Drik Bala
    let drikSum = 0;
    for (const aspector of BAV_PLANETS) {
      if (aspector === planet) continue;
      const asp = parashariDrishti(aspector, lon, chart.planets[aspector].longitude);
      drikSum += (isBenefic(aspector) ? 0.25 : -0.25) * asp;
    }

    const totalVirupas = sthana + dig + kala + cheshta + naisargika + drikSum;
    const requiredVirupas = REQUIRED_VIRUPAS[planet];
    return {
      planet,
      sthana: round2(sthana),
      dig: round2(dig),
      kala: round2(kala),
      cheshta: round2(cheshta),
      naisargika: round2(naisargika),
      drik: round2(drikSum),
      totalVirupas: round2(totalVirupas),
      totalRupas: round2(totalVirupas / 60),
      requiredVirupas,
      requiredRupas: round2(requiredVirupas / 60),
      ratio: round2(totalVirupas / requiredVirupas),
      rank: 0,
      strong: totalVirupas >= requiredVirupas,
    };
  });

  // Assign planet strength ranks 1 (strongest) .. 7 (weakest)
  const pOrder = [...rawPlanets].sort((a, b) => b.totalVirupas - a.totalVirupas);
  pOrder.forEach((p, i) => {
    p.rank = i + 1;
  });
  const balaByPlanet = Object.fromEntries(rawPlanets.map((p) => [p.planet, p.totalVirupas])) as Record<BavPlanet, number>;

  const rawHouses: BhavBalaRow[] = Array.from({ length: 12 }, (_, idx) => {
    const house = idx + 1;
    const midLon = norm360(lagnaLon + idx * 30);
    const sIdx = Math.floor(midLon / 30) % 12;
    const hMeta = chart.houses[idx];
    const sign = hMeta?.sign ?? SIGNS[sIdx];
    const lord = (hMeta?.lord ?? SIGN_LORDS[sIdx]) as BavPlanet;
    const adhipati = balaByPlanet[lord] ?? 300;
    const dig = bhavaDigBala(house, sIdx, midLon % 30);
    let drishti = 0;
    for (const aspector of BAV_PLANETS) {
      const asp = parashariDrishti(aspector, midLon, chart.planets[aspector].longitude);
      const weight = aspector === "Jupiter" || aspector === "Mercury" ? 1 : isBenefic(aspector) ? 0.25 : -0.25;
      drishti += weight * asp;
    }
    const totalVirupas = adhipati + dig + drishti;
    return {
      house,
      sign,
      lord,
      adhipati: round2(adhipati),
      dig: round2(dig),
      drishti: round2(drishti),
      totalVirupas: round2(totalVirupas),
      totalRupas: round2(totalVirupas / 60),
      rank: 0,
    };
  });

  const hOrder = [...rawHouses].sort((a, b) => b.totalVirupas - a.totalVirupas);
  hOrder.forEach((h, i) => {
    h.rank = i + 1;
  });

  return { planets: rawPlanets, houses: rawHouses };
}
