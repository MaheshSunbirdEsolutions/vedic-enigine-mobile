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

const MEAN_SPEED_DEG: Partial<Record<BavPlanet, number>> = {
  Mars: 0.524,
  Mercury: 1.383,
  Jupiter: 0.083,
  Venus: 1.202,
  Saturn: 0.0335,
};

const SAPTAVARGAS = ["D1", "D2", "D3", "D7", "D9", "D12", "D30"] as const;
const VARA_LORDS: readonly BavPlanet[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const CHALDEAN_ORDER: readonly BavPlanet[] = ["Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars"];
const FEMALE_PLANETS = new Set<BavPlanet>(["Moon", "Venus"]);

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;
const round2 = (n: number) => Math.round(n * 100) / 100;

function parashariDrishti(planet: BavPlanet, targetLon: number, planetLon: number): number {
  const d = norm360(targetLon - planetLon);
  if (d < 30 || d >= 300) return 0;
  let base = 0;
  if (d < 60) base = (d - 30) * 0.5;
  else if (d < 90) base = 15 + (d - 60);
  else if (d < 120) base = 45 - (d - 90) * 0.5;
  else if (d < 150) base = 30 + (d - 120);
  else if (d <= 210) base = 60 - 2 * Math.abs(d - 180);

  if (planet === "Mars" && ((d >= 90 && d <= 120) || (d >= 210 && d <= 240))) base = 60;
  else if (planet === "Jupiter" && ((d >= 120 && d <= 150) || (d >= 240 && d <= 270))) base = 60;
  else if (planet === "Saturn" && ((d >= 60 && d <= 90) || (d >= 270 && d <= 300))) base = 60;
  return Math.max(0, Math.min(60, base));
}

const SAPTA_WEIGHT: Record<string, number> = {
  moolatrikona: 45,
  own: 30,
  great_friend: 22.5,
  best_friend: 22.5,
  friend: 15,
  neutral: 7.5,
  enemy: 3.75,
  great_enemy: 1.875,
  bitter_enemy: 1.875,
};

function saptavargajaBala(chart: Chart, planet: BavPlanet): number {
  const pos = chart.planets[planet];
  const d1Sign = pos.sign_index - 1;
  const apiPanch = (chart.friendship as { panchadha?: Record<string, Record<string, string>> } | undefined)?.panchadha;
  let total = 0;

  for (const v of SAPTAVARGAS) {
    const signName = v === "D1" ? pos.sign : pos.vargas?.[v];
    const sIdx = signName ? signIndex(signName) : d1Sign;
    const validIdx = sIdx >= 0 ? sIdx : d1Sign;

    if (v === "D1" && pos.dignity === "moolatrikona") {
      total += 45;
      continue;
    }
    const lord = SIGN_LORDS[validIdx];
    if (lord === planet) {
      total += 30;
      continue;
    }
    const apiRel = apiPanch?.[planet]?.[lord];
    if (apiRel && apiRel in SAPTA_WEIGHT) {
      total += SAPTA_WEIGHT[apiRel];
      continue;
    }
    const nat = naturalRelation(planet, lord);
    const lordSignIdx = (chart.planets[lord]?.sign_index ?? 1) - 1;
    const tmp = temporaryRelation(d1Sign + 1, lordSignIdx + 1, planet === lord);
    const rel = compoundRelation(nat, tmp);
    total += SAPTA_WEIGHT[rel] ?? 7.5;
  }
  return total;
}

function parseBirthClock(birthIso?: string): { hour: number; dow: number } {
  if (!birthIso) return { hour: 12, dow: 0 };
  const m = birthIso.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (m) {
    const yr = Number(m[1]);
    const mo = Number(m[2]);
    const dy = Number(m[3]);
    const hh = Number(m[4]);
    const mm = Number(m[5]);
    const cal = new Date(yr, mo - 1, dy);
    return { hour: hh + mm / 60, dow: Number.isNaN(cal.getTime()) ? 0 : cal.getDay() };
  }
  const d = new Date(birthIso);
  if (Number.isNaN(d.getTime())) return { hour: 12, dow: 0 };
  return { hour: d.getHours() + d.getMinutes() / 60, dow: d.getDay() };
}

type ChalitCuspLike = {
  house?: number;
  madhya_lon?: number;
  start_lon?: number;
  end_lon?: number;
  planets?: string[];
};

function resolveChalitHouse(
  chart: Chart,
  planet: BavPlanet,
  lon: number,
  fallbackHouse: number,
  explicitChalitHouse: number | undefined,
  cusps: ChalitCuspLike[] | undefined,
  cuspLons: number[],
): number {
  if (typeof explicitChalitHouse === "number" && explicitChalitHouse >= 1 && explicitChalitHouse <= 12) {
    return explicitChalitHouse;
  }
  const shifted = (chart.chalit as { shifted?: { planet?: string; chalit_house?: number }[] } | undefined)?.shifted;
  const shiftedMatch = shifted?.find((s) => s.planet === planet && typeof s.chalit_house === "number");
  if (shiftedMatch?.chalit_house) return shiftedMatch.chalit_house;

  if (Array.isArray(cusps) && cusps.length === 12) {
    const byListIdx = cusps.findIndex((c) => Array.isArray(c.planets) && c.planets.includes(planet));
    if (byListIdx >= 0) return Number(cusps[byListIdx].house ?? byListIdx + 1);

    const byRangeIdx = cusps.findIndex((c) => {
      if (typeof c.start_lon !== "number" || typeof c.end_lon !== "number") return false;
      const span = norm360(c.end_lon - c.start_lon);
      return span > 0 && norm360(lon - c.start_lon) < span;
    });
    if (byRangeIdx >= 0) return Number(cusps[byRangeIdx].house ?? byRangeIdx + 1);

    const bySandhiIdx = cuspLons.findIndex((mid, idx) => {
      const prev = cuspLons[(idx + 11) % 12];
      const next = cuspLons[(idx + 1) % 12];
      const start = norm360(prev + norm360(mid - prev) / 2);
      const end = norm360(mid + norm360(next - mid) / 2);
      const span = norm360(end - start);
      return span > 0 && norm360(lon - start) < span;
    });
    if (bySandhiIdx >= 0) return Number(cusps[bySandhiIdx].house ?? bySandhiIdx + 1);
  }
  return fallbackHouse;
}

/** Computes Shadbala for the 7 classical grahas and Bhavabala for all 12 houses (matching web). */
export function computeShadBhavBala(chart: Chart, birthIso?: string): ShadBhavBalaResult {
  const lagnaLon = chart.lagna.longitude;
  const chalitCuspsRaw = (chart.chalit as { cusps?: ChalitCuspLike[] } | undefined)?.cusps;
  const cuspLons =
    Array.isArray(chalitCuspsRaw) && chalitCuspsRaw.length === 12
      ? chalitCuspsRaw.map((c) => Number(c.madhya_lon ?? 0))
      : Array.from({ length: 12 }, (_, a) => norm360(lagnaLon + 30 * a));
  const h4Lon = cuspLons[3];
  const h7Lon = cuspLons[6];
  const h10Lon = cuspLons[9];

  const sunLon = chart.planets.Sun.longitude;
  const moonLon = chart.planets.Moon.longitude;
  const elongation = norm360(moonLon - sunLon);
  const phaseDeg = elongation <= 180 ? elongation : 360 - elongation;
  const isWaxing = elongation <= 180;
  const effectiveBirth = birthIso ?? (chart as Chart & { input?: { datetime_local?: string } }).input?.datetime_local;
  const { hour, dow } = parseBirthClock(effectiveBirth);
  const isDay = hour >= 6 && hour < 18;
  const varaLord = VARA_LORDS[dow] ?? "Sun";
  const horaLord = CHALDEAN_ORDER[(CHALDEAN_ORDER.indexOf(varaLord) + Math.floor((hour - 6 + 24) % 24)) % 7] ?? "Sun";
  const ayanDeg = chart.ayanamsa?.value ?? 24;

  const isBenefic = (p: BavPlanet) => p === "Jupiter" || p === "Venus" || p === "Mercury" || (p === "Moon" && isWaxing);

  const rawPlanets = BAV_PLANETS.map((planet) => {
    const pos = chart.planets[planet];
    const lon = pos.longitude ?? (pos.sign_index - 1) * 30 + 15;
    const degInSign = norm360(lon) % 30;
    const d1Idx = pos.sign_index - 1;
    const d9Idx = Math.max(0, signIndex(pos.vargas?.D9 ?? pos.sign));

    // 1. Sthana Bala
    const uchcha = (180 - angularDistance(lon, DEEP_EXALTATION_DEG[planet])) / 3;
    const sapta = saptavargajaBala(chart, planet);
    const wantEven = FEMALE_PLANETS.has(planet);
    const ojayugma = 15 * ((d1Idx % 2 === 0) !== wantEven ? 1 : 0) + 15 * ((d9Idx % 2 === 0) !== wantEven ? 1 : 0);
    const chHouse = resolveChalitHouse(chart, planet, lon, pos.house, pos.chalit_house, chalitCuspsRaw, cuspLons);
    const kendradi = chHouse === 1 || chHouse === 4 || chHouse === 7 || chHouse === 10
      ? 60
      : chHouse === 2 || chHouse === 5 || chHouse === 8 || chHouse === 11
        ? 30
        : 15;
    const drekPart = Math.floor(degInSign / 10);
    const drekkana =
      (drekPart === 0 && (planet === "Sun" || planet === "Mars" || planet === "Jupiter")) ||
      (drekPart === 1 && (planet === "Mercury" || planet === "Saturn")) ||
      (drekPart === 2 && wantEven)
        ? 15
        : 0;
    const sthana = round2(uchcha + sapta + ojayugma + kendradi + drekkana);

    // 2. Dig Bala (against Chalit nadir cusp)
    const zeroPoint =
      planet === "Sun" || planet === "Mars"
        ? h4Lon
        : planet === "Jupiter" || planet === "Mercury"
          ? h7Lon
          : planet === "Moon" || planet === "Venus"
            ? h10Lon
            : lagnaLon;
    const dig = round2(angularDistance(lon, zeroPoint) / 3);

    // 3. Kala Bala
    const gDay = 1 - Math.abs(hour - 12) / 12;
    const nathonnatha =
      planet === "Mercury"
        ? 60
        : planet === "Sun" || planet === "Jupiter" || planet === "Venus"
          ? 60 * gDay
          : 60 * (1 - gDay);
    const pakshaBase = phaseDeg / 3;
    const paksha = (isBenefic(planet) ? pakshaBase : 60 - pakshaBase) * (planet === "Moon" ? 2 : 1);
    const tribhagaSlot = isDay
      ? Math.min(2, Math.floor((hour - 6) / 4))
      : Math.min(2, Math.floor(((hour - 18 + 24) % 24) / 4));
    const dayRulers: BavPlanet[] = ["Mercury", "Sun", "Saturn"];
    const nightRulers: BavPlanet[] = ["Moon", "Venus", "Mars"];
    const tribhaga =
      planet === "Jupiter" || (isDay ? dayRulers[tribhagaSlot] : nightRulers[tribhagaSlot]) === planet ? 60 : 0;
    const varaBala = planet === varaLord ? 45 : 0;
    const horaBala = planet === horaLord ? 60 : 0;
    const decl = 23.45 * Math.sin(((lon + ayanDeg) * Math.PI) / 180);
    const ayanaBase =
      planet === "Mercury"
        ? 30 + (Math.abs(decl) / 23.45) * 30
        : planet === "Moon" || planet === "Saturn"
          ? 30 - (decl / 23.45) * 30
          : 30 + (decl / 23.45) * 30;
    const ayana = Math.max(0, Math.min(60, ayanaBase)) * (planet === "Sun" ? 2 : 1);
    const kala = round2(nathonnatha + paksha + tribhaga + varaBala + horaBala + ayana);

    // 4. Cheshta Bala
    let cheshta = 30;
    if (planet === "Sun") {
      cheshta = round2(ayana / 2);
    } else if (planet === "Moon") {
      cheshta = round2(paksha / 2);
    } else {
      const spd = pos.speed ?? 0;
      const mean = MEAN_SPEED_DEG[planet] ?? 1;
      cheshta = spd < 0 ? 60 : Math.abs(spd) < 0.25 * mean ? 15 : spd > 1.15 * mean ? 45 : spd >= 0.75 * mean ? 30 : 20;
    }

    // 5. Naisargika Bala
    const naisargika = NAISARGIKA_VIRUPAS[planet];

    // 6. Drik Bala
    let drikSum = 0;
    for (const aspector of BAV_PLANETS) {
      if (aspector === planet) continue;
      const asp = parashariDrishti(aspector, lon, chart.planets[aspector].longitude);
      drikSum += (isBenefic(aspector) ? 0.25 : -0.25) * asp;
    }
    const drik = round2(drikSum);

    const totalVirupas = round2(sthana + dig + kala + cheshta + naisargika + drik);
    const requiredVirupas = REQUIRED_VIRUPAS[planet];
    return {
      planet,
      sthana,
      dig,
      kala,
      cheshta,
      naisargika,
      drik,
      totalVirupas,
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

  const rawHouses: BhavBalaRow[] = cuspLons.map((midLon, idx) => {
    const house = idx + 1;
    const sIdx = Math.floor(norm360(midLon) / 30);
    const sign = SIGNS[sIdx];
    const lord = SIGN_LORDS[sIdx];
    const adhipati = round2(balaByPlanet[lord] ?? 300);
    const peakHouse = sIdx === 2 || sIdx === 5 || sIdx === 6 || sIdx === 10
      ? 1
      : sIdx === 3 || sIdx === 11
        ? 4
        : sIdx === 7
          ? 7
          : 10;
    const dig = round2((6 - Math.abs((((house - peakHouse + 6) % 12 + 12) % 12) - 6)) * 10);
    let drishtiSum = 0;
    for (const aspector of BAV_PLANETS) {
      const asp = parashariDrishti(aspector, midLon, chart.planets[aspector].longitude);
      const weight = aspector === "Jupiter" || aspector === "Mercury" ? 1 : isBenefic(aspector) ? 0.25 : -0.25;
      drishtiSum += weight * asp;
    }
    const drishti = round2(drishtiSum);
    const totalVirupas = round2(adhipati + dig + drishti);
    return {
      house,
      sign,
      lord,
      adhipati,
      dig,
      drishti,
      totalVirupas,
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

type ApiShadRow = {
  planet?: string;
  sthana?: number;
  dig?: number;
  kala?: number;
  cheshta?: number;
  naisargika?: number;
  drik?: number;
  total?: number;
  total_virupas?: number;
  rupas?: number;
  total_rupas?: number;
  required?: number;
  required_virupas?: number;
  required_rupas?: number;
  ratio?: number;
  rank?: number;
  strong?: boolean;
};

type ApiBhavRow = {
  house?: number;
  sign?: string;
  lord?: string;
  bhavadhipati?: number;
  adhipati?: number;
  bhava_dig?: number;
  dig?: number;
  bhava_drik?: number;
  drishti?: number;
  total?: number;
  rupas?: number;
  rank?: number;
};

/**
 * Prefers backend engine Shadbala/Bhavabala (`details.bala` or `chart.bala`)
 * so Rupas match the web engine exactly, falling back to `computeShadBhavBala`.
 */
export function resolveShadBhavBala(
  chart: Chart,
  apiBala?: Record<string, unknown> | null,
  birthIso?: string,
): ShadBhavBalaResult {
  const computed = computeShadBhavBala(chart, birthIso);
  const src = (apiBala && Array.isArray((apiBala as { shadbala?: unknown }).shadbala)
    ? apiBala
    : chart.bala) as { shadbala?: ApiShadRow[]; bhavabala?: ApiBhavRow[] } | undefined;

  if (!src?.shadbala || !Array.isArray(src.shadbala) || src.shadbala.length === 0) {
    return computed;
  }

  const planets: ShadBalaRow[] = src.shadbala.map((r, i) => {
    const planet = (r.planet ?? BAV_PLANETS[i] ?? "Sun") as BavPlanet;
    const reqVirupas = Number(r.required ?? r.required_virupas ?? REQUIRED_VIRUPAS[planet] ?? 300);
    const totalVirupas = round2(Number(r.total ?? r.total_virupas ?? (r.rupas ?? r.total_rupas ?? 0) * 60));
    const totalRupas = round2(Number(r.rupas ?? r.total_rupas ?? totalVirupas / 60));
    const requiredRupas = round2(Number(r.required_rupas ?? reqVirupas / 60));
    return {
      planet,
      sthana: round2(Number(r.sthana ?? 0)),
      dig: round2(Number(r.dig ?? 0)),
      kala: round2(Number(r.kala ?? 0)),
      cheshta: round2(Number(r.cheshta ?? 0)),
      naisargika: round2(Number(r.naisargika ?? NAISARGIKA_VIRUPAS[planet] ?? 0)),
      drik: round2(Number(r.drik ?? 0)),
      totalVirupas,
      totalRupas,
      requiredVirupas: reqVirupas,
      requiredRupas,
      ratio: round2(Number(r.ratio ?? (reqVirupas > 0 ? totalVirupas / reqVirupas : 0))),
      rank: Number(r.rank ?? i + 1),
      strong: typeof r.strong === "boolean" ? r.strong : totalRupas >= requiredRupas,
    };
  });

  const houses: BhavBalaRow[] =
    Array.isArray(src.bhavabala) && src.bhavabala.length === 12
      ? src.bhavabala.map((h, i) => {
          const totalVirupas = round2(Number(h.total ?? (h.rupas ?? 0) * 60));
          return {
            house: Number(h.house ?? i + 1),
            sign: String(h.sign ?? chart.houses[i]?.sign ?? SIGNS[0]),
            lord: String(h.lord ?? chart.houses[i]?.lord ?? "Sun"),
            adhipati: round2(Number(h.bhavadhipati ?? h.adhipati ?? 0)),
            dig: round2(Number(h.bhava_dig ?? h.dig ?? 0)),
            drishti: round2(Number(h.bhava_drik ?? h.drishti ?? 0)),
            totalVirupas,
            totalRupas: round2(Number(h.rupas ?? totalVirupas / 60)),
            rank: Number(h.rank ?? i + 1),
          };
        })
      : computed.houses;

  return { planets, houses };
}
