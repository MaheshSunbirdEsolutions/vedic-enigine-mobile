import chart from "@/__fixtures__/chart.json";
import type { Chart } from "@/types/api";
import { angularDistance, computeBhavMadhyaAspects } from "./bhavMadhyaAspects";

const c = chart as unknown as Chart;

describe("bhav madhya aspects", () => {
  it("computes shortest angular separation across 0/360 boundary", () => {
    expect(angularDistance(358, 2)).toBeCloseTo(4);
    expect(angularDistance(10, 190)).toBeCloseTo(180);
  });

  it("produces 12 Equal-House Bhav Madhyas with orb aspects and Vedic drishti", () => {
    const rows = computeBhavMadhyaAspects(c);
    expect(rows).toHaveLength(12);
    expect(rows[0].house).toBe(1);
    expect(rows[0].sign).toBe(c.lagna.sign);
    expect(rows[6].sign).toBe("Aquarius"); // 7th from Leo

    // Moon is in Leo (~141+ vs Moon lon) -> verify Vedic drishti on 7th house from Moon's house
    const moonHouse = c.planets.Moon.house;
    const oppHouse = ((moonHouse - 1 + 6) % 12) + 1;
    expect(rows[oppHouse - 1].vedicDrishti.some((d) => d.planet === "Moon" && d.aspectHouse === 7)).toBe(true);

    // Jupiter casts 5th, 7th, 9th aspects
    const jupHouse = c.planets.Jupiter.house;
    for (const aspectHouse of [5, 7, 9]) {
      const target = ((jupHouse - 1 + aspectHouse - 1) % 12) + 1;
      expect(rows[target - 1].vedicDrishti.some((d) => d.planet === "Jupiter" && d.aspectHouse === aspectHouse)).toBe(true);
    }

    // All orb hits must stay within 5 degrees
    for (const r of rows) {
      for (const a of r.orbAspects) expect(a.orbDeg).toBeLessThanOrEqual(5);
    }
  });
});
