import chart from "@/__fixtures__/chart.json";
import type { Chart, Kundli } from "@/types/api";
import { computeBabyNamesReport, evaluateCustomBabyName, NAKSHATRA_BABY_NAMES } from "./babyNames";

const K: Kundli = {
  id: "k1",
  name: "Mahesh",
  datetime_local: "1980-12-27T22:46:00",
  tz: "Asia/Kolkata",
  lat: 31.71,
  lon: 76.93,
  place: "Mandi",
};

describe("babyNames", () => {
  const c = chart as unknown as Chart;

  it("covers all 27 Nakshatras with 4 Pada syllables each", () => {
    expect(NAKSHATRA_BABY_NAMES).toHaveLength(27);
    for (const seed of NAKSHATRA_BABY_NAMES) {
      expect(seed.padas).toHaveLength(4);
      expect(seed.names.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("computes Birth Nakshatra, Pada syllable, and numerology harmony for Mahesh", () => {
    const en = computeBabyNamesReport(c, K, "en");
    expect(en.nakshatra).toBe("Purva Phalguni");
    expect(en.pada).toBe(4);
    expect(en.primarySyllable).toBe("Tu");
    expect(en.allPadaSyllables).toEqual(["Mo", "Ta", "Ti", "Tu"]);
    expect(en.mulank).toBe(9);
    expect(en.bhagyank).toBe(3);

    const exact = en.suggestions.filter((s) => s.matchesBirthPada);
    expect(exact.map((s) => s.nameEn)).toEqual(expect.arrayContaining(["Tushar", "Tulsi"]));

    const hi = computeBabyNamesReport(c, K, "hi");
    expect(hi.suggestions[0].nameHi).toBeTruthy();
    expect(hi.suggestions[0].meaningHi).toBeTruthy();
  });

  it("evaluates custom candidate baby names against Birth Pada and Chaldean numerology", () => {
    const match = evaluateCustomBabyName("Tushar", "Tu", ["Mo", "Ta", "Ti", "Tu"], 9, 3, "en");
    expect(match.matchesBirthPada).toBe(true);
    expect(match.matchesAnyNakPada).toBe(true);

    const miss = evaluateCustomBabyName("Aarav", "Tu", ["Mo", "Ta", "Ti", "Tu"], 9, 3, "en");
    expect(miss.matchesBirthPada).toBe(false);
    expect(miss.matchesAnyNakPada).toBe(false);
  });
});
