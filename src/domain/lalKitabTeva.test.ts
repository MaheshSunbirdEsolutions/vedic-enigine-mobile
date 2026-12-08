import lalkitab from "@/__fixtures__/reports/lal-kitab.json";
import { analyzeLalKitabTeva } from "./lalKitabTeva";

describe("analyzeLalKitabTeva", () => {
  it("classifies awakened, aspected, sleeping houses and sleeping planets on fixture natal houses", () => {
    const res = analyzeLalKitabTeva(lalkitab.varshphal.natal_houses, "en");
    expect(res.awakenedHouses).toEqual([1, 2, 4, 5, 6, 12]);
    expect(res.aspectedHouses).toEqual([7, 9, 10]);
    expect(res.sleepingHouses).toEqual([3, 8, 11]);
    expect(res.sleepingPlanets).toEqual(["Moon", "Venus"]);
    expect(res.pakkaCount).toBe(3);

    const venusRow = res.planetRows.find((r) => r.planet === "Venus");
    expect(venusRow?.isSleepingPlanet).toBe(true);
    const rahuRow = res.planetRows.find((r) => r.planet === "Rahu");
    expect(rahuRow?.isPakkaGhar).toBe(true);
    expect(rahuRow?.isSleepingPlanet).toBe(false); // aspected by H6 (Mars+Ketu)
  });

  it("evaluates special Lal Kitab conjunction flags and Hindi output", () => {
    const res = analyzeLalKitabTeva(
      { Sun: 10, Moon: 4, Mars: 4, Mercury: 6, Jupiter: 5, Venus: 12, Saturn: 7, Rahu: 5, Ketu: 4 },
      "hi",
    );
    const ids = res.flags.map((f) => f.id);
    expect(ids).toEqual(expect.arrayContaining(["guru_chandal", "chandra_ketu", "mars_bad", "andha_teva_watch"]));
    expect(res.exaltedCount).toBe(3); // Mercury in 6, Venus in 12, Saturn in 7
    expect(res.debilitatedCount).toBe(1); // Mars in 4
    expect(res.houseRows[0].awakeningTip).toContain("सूर्योदय");
  });
});
