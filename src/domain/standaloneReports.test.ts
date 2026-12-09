import chart from "@/__fixtures__/chart.json";
import dasha from "@/__fixtures__/dasha.json";
import sade from "@/__fixtures__/sade.json";
import type { Chart, Dasha, Kundli, SadeSati } from "@/types/api";
import {
  computeAscendantReport, computeBrihatKundli, computeCareerHoroscope, computeKeyPointsReport,
  computeLoveHoroscope, computeMoonSignReport, computeNatureHoroscope, computePlanetsConsideration,
} from "./standaloneReports";

const K: Kundli = {
  id: "k1",
  name: "Mahesh",
  datetime_local: "1980-12-27T22:46:00",
  tz: "Asia/Kolkata",
  lat: 31.71,
  lon: 76.93,
  place: "Mandi",
};

describe("standaloneReports", () => {
  const c = chart as unknown as Chart;
  const d = dasha as unknown as Dasha;
  const s = sade as unknown as SadeSati;

  it("computes Ascendant, Moon Sign, Love, Career, Nature, Key Points & Planets Consideration", () => {
    const asc = computeAscendantReport(c, "en");
    expect(asc.lagnaSign).toBe("Leo");
    expect(asc.lord).toBe("Sun");
    expect(asc.lordHouse).toBe(5);

    const moon = computeMoonSignReport(c, "en");
    expect(moon.moonSign).toBe("Leo");
    expect(moon.nameAlphabet).toBe("Tu");

    const moonOverride = computeMoonSignReport(c, "hi", "Taurus");
    expect(moonOverride.moonSign).toBe("Taurus");
    expect(moonOverride.isOverride).toBe(true);
    expect(moonOverride.lord).toBe("Venus");

    const love = computeLoveHoroscope(c, "en");
    expect(love.upapadaSign).toBe("Virgo");
    expect(love.darakaraka).toBe("Mars");
    expect(love.tips.length).toBeGreaterThanOrEqual(2);

    const career = computeCareerHoroscope(c, d, "en");
    expect(career.tenthSign).toBe("Taurus");
    expect(career.tenthLord).toBe("Venus");
    expect(career.amatyakaraka).toBe("Venus");

    const nature = computeNatureHoroscope(c, "en");
    expect(nature.dominantElement).toBeTruthy();
    expect(nature.coreTraits).toHaveLength(2);

    const kp = computeKeyPointsReport(c, d, s, K, "en");
    expect(kp.name).toBe("Mahesh");
    expect(kp.atmakaraka).toBe("Moon");

    const planets = computePlanetsConsideration(c, K.datetime_local, "en");
    expect(planets).toHaveLength(9);
    expect(planets[0].planet).toBe("Sun");
    expect(planets[0].consideration).toContain("House 5");
  });

  it("computes Brihat Kundli compendium with 250+ real pages, 9 chapters, MD-AD-PD & 90-yr Varshphal", () => {
    const brihat = computeBrihatKundli(c, d, s, K, "en");
    expect(brihat.estimatedPages).toBeGreaterThanOrEqual(250);
    expect(brihat.chapters).toHaveLength(9);
    expect(brihat.planets).toHaveLength(9);
    expect(brihat.details.bhavaPhalas).toHaveLength(12);
    expect(brihat.details.vimshottariDetails).toHaveLength(9);
    expect(brihat.details.vimshottariDetails[0].ads).toHaveLength(9);
    expect(brihat.details.vimshottariDetails[0].ads[0].pds).toHaveLength(9);
    expect(brihat.details.annualVarshphals).toHaveLength(95);
    expect(brihat.details.annualVarshphals[0].muddaDashas).toHaveLength(9);

    const noDashaFallback = computeBrihatKundli(c, undefined, s, K, "en");
    expect(noDashaFallback.details.vimshottariDetails).toHaveLength(9);
    expect(noDashaFallback.details.vimshottariDetails[0].ads[0].pds).toHaveLength(9);

    const hi = computeBrihatKundli(c, d, s, K, "hi");
    expect(hi.chapters[0].title).toContain("अध्याय 1");
    expect(hi.details.bhavaPhalas[0].title).toContain("भाव 1");
  });
});
