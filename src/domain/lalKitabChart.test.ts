import chart from "@/__fixtures__/chart.json";
import lalkitab from "@/__fixtures__/reports/lal-kitab.json";
import type { Chart } from "@/types/api";
import { computeLalKitabChart } from "./lalKitabChart";

const c = chart as unknown as Chart;

describe("lal kitab chart & planets houses", () => {
  it("matches the engine's Lal Kitab natal houses, empty houses, and Pakka Ghar status", () => {
    const res = computeLalKitabChart(c);
    expect(res.emptyHouses).toEqual(lalkitab.empty_houses);
    expect(res.rows).toHaveLength(9);

    for (const apiPlanet of lalkitab.planets) {
      const row = res.rows.find((r) => r.planet === apiPlanet.planet)!;
      expect(row).toBeDefined();
      expect(row.house).toBe(apiPlanet.house);
      expect(row.isPakkaGhar).toBe(apiPlanet.pakka_ghar);
      expect(res.chartPlacements[apiPlanet.planet]).toBe(apiPlanet.house - 1);
    }
  });
});
