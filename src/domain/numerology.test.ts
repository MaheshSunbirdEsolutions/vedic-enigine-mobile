import type { Kundli } from "@/types/api";
import { computeNameNumber, computeNumerologyReport, reduceToDigit } from "./numerology";

const MAHESH: Kundli = {
  id: "k1",
  name: "Mahesh",
  datetime_local: "1980-12-27T22:46:00",
  tz: "Asia/Kolkata",
  lat: 31.71,
  lon: 76.93,
  place: "Mandi",
};

describe("numerology", () => {
  it("reduces positive numbers to a single digit 1-9", () => {
    expect(reduceToDigit(27)).toBe(9);
    expect(reduceToDigit(30)).toBe(3);
    expect(reduceToDigit(19)).toBe(1);
    expect(reduceToDigit(29)).toBe(2);
    expect(reduceToDigit(9)).toBe(9);
  });

  it("computes Chaldean and Pythagorean Name Numbers cleanly", () => {
    // M(4)+A(1)+H(5)+E(5)+S(3)+H(5) = 23 -> 5
    const res = computeNameNumber("Mahesh", 9, 3, "en");
    expect(res.chaldeanCompound).toBe(23);
    expect(res.chaldeanSingle).toBe(5);
    expect(res.pythagoreanCompound).toBe(27);
    expect(res.pythagoreanSingle).toBe(9);
    expect(res.planet).toBe("Mercury");
    expect(res.breakdown.map((b) => `${b.char}:${b.chaldean}`)).toEqual([
      "M:4", "A:1", "H:5", "E:5", "S:3", "H:5",
    ]);
  });

  it("produces all 7 AstroSage numerology sections in English and Hindi", () => {
    const enRep = computeNumerologyReport(MAHESH, "en");
    expect(enRep.keyDetails.mulank).toBe(9);
    expect(enRep.keyDetails.bhagyank).toBe(3);
    expect(enRep.keyDetails.namank).toBe(5);
    expect(enRep.keyDetails.rulingPlanet).toBe("Mars");
    expect(enRep.keyDetails.destinyPlanet).toBe("Jupiter");
    expect(enRep.radical.dayCompound).toBe(27);
    expect(enRep.destiny.dateCompound).toBe(30);
    expect(enRep.destiny.mulankSynergyTone).toBe("good");
    expect(enRep.auspiciousPlaceTime.directions).toContain("South");
    expect(enRep.auspiciousPlaceTime.luckyDates).toContain(9);
    expect(enRep.healthCareer.careerFields.length).toBeGreaterThan(0);
    expect(enRep.healthCareer.healthRisks.length).toBeGreaterThan(0);
    expect(enRep.fastsRemedies.fastDay).toBe("Tuesday");
    expect(enRep.fastsRemedies.charities.length).toBeGreaterThan(0);
    expect(enRep.fastsRemedies.remedies.length).toBeGreaterThan(0);

    const hiRep = computeNumerologyReport(MAHESH, "hi", "Mahesh");
    expect(hiRep.keyDetails.rulingPlanet).toBe("मंगल");
    expect(hiRep.keyDetails.destinyPlanet).toBe("बृहस्पति (गुरु)");
    expect(hiRep.fastsRemedies.fastDay).toBe("मंगलवार");
  });
});
