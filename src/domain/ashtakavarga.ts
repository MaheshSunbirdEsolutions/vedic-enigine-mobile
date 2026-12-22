/**
 * Classical Parashari Prastharashtakvarga, Bhinnashtakavarga (BAV), and
 * Sarvashtakavarga (SAV) calculators computed purely from a natal Chart.
 */
import { SIGNS } from "./chart";
import type { Chart } from "@/types/api";

export const BAV_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"] as const;
export type BavPlanet = (typeof BAV_PLANETS)[number];

export const AV_CONTRIBUTORS = [...BAV_PLANETS, "Lagna"] as const;
export type AvContributor = (typeof AV_CONTRIBUTORS)[number];

export type PrastharaRowKey = AvContributor | "Total" | "SAV";

export type PrastharaRow = {
  contributor: PrastharaRowKey;
  /** 12 values ordered Aries..Pisces (0..11). */
  cells: number[];
  total: number;
  isSummary?: boolean;
};

/** Classical BPHS benefic houses (1-based from contributor's sign) for each planet's BAV. */
const BINDU_RULES: Record<BavPlanet, Record<AvContributor, readonly number[]>> = {
  Sun: {
    Sun: [1, 2, 4, 7, 8, 9, 10, 11],
    Moon: [3, 6, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [3, 5, 6, 9, 10, 11, 12],
    Jupiter: [5, 6, 9, 11],
    Venus: [6, 7, 12],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [3, 4, 6, 10, 11, 12],
  },
  Moon: {
    Sun: [3, 6, 7, 8, 10, 11],
    Moon: [1, 3, 6, 7, 10, 11],
    Mars: [2, 3, 5, 6, 9, 10, 11],
    Mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    Jupiter: [1, 4, 7, 8, 10, 11, 12],
    Venus: [3, 4, 5, 7, 9, 10, 11],
    Saturn: [3, 5, 6, 11],
    Lagna: [3, 6, 10, 11],
  },
  Mars: {
    Sun: [3, 5, 6, 10, 11],
    Moon: [3, 6, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [3, 5, 6, 11],
    Jupiter: [6, 10, 11, 12],
    Venus: [6, 8, 11, 12],
    Saturn: [1, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 3, 6, 10, 11],
  },
  Mercury: {
    Sun: [5, 6, 9, 11, 12],
    Moon: [2, 4, 6, 8, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    Jupiter: [6, 8, 11, 12],
    Venus: [1, 2, 3, 4, 5, 8, 9, 11],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  Jupiter: {
    Sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Moon: [2, 5, 7, 9, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    Jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    Venus: [2, 5, 6, 9, 10, 11],
    Saturn: [3, 5, 6, 12],
    Lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  Venus: {
    Sun: [8, 11, 12],
    Moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Mars: [3, 5, 6, 9, 11, 12],
    Mercury: [3, 5, 6, 9, 11],
    Jupiter: [5, 8, 9, 10, 11],
    Venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Saturn: [3, 4, 5, 8, 9, 10, 11],
    Lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  Saturn: {
    Sun: [1, 2, 4, 7, 8, 10, 11],
    Moon: [3, 6, 11],
    Mars: [3, 5, 6, 10, 11, 12],
    Mercury: [6, 8, 9, 10, 11, 12],
    Jupiter: [5, 6, 11, 12],
    Venus: [6, 11, 12],
    Saturn: [3, 5, 6, 11],
    Lagna: [1, 3, 4, 6, 10, 11],
  },
};

export type AshtakavargaResult = {
  signs: readonly string[];
  bav: Record<BavPlanet, number[]>;
  sav: number[];
  /** Combined 7-planet BAV + SAV matrix across all 12 signs. */
  summary: PrastharaRow[];
  prasthara: Record<BavPlanet, PrastharaRow[]>;
};

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** Computes Prasthara grids, Bhinnashtakavarga totals, and Sarvashtakavarga totals for a natal chart. */
export function computeAshtakavarga(chart: Chart): AshtakavargaResult {
  const positions: Record<AvContributor, number> = {
    Lagna: chart.lagna.sign_index - 1,
    Sun: chart.planets.Sun.sign_index - 1,
    Moon: chart.planets.Moon.sign_index - 1,
    Mars: chart.planets.Mars.sign_index - 1,
    Mercury: chart.planets.Mercury.sign_index - 1,
    Jupiter: chart.planets.Jupiter.sign_index - 1,
    Venus: chart.planets.Venus.sign_index - 1,
    Saturn: chart.planets.Saturn.sign_index - 1,
  };

  const contributorRows = {} as Record<BavPlanet, PrastharaRow[]>;
  const bav = {} as Record<BavPlanet, number[]>;
  const sav = Array<number>(12).fill(0);

  for (const planet of BAV_PLANETS) {
    const totals = Array<number>(12).fill(0);
    const rows: PrastharaRow[] = AV_CONTRIBUTORS.map((contributor) => {
      const cells = Array<number>(12).fill(0);
      const origin = positions[contributor];
      for (const h of BINDU_RULES[planet][contributor]) {
        const s = (origin + h - 1) % 12;
        cells[s] = 1;
        totals[s] += 1;
      }
      return { contributor, cells, total: sum(cells) };
    });

    for (let s = 0; s < 12; s++) sav[s] += totals[s];
    bav[planet] = totals;
    contributorRows[planet] = rows;
  }

  const savTotal = sum(sav);
  const savRow: PrastharaRow = { contributor: "SAV", cells: sav, total: savTotal, isSummary: true };
  const summary: PrastharaRow[] = [
    ...BAV_PLANETS.map((planet) => ({
      contributor: planet,
      cells: bav[planet],
      total: sum(bav[planet]),
    })),
    savRow,
  ];
  const prasthara = {} as Record<BavPlanet, PrastharaRow[]>;
  for (const planet of BAV_PLANETS) {
    const totalRow: PrastharaRow = {
      contributor: "Total",
      cells: bav[planet],
      total: sum(bav[planet]),
      isSummary: true,
    };
    prasthara[planet] = [...contributorRows[planet], totalRow, savRow];
  }

  return { signs: SIGNS, bav, sav, summary, prasthara };
}

/** Prefers engine-provided `chart.ashtakavarga` when present, falling back to local calculation. */
export function resolveAshtakavarga(chart: Chart): AshtakavargaResult {
  const computed = computeAshtakavarga(chart);
  const api = chart.ashtakavarga as { sav?: unknown; bav?: Record<string, unknown> } | undefined;
  if (!api) return computed;

  const hasSav = Array.isArray(api.sav) && api.sav.length === 12;
  const sav = hasSav ? (api.sav as number[]).map((n) => Number(n) || 0) : computed.sav;

  const bav = { ...computed.bav };
  if (api.bav && typeof api.bav === "object") {
    for (const planet of BAV_PLANETS) {
      const row = api.bav[planet];
      if (Array.isArray(row) && row.length === 12) {
        bav[planet] = row.map((n) => Number(n) || 0);
      }
    }
  }

  const savTotal = sum(sav);
  const savRow: PrastharaRow = { contributor: "SAV", cells: sav, total: savTotal, isSummary: true };
  const summary: PrastharaRow[] = [
    ...BAV_PLANETS.map((planet) => ({
      contributor: planet,
      cells: bav[planet],
      total: sum(bav[planet]),
    })),
    savRow,
  ];
  return { signs: SIGNS, bav, sav, summary, prasthara: computed.prasthara };
}
