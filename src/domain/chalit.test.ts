import chart from "@/__fixtures__/chart.json";
import type { Chart } from "@/types/api";
import { computeChalit } from "./chalit";

const c = chart as unknown as Chart;

describe("chalit calculator", () => {
  it("builds 12 equal-house Bhav Start, Madhya, and End rows and detects house shifts", () => {
    const res = computeChalit(c);
    expect(res.rows).toHaveLength(12);
    expect(res.rows[0].house).toBe(1);
    expect(res.rows[0].midSign).toBe(c.lagna.sign);
    expect(res.rows[0].startSign).toBe("Leo");
    expect(res.rows[0].endSign).toBe("Virgo");

    // In fixture chart, Mars sits in Capricorn 3°53′ (Rashi house 6) -> shifts to Chalit house 5
    expect(res.shifts).toContainEqual({ planet: "Mars", rashiHouse: 6, chalitHouse: 5 });
    expect(res.rows[4].planets).toContain("Mars");
    expect(res.rows[5].planets).not.toContain("Mars");

    // Sun & Mercury remain in house 5
    expect(res.rows[4].planets).toContain("Sun");
    expect(res.rows[4].planets).toContain("Mercury");
  });
});
