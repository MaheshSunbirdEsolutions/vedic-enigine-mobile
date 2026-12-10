import chart from "@/__fixtures__/chart.json";
import sade from "@/__fixtures__/sade.json";
import type { Chart, Kundli, SadeSati } from "@/types/api";
import { computeHealthIndex, computeIshtDevata } from "./ishtHealth";

const K: Kundli = {
  id: "k1",
  name: "Mahesh",
  datetime_local: "1980-12-27T22:46:00",
  tz: "Asia/Kolkata",
  lat: 31.71,
  lon: 76.93,
  place: "Mandi",
};

describe("ishtHealth", () => {
  const c = chart as unknown as Chart;
  const sd = sade as unknown as SadeSati;

  it("computes Your Isht Devata classically from 12th from Karakamsa in D9", () => {
    const en = computeIshtDevata(c, "en");
    // AK is Moon -> Moon in D9 is Scorpio -> 12th from Scorpio is Libra (empty in D9, lord Venus)
    expect(en.atmakaraka).toBe("Moon");
    expect(en.karakamsaSign).toBe("Scorpio");
    expect(en.twelfthSign).toBe("Libra");
    expect(en.twelfthOccupantsD9).toEqual([]);
    expect(en.primaryPlanet).toBe("Venus");
    expect(en.deity).toContain("Lakshmi");

    // Override explore planet
    const explored = computeIshtDevata(c, "en", "Mars");
    expect(explored.primaryPlanet).toBe("Mars");
    expect(explored.deity).toContain("Hanuman");

    // Bilingual Hindi check
    const hi = computeIshtDevata(c, "hi");
    expect(hi.deity).toContain("महालक्ष्मी");
  });

  it("uses D9 occupant of 12th from Karakamsa when occupied", () => {
    const mod: Chart = {
      ...c,
      vargas: {
        ...c.vargas,
        D9: {
          ...c.vargas.D9,
          planets: { ...c.vargas.D9.planets, Ketu: "Libra" },
        },
      },
    };
    const res = computeIshtDevata(mod, "en");
    expect(res.twelfthOccupantsD9).toEqual(["Ketu"]);
    expect(res.primaryPlanet).toBe("Ketu");
    expect(res.deity).toContain("Ganesha");
  });

  it("computes Health Index scorecard with 5 pillars, Prakriti, watch areas & habits", () => {
    const en = computeHealthIndex(c, K, sd, "en");
    expect(en.score).toBeGreaterThanOrEqual(25);
    expect(en.score).toBeLessThanOrEqual(98);
    expect(en.pillars).toHaveLength(5);
    expect(en.prakriti).toBeTruthy();
    expect(en.watchAreas.length).toBeGreaterThan(0);
    expect(en.dailyHabits.length).toBeGreaterThan(0);

    const hi = computeHealthIndex(c, K, sd, "hi");
    expect(hi.summary).toContain("स्वास्थ्य सूचकांक");
    expect(hi.pillars).toHaveLength(5);
  });
});
