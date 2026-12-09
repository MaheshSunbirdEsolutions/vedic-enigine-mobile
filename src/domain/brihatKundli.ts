/**
 * Deep computation helpers for the 250+ page Brihat Kundli master compendium:
 * - Complete 12-House (Bhava Phala) analysis
 * - All 16 Shodashvarga placement breakdowns (D1-D60)
 * - Complete 120-year Vimshottari Mahadasha -> Antardasha -> Pratyantardasha (9x9x9 = 729 periods)
 *   with individualized chart-based MD-AD predictions
 * - Year-by-year Annual Varshphal & Mudda Dasha forecast (Ages 1..88, 88 years)
 * - 95-Year Saturn Sade Sati & Dhaiya timeline and 12-Rashi Match Compatibility matrix
 * - Exact Table of Contents (TOC) & real page count accounting
 */
import type { Chart, Dasha, DashaPeriod, Kundli, Lang, SadeSati } from "@/types/api";
import { formatDuration } from "./dasha";
import { buildCharDasha, buildLalKitabDasha, buildYoginiDasha } from "./altDashas";
import { computeAshtakavarga } from "./ashtakavarga";
import { computeBabyNamesReport, type BabyNamesReportData } from "./babyNames";
import { computeBhavMadhyaAspects, type BhavMadhyaAspectRow } from "./bhavMadhyaAspects";
import { computeChalit, type ChalitResult } from "./chalit";
import { PLANET_ORDER, placementsFor, SHODASHVARGA_CHARTS, signIndex, SIGNS, type VargaCode } from "./chart";
import { evaluateMatchParihara } from "./doshaCancellations";
import { formatDate } from "./format";
import { computeFriendshipTable, type FriendshipRow } from "./friendship";
import { computeJaiminiCharts, type JaiminiChartsResult } from "./jaiminiCharts";
import { computeLalKitabChart, type LalKitabChartResult } from "./lalKitabChart";
import { computeLalKitabMonths, type LalKitabMonthChart } from "./lalKitabMonths";
import { analyzeLalKitabTeva, type LalKitabTevaResult } from "./lalKitabTeva";
import { SIGN_PROFILES } from "./predictionsCalculators";
import { computeShadBhavBala, type ShadBhavBalaResult } from "./shadbala";

export const SIGN_LORDS = [
  "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
  "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
] as const;

export const signLord = (sign: string) => SIGN_LORDS[Math.max(0, signIndex(sign))];

export function ownedHouses(chart: Chart, planet: string): number[] {
  return chart.houses.filter((h) => h.lord === planet).map((h) => h.house);
}

export function functionalRole(lagnaSign: string, planet: string, owns: number[], lang: Lang): string {
  if (planet === "Rahu" || planet === "Ketu") {
    return lang === "hi" ? "छाया ग्रह (भाव व राशि स्वामी अनुसार)" : "Chaya Graha (reflects lord/sign)";
  }
  const hasTrikona = owns.some((h) => h === 1 || h === 5 || h === 9);
  const hasKendra = owns.some((h) => h === 4 || h === 7 || h === 10);
  if (hasTrikona && hasKendra) return lang === "hi" ? "योगकारक (अत्यंत शुभ)" : "Yogakaraka (Prime Benefic)";
  if (owns.includes(1) || owns.includes(5) || owns.includes(9)) {
    return lang === "hi" ? "शुभ (त्रिकोण स्वामी)" : "Functional Benefic (Trikona)";
  }
  const bad = owns.filter((h) => h === 3 || h === 6 || h === 8 || h === 11 || h === 12);
  if (bad.length > 0 && !hasTrikona) {
    return lang === "hi" ? `मिश्र / मारक-त्रिक (${lagnaSign})` : `Functional Malefic / Dusthana`;
  }
  return lang === "hi" ? "सम (न्यूट्रल)" : "Neutral / Balanced";
}

const VIM_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"] as const;
const VIM_YEARS: Record<string, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};
const MS_PER_DAY = 86_400_000;
const MS_PER_YEAR = 365.25 * MS_PER_DAY;
const DAY_UNITS = {
  en: { y: "y", m: "m", d: "d" },
  hi: { y: "व", m: "मा", d: "दि" },
} as const;

const VARGA_META: Record<VargaCode, { nameEn: string; nameHi: string; sigEn: string; sigHi: string }> = {
  D1: { nameEn: "Rashi (Birth Chart)", nameHi: "राशि (लग्न कुंडली)", sigEn: "Physical self, overall destiny & life foundation.", sigHi: "शरीर, समग्र जीवन-दिशा और मुख्य प्रारब्ध।" },
  D2: { nameEn: "Hora (Wealth)", nameHi: "होरा (धन)", sigEn: "Accumulated wealth, family resources & financial flow.", sigHi: "संचित धन, पारिवारिक संसाधन और आर्थिक प्रवाह।" },
  D3: { nameEn: "Drekkana (Siblings & Courage)", nameHi: "द्रेष्काण (पराक्रम व भाई-बहन)", sigEn: "Siblings, initiative, valour & collaborative effort.", sigHi: "भाई-बहन, पराक्रम, पहल क्षमता व सहयोग।" },
  D4: { nameEn: "Chaturthamsa (Property & Fortune)", nameHi: "चतुर्थांश (संपत्ति व भाग्य)", sigEn: "Fixed assets, home, land, vehicles & domestic contentment.", sigHi: "भवन, भूमि, अचल संपत्ति व घरेलू सुख।" },
  D7: { nameEn: "Saptamsa (Progeny & Creativity)", nameHi: "सप्तांश (संतान व सृजन)", sigEn: "Children, creative legacy & generational continuity.", sigHi: "संतान सुख, सृजनात्मकता और वंश वृद्धि।" },
  D9: { nameEn: "Navamsa (Dharma & Marriage)", nameHi: "नवांश (धर्म व विवाह)", sigEn: "Marriage harmony, spiritual strength & deeper planetary dignity.", sigHi: "वैवाहिक सामंजस्य, धर्म व ग्रहों का वास्तविक बल।" },
  D10: { nameEn: "Dashamsa (Career & Status)", nameHi: "दशमांश (करियर व कर्म)", sigEn: "Profession, authority, public recognition & karmic achievements.", sigHi: "कार्यक्षेत्र, पद-प्रतिष्ठा और कर्म-सिद्धि।" },
  D12: { nameEn: "Dwadasamsa (Parents & Lineage)", nameHi: "द्वादशांश (माता-पिता व कुल)", sigEn: "Parents, ancestral blessings & hereditary karmic patterns.", sigHi: "माता-पिता, पैतृक आशीर्वाद और कुल परंपरा।" },
  D16: { nameEn: "Shodasamsa (Vehicles & Comforts)", nameHi: "षोडशांश (वाहन व सुख)", sigEn: "Vehicles, conveniences, inner happiness & lifestyle comforts.", sigHi: "वाहन, भौतिक सुविधाएँ और मानसिक सुख।" },
  D20: { nameEn: "Vimshamsa (Spiritual Path)", nameHi: "विंशांश (आध्यात्मिक साधना)", sigEn: "Worship, mantra sadhana, devotion & meditative incline.", sigHi: "भक्ति, मंत्र-साधना और आध्यात्मिक झुकाव।" },
  D24: { nameEn: "Chaturvimshamsa (Education)", nameHi: "चतुर्विंशांश (विद्या व ज्ञान)", sigEn: "Higher learning, degrees, memory & scholarly mastery.", sigHi: "उच्च शिक्षा, उपाधियाँ और बौद्धिक दक्षता।" },
  D27: { nameEn: "Saptavimshamsa (Inherent Strength)", nameHi: "सप्तविंशांश (बल व सहनशक्ति)", sigEn: "Vitality, stamina, resilience & immunity reserves.", sigHi: "शारीरिक बल, सहनशक्ति और प्रतिरक्षा।" },
  D30: { nameEn: "Trimsamsa (Challenges & Evils)", nameHi: "त्रिंशांश (अरिष्ट व सावधानी)", sigEn: "Subconscious trials, accidents & karmic safeguards.", sigHi: "संभावित अरिष्ट, चुनौतियाँ और सुरक्षा उपाय।" },
  D40: { nameEn: "Khavedamsa (Maternal Line)", nameHi: "खवेदांश (मातृ पक्ष व शुभत्व)", sigEn: "Auspiciousness, subtle blessings & maternal lineage.", sigHi: "सूक्ष्म शुभत्व, मातृ पक्ष और संस्कार।" },
  D45: { nameEn: "Akshavedamsa (Paternal Character)", nameHi: "अक्षवेदांश (चरित्र व पितृ पक्ष)", sigEn: "Moral conduct, ethical steadiness & paternal heritage.", sigHi: "नैतिक आचरण, चरित्र और पैतृक संस्कार।" },
  D60: { nameEn: "Shashtiamsa (Past-Life Karma)", nameHi: "षष्ट्यंश (पूर्वजन्म व सूक्ष्म कर्म)", sigEn: "Finest division reflecting accumulated sanchita karma.", sigHi: "अति सूक्ष्म विभाजन — संचित पूर्वजन्म कर्म।" },
};

const HOUSE_THEMES_EN = [
  "Tanu Bhava — Body, vitality, temperament & personality",
  "Dhana Bhava — Family, speech, accumulated wealth & food",
  "Sahaja Bhava — Courage, younger siblings, communication & media",
  "Sukha Bhava — Mother, home, land, vehicles & heart-mind peace",
  "Putra Bhava — Intelligence, education, romance, children & Purva Punya",
  "Ripu Bhava — Service, daily discipline, competition, debt & health care",
  "Kalatra Bhava — Spouse, partnerships, business contracts & public dealing",
  "Ayur Bhava — Longevity, transformation, occult research & sudden events",
  "Bhagya Bhava — Fortune, dharma, father, mentors & long journeys",
  "Karma Bhava — Career, social status, authority & public contribution",
  "Labha Bhava — Income gains, elder siblings, networks & fulfillment",
  "Vyaya Bhava — Expenditure, foreign connection, sleep, moksha & retreat",
];

const HOUSE_THEMES_HI = [
  "तनु भाव — शरीर, जीवन-ऊर्जा, स्वभाव और व्यक्तित्व",
  "धन भाव — कुटुंब, वाणी, संचित धन और खान-पान",
  "सहज भाव — पराक्रम, छोटे भाई-बहन, संवाद और प्रयास",
  "सुख भाव — माता, घर, भूमि, वाहन और मानसिक शांति",
  "पुत्र भाव — बुद्धि, विद्या, प्रेम, संतान और पूर्वपुण्य",
  "रिपु भाव — सेवा, दिनचर्या, प्रतिस्पर्धा, ऋण और स्वास्थ्य",
  "कलत्र भाव — जीवनसाथी, साझेदारी, व्यापार और जनसंपर्क",
  "आयुर भाव — आयु, रूपांतरण, गूढ़ ज्ञान और आकस्मिक घटनाएँ",
  "भाग्य भाव — भाग्य, धर्म, पिता, गुरु और लंबी यात्राएँ",
  "कर्म भाव — करियर, पद-प्रतिष्ठा, अधिकार और सार्वजनिक योगदान",
  "लाभ भाव — आय, बड़े भाई-बहन, मित्र-मंडल और इच्छा-पूर्ति",
  "व्यय भाव — खर्च, विदेश संबंध, निद्रा, मोक्ष और विश्राम",
];

const PLANET_QUALITIES: Record<string, { roleEn: string; roleHi: string; mantra: string; charityEn: string; charityHi: string }> = {
  Sun: { roleEn: "soul force, leadership, vitality & paternal authority", roleHi: "आत्मबल, नेतृत्व, प्राणशक्ति व पिता", mantra: "ॐ घृणि सूर्याय नमः", charityEn: "wheat, copper or jaggery on Sunday", charityHi: "रविवार को गेहूँ, ताँबा या गुड़ दान" },
  Moon: { roleEn: "emotional balance, intuition, domestic peace & mother", roleHi: "मन, भावनाएँ, शांति व माता पक्ष", mantra: "ॐ सों सोमाय नमः", charityEn: "milk, rice or silver on Monday", charityHi: "सोमवार को दूध, चावल या चाँदी दान" },
  Mars: { roleEn: "courage, technical drive, property & disciplined energy", roleHi: "साहस, तकनीकी ऊर्जा, भूमि व पराक्रम", mantra: "ॐ अं अंगारकाय नमः", charityEn: "masoor dal or red cloth on Tuesday", charityHi: "मंगलवार को मसूर दाल या लाल वस्त्र दान" },
  Mercury: { roleEn: "intellect, speech, commerce, writing & analytical clarity", roleHi: "बुद्धि, वाणी, व्यापार, लेखन व विश्लेषण", mantra: "ॐ बुं बुधाय नमः", charityEn: "green moong & study support on Wednesday", charityHi: "बुधवार को हरी मूँग व शिक्षा सहयोग" },
  Jupiter: { roleEn: "wisdom, fortune, children, mentors & ethical expansion", roleHi: "ज्ञान, भाग्य, संतान, गुरु व नैतिक विस्तार", mantra: "ॐ बृं बृहस्पतये नमः", charityEn: "chana dal, turmeric or books on Thursday", charityHi: "बृहस्पतिवार को चना दाल, हल्दी या पुस्तक दान" },
  Venus: { roleEn: "harmony, relationships, creative arts & material comforts", roleHi: "प्रेम, कला, वैवाहिक सुख व समृद्धि", mantra: "ॐ शुं शुक्राय नमः", charityEn: "white sweets, curd or cotton on Friday", charityHi: "शुक्रवार को सफेद मिठाई, दही या वस्त्र दान" },
  Saturn: { roleEn: "perseverance, karma, structure, service & long-term endurance", roleHi: "कर्म, अनुशासन, सेवा व दीर्घकालिक स्थिरता", mantra: "ॐ शं शनैश्चराय नमः", charityEn: "black sesame, mustard oil or service on Saturday", charityHi: "शनिवार को काले तिल, सरसों तेल व सेवा" },
  Rahu: { roleEn: "ambition, unconventional breakthroughs, foreign networks & innovation", roleHi: "महत्वाकांक्षा, नवाचार, विदेश व अपारंपरिक सफलता", mantra: "ॐ रां राहवे नमः", charityEn: "blanket or feeding stray dogs on Saturday", charityHi: "शनिवार को कंबल या सेवा कार्य" },
  Ketu: { roleEn: "detachment, intuitive depth, research & spiritual liberations", roleHi: "वैराग्य, अंतर्ज्ञान, शोध व आध्यात्मिक परिपक्वता", mantra: "ॐ कें केतवे नमः", charityEn: "multi-grain or temple lamp on Tuesday/Saturday", charityHi: "मंगलवार/शनिवार को सप्तधान्य व दीपदान" },
};

const GOOD_FRIENDS = new Set(["friend", "best_friend"]);

export type BrihatVargaDetail = {
  code: VargaCode;
  name: string;
  signification: string;
  lagnaIdx: number;
  lagnaSign: string;
  placements: Record<string, number>;
  rows: { planet: string; sign: string; house: number }[];
};

export type BrihatHouseDetail = {
  house: number;
  title: string;
  sign: string;
  lord: string;
  lordHouse: number;
  lordSign: string;
  lordDignity: string;
  occupants: string[];
  savBindus: number;
  bhavRupas: string;
  bhavRank: number;
  reading: string;
};

export type BrihatPdDetail = {
  pdLord: string;
  start: string;
  end: string;
  duration: string;
};

export type BrihatAdDetail = {
  mdLord: string;
  adLord: string;
  start: string;
  end: string;
  duration: string;
  relationship: string;
  activatedHouses: string;
  overview: string;
  careerFinance: string;
  healthRelations: string;
  remedy: string;
  pds: BrihatPdDetail[];
};

export type BrihatMdDetail = {
  mdLord: string;
  start: string;
  end: string;
  duration: string;
  lordHouse: number;
  lordSign: string;
  lordDignity: string;
  ownsHouses: number[];
  shadBalaRupas: string;
  overview: string;
  remedy: string;
  ads: BrihatAdDetail[];
};

export type BrihatMuddaRow = {
  lord: string;
  start: string;
  end: string;
  days: number;
};

export type BrihatAnnualYear = {
  age: number;
  year: number;
  spanLabel: string;
  munthaSign: string;
  munthaHouse: number;
  munthaLord: string;
  munthaLordHouse: number;
  varshaLagnaSign: string;
  personalYear: number;
  lkCycleHouse: number;
  activeMd: string;
  activeAd: string;
  summary: string;
  careerFinance: string;
  healthFamily: string;
  remedy: string;
  muddaDashas: BrihatMuddaRow[];
};

export type BrihatSadeCycle = {
  cycleLabel: string;
  phase: string;
  sign: string;
  startYear: number;
  endYear: number;
  guidance: string;
};

export type BrihatMatchRow = {
  partnerSign: string;
  spacing: string;
  bhakootVerdict: string;
  yoniSummary: string;
  vashyaSummary: string;
};

export type BrihatTocEntry = {
  number: number;
  id: string;
  title: string;
  startPage: number;
  pageCount: number;
};

export type BrihatExtendedDetails = {
  estimatedPages: number;
  toc: BrihatTocEntry[];
  vargas: BrihatVargaDetail[];
  bhavaPhalas: BrihatHouseDetail[];
  chalit: ChalitResult;
  bhavAspects: BhavMadhyaAspectRow[];
  ashtakavarga: ReturnType<typeof computeAshtakavarga>;
  bala: ShadBhavBalaResult;
  friendship: FriendshipRow[];
  jaimini: JaiminiChartsResult;
  lkChart: LalKitabChartResult;
  lkTeva: LalKitabTevaResult;
  lkMonths: LalKitabMonthChart[];
  babyNames: BabyNamesReportData;
  vimshottariDetails: BrihatMdDetail[];
  charDasha: Dasha;
  yoginiDasha: Dasha;
  lkDasha: Dasha;
  sadeCycles: BrihatSadeCycle[];
  matchMatrix: BrihatMatchRow[];
  annualVarshphals: BrihatAnnualYear[];
};

function buildProportionalVimshottari(startIso: string, endIso: string, startLord: string): DashaPeriod[] {
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  const span = Math.max(MS_PER_DAY, endMs - startMs);
  const idx = Math.max(0, VIM_ORDER.indexOf(startLord as (typeof VIM_ORDER)[number]));
  const rows: DashaPeriod[] = [];
  let cursor = startMs;
  for (let i = 0; i < 9; i++) {
    const lord = VIM_ORDER[(idx + i) % 9];
    const part = span * ((VIM_YEARS[lord] ?? 10) / 120);
    const next = i === 8 ? endMs : Math.round(cursor + part);
    rows.push({
      lord,
      start: new Date(cursor).toISOString(),
      end: new Date(next).toISOString(),
    });
    cursor = next;
  }
  return rows;
}

function buildFallbackVimshottari(moonLon: number, birthIso: string): DashaPeriod[] {
  const normLon = ((moonLon % 360) + 360) % 360;
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(normLon / nakSpan);
  const fracElapsed = (normLon - nakIdx * nakSpan) / nakSpan;
  const startIdx = nakIdx % 9;
  const firstLord = VIM_ORDER[startIdx];
  const birthMs = new Date(birthIso).getTime();
  const safeBirthMs = Number.isFinite(birthMs) ? birthMs : Date.UTC(1990, 0, 1);
  const elapsedMs = fracElapsed * VIM_YEARS[firstLord] * MS_PER_YEAR;
  let cursor = safeBirthMs - elapsedMs;

  const mds: DashaPeriod[] = [];
  for (let i = 0; i < 9; i++) {
    const lord = VIM_ORDER[(startIdx + i) % 9];
    const mdStart = new Date(cursor).toISOString();
    cursor += VIM_YEARS[lord] * MS_PER_YEAR;
    const mdEnd = new Date(cursor).toISOString();
    const ads = buildProportionalVimshottari(mdStart, mdEnd, lord).map((ad) => ({
      ...ad,
      sub: buildProportionalVimshottari(ad.start, ad.end, ad.lord),
    }));
    mds.push({ lord, start: mdStart, end: mdEnd, sub: ads });
  }
  return mds;
}

function computeCompoundLabel(chart: Chart, lordA: string, lordB: string, lang: Lang): string {
  const posA = chart.planets[lordA];
  const posB = chart.planets[lordB];
  if (!posA || !posB) return lang === "hi" ? "सम संबंध" : "Balanced Axis";
  const dist = ((posB.sign_index - posA.sign_index + 12) % 12) + 1;
  if (lordA === lordB) return lang === "hi" ? "स्व-दशा (1/1 सक्रियता)" : "Swadasha (1/1 self-amplification)";
  if ([5, 9].includes(dist)) return lang === "hi" ? `त्रिकोण संबंध (${dist}/12 — अत्यंत शुभ)` : `Trikona ${dist}-9 Axis (highly harmonious)`;
  if ([3, 11].includes(dist)) return lang === "hi" ? `उपचय संबंध (${dist}/12 — प्रगति व प्रयास)` : `Upachaya ${dist}-11 Axis (growth via effort)`;
  if ([4, 10].includes(dist)) return lang === "hi" ? `केंद्र संबंध (${dist}/12 — कर्म व स्थिरता)` : `Kendra ${dist}-10 Axis (action & stability)`;
  if ([6, 8].includes(dist)) return lang === "hi" ? `षडाष्टक अक्ष (${dist}/12 — सावधानी व संयम)` : `Shadashtaka ${dist}-8 Axis (adjustment & care)`;
  if ([2, 12].includes(dist)) return lang === "hi" ? `द्वि-द्वादश अक्ष (${dist}/12 — व्यय-नियंत्रण)` : `Dwi-Dwadasha ${dist}-12 Axis (balanced pacing)`;
  return lang === "hi" ? `समसप्तक अक्ष (7/7 — साझेदारी)` : `Sama-Saptaka 7-7 Axis (partnership focus)`;
}

function buildSadeSatiTimeline(chart: Chart, birthYear: number, lang: Lang): BrihatSadeCycle[] {
  const moonIdx = Math.max(0, chart.planets.Moon.sign_index - 1);
  // Rough cyclic Saturn epochs anchored to 29.457-year sidereal orbit around Aries=0 in 1969/1998/2028
  const ariesAnchors = [1939.5, 1969.0, 1998.45, 2027.9, 2057.35, 2086.8];
  const yearsPerSign = 29.457 / 12;
  const rows: BrihatSadeCycle[] = [];
  const offsets: { offset: number; key: string; en: string; hi: string; adviceEn: string; adviceHi: string }[] = [
    {
      offset: 11,
      key: "rising",
      en: "Sade Sati · Rising Phase (12th from Moon)",
      hi: "साढ़ेसाती · उदय चरण (चंद्र से 12वाँ भाव)",
      adviceEn: "Trim avoidable expenses, prioritize sleep hygiene, and plan medium-term financial cushions.",
      adviceHi: "अनावश्यक खर्च घटाएँ, निद्रा व विश्राम नियमित रखें और दीर्घकालिक बचत पर ध्यान दें।",
    },
    {
      offset: 0,
      key: "peak",
      en: "Sade Sati · Peak Phase (Over Natal Moon)",
      hi: "साढ़ेसाती · शिखर चरण (जन्म चंद्र पर शनि)",
      adviceEn: "Maintain steady emotional grounding, avoid impulsive pledges, and focus on disciplined daily work.",
      adviceHi: "मानसिक संतुलन और धैर्य बनाए रखें, जल्दबाज़ी से बचें और नियमित परिश्रम करें।",
    },
    {
      offset: 1,
      key: "setting",
      en: "Sade Sati · Setting Phase (2nd from Moon)",
      hi: "साढ़ेसाती · अस्त चरण (चंद्र से द्वितीय भाव)",
      adviceEn: "Speech restraint, careful family budgets, and patient completion of responsibilities bring relief.",
      adviceHi: "वाणी में संयम, पारिवारिक बजट का संतुलन और धैर्यपूर्वक दायित्व निर्वाह लाभदायक रहेगा।",
    },
    {
      offset: 3,
      key: "dhaiya4",
      en: "Kantak Shani / Ashtam Dhaiya (4th from Moon)",
      hi: "कंटक शनि / चतुर्थ ढैया (चंद्र से चौथा भाव)",
      adviceEn: "Care for home peace, mother's comfort, and steady career pace without sudden job changes.",
      adviceHi: "पारिवारिक शांति, माता के स्वास्थ्य और कार्यक्षेत्र में धैर्य बनाए रखें।",
    },
    {
      offset: 7,
      key: "dhaiya8",
      en: "Ashtam Dhaiya (8th from Moon)",
      hi: "अष्टम ढैया (चंद्र से आठवाँ भाव)",
      adviceEn: "Drive safely, avoid speculative debt, and rely on preventive health routines.",
      adviceHi: "वाहन सावधानी से चलाएँ, जोखिम भरे ऋण से बचें और स्वास्थ्य जाँच नियमित रखें।",
    },
  ];

  for (let cIdx = 0; cIdx < ariesAnchors.length; cIdx++) {
    const ariesBase = ariesAnchors[cIdx];
    for (const item of offsets) {
      const targetSign = (moonIdx + item.offset) % 12;
      const start = Math.round(ariesBase + targetSign * yearsPerSign);
      const end = Math.round(start + yearsPerSign);
      if (end < birthYear - 1 || start > birthYear + 95) continue;
      rows.push({
        cycleLabel: `Cycle ${cIdx + 1}`,
        phase: lang === "hi" ? item.hi : item.en,
        sign: SIGNS[targetSign],
        startYear: Math.max(birthYear, start),
        endYear: end,
        guidance: lang === "hi" ? item.adviceHi : item.adviceEn,
      });
    }
  }
  return rows.sort((a, b) => a.startYear - b.startYear);
}

/** Builds all expanded tables, 12 Bhavas, 9x9x9 Vimshottari Phala, 88 Annual Varshphals & TOC. */
export function buildBrihatDetails(
  chart: Chart,
  dasha: Dasha | undefined,
  sade: SadeSati | undefined,
  kundli: Kundli,
  lang: Lang,
): BrihatExtendedDetails {
  const units = DAY_UNITS[lang];
  const chalit = computeChalit(chart);
  const bhavAspects = computeBhavMadhyaAspects(chart);
  const ashtakavarga = computeAshtakavarga(chart);
  const bala = computeShadBhavBala(chart, kundli.datetime_local);
  const friendship = computeFriendshipTable(chart);
  const jaimini = computeJaiminiCharts(chart);
  const lkChart = computeLalKitabChart(chart);
  const houseMap = Object.fromEntries(Object.entries(chart.planets).map(([p, v]) => [p, v.house]));
  const lkTeva = analyzeLalKitabTeva(houseMap, lang);
  const lkMonths = computeLalKitabMonths(houseMap);
  const babyNames = computeBabyNamesReport(chart, kundli, lang);
  const yoginiDasha = buildYoginiDasha(chart.planets.Moon.longitude, kundli.datetime_local);
  const charDasha = buildCharDasha(chart, kundli.datetime_local);
  const lkDasha = buildLalKitabDasha(kundli.datetime_local);

  // 1. All Available Shodashvarga Charts (D1-D60)
  const vargas: BrihatVargaDetail[] = SHODASHVARGA_CHARTS
    .filter((D) => D === "D1" || Boolean(chart.vargas?.[D]))
    .map((D) => {
      const pl = placementsFor(chart, D);
      const meta = VARGA_META[D];
      const rows = PLANET_ORDER
        .filter((p) => pl.planets[p] !== undefined)
        .map((planet) => {
          const pIdx = pl.planets[planet];
          return {
            planet,
            sign: SIGNS[pIdx] ?? "—",
            house: ((pIdx - pl.lagna + 12) % 12) + 1,
          };
        });
      return {
        code: D,
        name: lang === "hi" ? meta.nameHi : meta.nameEn,
        signification: lang === "hi" ? meta.sigHi : meta.sigEn,
        lagnaIdx: pl.lagna,
        lagnaSign: SIGNS[pl.lagna] ?? chart.lagna.sign,
        placements: pl.planets,
        rows,
      };
    });

  // 2. All 12 Houses Bhava Phala
  const lagnaIdx = Math.max(0, chart.lagna.sign_index - 1);
  const bhavaPhalas: BrihatHouseDetail[] = Array.from({ length: 12 }, (_, idx) => {
    const house = idx + 1;
    const hRow = chart.houses.find((h) => h.house === house);
    const sign = hRow?.sign ?? SIGNS[(lagnaIdx + idx) % 12];
    const lord = hRow?.lord ?? signLord(sign);
    const lordPos = chart.planets[lord];
    const occupants = hRow?.planets ?? Object.entries(chart.planets).filter(([, p]) => p.house === house).map(([n]) => n);
    const savBindus = ashtakavarga.sav[Math.max(0, signIndex(sign))] ?? 28;
    const bhavRow = bala.houses.find((h) => h.house === house);
    const bhavRupas = bhavRow ? bhavRow.totalRupas.toFixed(2) : "—";
    const bhavRank = bhavRow?.rank ?? house;
    const title = lang === "hi" ? `भाव ${house}: ${HOUSE_THEMES_HI[idx]}` : `House ${house}: ${HOUSE_THEMES_EN[idx]}`;
    const reading = lang === "hi"
      ? `${house}वें भाव में ${sign} राशि है जिसके स्वामी ${lord} भाव ${lordPos?.house ?? house} (${lordPos?.sign ?? sign}, ${lordPos?.dignity ?? "balanced"}) में स्थित हैं। ${occupants.length ? `इस भाव में ${occupants.join(", ")} स्थित हैं। ` : "यह भाव किसी ग्रह से खाली है, अतः इसका फल भावेश और दृष्टि से चलता है। "}सर्वाष्टकवर्ग ${savBindus} बिंदु व भावबल ${bhavRupas} रूप (रैंक #${bhavRank}) दर्शाते हैं कि निरंतर प्रयास व सही समय-चयन से उत्तम फल मिलते हैं।`
      : `House ${house} holds ${sign}, ruled by ${lord} placed in H${lordPos?.house ?? house} (${lordPos?.sign ?? sign}, ${lordPos?.dignity ?? "balanced"}). ${occupants.length ? `Occupied by ${occupants.join(", ")}. ` : "Untenanted house: results flow through the house lord and aspects. "}With ${savBindus} SAV bindus and ${bhavRupas} Rupas BhavBala (Rank #${bhavRank}), ${savBindus >= 28 ? "this house enjoys supportive resource vitality." : "measured effort balances this life sphere."}`;

    return {
      house,
      title,
      sign,
      lord,
      lordHouse: lordPos?.house ?? house,
      lordSign: lordPos?.sign ?? sign,
      lordDignity: lordPos?.dignity ?? "neutral",
      occupants,
      savBindus,
      bhavRupas,
      bhavRank,
      reading,
    };
  });

  // 3. Complete 120-Yr Vimshottari MD -> AD -> PD Phala
  const sourceMds = dasha?.mahadashas?.length
    ? dasha.mahadashas
    : buildFallbackVimshottari(chart.planets.Moon.longitude, kundli.datetime_local);

  const vimshottariDetails: BrihatMdDetail[] = sourceMds.map((md) => {
    const mdPos = chart.planets[md.lord];
    const mdOwns = ownedHouses(chart, md.lord);
    const mdRole = functionalRole(chart.lagna.sign, md.lord, mdOwns, lang);
    const mdBala = bala.planets.find((b) => b.planet === md.lord);
    const mdMeta = PLANET_QUALITIES[md.lord] ?? PLANET_QUALITIES.Sun;
    const rawAds = md.sub?.length ? md.sub : buildProportionalVimshottari(md.start, md.end, md.lord);

    const ads: BrihatAdDetail[] = rawAds.map((ad) => {
      const adPos = chart.planets[ad.lord];
      const adOwns = ownedHouses(chart, ad.lord);
      const adMeta = PLANET_QUALITIES[ad.lord] ?? PLANET_QUALITIES.Sun;
      const relationship = computeCompoundLabel(chart, md.lord, ad.lord, lang);
      const actSet = Array.from(new Set([
        ...(mdPos ? [mdPos.house] : []),
        ...mdOwns,
        ...(adPos ? [adPos.house] : []),
        ...adOwns,
      ])).sort((a, b) => a - b);
      const activatedHouses = actSet.map((h) => `H${h}`).join(", ");
      const rawPds = ad.sub?.length ? ad.sub : buildProportionalVimshottari(ad.start, ad.end, ad.lord);
      const pds: BrihatPdDetail[] = rawPds.map((pd) => ({
        pdLord: pd.lord,
        start: formatDate(pd.start, lang),
        end: formatDate(pd.end, lang),
        duration: formatDuration(pd.start, pd.end, units),
      }));

      const friCell = friendship.find((r) => r.planet === md.lord)?.cells[ad.lord as keyof FriendshipRow["cells"]];
      const friendly = friCell ? GOOD_FRIENDS.has(friCell.compound) : true;

      const overview = lang === "hi"
        ? `${md.lord} महादशा में ${ad.lord} अंतर्दशा (${formatDate(ad.start, lang)} – ${formatDate(ad.end, lang)}) ${activatedHouses} भावों को सक्रिय करती है। संबंध: ${relationship}।`
        : `${md.lord} Mahadasha / ${ad.lord} Antardasha (${formatDate(ad.start, lang)} – ${formatDate(ad.end, lang)}) activates ${activatedHouses}. ${relationship}.`;

      const careerFinance = lang === "hi"
        ? `${ad.lord} (भाव ${adPos?.house ?? 1}, ${adPos?.sign ?? "—"}) कार्य व धन के क्षेत्र में ${adMeta.roleHi} को प्रमुखता देता है। ${friendly ? "सहयोगात्मक दशा गति से पद, लाभ व कौशल विकास अनुकूल रहते हैं।" : "परिश्रम, लिखित समझौतों और व्यय अनुशासन से स्थिर प्रगति मिलती है।"}`
        : `${ad.lord} in H${adPos?.house ?? 1} (${adPos?.sign ?? "—"}) highlights ${adMeta.roleEn}. ${friendly ? "Mutual dasha synergy favours career traction, recognition, and steady savings." : "Steady documentation, phased budgeting, and patience convert friction into durable gains."}`;

      const healthRelations = lang === "hi"
        ? `स्वास्थ्य व पारिवारिक जीवन में दिनचर्या, संवाद और विश्राम को प्राथमिकता दें; ${mdMeta.roleHi} तथा ${adMeta.roleHi} के बीच संतुलन सुखद परिणाम देगा।`
        : `Prioritize sleep consistency and clear family communication while harmonizing ${md.lord} (H${mdPos?.house ?? 1}) and ${ad.lord} (H${adPos?.house ?? 1}) themes.`;

      const remedy = lang === "hi"
        ? `जप: ${adMeta.mantra} · उपाय: ${adMeta.charityHi}।`
        : `Mantra: ${adMeta.mantra} · Practice: ${adMeta.charityEn}.`;

      return {
        mdLord: md.lord,
        adLord: ad.lord,
        start: formatDate(ad.start, lang),
        end: formatDate(ad.end, lang),
        duration: formatDuration(ad.start, ad.end, units),
        relationship,
        activatedHouses,
        overview,
        careerFinance,
        healthRelations,
        remedy,
        pds,
      };
    });

    const overview = lang === "hi"
      ? `${md.lord} महादशा (${formatDate(md.start, lang)} – ${formatDate(md.end, lang)}) में ${md.lord} जन्म कुंडली के भाव ${mdPos?.house ?? 1} (${mdPos?.sign ?? "—"}, ${mdPos?.dignity ?? "सम"}) में स्थित है। भूमिका: ${mdRole}। यह अवधि मुख्य रूप से ${mdMeta.roleHi} को जागृत करती है।`
      : `${md.lord} Mahadasha (${formatDate(md.start, lang)} – ${formatDate(md.end, lang)}): ${md.lord} sits in House ${mdPos?.house ?? 1} (${mdPos?.sign ?? "—"}, ${mdPos?.dignity ?? "neutral"}). Role: ${mdRole}. Focuses heavily on ${mdMeta.roleEn}.`;

    const remedy = lang === "hi"
      ? `${mdMeta.mantra} · ${mdMeta.charityHi}`
      : `${mdMeta.mantra} · ${mdMeta.charityEn}`;

    return {
      mdLord: md.lord,
      start: formatDate(md.start, lang),
      end: formatDate(md.end, lang),
      duration: formatDuration(md.start, md.end, units),
      lordHouse: mdPos?.house ?? 1,
      lordSign: mdPos?.sign ?? chart.lagna.sign,
      lordDignity: mdPos?.dignity ?? "neutral",
      ownsHouses: mdOwns,
      shadBalaRupas: mdBala ? `${mdBala.totalRupas.toFixed(2)} Rupas` : "—",
      overview,
      remedy,
      ads,
    };
  });

  // 4. Match Compatibility Matrix (Moon vs all 12 Rashis)
  const moonNakshatra = chart.planets.Moon.nakshatra.name;
  const moonPada = chart.planets.Moon.nakshatra.pada;
  const moonIdx0 = Math.max(0, chart.planets.Moon.sign_index - 1);
  const matchMatrix: BrihatMatchRow[] = SIGNS.map((sign, sIdx) => {
    const res = evaluateMatchParihara(chart.planets.Moon.sign, moonNakshatra, moonPada, sign, "Ashwini", 1, lang);
    const step = ((sIdx - moonIdx0 + 12) % 12) + 1;
    return {
      partnerSign: sign,
      spacing: `${step}/12`,
      bhakootVerdict: res.bhakootReason,
      yoniSummary: `${res.yoni.yoniA} ↔ ${res.yoni.yoniB} (${res.yoni.score}/${res.yoni.max})`,
      vashyaSummary: `${res.vashya.groupA} ↔ ${res.vashya.groupB} (${res.vashya.score}/${res.vashya.max})`,
    };
  });

  // 5. 95-Year Sade Sati & Dhaiya Saturn Timeline
  const birthYearNum = Number(kundli.datetime_local.slice(0, 4)) || 1990;
  const sadeCycles = buildSadeSatiTimeline(chart, birthYearNum, lang);

  // 6. 90-Year Annual Varshphal & Mudda Dasha (Ages 1..90 -> 90 detailed annual pages)
  const lagnaIdx0 = Math.max(0, chart.lagna.sign_index - 1);
  const birthMonthDay = kundli.datetime_local.slice(4, 10) || "-01-01";
  const birthDayNum = Number(kundli.datetime_local.slice(8, 10)) || 1;
  const reduce9 = (n: number) => {
    let x = Math.abs(n);
    while (x > 9) x = String(x).split("").reduce((s, d) => s + Number(d), 0);
    return x || 9;
  };
  const findRunningAt = (isoStr: string): { md: string; ad: string } => {
    const ms = new Date(isoStr).getTime();
    for (const md of sourceMds) {
      const a = new Date(md.start).getTime();
      const b = new Date(md.end).getTime();
      if (ms >= a && ms < b) {
        const sub = (md.sub ?? []).find((x) => ms >= new Date(x.start).getTime() && ms < new Date(x.end).getTime());
        return { md: md.lord, ad: sub?.lord ?? md.lord };
      }
    }
    return { md: sourceMds[0]?.lord ?? "Jupiter", ad: sourceMds[0]?.lord ?? "Jupiter" };
  };

  const ANNUAL_YEARS = 95;
  const annualVarshphals: BrihatAnnualYear[] = Array.from({ length: ANNUAL_YEARS }, (_, idx) => {
    const age = idx + 1;
    const year = birthYearNum + idx;
    const birthdayIso = `${year}${birthMonthDay}T12:00:00Z`;
    const nextBirthdayIso = `${year + 1}${birthMonthDay}T12:00:00Z`;
    const munthaIdx = (lagnaIdx0 + idx) % 12;
    const munthaSign = SIGNS[munthaIdx];
    const munthaHouse = (idx % 12) + 1;
    const munthaLord = signLord(munthaSign);
    const munthaLordHouse = chart.planets[munthaLord]?.house ?? 1;
    // Classical Tajika annual Lagna shift (~93.77° per completed year)
    const lagnaShiftSigns = Math.floor((idx * 93.776) / 30) % 12;
    const varshaLagnaSign = SIGNS[(lagnaIdx0 + lagnaShiftSigns) % 12];
    const personalYear = reduce9(reduce9(birthDayNum) + reduce9(year));
    const lkCycleHouse = ((age - 1) % 12) + 1;
    const { md: activeMd, ad: activeAd } = findRunningAt(birthdayIso);

    // 9-row Mudda Dasha inside 365-day solar year
    const muddaStartMs = new Date(birthdayIso).getTime();
    const muddaEndMs = new Date(nextBirthdayIso).getTime();
    const muddaSpan = muddaEndMs - muddaStartMs;
    const startMuddaIdx = Math.max(0, VIM_ORDER.indexOf(munthaLord as (typeof VIM_ORDER)[number]));
    const muddaDashas: BrihatMuddaRow[] = [];
    let curMudda = muddaStartMs;
    for (let m = 0; m < 9; m++) {
      const mLord = VIM_ORDER[(startMuddaIdx + m) % 9];
      const frac = (VIM_YEARS[mLord] ?? 10) / 120;
      const days = Math.max(1, Math.round(365 * frac));
      const next = m === 8 ? muddaEndMs : Math.round(curMudda + muddaSpan * frac);
      muddaDashas.push({
        lord: mLord,
        start: formatDate(new Date(curMudda).toISOString(), lang),
        end: formatDate(new Date(next).toISOString(), lang),
        days,
      });
      curMudda = next;
    }

    const goodMuntha = [1, 2, 3, 5, 9, 10, 11].includes(munthaHouse);
    const pyProfile = SIGN_PROFILES[munthaSign];
    const metaLord = PLANET_QUALITIES[munthaLord] ?? PLANET_QUALITIES.Sun;

    const summary = lang === "hi"
      ? `आयु वर्ष ${age} (${year}–${year + 1}): मुंथा ${munthaSign} में (भाव ${munthaHouse}) और वर्ष लग्न ${varshaLagnaSign} है। ${goodMuntha ? "मुंथा की शुभ स्थिति प्रयासों में सफलता व सम्मान दिलाती है।" : "यह वर्ष धैर्य, योजनाबद्ध कार्य और स्वास्थ्य संतुलन की अपेक्षा रखता है।"} सक्रिय दशा: ${activeMd}/${activeAd}।`
      : `Age ${age} (${year}–${year + 1}): Muntha transits House ${munthaHouse} (${munthaSign}) with Varsha Lagna ${varshaLagnaSign}. ${goodMuntha ? "Favourable Muntha promotes recognition, expansion, and constructive milestones." : "A year favouring structured pacing, careful commitments, and steady self-care."} Running Dasha: ${activeMd} / ${activeAd}.`;

    const careerFinance = lang === "hi"
      ? `व्यक्तिगत वर्ष अंक ${personalYear} व लाल किताब चक्र भाव ${lkCycleHouse} ${pyProfile.careerHints.hi} तथा ${metaLord.roleHi} में प्रगति के अवसर संकेत करते हैं।`
      : `Personal Year ${personalYear} & LK Cycle House ${lkCycleHouse} align work gains with ${pyProfile.careerHints.en} and ${metaLord.roleEn}.`;

    const healthFamily = lang === "hi"
      ? `स्वास्थ्य व पारिवारिक क्षेत्र में मौसमी दिनचर्या नियमित रखें; वर्ष स्वामी ${munthaLord} (जन्म भाव ${munthaLordHouse}) परिवार में संवाद व सहयोग बनाए रखता है।`
      : `Maintain balanced seasonal sleep and hydration; Muntha Lord ${munthaLord} (Natal H${munthaLordHouse}) stabilizes home bonds through calm communication.`;

    const remedy = lang === "hi"
      ? `${metaLord.mantra} · ${metaLord.charityHi}।`
      : `${metaLord.mantra} · ${metaLord.charityEn}.`;

    return {
      age,
      year,
      spanLabel: `${formatDate(birthdayIso, lang)} – ${formatDate(nextBirthdayIso, lang)}`,
      munthaSign,
      munthaHouse,
      munthaLord,
      munthaLordHouse,
      varshaLagnaSign,
      personalYear,
      lkCycleHouse,
      activeMd,
      activeAd,
      summary,
      careerFinance,
      healthFamily,
      remedy,
      muddaDashas,
    };
  });

  // 7. Build Exact Section Page Counts (matches 1-to-1 with printable HTML sections)
  const vargaPages = Math.ceil(vargas.length / 2); // 2 charts + tables per page = 8 pp
  const mdCount = vimshottariDetails.length; // 9 pp overview
  const adCount = vimshottariDetails.reduce((s, md) => s + md.ads.length, 0); // 81 pp MD-AD-PD
  const vimPages = mdCount + adCount; // 90 pp
  const charPages = Math.ceil(charDasha.mahadashas.length / 2); // 6 pp
  const yoginiPages = Math.ceil(yoginiDasha.mahadashas.length / 4); // 6 pp
  const lkDashaPages = 2; // 2 pp
  const altDashaPages = charPages + yoginiPages + lkDashaPages; // 14 pp
  const annualPages = annualVarshphals.length; // 88 pp

  const rawSections: Omit<BrihatTocEntry, "startPage">[] = [
    {
      number: 0,
      id: "cover_toc",
      title: lang === "hi" ? "मुखपृष्ठ एवं विषय-सूची" : "Cover Page & Complete Compendium Index",
      pageCount: 2,
    },
    {
      number: 1,
      id: "birth_kp",
      title: lang === "hi" ? "अध्याय 1: जन्म विवरण, मुख्य बिंदु, ग्रह स्पष्ट, चलित व भाव मध्य दृष्टि" : "Chapter 1: Birth Particulars, Key Points, Planetary Degrees, Chalit & Aspects",
      pageCount: 4,
    },
    {
      number: 2,
      id: "shodashvarga_bhava",
      title: lang === "hi" ? "अध्याय 2: षोडशवर्ग कुंडलियाँ (D1–D60) व द्वादश भाव फल" : "Chapter 2: Shodashvarga Charts (D1–D60) & 12 Houses Bhava Phala",
      pageCount: vargaPages + 6,
    },
    {
      number: 3,
      id: "planets",
      title: lang === "hi" ? "अध्याय 3: नवग्रह विचार एवं नक्षत्र-पाद फल" : "Chapter 3: Nine-Planet Consideration (Graha Vichar) & Nakshatra Synthesis",
      pageCount: 9,
    },
    {
      number: 4,
      id: "life_facets",
      title: lang === "hi" ? "अध्याय 4: लग्न, चंद्र राशि, स्वभाव, प्रेम, करियर व भविष्यफल" : "Chapter 4: Ascendant, Moon Sign, Nature, Love, Career & Life Predictions",
      pageCount: 6,
    },
    {
      number: 5,
      id: "jaimini",
      title: lang === "hi" ? "अध्याय 5: जैमिनी सूत्र (कारकांश, स्वांश व द्वादश आरूढ़ पद)" : "Chapter 5: Jaimini System (Karakamsa, Swamsa & 12 Arudha Padas)",
      pageCount: 3,
    },
    {
      number: 6,
      id: "strength_sav",
      title: lang === "hi" ? "अध्याय 6: षड्बल, भावबल, पंचधा मैत्री व संपूर्ण अष्टकवर्ग (SAV + 7 BAV)" : "Chapter 6: ShadBala, BhavBala, 5-Fold Maitri & Complete Ashtakavarga",
      pageCount: 8,
    },
    {
      number: 7,
      id: "dosha_parihara",
      title: lang === "hi" ? "अध्याय 7: दोष, शास्त्रीय परिहार, गुण मिलान तालिका व 95-वर्ष साढ़ेसाती" : "Chapter 7: Doshas, Classical Cancellations, 12-Rashi Match & Sade Sati Timeline",
      pageCount: 5,
    },
    {
      number: 8,
      id: "dashas_varshphal",
      title: lang === "hi" ? "अध्याय 8: 120-वर्षीय विंशोत्तरी (MD·AD·PD), चर/योगिनी दशा व 95-वर्ष वार्षिक वर्षफल" : "Chapter 8: 120-Yr Vimshottari (MD·AD·PD), Alt Dashas & 95-Yr Annual Varshphal",
      pageCount: vimPages + altDashaPages + annualPages,
    },
    {
      number: 9,
      id: "lk_num_health_isht",
      title: lang === "hi" ? "अध्याय 9: लाल किताब टेवा, 12 माह चक्र, अंक ज्योतिष, स्वास्थ्य, इष्ट देव व शिशु नाम" : "Chapter 9: Lal Kitab, 12 Months, Numerology, Health Index, Isht Devata & Baby Names",
      pageCount: 11,
    },
  ];

  let cursorPage = 1;
  const toc: BrihatTocEntry[] = rawSections.map((sec) => {
    const startPage = cursorPage;
    cursorPage += sec.pageCount;
    return { ...sec, startPage };
  });
  const estimatedPages = cursorPage - 1;

  // Avoid unused lint warning if caller omitted sade
  void sade;

  return {
    estimatedPages,
    toc,
    vargas,
    bhavaPhalas,
    chalit,
    bhavAspects,
    ashtakavarga,
    bala,
    friendship,
    jaimini,
    lkChart,
    lkTeva,
    lkMonths,
    babyNames,
    vimshottariDetails,
    charDasha,
    yoginiDasha,
    lkDasha,
    sadeCycles,
    matchMatrix,
    annualVarshphals,
  };
}
