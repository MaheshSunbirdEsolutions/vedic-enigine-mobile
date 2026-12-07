import lalkitab from "@/__fixtures__/reports/lal-kitab.json";
import { computeLalKitabMonths, LK_MONTH_PROGRESSION } from "./lalKitabMonths";

describe("lal kitab 12 months chart", () => {
  it("uses a valid 12x12 Latin square across all 12 months and houses", () => {
    expect(LK_MONTH_PROGRESSION).toHaveLength(12);
    for (let m = 0; m < 12; m++) {
      expect(new Set(LK_MONTH_PROGRESSION[m]).size).toBe(12);
      expect(new Set(LK_MONTH_PROGRESSION.map((row) => row[m])).size).toBe(12);
    }
    expect(LK_MONTH_PROGRESSION[4][4]).toBe(1);
    expect(LK_MONTH_PROGRESSION[9][9]).toBe(1);
  });

  it("produces 12 valid monthly house charts from annual_houses", () => {
    const months = computeLalKitabMonths(lalkitab.varshphal.annual_houses);
    expect(months).toHaveLength(12);
    // In month 10, Moon sits in annual house 10 so Moon moves into Khana 1.
    expect(months[9].houses.Moon).toBe(1);
    expect(months[9].focusPlanets).toContain("Moon");
    // In month 5, Sun & Mercury sit in annual house 5 so both enter Khana 1.
    expect(months[4].focusPlanets).toEqual(["Sun", "Mercury"]);
  });

  it("handles missing or invalid annual_houses gracefully", () => {
    expect(computeLalKitabMonths(null)).toEqual([]);
    expect(computeLalKitabMonths({})).toEqual([]);
  });
});
