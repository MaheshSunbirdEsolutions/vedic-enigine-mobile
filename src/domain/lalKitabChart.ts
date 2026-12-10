/**
 * Lal Kitab Natal Chart (fixed houses 1..12) and Planets-in-Houses table
 * computed from a natal Chart.
 */
import { PLANET_ORDER, SIGNS } from "./chart";
import type { Chart } from "@/types/api";

export const PAKKA_GHAR: Record<string, readonly number[]> = {
  Sun: [1],
  Moon: [4],
  Mars: [3, 8],
  Mercury: [7],
  Jupiter: [2, 5, 9, 12],
  Venus: [7],
  Saturn: [8, 10],
  Rahu: [12],
  Ketu: [6],
};

export type LalKitabPlanetRow = {
  planet: string;
  house: number;
  fixedSign: string;
  vedicSign: string;
  degreeInSign: string;
  pakkaHouses: readonly number[];
  isPakkaGhar: boolean;
  companions: string[];
  dignity: string;
};

export type LalKitabChartResult = {
  /** Planet -> 0-based fixed house slot (house - 1) for KundliChart with lagna=0. */
  chartPlacements: Record<string, number>;
  /** Empty (sleeping) houses 1..12 with no planets. */
  emptyHouses: number[];
  rows: LalKitabPlanetRow[];
};

/** Computes the Lal Kitab fixed-house chart placements, empty houses, and per-planet house rows. */
export function computeLalKitabChart(chart: Chart): LalKitabChartResult {
  const chartPlacements: Record<string, number> = {};
  const byHouse: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) byHouse[h] = [];

  const present = PLANET_ORDER.filter((p) => Boolean(chart.planets[p]));
  for (const planet of present) {
    const pos = chart.planets[planet];
    chartPlacements[planet] = pos.house - 1;
    byHouse[pos.house]?.push(planet);
  }

  const emptyHouses: number[] = [];
  for (let h = 1; h <= 12; h++) {
    if (byHouse[h].length === 0) emptyHouses.push(h);
  }

  const rows: LalKitabPlanetRow[] = present.map((planet) => {
    const pos = chart.planets[planet];
    const pakkaHouses = PAKKA_GHAR[planet] ?? [];
    return {
      planet,
      house: pos.house,
      fixedSign: SIGNS[(pos.house - 1) % 12],
      vedicSign: pos.sign,
      degreeInSign: pos.degree_in_sign,
      pakkaHouses,
      isPakkaGhar: pakkaHouses.includes(pos.house),
      companions: (byHouse[pos.house] ?? []).filter((p) => p !== planet),
      dignity: pos.dignity,
    };
  });

  return { chartPlacements, emptyHouses, rows };
}
