import chart from "@/__fixtures__/chart.json";
import full from "@/__fixtures__/reports/full.json";
import type { Chart } from "@/types/api";
import { computeJaiminiCharts } from "./jaiminiCharts";

describe("computeJaiminiCharts", () => {
  const c = chart as unknown as Chart;

  it("matches all 8 Chara Karakas and all 12 Arudha Padas from engine full.json fixture", () => {
    const res = computeJaiminiCharts(c);

    const engineKarakas = full.jaimini.karakas as Record<string, { planet: string }>;
    for (const row of res.karakas) {
      expect(row.planet).toBe(engineKarakas[row.code].planet);
    }
    expect(res.atmakaraka.planet).toBe("Moon");

    const engineArudhas = full.jaimini.arudhas as Record<string, string>;
    const engineHouses = full.jaimini.arudha_houses as Record<string, number>;
    for (const row of res.arudhas) {
      expect(row.arudhaSign).toBe(engineArudhas[row.pada]);
      expect(row.houseFromLagna).toBe(engineHouses[row.pada]);
    }
    expect(res.alSign).toBe("Aries");
    expect(res.ulSign).toBe("Virgo");
  });

  it("computes Karakamsa (D1 planets from AK D9 sign) and Swamsa (D9 planets from AK D9 sign)", () => {
    const res = computeJaiminiCharts(c);
    // AK is Moon -> Moon in D9 is Scorpio (sign index 7)
    expect(res.karakamsaSign).toBe("Scorpio");
    expect(res.karakamsaSignIndex).toBe(7);
    expect(res.karakamsa.lagna).toBe(7);
    expect(res.swamsa.lagna).toBe(7);

    // D1 Moon in Leo (4); D9 Moon in Scorpio (7)
    expect(res.karakamsa.planets.Moon).toBe(4);
    expect(res.swamsa.planets.Moon).toBe(7);

    // Arudha chart labels plotted by sign (Aries index 0 holds AL & A7; Virgo index 5 holds UL)
    expect(res.arudhaBySign[0]).toEqual(["AL", "A7"]);
    expect(res.arudhaBySign[5]).toEqual(["UL"]);

    // 12th from Swamsa (Scorpio index 7 -> Libra index 6); covers text and D1 occupants on Arudha padas
    expect(res.ishtaSign).toBe("Libra");
    expect(res.ishtaPlanet).toBeTruthy();
    expect(res.karakas[0].coversEn).toContain("soul");
    expect(Array.isArray(res.arudhas[0].planetsInIt)).toBe(true);
  });
});
