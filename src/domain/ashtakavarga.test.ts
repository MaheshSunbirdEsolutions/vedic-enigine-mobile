import full from "@/__fixtures__/reports/full.json";
import type { Chart } from "@/types/api";
import { AV_CONTRIBUTORS, BAV_PLANETS, computeAshtakavarga } from "./ashtakavarga";

const c = full.chart as unknown as Chart;

describe("ashtakavarga calculator", () => {
  it("matches the engine's BAV and SAV totals for every planet and sign", () => {
    const res = computeAshtakavarga(c);
    expect(res.sav).toEqual(full.ashtakavarga.sav);
    expect(res.summary).toHaveLength(BAV_PLANETS.length + 1);
    expect(res.summary[BAV_PLANETS.length].contributor).toBe("SAV");
    expect(res.summary[BAV_PLANETS.length].cells).toEqual(full.ashtakavarga.sav);
    expect(res.summary[BAV_PLANETS.length].total).toBe(337);
    for (const p of BAV_PLANETS) {
      expect(res.bav[p]).toEqual(full.ashtakavarga.bav[p]);
    }
  });

  it("builds valid Prasthara binary rows and classical grand totals", () => {
    const expectedTotals: Record<(typeof BAV_PLANETS)[number], number> = {
      Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39,
    };
    const res = computeAshtakavarga(c);
    for (const p of BAV_PLANETS) {
      const rows = res.prasthara[p];
      expect(rows).toHaveLength(AV_CONTRIBUTORS.length + 2); // 8 contributors + Total + SAV
      const contribRows = rows.slice(0, AV_CONTRIBUTORS.length);
      for (const row of contribRows) {
        expect(row.cells).toHaveLength(12);
        expect(row.cells.every((x) => x === 0 || x === 1)).toBe(true);
      }
      const totalRow = rows[AV_CONTRIBUTORS.length];
      expect(totalRow.contributor).toBe("Total");
      expect(totalRow.total).toBe(expectedTotals[p]);
      for (let i = 0; i < 12; i++) {
        expect(contribRows.reduce((s, r) => s + r.cells[i], 0)).toBe(totalRow.cells[i]);
      }
      const savRow = rows[AV_CONTRIBUTORS.length + 1];
      expect(savRow.contributor).toBe("SAV");
      expect(savRow.total).toBe(337);
    }
  });
});
