import chart from "@/__fixtures__/chart.json";
import type { Chart } from "@/types/api";
import { BAV_PLANETS } from "./ashtakavarga";
import { computeShadBhavBala } from "./shadbala";

const c = chart as unknown as Chart;

describe("shadbala & bhavabala calculator", () => {
  it("computes all 6 bala components, totals, required minimum, and ranks 1..7 for the 7 grahas", () => {
    const res = computeShadBhavBala(c);
    expect(res.planets).toHaveLength(7);
    expect(res.planets.map((p) => p.planet)).toEqual([...BAV_PLANETS]);

    const ranks = res.planets.map((p) => p.rank).sort((a, b) => a - b);
    expect(ranks).toEqual([1, 2, 3, 4, 5, 6, 7]);

    for (const row of res.planets) {
      const componentSum = row.sthana + row.dig + row.kala + row.cheshta + row.naisargika + row.drik;
      expect(row.totalVirupas).toBeCloseTo(componentSum, 1);
      expect(row.totalRupas).toBeCloseTo(row.totalVirupas / 60, 1);
      expect(row.strong).toBe(row.totalVirupas >= row.requiredVirupas);
    }
  });

  it("computes Bhavabala (adhipati, dig, drishti) and ranks 1..12 for all 12 houses", () => {
    const res = computeShadBhavBala(c);
    expect(res.houses).toHaveLength(12);
    const ranks = res.houses.map((h) => h.rank).sort((a, b) => a - b);
    expect(ranks).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

    for (const row of res.houses) {
      expect(row.totalVirupas).toBeCloseTo(row.adhipati + row.dig + row.drishti, 1);
      expect(row.totalRupas).toBeCloseTo(row.totalVirupas / 60, 1);
    }
  });
});
