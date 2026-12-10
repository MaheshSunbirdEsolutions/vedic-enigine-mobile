import chart from "@/__fixtures__/chart.json";
import type { Chart } from "@/types/api";
import { computeWesternSystem, parseDms } from "./western";

const c = chart as unknown as Chart;

describe("western system", () => {
  it("parses ayanamsa DMS strings accurately", () => {
    expect(parseDms("23°35′30″")).toBeCloseTo(23 + 35 / 60 + 30 / 3600, 5);
  });

  it("converts sidereal longitudes to tropical signs, balances, and planetary aspects", () => {
    const w = computeWesternSystem(c);
    // Leo 21.20 deg + Lahiri ~23.59 deg -> Virgo (~14.79 deg)
    expect(w.ascendant.sign).toBe("Virgo");
    // Sagittarius ~25 deg + 23.59 deg -> Capricorn
    expect(w.sun.sign).toBe("Capricorn");
    expect(w.planets).toHaveLength(9);

    const elemTotal = Object.values(w.elements).reduce((s, n) => s + n, 0);
    const modTotal = Object.values(w.modalities).reduce((s, n) => s + n, 0);
    expect(elemTotal).toBe(7); // 7 classical planets
    expect(modTotal).toBe(7);

    // Every planetary aspect must respect 5-degree orb and not pair Rahu-Ketu 180
    expect(w.aspects.length).toBeGreaterThan(0);
    for (const a of w.aspects) {
      expect(a.orbDeg).toBeLessThanOrEqual(5);
      expect(new Set([a.planetA, a.planetB])).not.toEqual(new Set(["Rahu", "Ketu"]));
    }
  });
});
