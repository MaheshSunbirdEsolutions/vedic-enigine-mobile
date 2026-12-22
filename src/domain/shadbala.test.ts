import chart from "@/__fixtures__/chart.json";
import type { Chart } from "@/types/api";
import { BAV_PLANETS } from "./ashtakavarga";
import { computeShadBhavBala, resolveShadBhavBala } from "./shadbala";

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

  it("prefers backend engine bala payload over local fallback when available", () => {
    const res = resolveShadBhavBala(c, {
      shadbala: [
        { planet: "Sun", sthana: 160, dig: 30, kala: 100, cheshta: 40, naisargika: 60, drik: 33, total: 423, rupas: 7.05, required: 390, required_rupas: 6.5, ratio: 1.08, rank: 2, strong: true },
        { planet: "Moon", sthana: 170, dig: 40, kala: 120, cheshta: 50, naisargika: 51.43, drik: 9, total: 440.4, rupas: 7.34, required: 360, required_rupas: 6, ratio: 1.22, rank: 1, strong: true },
      ],
    });
    expect(res.planets[0].totalRupas).toBe(7.05);
    expect(res.planets[0].requiredRupas).toBe(6.5);
    expect(res.planets[0].strong).toBe(true);
    expect(res.planets[1].totalRupas).toBe(7.34);
  });

  it("matches web ey() across retrograde, speed, chalit cusps, chalit_house, moolatrikona, and clock edge cases", () => {
    const cusps = Array.from({ length: 12 }, (_, idx) => ({ house: idx + 1, madhya_lon: (15.65 + idx * 30.8) % 360 }));
    const rich = {
      ...c,
      chalit: { cusps },
      planets: {
        ...c.planets,
        Sun: { ...c.planets.Sun, longitude: 84.28, sign: "Gemini", sign_index: 3, house: 3, chalit_house: 4, dignity: "moolatrikona", speed: 0.95 },
        Mars: { ...c.planets.Mars, longitude: 150.5, sign: "Virgo", sign_index: 6, house: 6, chalit_house: 5, speed: 0.6 },
        Jupiter: { ...c.planets.Jupiter, longitude: 222.5, sign: "Scorpio", sign_index: 8, house: 8, retrograde: true, speed: -0.08 },
        Saturn: { ...c.planets.Saturn, longitude: 330.5, sign: "Pisces", sign_index: 12, house: 12, retrograde: true, speed: -0.02 },
      },
    } as unknown as Chart;

    const r = computeShadBhavBala(rich, "1995-07-10T21:22:00");
    expect(r.planets).toHaveLength(7);
    expect(r.houses).toHaveLength(12);
    // Jupiter and Saturn retrograde must get 60 Cheshta Bala
    expect(r.planets.find((p) => p.planet === "Jupiter")?.cheshta).toBe(60);
    expect(r.planets.find((p) => p.planet === "Saturn")?.cheshta).toBe(60);

    // Derives Kendradi Chalit house from chalit.cusps even when pos.chalit_house is omitted
    const cuspsWithSunInH4 = cusps.map((cp, idx) => ({ ...cp, planets: idx === 3 ? ["Sun"] : [] }));
    const withoutExplicitChalit = computeShadBhavBala({
      ...rich,
      chalit: { cusps: cuspsWithSunInH4 },
      planets: { ...rich.planets, Sun: { ...rich.planets.Sun, chalit_house: undefined } },
    } as unknown as Chart, "1995-07-10T21:22:00");
    expect(withoutExplicitChalit.planets[0].sthana).toBe(r.planets[0].sthana);
  });
});
