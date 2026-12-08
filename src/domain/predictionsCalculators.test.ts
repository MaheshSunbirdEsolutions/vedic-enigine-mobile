import chart from "@/__fixtures__/chart.json";
import dasha from "@/__fixtures__/dasha.json";
import sade from "@/__fixtures__/sade.json";
import type { Chart, Dasha, Kundli, SadeSati } from "@/types/api";
import {
  computeAvakahada, computeGemstonesForLagna, computeGeneralPredictions, computeRashiCompatibility,
  computeVedicCalculators, lookupDashaAtDate,
} from "./predictionsCalculators";

const K: Kundli = {
  id: "k1",
  name: "Mahesh",
  datetime_local: "1980-12-27T22:46:00",
  tz: "Asia/Kolkata",
  lat: 31.71,
  lon: 76.93,
  place: "Mandi",
};

describe("predictionsCalculators", () => {
  const c = chart as unknown as Chart;
  const d = dasha as unknown as Dasha;
  const s = sade as unknown as SadeSati;

  it("computes General Predictions for Natal Leo chart in English and Hindi", () => {
    const en = computeGeneralPredictions(c, d, s, "en");
    expect(en.lagnaSign).toBe("Leo");
    expect(en.lagnaLord).toBe("Sun");
    expect(en.lagnaLordHouse).toBe(5);
    expect(en.atmakaraka).toBe("Moon");
    expect(en.lifeStone.name).toContain("Ruby");
    expect(en.strengths.length).toBeGreaterThanOrEqual(2);

    const hi = computeGeneralPredictions(c, d, s, "hi");
    expect(hi.lifeStone.name).toBe("माणिक्य");
    expect(hi.lagnaPrediction).toContain("सिंह लग्न");
  });

  it("computes Avakahada Chakra (108-Pada Nama Akshara, Gana, Nadi, Yoni, Paya)", () => {
    const av = computeAvakahada(c, "en");
    expect(av.moonSign).toBe("Leo");
    expect(av.nakshatra).toBe("Purva Phalguni");
    expect(av.pada).toBe(4);
    expect(av.nameAlphabet).toBe("Tu");
    expect(av.gana).toBe("Manushya");
    expect(av.nadi).toBe("Madhya");
    expect(av.yoni).toBe("Rat");
    expect(av.paya).toContain("Gold");
  });

  it("calculates gemstones, dasha lookup at target date, and rashi compatibility", () => {
    const gem = computeGemstonesForLagna("Capricorn", "en");
    expect(gem.lifeStone.stone).toContain("Blue Sapphire");
    expect(gem.beneficStone.planet).toBe("Venus");
    expect(gem.fortuneStone.planet).toBe("Mercury");

    const dl = lookupDashaAtDate(d, "2026-06-15", K.datetime_local);
    expect(dl.valid).toBe(true);
    expect(dl.ageYears).toBe(45);
    expect(dl.lords[0]).toBe("Jupiter");
    expect(dl.lords[1]).toBe("Saturn");

    const compat = computeRashiCompatibility("Leo", "Sagittarius", "en");
    expect(compat.spacing).toBe("5-9");
    expect(compat.tone).toBe("good");

    const fullCalc = computeVedicCalculators(c, d, K, "en", "Leo", "2026-06-15", "Virgo");
    expect(fullCalc.gemstones.lifeStone.planet).toBe("Sun");
    expect(fullCalc.rashiCompat.spacing).toBe("2-12");
  });
});
