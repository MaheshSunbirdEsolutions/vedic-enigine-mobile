/**
 * Pure client-side calculators for Char Dasha (Jaimini / K.N. Rao), Yogini Dasha,
 * and Lal Kitab 35-Year Dasha, producing the same `Dasha` tree structure as Vimshottari.
 */
import { SIGNS } from "./chart";
import { isCurrent } from "./dasha";
import type { Chart, Dasha, DashaPeriod } from "@/types/api";

const YEAR_MS = 365.25 * 86_400 * 1000;
const NAK_SPAN = 360 / 27;

const DIRECT_SIGNS = new Set([1, 2, 3, 7, 8, 9]); // Aries, Taurus, Gemini, Libra, Scorpio, Sagittarius

const SIGN_PRIMARY_LORD: Record<number, string> = {
  1: "Mars",
  2: "Venus",
  3: "Mercury",
  4: "Moon",
  5: "Sun",
  6: "Mercury",
  7: "Venus",
  8: "Mars",
  9: "Jupiter",
  10: "Saturn",
  11: "Saturn",
  12: "Jupiter",
};

const EXALTATION_SIGN: Record<string, number> = {
  Sun: 1,
  Moon: 2,
  Mars: 10,
  Mercury: 6,
  Jupiter: 4,
  Venus: 12,
  Saturn: 7,
  Rahu: 2,
  Ketu: 8,
};

const DEBILITATION_SIGN: Record<string, number> = {
  Sun: 7,
  Moon: 8,
  Mars: 4,
  Mercury: 12,
  Jupiter: 10,
  Venus: 6,
  Saturn: 1,
  Rahu: 8,
  Ketu: 2,
};

export const YOGINI_CYCLE = [
  { name: "Mangala", planet: "Moon", years: 1 },
  { name: "Pingala", planet: "Sun", years: 2 },
  { name: "Dhanya", planet: "Jupiter", years: 3 },
  { name: "Bhramari", planet: "Mars", years: 4 },
  { name: "Bhadrika", planet: "Mercury", years: 5 },
  { name: "Ulka", planet: "Saturn", years: 6 },
  { name: "Siddha", planet: "Venus", years: 7 },
  { name: "Sankata", planet: "Rahu", years: 8 },
] as const;

export const LAL_KITAB_CYCLE = [
  { lord: "Saturn", years: 6 },
  { lord: "Rahu", years: 6 },
  { lord: "Ketu", years: 3 },
  { lord: "Jupiter", years: 6 },
  { lord: "Sun", years: 2 },
  { lord: "Moon", years: 1 },
  { lord: "Venus", years: 3 },
  { lord: "Mars", years: 6 },
  { lord: "Mercury", years: 2 },
] as const;

const normDeg = (deg: number) => ((deg % 360) + 360) % 360;
const isoAt = (ms: number) => new Date(ms).toISOString();

function findRunningLords(mds: DashaPeriod[], now: Date): string[] {
  const md = mds.find((m) => isCurrent(m, now));
  if (!md) return [];
  const ad = (md.sub ?? []).find((a) => isCurrent(a, now));
  return ad ? [md.lord, ad.lord] : [md.lord];
}

function buildProportionalSubperiods(
  startMs: number,
  birthMs: number,
  mdYears: number,
  cycleTotal: number,
  items: { lord: string; years: number }[],
): DashaPeriod[] {
  const sub: DashaPeriod[] = [];
  let cursor = startMs;
  for (const item of items) {
    const durMs = ((mdYears * item.years) / cycleTotal) * YEAR_MS;
    const end = cursor + durMs;
    if (end > birthMs) {
      sub.push({
        lord: item.lord,
        start: isoAt(Math.max(cursor, birthMs)),
        end: isoAt(end),
      });
    }
    cursor = end;
  }
  return sub;
}

/**
 * Builds Yogini Dasha (36-year cycle × 3 = 108 years) from Moon's sidereal longitude.
 */
export function buildYoginiDasha(moonLongitude: number, birthIso: string, now: Date = new Date()): Dasha {
  const birthMs = new Date(birthIso).getTime();
  const lon = normDeg(moonLongitude);
  const nakIndex = Math.floor(lon / NAK_SPAN) + 1; // 1..27
  const startIdx = (nakIndex + 2) % 8; // (nak + 3) mod 8 mapped to 0..7
  const elapsedFrac = (lon % NAK_SPAN) / NAK_SPAN;
  const balanceFrac = 1 - elapsedFrac;

  const first = YOGINI_CYCLE[startIdx];
  const balanceYears = first.years * balanceFrac;
  const theoreticalStartMs = birthMs - elapsedFrac * first.years * YEAR_MS;

  const mahadashas: DashaPeriod[] = [];
  let mdCursor = theoreticalStartMs;
  for (let step = 0; step < 24; step++) {
    const idx = (startIdx + step) % 8;
    const cur = YOGINI_CYCLE[idx];
    const mdStart = mdCursor;
    const mdEnd = mdStart + cur.years * YEAR_MS;
    const orderedAds = Array.from({ length: 8 }, (_, k) => {
      const a = YOGINI_CYCLE[(idx + k) % 8];
      return { lord: a.name, years: a.years };
    });
    const sub = buildProportionalSubperiods(mdStart, birthMs, cur.years, 36, orderedAds);
    mahadashas.push({
      lord: cur.name,
      start: isoAt(Math.max(mdStart, birthMs)),
      end: isoAt(mdEnd),
      sub,
    });
    mdCursor = mdEnd;
  }

  return {
    birth_dasha: { lord: first.name, balance_years: balanceYears },
    current: findRunningLords(mahadashas, now),
    mahadashas,
  };
}

export function jaiminiDegreeInSign(planet: string, longitude: number): number {
  const deg = normDeg(longitude) % 30;
  return planet === "Rahu" || planet === "Ketu" ? 30 - deg : deg;
}

function pickStrongerDualLord(chart: Chart, p1: string, p2: string): string {
  const a = chart.planets[p1];
  const b = chart.planets[p2];
  if (!a) return p2;
  if (!b) return p1;

  const countCompanions = (signIdx: number) =>
    Object.values(chart.planets).filter((p) => p.sign_index === signIdx).length - 1;
  const compDiff = countCompanions(a.sign_index) - countCompanions(b.sign_index);
  if (compDiff !== 0) return compDiff > 0 ? p1 : p2;

  const rankDignity = (name: string, signIdx: number) =>
    EXALTATION_SIGN[name] === signIdx ? 2 : DEBILITATION_SIGN[name] === signIdx ? 0 : 1;
  const digDiff = rankDignity(p1, a.sign_index) - rankDignity(p2, b.sign_index);
  if (digDiff !== 0) return digDiff > 0 ? p1 : p2;

  return jaiminiDegreeInSign(p1, a.longitude) >= jaiminiDegreeInSign(p2, b.longitude) ? p1 : p2;
}

export function charSignLord(chart: Chart, signIdx: number): string {
  if (signIdx === 8) return pickStrongerDualLord(chart, "Mars", "Ketu");
  if (signIdx === 11) return pickStrongerDualLord(chart, "Saturn", "Rahu");
  return SIGN_PRIMARY_LORD[signIdx];
}

function charSignDurationYears(chart: Chart, signIdx: number): number {
  const lordName = charSignLord(chart, signIdx);
  const lord = chart.planets[lordName];
  if (!lord) return 1;
  if (lord.sign_index === signIdx) return 12;

  const base = DIRECT_SIGNS.has(signIdx)
    ? (lord.sign_index - signIdx + 12) % 12
    : (signIdx - lord.sign_index + 12) % 12;

  const adj =
    EXALTATION_SIGN[lordName] === lord.sign_index
      ? 1
      : DEBILITATION_SIGN[lordName] === lord.sign_index
        ? -1
        : 0;

  return Math.max(0, Math.min(12, base + adj));
}

/**
 * Builds K.N. Rao Jaimini Char Dasha (2 cycles = 24 signs) from a computed chart.
 * Sequence direction follows the 9th sign from Lagna; Antardashas start from the next sign
 * in that sign's flow and end on the Mahadasha sign itself.
 */
export function buildCharDasha(chart: Chart, birthIso: string, now: Date = new Date()): Dasha {
  const birthMs = new Date(birthIso).getTime();
  const lagnaSign = chart.lagna.sign_index;
  const ninthSign = ((lagnaSign - 1 + 8) % 12) + 1;
  const mdStep = DIRECT_SIGNS.has(ninthSign) ? 1 : -1;

  const mahadashas: DashaPeriod[] = [];
  let cursor = birthMs;
  let firstYears = 0;

  for (let i = 0; i < 24; i++) {
    const signIdx = ((lagnaSign - 1 + i * mdStep + 120) % 12) + 1;
    const years = charSignDurationYears(chart, signIdx);
    if (years <= 0) continue;
    if (mahadashas.length === 0) firstYears = years;

    const mdStart = cursor;
    const mdEnd = mdStart + years * YEAR_MS;
    const adStep = DIRECT_SIGNS.has(signIdx) ? 1 : -1;
    const adDurationMs = (years * YEAR_MS) / 12;
    const sub: DashaPeriod[] = [];
    for (let j = 1; j <= 12; j++) {
      const adSignIdx = ((signIdx - 1 + j * adStep + 120) % 12) + 1;
      const adStart = mdStart + (j - 1) * adDurationMs;
      const adEnd = mdStart + j * adDurationMs;
      sub.push({
        lord: SIGNS[adSignIdx - 1],
        start: isoAt(adStart),
        end: isoAt(adEnd),
      });
    }

    mahadashas.push({
      lord: SIGNS[signIdx - 1],
      start: isoAt(mdStart),
      end: isoAt(mdEnd),
      sub,
    });
    cursor = mdEnd;
  }

  return {
    birth_dasha: { lord: mahadashas[0]?.lord ?? chart.lagna.sign, balance_years: firstYears },
    current: findRunningLords(mahadashas, now),
    mahadashas,
  };
}

/**
 * Builds the classical Lal Kitab 35-Year Dasha cycle (3 cycles = 105 years).
 */
export function buildLalKitabDasha(birthIso: string, now: Date = new Date()): Dasha {
  const birthMs = new Date(birthIso).getTime();
  const mahadashas: DashaPeriod[] = [];
  let cursor = birthMs;

  for (let cycle = 0; cycle < 3; cycle++) {
    for (let i = 0; i < LAL_KITAB_CYCLE.length; i++) {
      const cur = LAL_KITAB_CYCLE[i];
      const mdStart = cursor;
      const mdEnd = mdStart + cur.years * YEAR_MS;
      const orderedAds = Array.from({ length: LAL_KITAB_CYCLE.length }, (_, k) => {
        const a = LAL_KITAB_CYCLE[(i + k) % LAL_KITAB_CYCLE.length];
        return { lord: a.lord, years: a.years };
      });
      const sub = buildProportionalSubperiods(mdStart, birthMs, cur.years, 35, orderedAds);
      mahadashas.push({
        lord: cur.lord,
        start: isoAt(mdStart),
        end: isoAt(mdEnd),
        sub,
      });
      cursor = mdEnd;
    }
  }

  return {
    birth_dasha: { lord: LAL_KITAB_CYCLE[0].lord, balance_years: LAL_KITAB_CYCLE[0].years },
    current: findRunningLords(mahadashas, now),
    mahadashas,
  };
}
