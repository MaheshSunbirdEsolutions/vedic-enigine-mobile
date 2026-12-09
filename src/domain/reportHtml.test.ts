import en from "@/__fixtures__/i18n_en.json";
import full from "@/__fixtures__/reports/full.json";
import issues from "@/__fixtures__/reports/issues.json";
import lalkitab from "@/__fixtures__/reports/lal-kitab.json";
import lifeAreas from "@/__fixtures__/reports/life-areas.json";
import lifelong from "@/__fixtures__/reports/lifelong.json";
import nakshatra from "@/__fixtures__/reports/nakshatra.json";
import tirtha from "@/__fixtures__/reports/tirtha.json";
import varshphal from "@/__fixtures__/reports/varshphal.json";
import yearly from "@/__fixtures__/reports/yearly.json";
import bhrigu from "@/__fixtures__/reports/bhrigu.json";
import kp from "@/__fixtures__/reports/kp.json";
import chart from "@/__fixtures__/chart.json";
import dasha from "@/__fixtures__/dasha.json";
import sade from "@/__fixtures__/sade.json";
import simple from "@/__fixtures__/simple.json";
import { computeBabyNamesReport } from "./babyNames";
import { computeHealthIndex, computeIshtDevata } from "./ishtHealth";
import { computeNumerologyReport } from "./numerology";
import {
  computeAscendantReport, computeBrihatKundli, computeCareerHoroscope, computeKeyPointsReport,
  computeLoveHoroscope, computeMoonSignReport, computeNatureHoroscope, computePlanetsConsideration,
} from "./standaloneReports";
import { computeGeneralPredictions, computeVedicCalculators } from "./predictionsCalculators";
import { createTranslator } from "@/i18n/translate";
import type { Chart, Dasha, I18nBundle, Kundli, SadeSati } from "@/types/api";
import { buildReportHtml, type ReportExportKey } from "./reportHtml";

const kundli: Kundli = {
  id: "k1",
  name: "Mahesh",
  datetime_local: "1980-12-27T22:46:00",
  tz: "Asia/Kolkata",
  lat: 31.71,
  lon: 76.93,
  place: "Mandi",
};

const translator = createTranslator("en", en as I18nBundle);

const dailySample = {
  date: "2026-11-27",
  rating: "good",
  rating_label: "Good",
  summary: "2026-11-27: overall a Good day.",
  panchang: {
    vara: "Friday",
    tithi: { paksha: "Shukla", name: "Tritiya" },
    nakshatra: { name: "Mrigashira", ends: "2026-11-27T14:20:00+05:30" },
    rahu_kaal: { start: "2026-11-27T10:30:00+05:30", end: "2026-11-27T12:00:00+05:30" },
  },
  chandrabala: { moon_sign: "Gemini", house_from_moon: 3, label: "Favourable", bindus: 5 },
  tarabala: { name: "Mitra", good: true, meaning: "Friendly" },
  dasha_now: ["Jupiter", "Saturn", "Ketu"],
  guidance: { favour: ["Routine work"], avoid: ["Rahu Kaal"] },
  daily_tip: { planet: "Venus", colour: "cream", practice: "Stay calm", mantra: "Om", daana: "White rice" },
  areas: [{ area: "career", title: "Career", rating: "good", rating_label: "Good", reasons: ["Supportive Moon"] }],
  transits: [{ planet: "Moon", sign: "Gemini", nakshatra: "Mrigashira", house_from_moon: 3, house_from_lagna: 11, bindus: 5, text: "Favourable" }],
  method: "Chandrabala + Tarabala",
  disclaimer: "General tendencies.",
};

describe("buildReportHtml", () => {
  const cases: [ReportExportKey, string, unknown, string][] = [
    ["simple", "Simple summary", simple, simple.sections[0].title],
    ["daily", "Daily horoscope", dailySample, dailySample.summary],
    ["lifepred", "Life-long prediction", lifelong, lifelong.story.chapters[0].title],
    ["yearpred", "Year-wise prediction", yearly, "2026: overall a challenging year."],
    ["issues", "Current issues", issues, "Health &amp; vitality"],
    ["wrong", "Dosha analysis", full, full.afflictions[0].text],
    ["full", "Full kundli", full, "<svg"],
    ["life", "Life areas", lifeAreas, "Career &amp; profession"],
    ["varsh", "Varshphal", varshphal, "<svg"],
    ["lk", "Lal Kitab", lalkitab, "<svg"],
    ["nak", "Nakshatra", nakshatra, nakshatra.janma_nakshatra],
    ["tirtha", "Temples & tantra", tirtha, tirtha.suggested[0].name],
    ["bhrigu", "Bhrigu Samhita", bhrigu, bhrigu.source],
    ["kp", "KP System", kp, "Placidus House Cusps"],
    ["numerology", "Numerology", computeNumerologyReport(kundli, "en"), "ॐ अं अंगारकाय नमः"],
    ["babynames", "Baby Names Suggestion", computeBabyNamesReport(chart as unknown as Chart, kundli, "en"), "Tushar"],
    ["ishtdevata", "Your Isht Devata", computeIshtDevata(chart as unknown as Chart, "en"), "Lakshmi"],
    ["healthindex", "Health Index", computeHealthIndex(chart as unknown as Chart, kundli, sade as unknown as SadeSati, "en"), "/100"],
    [
      "predictions",
      "Predictions",
      computeGeneralPredictions(chart as unknown as Chart, dasha as unknown as Dasha, sade as unknown as SadeSati, "en"),
      "Ruby (Manikya)",
    ],
    ["transits", "Daily Transits", dailySample, "<svg"],
    ["calculators", "Calculators", computeVedicCalculators(chart as unknown as Chart, dasha as unknown as Dasha, kundli, "en"), "Tu"],
    ["ascendant", "Your Ascendant", computeAscendantReport(chart as unknown as Chart, "en"), "Ruby"],
    ["moonsign", "Your Moon Sign", computeMoonSignReport(chart as unknown as Chart, "en"), "Tu"],
    ["love", "Love Horoscope", computeLoveHoroscope(chart as unknown as Chart, "en"), "Virgo"],
    ["career", "Career Horoscope", computeCareerHoroscope(chart as unknown as Chart, dasha as unknown as Dasha, "en"), "Taurus"],
    ["nature", "Nature Horoscope", computeNatureHoroscope(chart as unknown as Chart, "en"), "Fire"],
    ["keypoints", "Key Points", computeKeyPointsReport(chart as unknown as Chart, dasha as unknown as Dasha, sade as unknown as SadeSati, kundli, "en"), "Moon"],
    ["planets", "Planets Consideration", computePlanetsConsideration(chart as unknown as Chart, kundli.datetime_local, "en"), "Sagittarius"],
    ["parihara", "Dosha Cancellations", chart as unknown as Chart, "Sheshnag"],
    ["brihat", "Brihat Kundli", computeBrihatKundli(chart as unknown as Chart, dasha as unknown as Dasha, sade as unknown as SadeSati, kundli, "en"), "Pratyantardasha"],
  ];

  it.each(cases)("builds unique printable HTML for %s", (key, title, data, marker) => {
    const html = buildReportHtml({ key, title, kundli, data, translator, year: 2026 });
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("Mahesh");
    expect(html).toContain(title.replace(/&/g, "&amp;"));
    expect(html).toContain(marker);
  });

  it("produces distinct content for wrong (dosha) and full sub-tabs sharing one endpoint", () => {
    const wrongHtml = buildReportHtml({ key: "wrong", title: "Dosha analysis", kundli, data: full, translator });
    const fullHtml = buildReportHtml({ key: "full", title: "Full kundli", kundli, data: full, translator });
    expect(wrongHtml).not.toEqual(fullHtml);
    expect(wrongHtml).not.toContain("<svg");
    expect(fullHtml).toContain("<svg");
    expect(fullHtml).not.toContain("D6 · Shashthamsha");
    expect(fullHtml).toContain("D16 · Shodashamsha");
    expect(fullHtml).toContain("D60 · Shashtiamsha");
  });

  it("uses localized Bhrigu reading text in HTML export based on language", () => {
    const localizedBhrigu = {
      ...bhrigu,
      readings: [{ ...bhrigu.readings[0], text_en: "English Bhrigu reading" }],
    };
    const enHtml = buildReportHtml({ key: "bhrigu", title: "Bhrigu Samhita", kundli, data: localizedBhrigu, translator });
    expect(enHtml).toContain("English Bhrigu reading");

    const hiTranslator = createTranslator("hi", en as I18nBundle);
    const hiHtml = buildReportHtml({ key: "bhrigu", title: "Bhrigu Samhita", kundli, data: localizedBhrigu, translator: hiTranslator });
    expect(hiHtml).toContain("सूर्य पाँचयें भाव में मित्र गुरु की राशि पर");
    expect(hiHtml).not.toContain("English Bhrigu reading");
  });

  it("generates genuine 250+ page HTML with page-breaks and detailed Brihat Kundli sections", () => {
    const data = computeBrihatKundli(chart as unknown as Chart, dasha as unknown as Dasha, sade as unknown as SadeSati, kundli, "en");
    const html = buildReportHtml({ key: "brihat", title: "Brihat Kundli", kundli, data, translator });
    const pageBreaks = (html.match(/class="page-break"/g) ?? []).length;
    expect(pageBreaks).toBeGreaterThanOrEqual(250);
    expect(html).toContain("Annual Varshphal &amp; Mudda Dasha");
    expect(html).toContain("Bhinnashtakavarga");
    expect(html).toContain("Pratyantardasha");
    expect(html).toContain("Complete 12 Arudha Padas Table");
  });

  it("renders East Indian and South Indian SVGs in printable HTML when chartStyle is set", () => {
    const eastHtml = buildReportHtml({ key: "transits", title: "Daily Transits", kundli, data: dailySample, translator, chartStyle: "east" });
    expect(eastHtml).toContain("M133 0H267V133H133Z");
    expect(eastHtml).toContain("Ari");
    const southHtml = buildReportHtml({ key: "transits", title: "Daily Transits", kundli, data: dailySample, translator, chartStyle: "south" });
    expect(southHtml).toContain('width="100" height="100"');
    expect(southHtml).toContain("Ari");
  });
});
