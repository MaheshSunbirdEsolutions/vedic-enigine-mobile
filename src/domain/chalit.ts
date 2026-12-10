/**
 * Equal-house Nirayana Bhava Chalit (Chalit Table & Chalit Chart) calculator.
 * House `h` covers `[Bhav Madhya - 15°, Bhav Madhya + 15°]` centered on `lagna.longitude + (h - 1) * 30`.
 */
import { formatDegMin } from "./bhavMadhyaAspects";
import { PLANET_ORDER, SIGNS } from "./chart";
import type { Chart } from "@/types/api";

export type ChalitBhavRow = {
  house: number;
  startLon: number;
  startSign: string;
  startDeg: string;
  midLon: number;
  midSign: string;
  midDeg: string;
  endLon: number;
  endSign: string;
  endDeg: string;
  planets: string[];
};

export type ChalitPlanetShift = {
  planet: string;
  rashiHouse: number;
  chalitHouse: number;
};

export type ChalitResult = {
  rows: ChalitBhavRow[];
  shifts: ChalitPlanetShift[];
  /** Planet -> 0-based sign slot relative to D1 Lagna for plotting Chalit houses in KundliChart. */
  chartPlacements: Record<string, number>;
};

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

const lonParts = (lon: number) => {
  const n = norm360(lon);
  return {
    lon: n,
    sign: SIGNS[Math.floor(n / 30) % 12],
    deg: formatDegMin(n % 30),
  };
};

/** Computes the 12-house Chalit table, planet-to-Chalit chart slots, and house shifts. */
export function computeChalit(chart: Chart): ChalitResult {
  const lagnaLon = chart.lagna.longitude;
  const lagnaSignIdx = chart.lagna.sign_index - 1;
  const byHouse: string[][] = Array.from({ length: 12 }, () => []);
  const chartPlacements: Record<string, number> = {};
  const shifts: ChalitPlanetShift[] = [];

  for (const planet of PLANET_ORDER) {
    const pos = chart.planets[planet];
    if (!pos) continue;
    const offsetDeg = norm360(pos.longitude - lagnaLon + 15);
    const chalitHouse = Math.floor(offsetDeg / 30) + 1;
    byHouse[chalitHouse - 1].push(planet);
    chartPlacements[planet] = (lagnaSignIdx + chalitHouse - 1) % 12;
    if (chalitHouse !== pos.house) {
      shifts.push({ planet, rashiHouse: pos.house, chalitHouse });
    }
  }

  const rows: ChalitBhavRow[] = Array.from({ length: 12 }, (_, idx) => {
    const house = idx + 1;
    const mid = lonParts(lagnaLon + idx * 30);
    const start = lonParts(mid.lon - 15);
    const end = lonParts(mid.lon + 15);
    return {
      house,
      startLon: start.lon,
      startSign: start.sign,
      startDeg: start.deg,
      midLon: mid.lon,
      midSign: mid.sign,
      midDeg: mid.deg,
      endLon: end.lon,
      endSign: end.sign,
      endDeg: end.deg,
      planets: byHouse[idx],
    };
  });

  return { rows, shifts, chartPlacements };
}
