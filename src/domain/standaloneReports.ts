/**
 * Dedicated standalone Vedic reports & calculators computed cleanly from natal Chart,
 * Dasha, Sade Sati, and Kundli data — matching AstroSage standalone modules:
 * - Your Ascendant
 * - Your Moon Sign / Rasi Calculator
 * - Love Horoscope
 * - Career Horoscope
 * - Nature Horoscope
 * - Key Points
 * - Planets Consideration
 * - Brihat Kundli (comprehensive multi-chapter master compendium)
 */
import type { Chart, Dasha, Kundli, Lang, SadeSati } from "@/types/api";
import { computeAshtakavarga } from "./ashtakavarga";
import { buildBrihatDetails, type BrihatExtendedDetails, functionalRole, ownedHouses, signLord } from "./brihatKundli";
import { PLANET_ORDER, SIGNS } from "./chart";
import { evaluateKaalSarpParihara, evaluateMangalDoshaParihara } from "./doshaCancellations";
import { computeHealthIndex, computeIshtDevata } from "./ishtHealth";
import { computeJaiminiCharts } from "./jaiminiCharts";
import { computeNumerologyReport } from "./numerology";
import {
  computeAvakahada, computeGeneralPredictions, PLANET_GEM, SIGN_PROFILES,
} from "./predictionsCalculators";
import { computeShadBhavBala } from "./shadbala";

const ELEMENT_MAP: Record<string, "Fire" | "Earth" | "Air" | "Water"> = {
  Aries: "Fire", Leo: "Fire", Sagittarius: "Fire",
  Taurus: "Earth", Virgo: "Earth", Capricorn: "Earth",
  Gemini: "Air", Libra: "Air", Aquarius: "Air",
  Cancer: "Water", Scorpio: "Water", Pisces: "Water",
};

const MODALITY_MAP: Record<string, "Movable" | "Fixed" | "Dual"> = {
  Aries: "Movable", Cancer: "Movable", Libra: "Movable", Capricorn: "Movable",
  Taurus: "Fixed", Leo: "Fixed", Scorpio: "Fixed", Aquarius: "Fixed",
  Gemini: "Dual", Virgo: "Dual", Sagittarius: "Dual", Pisces: "Dual",
};

// ---------- 1. Your Ascendant ----------
export type AscendantReportData = {
  lagnaSign: string;
  degree: string;
  nakshatra: string;
  pada: number;
  lord: string;
  lordSign: string;
  lordHouse: number;
  lordDignity: string;
  element: string;
  quality: string;
  varna: string;
  vashya: string;
  savBindus: number;
  description: string;
  lordPlacementText: string;
  careerHints: string;
  luckyNumbers: string;
  luckyColors: string;
  luckyDay: string;
  lifeStone: string;
  mantra: string;
};

export function computeAscendantReport(chart: Chart, lang: Lang = "en"): AscendantReportData {
  const lagnaSign = chart.lagna.sign;
  const sp = SIGN_PROFILES[lagnaSign] ?? SIGN_PROFILES.Aries;
  const lord = signLord(lagnaSign);
  const lordPos = chart.planets[lord];
  const av = computeAshtakavarga(chart);
  const savBindus = av.sav[chart.lagna.sign_index - 1] ?? 28;
  const gem = PLANET_GEM[lord] ?? PLANET_GEM.Sun;

  const lordPlacementText =
    lang === "hi"
      ? `लग्नेश ${lord} भाव ${lordPos.house} (${lordPos.sign}, अवस्था: ${lordPos.dignity}) में स्थित हैं। लग्न स्थान को ${savBindus} सर्वाष्टकवर्ग बिंदु प्राप्त हैं।`
      : `Lagna Lord ${lord} occupies House ${lordPos.house} (${lordPos.sign}, ${lordPos.dignity}), supporting self-expression with ${savBindus} SAV bindus in the 1st house.`;

  return {
    lagnaSign,
    degree: chart.lagna.degree_in_sign,
    nakshatra: chart.lagna.nakshatra.name,
    pada: chart.lagna.nakshatra.pada,
    lord,
    lordSign: lordPos.sign,
    lordHouse: lordPos.house,
    lordDignity: lordPos.dignity,
    element: sp.element[lang],
    quality: sp.quality[lang],
    varna: sp.varna[lang],
    vashya: sp.vashya[lang],
    savBindus,
    description: sp.lagnaTraits[lang],
    lordPlacementText,
    careerHints: sp.careerHints[lang],
    luckyNumbers: sp.luckyNumbers.join(", "),
    luckyColors: sp.luckyColors[lang],
    luckyDay: sp.luckyDay[lang],
    lifeStone: gem.stone[lang],
    mantra: gem.mantra,
  };
}

// ---------- 2. Your Moon Sign / Rasi Calculator ----------
export type MoonSignReportData = {
  moonSign: string;
  isOverride: boolean;
  lord: string;
  degree: string;
  nakshatra: string;
  pada: number;
  nameAlphabet: string;
  gana: string;
  nadi: string;
  yoni: string;
  varna: string;
  vashya: string;
  tatva: string;
  paya: string;
  emotionalTraits: string;
  careerHints: string;
  luckyNumbers: string;
  luckyColors: string;
  luckyDay: string;
  pearlAdvice: string;
};

export function computeMoonSignReport(
  chart: Chart,
  lang: Lang = "en",
  rasiOverride?: string,
): MoonSignReportData {
  const natalAv = computeAvakahada(chart, lang);
  const targetSign = rasiOverride && SIGNS.includes(rasiOverride as (typeof SIGNS)[number]) ? rasiOverride : chart.planets.Moon.sign;
  const isOverride = targetSign !== chart.planets.Moon.sign;
  const sp = SIGN_PROFILES[targetSign] ?? SIGN_PROFILES.Aries;
  const lord = signLord(targetSign);

  return {
    moonSign: targetSign,
    isOverride,
    lord,
    degree: isOverride ? "—" : chart.planets.Moon.degree_in_sign,
    nakshatra: isOverride ? "—" : natalAv.nakshatra,
    pada: isOverride ? 0 : natalAv.pada,
    nameAlphabet: isOverride ? "—" : natalAv.nameAlphabet,
    gana: isOverride ? "—" : natalAv.gana,
    nadi: isOverride ? "—" : natalAv.nadi,
    yoni: isOverride ? "—" : natalAv.yoni,
    varna: sp.varna[lang],
    vashya: sp.vashya[lang],
    tatva: sp.tatva[lang],
    paya: isOverride ? "—" : natalAv.paya,
    emotionalTraits: sp.moonTraits[lang],
    careerHints: sp.careerHints[lang],
    luckyNumbers: sp.luckyNumbers.join(", "),
    luckyColors: sp.luckyColors[lang],
    luckyDay: sp.luckyDay[lang],
    pearlAdvice:
      lang === "hi"
        ? `चन्द्र राशि स्वामी ${lord} हैं। मानसिक शांति व भावनात्मक संतुलन हेतु सोमवार को शिव पूजन व शांत ध्यान लाभकारी है।`
        : `Your Moon Sign lord is ${lord}. Emotional clarity flourishes with calm evening routines and steady Moon/Rashi lord harmony.`,
  };
}

// ---------- 3. Love Horoscope ----------
export type LoveHoroscopeData = {
  fifthSign: string;
  fifthLord: string;
  seventhSign: string;
  seventhLord: string;
  seventhLordHouse: number;
  venusSign: string;
  venusHouse: number;
  venusDignity: string;
  d9VenusSign: string;
  darakaraka: string;
  upapadaSign: string;
  manglikSummary: string;
  romanceSummary: string;
  marriageSummary: string;
  tips: string[];
  remedies: string[];
};

export function computeLoveHoroscope(chart: Chart, lang: Lang = "en"): LoveHoroscopeData {
  const h5 = chart.houses.find((h) => h.house === 5) ?? chart.houses[4];
  const h7 = chart.houses.find((h) => h.house === 7) ?? chart.houses[6];
  const l7Pos = chart.planets[h7.lord] ?? chart.planets.Venus;
  const venus = chart.planets.Venus;
  const jup = chart.planets.Jupiter;
  const jaimini = computeJaiminiCharts(chart);
  const dk = jaimini.karakas.find((k) => k.code === "DK")?.planet ?? "Venus";
  const mangal = evaluateMangalDoshaParihara(chart, lang);
  const d9VenusSign = chart.vargas?.D9?.planets?.Venus ?? venus.sign;

  const romanceSummary =
    lang === "hi"
      ? `प्रेम व आकर्षण का पंचम भाव ${h5.sign} (स्वामी ${h5.lord}) व शुक्र भाव ${venus.house} (${venus.sign}, अवस्था: ${venus.dignity}) में स्थित हैं। नवांश (D9) में शुक्र ${d9VenusSign} राशि में हैं, जो भावनात्मक जुड़ाव की शैली दर्शाते हैं।`
      : `Romance (5th house in ${h5.sign}, lord ${h5.lord}) pairs with Venus in House ${venus.house} (${venus.sign}, ${venus.dignity}) and D9 Venus in ${d9VenusSign}, shaping deep affection and loyalty.`;

  const marriageSummary =
    lang === "hi"
      ? `विवाह व जीवनसाथी का सप्तम भाव ${h7.sign} (स्वामी ${h7.lord}, भाव ${l7Pos.house} में) तथा जैमिनी उपपद लग्न (UL) ${jaimini.ulSign} व दारकारक ${dk} साझेदारी में परिपक्वता व आपसी सम्मान देते हैं।`
      : `Partnership (7th house in ${h7.sign}, lord ${h7.lord} in H${l7Pos.house}) aligns with Jaimini Upapada (${jaimini.ulSign}) and Darakaraka ${dk}, emphasizing trust and mutual growth (${jup.sign} Jupiter support in H${jup.house}).`;

  const tips =
    lang === "hi"
      ? [
          `भाव 7 स्वामी ${h7.lord} (भाव ${l7Pos.house}) के अनुसार संवाद में पारदर्शिता संबंध को मजबूत करती है।`,
          `${jaimini.ulSign} उपपद लग्न पारिवारिक मूल्यों और साझे लक्ष्य से सुखद दांपत्य दर्शाता है।`,
          `मांगलिक स्थिति: ${mangal.summary}`,
        ]
      : [
          `With 7th lord ${h7.lord} in H${l7Pos.house}, open listening keeps misunderstandings small.`,
          `Upapada Lagna (${jaimini.ulSign}) highlights shared values and respectful family harmony.`,
          `Mangal status: ${mangal.summary}.`,
        ];

  const remedies =
    lang === "hi"
      ? [
          "शुक्रवार को स्वच्छ वस्त्र पहनें और सुगंधित पुष्प/सफ़ेद मिठाई परिवार में बाँटें।",
          "जीवनसाथी व रिश्तों में सम्मान व मधुर वाणी बनाए रखें।",
        ]
      : [
          "Honor your partner warmly and keep Fridays uncluttered and peaceful.",
          "Chant 'Om Shum Shukraya Namah' or Maa Lakshmi prayers for Venusian harmony.",
        ];

  return {
    fifthSign: h5.sign,
    fifthLord: h5.lord,
    seventhSign: h7.sign,
    seventhLord: h7.lord,
    seventhLordHouse: l7Pos.house,
    venusSign: venus.sign,
    venusHouse: venus.house,
    venusDignity: venus.dignity,
    d9VenusSign,
    darakaraka: dk,
    upapadaSign: jaimini.ulSign,
    manglikSummary: mangal.summary,
    romanceSummary,
    marriageSummary,
    tips,
    remedies,
  };
}

// ---------- 4. Career Horoscope ----------
export type CareerHoroscopeData = {
  tenthSign: string;
  tenthLord: string;
  tenthLordHouse: number;
  tenthLordSign: string;
  secondLord: string;
  eleventhLord: string;
  d10Lagna: string;
  amatyakaraka: string;
  runningDasha: string[];
  workStyleSummary: string;
  wealthOutlook: string;
  sectors: string[];
  actionAdvice: string[];
};

export function computeCareerHoroscope(chart: Chart, dasha?: Dasha, lang: Lang = "en"): CareerHoroscopeData {
  const h10 = chart.houses.find((h) => h.house === 10) ?? chart.houses[9];
  const h2 = chart.houses.find((h) => h.house === 2) ?? chart.houses[1];
  const h11 = chart.houses.find((h) => h.house === 11) ?? chart.houses[10];
  const l10Pos = chart.planets[h10.lord] ?? chart.planets.Sun;
  const d10Lagna = chart.vargas?.D10?.lagna ?? chart.lagna.sign;
  const jaimini = computeJaiminiCharts(chart);
  const amk = jaimini.karakas.find((k) => k.code === "AmK")?.planet ?? "Sun";
  const lp = SIGN_PROFILES[chart.lagna.sign] ?? SIGN_PROFILES.Aries;
  const dashaNow = dasha?.current ?? [];

  const workStyleSummary =
    lang === "hi"
      ? `कर्म (दशम) भाव ${h10.sign} के स्वामी ${h10.lord} कुंडली के भाव ${l10Pos.house} (${l10Pos.sign}, ${l10Pos.dignity}) में स्थित हैं। दशमांश (D10) लग्न ${d10Lagna} व अमात्यकारक ${amk} आपके पेशेवर मार्ग को दिशा देते हैं।`
      : `Your 10th house (${h10.sign}) lord ${h10.lord} sits in H${l10Pos.house} (${l10Pos.sign}, ${l10Pos.dignity}). Paired with Dashamsha (D10) Lagna ${d10Lagna} and Amatyakaraka ${amk}, you thrive through structured expertise and responsibility.`;

  const wealthOutlook =
    lang === "hi"
      ? `धन भाव (द्वितीयेश ${h2.lord}) और लाभ भाव (एकादशेश ${h11.lord}) तथा वर्तमान दशा (${dashaNow.join(" / ") || "—"}) निरंतर प्रयास से आर्थिक सुदृढ़ता दर्शाते हैं।`
      : `Wealth houses governed by 2nd lord ${h2.lord} and 11th lord ${h11.lord} work alongside current Dasha (${dashaNow.join(" / ") || "—"}) to reward steady skill compounding.`;

  const sectors = [
    lp.careerHints[lang],
    SIGN_PROFILES[l10Pos.sign]?.careerHints[lang] ?? "",
  ].filter(Boolean);

  const actionAdvice =
    lang === "hi"
      ? [
          `${h10.lord} से जुड़े क्षेत्रों व कौशल में विशेषज्ञता बढ़ाएँ।`,
          `वरिष्ठों (अमात्यकारक ${amk}) के साथ समयबद्ध कार्य-संस्कृति रखें।`,
        ]
      : [
          `Invest deeply in domains signified by 10th lord ${h10.lord} and AmK ${amk}.`,
          `Keep steady routines and ethical clarity in contracts during Dasha transitions.`,
        ];

  return {
    tenthSign: h10.sign,
    tenthLord: h10.lord,
    tenthLordHouse: l10Pos.house,
    tenthLordSign: l10Pos.sign,
    secondLord: h2.lord,
    eleventhLord: h11.lord,
    d10Lagna,
    amatyakaraka: amk,
    runningDasha: dashaNow,
    workStyleSummary,
    wealthOutlook,
    sectors,
    actionAdvice,
  };
}

// ---------- 5. Nature Horoscope ----------
export type NatureHoroscopeData = {
  lagnaSign: string;
  sunSign: string;
  moonSign: string;
  gana: string;
  elements: Record<"Fire" | "Earth" | "Air" | "Water", number>;
  modalities: Record<"Movable" | "Fixed" | "Dual", number>;
  dominantElement: "Fire" | "Earth" | "Air" | "Water";
  summary: string;
  coreTraits: string[];
  innerGrowth: string[];
};

export function computeNatureHoroscope(chart: Chart, lang: Lang = "en"): NatureHoroscopeData {
  const elements = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  const modalities = { Movable: 0, Fixed: 0, Dual: 0 };
  for (const pos of Object.values(chart.planets)) {
    elements[ELEMENT_MAP[pos.sign]] += 1;
    modalities[MODALITY_MAP[pos.sign]] += 1;
  }
  const dominantElement = (Object.entries(elements) as ["Fire" | "Earth" | "Air" | "Water", number][])
    .sort((a, b) => b[1] - a[1])[0][0];

  const av = computeAvakahada(chart, lang);
  const lp = SIGN_PROFILES[chart.lagna.sign] ?? SIGN_PROFILES.Aries;
  const mp = SIGN_PROFILES[chart.planets.Moon.sign] ?? SIGN_PROFILES.Aries;

  const summary =
    lang === "hi"
      ? `${chart.lagna.sign} लग्न, ${chart.planets.Sun.sign} सूर्य व ${chart.planets.Moon.sign} चंद्र के साथ ${dominantElement} तत्व प्रमुख है। आपका ${av.gana} गण आपके सामाजिक व्यवहार व अंतर्निहित स्वभाव को परिभाषित करता है।`
      : `Combining ${chart.lagna.sign} Rising, ${chart.planets.Sun.sign} Sun, and ${chart.planets.Moon.sign} Moon with ${av.gana} Gana and dominant ${dominantElement} element across planets gives a distinctive blend of outward initiative and inner feeling.`;

  return {
    lagnaSign: chart.lagna.sign,
    sunSign: chart.planets.Sun.sign,
    moonSign: chart.planets.Moon.sign,
    gana: av.gana,
    elements,
    modalities,
    dominantElement,
    summary,
    coreTraits: [lp.lagnaTraits[lang], mp.moonTraits[lang]],
    innerGrowth:
      lang === "hi"
        ? [
            "अग्नि व पृथ्वी गुणों में धैर्य और व्यावहारिकता का संतुलन बनाए रखें।",
            "प्रतिदिन थोड़ा शांत समय व रचनात्मक अभिव्यक्ति मानसिक ताज़गी देती है।",
          ]
        : [
            "Balance decisive drive with patient listening and consistent sleep.",
            "Channel your dominant element constructively into meaningful daily craft.",
          ],
  };
}

// ---------- 6. Key Points ----------
export type KeyPointsData = {
  name: string;
  datetime: string;
  place: string;
  ayanamsa: string;
  lagna: string;
  moonSign: string;
  sunSign: string;
  nakshatra: string;
  atmakaraka: string;
  amatyakaraka: string;
  strongestPlanet: string;
  weakestPlanet: string;
  highestSavHouse: string;
  lowestSavHouse: string;
  manglikStatus: string;
  kaalSarpStatus: string;
  runningDasha: string;
  sadeSatiStatus: string;
};

export function computeKeyPointsReport(
  chart: Chart,
  dasha: Dasha | undefined,
  sade: SadeSati | undefined,
  kundli: Pick<Kundli, "name" | "datetime_local" | "place">,
  lang: Lang = "en",
): KeyPointsData {
  const jaimini = computeJaiminiCharts(chart);
  const bala = computeShadBhavBala(chart, kundli.datetime_local);
  const av = computeAshtakavarga(chart);
  const mangal = evaluateMangalDoshaParihara(chart, lang);
  const ks = evaluateKaalSarpParihara(chart, lang);

  const sortedBala = [...bala.planets].sort((a, b) => b.ratio - a.ratio);
  const strongest = sortedBala[0];
  const weakest = sortedBala[sortedBala.length - 1];

  const lagnaIdx = chart.lagna.sign_index - 1;
  const houseSav = Array.from({ length: 12 }, (_, idx) => {
    const sIdx = (lagnaIdx + idx) % 12;
    return { house: idx + 1, sign: SIGNS[sIdx], sav: av.sav[sIdx] };
  });
  const topSav = [...houseSav].sort((a, b) => b.sav - a.sav)[0];
  const lowSav = [...houseSav].sort((a, b) => a.sav - b.sav)[0];

  return {
    name: kundli.name || "—",
    datetime: kundli.datetime_local.replace("T", " ").slice(0, 16),
    place: kundli.place || "—",
    ayanamsa: `${chart.ayanamsa.name} (${chart.ayanamsa.dms})`,
    lagna: `${chart.lagna.sign} ${chart.lagna.degree_in_sign}`,
    moonSign: chart.planets.Moon.sign,
    sunSign: chart.planets.Sun.sign,
    nakshatra: `${chart.planets.Moon.nakshatra.name} (${chart.planets.Moon.nakshatra.pada})`,
    atmakaraka: jaimini.atmakaraka.planet,
    amatyakaraka: jaimini.karakas.find((k) => k.code === "AmK")?.planet ?? "—",
    strongestPlanet: strongest ? `${strongest.planet} (${strongest.totalRupas.toFixed(2)} Rupas)` : "—",
    weakestPlanet: weakest ? `${weakest.planet} (${weakest.totalRupas.toFixed(2)} Rupas)` : "—",
    highestSavHouse: `H${topSav.house} (${topSav.sign}, ${topSav.sav})`,
    lowestSavHouse: `H${lowSav.house} (${lowSav.sign}, ${lowSav.sav})`,
    manglikStatus: mangal.summary,
    kaalSarpStatus: ks.summary,
    runningDasha: dasha?.current?.join(" / ") || "—",
    sadeSatiStatus: sade?.now?.sade_sati
      ? `${lang === "hi" ? "साढ़ेसाती" : "Sade Sati"} (${sade.now.phase ?? ""})`
      : sade?.now?.dhaiya
        ? `${lang === "hi" ? "ढैया" : "Dhaiya"} (${sade.now.dhaiya})`
        : lang === "hi" ? "नहीं" : "None",
  };
}

// ---------- 7. Planets Consideration ----------
export type PlanetConsiderationItem = {
  planet: string;
  sign: string;
  house: number;
  degree: string;
  nakshatra: string;
  pada: number;
  dignity: string;
  retrograde: boolean;
  owns: number[];
  role: string;
  conjuncts: string[];
  shadBalaRupas: string;
  d9Sign: string;
  d10Sign: string;
  consideration: string;
  tone: "good" | "mixed" | "bad";
};

export function computePlanetsConsideration(
  chart: Chart,
  birthIso: string,
  lang: Lang = "en",
): PlanetConsiderationItem[] {
  const bala = computeShadBhavBala(chart, birthIso);

  return PLANET_ORDER.filter((p) => Boolean(chart.planets[p])).map((planet) => {
    const pos = chart.planets[planet];
    const owns = ownedHouses(chart, planet);
    const role = functionalRole(chart.lagna.sign, planet, owns, lang);
    const conjuncts = Object.entries(chart.planets)
      .filter(([other, op]) => other !== planet && op.house === pos.house)
      .map(([other]) => other);
    const bRow = bala.planets.find((b) => b.planet === planet);
    const shadBalaRupas = bRow ? `${bRow.totalRupas.toFixed(2)} (${bRow.ratio.toFixed(2)}×)` : "—";
    const d9Sign = chart.vargas?.D9?.planets?.[planet] ?? pos.vargas?.D9 ?? pos.sign;
    const d10Sign = chart.vargas?.D10?.planets?.[planet] ?? pos.vargas?.D10 ?? pos.sign;

    const tone: "good" | "mixed" | "bad" =
      pos.dignity === "exalted" || pos.dignity === "own" || pos.dignity === "friend"
        ? "good"
        : pos.dignity === "debilitated" || pos.dignity === "enemy"
          ? "bad"
          : "mixed";

    const consideration =
      lang === "hi"
        ? `${planet} कुंडली के भाव ${pos.house} (${pos.sign}, ${pos.degree_in_sign}) व ${pos.nakshatra.name} नक्षत्र में स्थित है। भूमिका: ${role}${owns.length ? ` · स्वामित्व भाव: ${owns.join(", ")}` : ""}${conjuncts.length ? ` · युति: ${conjuncts.join(", ")}` : ""}।`
        : `${planet} sits in House ${pos.house} (${pos.sign} ${pos.degree_in_sign}) in ${pos.nakshatra.name} Pada ${pos.nakshatra.pada}. Role: ${role}${owns.length ? ` · rules H${owns.join(", H")}` : ""}${conjuncts.length ? ` · conjunct ${conjuncts.join(", ")}` : ""}. D9 in ${d9Sign}, D10 in ${d10Sign}.`;

    return {
      planet,
      sign: pos.sign,
      house: pos.house,
      degree: pos.degree_in_sign,
      nakshatra: pos.nakshatra.name,
      pada: pos.nakshatra.pada,
      dignity: pos.dignity,
      retrograde: pos.retrograde,
      owns,
      role,
      conjuncts,
      shadBalaRupas,
      d9Sign,
      d10Sign,
      consideration,
      tone,
    };
  });
}

// ---------- 8. Brihat Kundli Compendium ----------
export type BrihatChapter = {
  id: string;
  number: number;
  title: string;
  highlights: string[];
  details: string[];
};

export type BrihatKundliData = {
  estimatedPages: number;
  chapters: BrihatChapter[];
  details: BrihatExtendedDetails;
  keyPoints: KeyPointsData;
  ascendant: AscendantReportData;
  moonSign: MoonSignReportData;
  love: LoveHoroscopeData;
  career: CareerHoroscopeData;
  nature: NatureHoroscopeData;
  planets: PlanetConsiderationItem[];
  mangalParihara: ReturnType<typeof evaluateMangalDoshaParihara>;
  kaalSarpParihara: ReturnType<typeof evaluateKaalSarpParihara>;
  predictions: ReturnType<typeof computeGeneralPredictions>;
  avakahada: ReturnType<typeof computeAvakahada>;
  healthIndex: ReturnType<typeof computeHealthIndex>;
  ishtDevata: ReturnType<typeof computeIshtDevata>;
  numerology: ReturnType<typeof computeNumerologyReport>;
  chart: Chart;
  dasha?: Dasha;
  sade?: SadeSati;
};

export function computeBrihatKundli(
  chart: Chart,
  dasha: Dasha | undefined,
  sade: SadeSati | undefined,
  kundli: Kundli,
  lang: Lang = "en",
): BrihatKundliData {
  const keyPoints = computeKeyPointsReport(chart, dasha, sade, kundli, lang);
  const ascendant = computeAscendantReport(chart, lang);
  const moonSign = computeMoonSignReport(chart, lang);
  const love = computeLoveHoroscope(chart, lang);
  const career = computeCareerHoroscope(chart, dasha, lang);
  const nature = computeNatureHoroscope(chart, lang);
  const planets = computePlanetsConsideration(chart, kundli.datetime_local, lang);
  const mangalParihara = evaluateMangalDoshaParihara(chart, lang);
  const kaalSarpParihara = evaluateKaalSarpParihara(chart, lang);
  const predictions = computeGeneralPredictions(chart, dasha, sade, lang);
  const avakahada = computeAvakahada(chart, lang);
  const healthIndex = computeHealthIndex(chart, kundli, sade, lang);
  const ishtDevata = computeIshtDevata(chart, lang);
  const numerology = computeNumerologyReport(kundli, lang);
  const details = buildBrihatDetails(chart, dasha, sade, kundli, lang);
  const strongestHouse = details.bala.houses.find((h) => h.rank === 1)?.house ?? 1;

  const mdCount = details.vimshottariDetails.length;
  const adCount = details.vimshottariDetails.reduce((sum, m) => sum + m.ads.length, 0);
  const pdCount = details.vimshottariDetails.reduce(
    (sum, m) => sum + m.ads.reduce((acc, a) => acc + a.pds.length, 0),
    0,
  );
  const chapters: BrihatChapter[] = [
    {
      id: "birth_kp",
      number: 1,
      title: lang === "hi" ? "अध्याय 1: जन्म विवरण, मुख्य बिंदु, अवकहड़ा, चलित व भाव दृष्टि" : "Chapter 1: Birth Particulars, Key Points, Avakahada, Chalit & Aspects",
      highlights: [
        `${keyPoints.name} · ${keyPoints.datetime} (${keyPoints.place})`,
        `Lagna: ${keyPoints.lagna} · Moon: ${keyPoints.moonSign} · ${keyPoints.nakshatra}`,
      ],
      details: [
        `Akshara: ${avakahada.nameAlphabet} · Gana: ${avakahada.gana} · Nadi: ${avakahada.nadi} · Yoni: ${avakahada.yoni}`,
        `Paya: ${avakahada.paya} · Running Dasha: ${keyPoints.runningDasha}`,
        `Chalit Shifts: ${details.chalit.shifts.length} · Bhav Madhya Aspect Houses: ${details.bhavAspects.length}`,
      ],
    },
    {
      id: "shodashvarga",
      number: 2,
      title: lang === "hi" ? "अध्याय 2: षोडशवर्ग कुंडलियाँ (D1–D60) व द्वादश भाव फल" : "Chapter 2: Shodashvarga Charts (D1–D60) & 12 Houses Bhava Phala",
      highlights: [
        `${details.vargas.length} Divisional Charts (D1–D60) + 12 House Bhava Phala analyses`,
      ],
      details: [
        ...details.vargas.map((v) => `${v.code} (${v.name}): Lagna ${v.lagnaSign} — ${v.signification}`),
      ],
    },
    {
      id: "planets",
      number: 3,
      title: lang === "hi" ? "अध्याय 3: नवग्रह विचार (Planets Consideration)" : "Chapter 3: Nine-Planet Consideration (Graha Vichar)",
      highlights: [
        `${planets.length} planets · Strongest: ${keyPoints.strongestPlanet}`,
      ],
      details: planets.map((p) => p.consideration),
    },
    {
      id: "life_facets",
      number: 4,
      title: lang === "hi" ? "अध्याय 4: लग्न, चंद्र राशि, प्रकृति, प्रेम व करियर" : "Chapter 4: Ascendant, Moon Sign, Nature, Love & Career",
      highlights: [
        `Nature: ${nature.dominantElement} · Love UL: ${love.upapadaSign} · Career D10: ${career.d10Lagna}`,
      ],
      details: [ascendant.description, moonSign.emotionalTraits, love.marriageSummary, career.workStyleSummary],
    },
    {
      id: "jaimini",
      number: 5,
      title: lang === "hi" ? "अध्याय 5: जैमिनी सूत्र (कारकांश, स्वांश व आरूढ़)" : "Chapter 5: Jaimini System (Karakamsa, Swamsa & Arudhas)",
      highlights: [
        `AK: ${details.jaimini.atmakaraka.planet} · Karakamsa: ${details.jaimini.karakamsaSign} · AL: ${details.jaimini.alSign} · UL: ${details.jaimini.ulSign}`,
      ],
      details: [
        ...details.jaimini.karakas.map((k) => `${k.code}: ${k.planet} (${k.jaiminiDeg.toFixed(2)}°)`),
        ...details.jaimini.arudhas.map((a) => `${a.pada}: ${a.arudhaSign} (H${a.houseFromLagna})`),
      ],
    },
    {
      id: "strength_sav",
      number: 6,
      title: lang === "hi" ? "अध्याय 6: षड्बल, भावबल, पंचधा मैत्री व अष्टकवर्ग (SAV + 7 BAV)" : "Chapter 6: ShadBala, BhavBala, 5-Fold Maitri & Complete Ashtakavarga",
      highlights: [
        `Top House SAV: ${keyPoints.highestSavHouse} · Strongest BhavBala: H${strongestHouse}`,
      ],
      details: [
        ...details.bala.planets.map((b) => `${b.planet}: ${b.totalRupas.toFixed(2)} Rupas (#${b.rank})`),
        `SAV Total: ${details.ashtakavarga.sav.reduce((a, b) => a + b, 0)} · BAV Grids: 7 planetary matrices`,
        `Friendship Matrix: ${details.friendship.length}x${details.friendship.length} Natural, Temporary & Compound`,
      ],
    },
    {
      id: "dosha_parihara",
      number: 7,
      title: lang === "hi" ? "अध्याय 7: दोष, शास्त्रीय परिहार, मिलान तालिका व साढ़ेसाती" : "Chapter 7: Doshas, Parihara, 12-Rashi Match Matrix & Sade Sati Timeline",
      highlights: [
        `Mangal: ${mangalParihara.summary} · Kaal Sarp: ${kaalSarpParihara.summary} · Cycles: ${details.sadeCycles.length}`,
      ],
      details: [...mangalParihara.reasons, ...kaalSarpParihara.reasons],
    },
    {
      id: "dashas_all",
      number: 8,
      title: lang === "hi" ? "अध्याय 8: 120-वर्ष विंशोत्तरी (MD·AD·PD), वैकल्पिक दशा व 95-वर्ष वर्षफल" : "Chapter 8: Complete 120-Yr Vimshottari (MD·AD·PD), Alt Dashas & 95-Yr Varshphal",
      highlights: [
        `${mdCount} MDs · ${adCount} ADs · ${pdCount} PDs · ${details.annualVarshphals.length} Annual Varshphal & Mudda Dasha years`,
      ],
      details: [
        `Vimshottari running: ${keyPoints.runningDasha}`,
        `Char Dasha: ${details.charDasha.current.join(" / ")} (${details.charDasha.mahadashas.length} sign MDs)`,
        `Yogini Dasha: ${details.yoginiDasha.current.join(" / ")} (${details.yoginiDasha.mahadashas.length} cycles)`,
        `Lal Kitab Dasha: ${details.lkDasha.current.join(" / ")}`,
      ],
    },
    {
      id: "lk_num_health_isht",
      number: 9,
      title: lang === "hi" ? "अध्याय 9: लाल किताब टेवा, 12 माह, अंक ज्योतिष, स्वास्थ्य, इष्ट देव व शिशु नाम" : "Chapter 9: Lal Kitab, 12 Months, Numerology, Health Index, Isht Devata & Baby Names",
      highlights: [
        `Mulank ${numerology.keyDetails.mulank} / Bhagyank ${numerology.keyDetails.bhagyank} · Health ${healthIndex.score}/100 · Isht: ${ishtDevata.primaryPlanet}`,
      ],
      details: [
        `Lal Kitab Sleeping Houses: ${details.lkTeva.sleepingHouses.join(", ") || "None"} · 12 Monthly Charts included`,
        ishtDevata.deity,
        healthIndex.summary,
        `Baby Name Primary Syllable: ${details.babyNames.primarySyllable} (${details.babyNames.suggestions.length} suggestions)`,
        ...predictions.strengths,
      ],
    },
  ];

  return {
    estimatedPages: details.estimatedPages,
    chapters,
    details,
    keyPoints,
    ascendant,
    moonSign,
    love,
    career,
    nature,
    planets,
    mangalParihara,
    kaalSarpParihara,
    predictions,
    avakahada,
    healthIndex,
    ishtDevata,
    numerology,
    chart,
    dasha,
    sade,
  };
}
