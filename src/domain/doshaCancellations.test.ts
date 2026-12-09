import chart from "@/__fixtures__/chart.json";
import type { Chart } from "@/types/api";
import {
  evaluateKaalSarpParihara, evaluateMangalDoshaParihara, evaluateMatchParihara,
  scoreVashyaKoota, scoreYoniKoota,
} from "./doshaCancellations";

describe("doshaCancellations", () => {
  const c = chart as unknown as Chart;

  it("evaluates Mangal & Kaal Sarp Parihara cleanly on Mahesh natal chart", () => {
    const mangal = evaluateMangalDoshaParihara(c, "en");
    expect(mangal.status).toBe("none"); // Mars in H6
    expect(mangal.fromLagnaHouse).toBe(6);

    const ks = evaluateKaalSarpParihara(c, "en");
    expect(ks.rawPresent).toBe(true);
    expect(ks.typeName).toContain("Sheshnag");
    // Lagna outside arc + exalted/H12 Rahu -> check Parihara status present
    expect(["cancelled", "reduced", "active"]).toContain(ks.status);
    expect(ks.reasons.length).toBeGreaterThan(0);

    const hiKs = evaluateKaalSarpParihara(c, "hi");
    expect(hiKs.typeName).toContain("शेषनाग");
  });

  it("cancels Mangal Dosha when Mars is exalted/own sign or aspected by Jupiter", () => {
    const manglikChart: Chart = {
      ...c,
      planets: {
        ...c.planets,
        Mars: { ...c.planets.Mars, house: 7, sign: "Capricorn", sign_index: 10 },
      },
      doshas: { ...c.doshas, manglik: { present: true } },
    };
    const res = evaluateMangalDoshaParihara(manglikChart, "en");
    expect(res.status).toBe("cancelled");
    expect(res.reasons.some((r) => r.includes("Capricorn"))).toBe(true);
  });

  it("applies classical Bhakoot & Nadi cancellations and accurate 14-animal Yoni & Vashya scoring", () => {
    // Same lord: Aries (Mars) vs Scorpio (Mars) -> 6-8 cancelled!
    const bhakootSameLord = evaluateMatchParihara("Aries", "Ashwini", 1, "Scorpio", "Anuradha", 1, "en");
    expect(bhakootSameLord.bhakootSpacing).toBe("6-8");
    expect(bhakootSameLord.bhakootStatus).toBe("cancelled");
    // Same Adi Nadi? Ashwini = Adi, Anuradha = Madhya -> distinct Nadi!
    expect(bhakootSameLord.nadiStatus).toBe("none");

    // Nadi Dosha cancellation: Same Moon Sign (Gemini), different Nakshatras (Ardra vs Punarvasu, both Adi Nadi)
    const nadiCancelledSameRashi = evaluateMatchParihara("Gemini", "Ardra", 1, "Gemini", "Punarvasu", 1, "en");
    expect(nadiCancelledSameRashi.nadiDoshaRaw).toBe(true);
    expect(nadiCancelledSameRashi.nadiStatus).toBe("cancelled");

    // Full 14-animal Yoni matrix
    expect(scoreYoniKoota("Ashwini", "Shatabhisha").score).toBe(4); // Horse + Horse
    expect(scoreYoniKoota("Uttara Phalguni", "Chitra").score).toBe(0); // Cow vs Tiger (Maha-Vaira)

    // Full Vashya scoring
    expect(scoreVashyaKoota("Leo", "Leo").score).toBe(2);
    expect(scoreVashyaKoota("Leo", "Gemini").score).toBe(0);
  });
});
