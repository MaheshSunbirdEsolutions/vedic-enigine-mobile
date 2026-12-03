import chart from "@/__fixtures__/chart.json";
import dasha from "@/__fixtures__/dasha.json";
import type { Chart } from "@/types/api";
import { buildCharDasha, buildLalKitabDasha, buildYoginiDasha, LAL_KITAB_CYCLE, YOGINI_CYCLE } from "./altDashas";

const birthIso = dasha.mahadashas[0].start;
const now = new Date("2026-11-24T10:00:00+05:30");

describe("alternative dashas", () => {
  it("computes Yogini Dasha from Moon longitude with 36-year cycle and 8 sub-periods", () => {
    // 145.41° is Purva Phalguni (nak 11): (11 + 3) mod 8 = 6 -> Ulka (index 5)
    const y = buildYoginiDasha(dasha.moon_longitude, birthIso, now);
    expect(y.birth_dasha.lord).toBe("Ulka");
    expect(y.birth_dasha.balance_years).toBeGreaterThan(0);
    expect(y.birth_dasha.balance_years).toBeLessThanOrEqual(6);
    expect(y.mahadashas).toHaveLength(24);
    expect(y.mahadashas[1].lord).toBe(YOGINI_CYCLE[6].name);
    expect(y.mahadashas[1].sub).toHaveLength(8);
    expect(y.current.length).toBe(2);
  });

  it("computes K.N. Rao Char Dasha with 9th-house direction and AD ending on MD sign", () => {
    const c = buildCharDasha(chart as unknown as Chart, birthIso, now);
    expect(c.mahadashas.length).toBeGreaterThanOrEqual(12);
    // Fixture chart has Leo lagna (5); 9th from Leo is Aries (1 -> direct), so MD goes Leo -> Virgo -> Libra...
    expect(c.mahadashas[0].lord).toBe("Leo");
    expect(c.mahadashas[1].lord).toBe("Virgo");
    const firstMd = c.mahadashas[0];
    expect(firstMd.sub).toHaveLength(12);
    // K.N. Rao rule: sign's own Antardasha comes last.
    expect(firstMd.sub![11].lord).toBe(firstMd.lord);
    expect(c.current.length).toBe(2);
  });

  it("computes Lal Kitab 35-year Dasha cycle × 3", () => {
    const lk = buildLalKitabDasha(birthIso, now);
    expect(lk.birth_dasha).toEqual({ lord: "Saturn", balance_years: 6 });
    expect(lk.mahadashas).toHaveLength(LAL_KITAB_CYCLE.length * 3);
    expect(lk.mahadashas.slice(0, 9).map((m) => m.lord)).toEqual(LAL_KITAB_CYCLE.map((x) => x.lord));
    expect(lk.mahadashas[0].sub).toHaveLength(9);
    const totalYears = (new Date(lk.mahadashas[8].end).getTime() - new Date(lk.mahadashas[0].start).getTime()) / (365.25 * 86_400 * 1000);
    expect(totalYears).toBeCloseTo(35, 5);
    expect(lk.current.length).toBe(2);
  });
});
