/**
 * Pure client-side calculators for:
 * 1. Your Isht Devata (classical Jaimini method: 12th from Karakamsa in Navamsa D9)
 * 2. Health Index (Immunity & Vitality scorecard from Lagna, Sun, Moon, H6/H8, ShadBala & Ashtakavarga)
 */
import type { Chart, Kundli, Lang, SadeSati } from "@/types/api";
import { computeAshtakavarga } from "./ashtakavarga";
import { signIndex, SIGNS } from "./chart";
import { computeJaiminiCharts } from "./jaiminiCharts";
import { computeShadBhavBala } from "./shadbala";

type Bi = { en: string; hi: string };
type BiList = { en: string[]; hi: string[] };

const SIGN_LORD_FULL = [
  "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
  "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
] as const;

type DevataProfile = {
  deity: Bi;
  avatar: Bi;
  mantra: string;
  stotra: Bi;
  worshipDay: Bi;
  offering: Bi;
  guidance: Bi;
};

const DEVATA_BY_PLANET: Record<string, DevataProfile> = {
  Sun: {
    deity: { en: "Lord Shiva / Sri Rama (Surya Narayana)", hi: "भगवान शिव / श्री राम (सूर्य नारायण)" },
    avatar: { en: "Sri Rama", hi: "श्री राम" },
    mantra: "ॐ नमः शिवाय / ॐ घृणि सूर्याय नमः",
    stotra: { en: "Aditya Hridayam & Rudrashtakam", hi: "आदित्य हृदय स्तोत्र व रुद्राष्टकम्" },
    worshipDay: { en: "Sunday", hi: "रविवार" },
    offering: { en: "Copper-vessel water Arghya & red flowers at sunrise", hi: "सूर्योदय पर ताँबे के पात्र से अर्घ्य व लाल पुष्प" },
    guidance: {
      en: "Solar Upasana awakens clarity of purpose, inner radiance, truthfulness, and steadfast dharma.",
      hi: "सूर्य/शिव उपासना से आत्मबल, स्पष्ट जीवन-दृष्टि, सत्यनिष्ठा और तेज की वृद्धि होती है।",
    },
  },
  Moon: {
    deity: { en: "Goddess Parvati (Gauri) / Lord Krishna", hi: "माँ पार्वती (गौरी) / श्री कृष्ण" },
    avatar: { en: "Sri Krishna", hi: "श्री कृष्ण" },
    mantra: "ॐ नमो भगवते वासुदेवाय / ॐ सों सोमाय नमः",
    stotra: { en: "Devi Aparadha Kshamapana Stotra / Madhurashtakam", hi: "गौरी स्तोत्र व मधुराष्टकम्" },
    worshipDay: { en: "Monday & Purnima", hi: "सोमवार व पूर्णिमा" },
    offering: { en: "White flowers, milk/water Abhishekam & quiet evening prayer", hi: "सफ़ेद पुष्प, दुग्धाभिषेक व संध्या प्रार्थना" },
    guidance: {
      en: "Lunar devotion nurtures emotional serenity, intuition, compassion, and harmonious family grace.",
      hi: "गौरी-कृष्ण भक्ति से मानसिक शांति, करुणा, अंतर्ज्ञान और पारिवारिक सौहार्द प्राप्त होता है।",
    },
  },
  Mars: {
    deity: { en: "Lord Hanuman / Kartikeya (Skanda)", hi: "श्री हनुमान जी / कार्तिकेय (स्कंद)" },
    avatar: { en: "Lord Narasimha", hi: "भगवान नृसिंह" },
    mantra: "ॐ हं हनुमते नमः / ॐ नमो भगवते नरसिंहाय",
    stotra: { en: "Hanuman Chalisa & Sankat Mochan Ashtak", hi: "श्री हनुमान चालीसा व संकटमोचन अष्टक" },
    worshipDay: { en: "Tuesday", hi: "मंगलवार" },
    offering: { en: "Red flowers, sindoor, jaggery/boondi & selfless courage", hi: "लाल पुष्प, सिंदूर व गुड़/बूँदी प्रसाद" },
    guidance: {
      en: "Hanuman Upasana transforms restless energy into protective courage, discipline, and fearlessness.",
      hi: "हनुमान जी व नृसिंह भगवान की उपासना से भय-नाश, आत्मरक्षा, साहस और संयम प्राप्त होता है।",
    },
  },
  Mercury: {
    deity: { en: "Lord Vishnu / Sri Krishna (Budha Roopa)", hi: "भगवान श्री विष्णु / श्री कृष्ण" },
    avatar: { en: "Lord Buddha / Sri Hari", hi: "भगवान श्री हरि" },
    mantra: "ॐ नमो नारायणाय / ॐ बुं बुधाय नमः",
    stotra: { en: "Vishnu Sahasranama & Achyutashtakam", hi: "श्री विष्णु सहस्रनाम व अच्युताष्टकम्" },
    worshipDay: { en: "Wednesday", hi: "बुधवार" },
    offering: { en: "Tulsi leaves, yellow flowers & honest speech", hi: "तुलसी दल, पीले पुष्प व सत्य मधुर वाणी" },
    guidance: {
      en: "Vishnu worship refines intellect, discrimination (Viveka), speech, and steady spiritual peace.",
      hi: "भगवान विष्णु की आराधना से विवेक, शुद्ध बुद्धि, वाणी-माधुर्य व संतुलन विकसित होता है।",
    },
  },
  Jupiter: {
    deity: { en: "Lord Vishnu (Sri Hari / Dakshinamurthy / Vamana)", hi: "भगवान विष्णु (श्री हरि / दक्षिणामूर्ति)" },
    avatar: { en: "Vamana Avatar / Guru Dattatreya", hi: "वामन अवतार / गुरु दत्तात्रेय" },
    mantra: "ॐ नमो भगवते वासुदेवाय / ॐ बृं बृहस्पतये नमः",
    stotra: { en: "Narayana Kavacham & Guru Ashtakam", hi: "नारायण कवच व गुरु अष्टकम्" },
    worshipDay: { en: "Thursday", hi: "गुरुवार" },
    offering: { en: "Yellow flowers, sandalwood, chana/turmeric & honouring elders", hi: "पीले पुष्प, चंदन, चना-हल्दी व गुरु-सम्मान" },
    guidance: {
      en: "Sattvic Vishnu/Guru devotion anchors wisdom, gratitude, righteousness, and divine protection.",
      hi: "श्री हरि व गुरुदेव की भक्ति से ज्ञान, सदाचार, कृतज्ञता व ईश्वरीय संरक्षण मिलता है।",
    },
  },
  Venus: {
    deity: { en: "Goddess Lakshmi / Maa Annapurna", hi: "माँ महालक्ष्मी / माँ अन्नपूर्णा" },
    avatar: { en: "Parashurama / Sri Devi", hi: "श्री देवी / माँ लक्ष्मी" },
    mantra: "ॐ श्रीं ह्रीं श्रीं महालक्ष्म्यै नमः",
    stotra: { en: "Shri Suktam & Kanakadhara Stotram", hi: "श्री सूक्तम् व कनकधारा स्तोत्रम्" },
    worshipDay: { en: "Friday", hi: "शुक्रवार" },
    offering: { en: "Lotus or white fragrant flowers, clean lamp & sharing food", hi: "कमल/श्वेत पुष्प, शुद्ध घी का दीपक व अन्नदान" },
    guidance: {
      en: "Devi Lakshmi Upasana awakens grace, inner abundance, artistic refinement, and loving harmony.",
      hi: "माँ महालक्ष्मी की उपासना से सौम्यता, समृद्धि, कला-संस्कार और प्रेमपूर्ण सद्भाव बढ़ता है।",
    },
  },
  Saturn: {
    deity: { en: "Lord Shiva / Lord Narayana (Kurma) / Hanuman", hi: "भगवान शिव / श्री नारायण / हनुमान जी" },
    avatar: { en: "Kurma Avatar", hi: "कूर्म अवतार" },
    mantra: "ॐ त्र्यम्बकं यजामहे... / ॐ शं शनैश्चराय नमः",
    stotra: { en: "Mahamrityunjaya Mantra & Shani Dasharatha Stotra", hi: "महामृत्युंजय मंत्र व दशरथकृत शनि स्तोत्र" },
    worshipDay: { en: "Saturday", hi: "शनिवार" },
    offering: { en: "Sesame-oil lamp, service to elderly/workers & humility", hi: "तिल के तेल का दीपक तथा वृद्धों व श्रमजीवियों की सेवा" },
    guidance: {
      en: "Saturnian Isht Devata rewards selfless Karma Yoga, patience, endurance, and deep inner stillness.",
      hi: "निष्काम कर्मयोग, धैर्य, विनम्रता और शिव/नारायण भक्ति से अटूट आध्यात्मिक स्थिरता मिलती है।",
    },
  },
  Rahu: {
    deity: { en: "Goddess Durga / Maa Saraswati", hi: "माँ दुर्गा / माँ सरस्वती" },
    avatar: { en: "Varaha Avatar", hi: "वराह अवतार" },
    mantra: "ॐ दुं दुर्गायै नमः / ॐ ऐं ह्रीं क्लीं चामुण्डायै विच्चे",
    stotra: { en: "Durga Saptashati (Kavach/Argala) & Saraswati Vandana", hi: "दुर्गा सप्तशती (कवच) व सरस्वती वंदना" },
    worshipDay: { en: "Saturday & Ashtami", hi: "शनिवार व अष्टमी" },
    offering: { en: "Hibiscus/white flowers, coconut & protection of the vulnerable", hi: "लाल गुड़हल/श्वेत पुष्प, नारियल व असहायों की सहायता" },
    guidance: {
      en: "Worship of Maa Durga clears illusion, overcomes sudden obstacles, and turns insight into wisdom.",
      hi: "माँ दुर्गा की आराधना से भ्रम व आकस्मिक बाधाएँ दूर होती हैं तथा तीव्र अंतर्दृष्टि ज्ञान बनती है।",
    },
  },
  Ketu: {
    deity: { en: "Lord Ganesha / Matsya Avatar", hi: "भगवान श्री गणेश / मत्स्य अवतार" },
    avatar: { en: "Matsya Avatar", hi: "मत्स्य अवतार" },
    mantra: "ॐ गं गणपतये नमः / ॐ कें केतवे नमः",
    stotra: { en: "Ganapati Atharvashirsha & Sankat-Nashana Ganesha Stotra", hi: "गणपति अथर्वशीर्ष व संकटनाशन गणेश स्तोत्र" },
    worshipDay: { en: "Wednesday / Chaturthi", hi: "बुधवार व चतुर्थी" },
    offering: { en: "Durva grass, modak/jaggery & feeding stray dogs", hi: "दूर्वा, मोदक/गुड़ तथा मूक प्राणियों को भोजन" },
    guidance: {
      en: "Lord Ganesha dissolves subtle obstacles and guides spiritual detachment toward inner liberation.",
      hi: "श्री गणेश उपासना से सूक्ष्म विघ्न समाप्त होते हैं और आध्यात्मिक विवेक जाग्रत होता है।",
    },
  },
};

export type IshtDevataResult = {
  atmakaraka: string;
  karakamsaSign: string;
  twelfthSign: string;
  twelfthOccupantsD9: string[];
  twelfthLord: string;
  primaryPlanet: string;
  ruleBasis: string;
  deity: string;
  avatar: string;
  mantra: string;
  stotra: string;
  worshipDay: string;
  offering: string;
  guidance: string;
  palanPlanet: string;
  palanDeity: string;
  guruPlanet: string;
  guruDeity: string;
};

function d9LordForSign(signName: string): string {
  const idx = Math.max(0, signIndex(signName));
  return SIGN_LORD_FULL[idx];
}

function strongestD9Occupant(occupants: string[]): string {
  // Classical Jaimini priority when multiple planets sit in 12th from Karakamsa: non-node or first listed benefic/Ketu
  const priority = ["Ketu", "Jupiter", "Venus", "Moon", "Sun", "Mercury", "Mars", "Saturn", "Rahu"];
  return [...occupants].sort((a, b) => priority.indexOf(a) - priority.indexOf(b))[0] ?? occupants[0];
}

export function computeIshtDevata(
  chart: Chart,
  lang: Lang = "en",
  overridePlanet?: string,
): IshtDevataResult {
  const jaimini = computeJaiminiCharts(chart);
  const ak = jaimini.atmakaraka.planet;
  const kmSignIdx = jaimini.karakamsaSignIndex;
  const kmSign = SIGNS[kmSignIdx];

  const twelfthIdx = (kmSignIdx + 11) % 12;
  const twelfthSign = SIGNS[twelfthIdx];
  const d9Planets = chart.vargas?.D9?.planets ?? {};

  const twelfthOccupantsD9 = Object.entries(d9Planets)
    .filter(([, s]) => s === twelfthSign)
    .map(([p]) => p);

  const twelfthLord = d9LordForSign(twelfthSign);
  const derivedPlanet =
    twelfthOccupantsD9.length > 0 ? strongestD9Occupant(twelfthOccupantsD9) : twelfthLord;

  const primaryPlanet = overridePlanet && DEVATA_BY_PLANET[overridePlanet] ? overridePlanet : derivedPlanet;
  const profile = DEVATA_BY_PLANET[primaryPlanet] ?? DEVATA_BY_PLANET.Jupiter;

  // Palan Devata: 6th from Karakamsa in D9 (sustains livelihood)
  const sixthIdx = (kmSignIdx + 5) % 12;
  const sixthSign = SIGNS[sixthIdx];
  const sixthOcc = Object.entries(d9Planets).filter(([, s]) => s === sixthSign).map(([p]) => p);
  const palanPlanet = sixthOcc.length > 0 ? strongestD9Occupant(sixthOcc) : d9LordForSign(sixthSign);

  // Guru Devata: 9th from Karakamsa in D9
  const ninthIdx = (kmSignIdx + 8) % 12;
  const ninthSign = SIGNS[ninthIdx];
  const ninthOcc = Object.entries(d9Planets).filter(([, s]) => s === ninthSign).map(([p]) => p);
  const guruPlanet = ninthOcc.length > 0 ? strongestD9Occupant(ninthOcc) : d9LordForSign(ninthSign);

  const ruleBasis =
    overridePlanet && overridePlanet !== derivedPlanet
      ? lang === "hi"
        ? `चयनित ग्रह ${primaryPlanet} के अनुसार वैकल्पिक इष्ट देव परामर्श।`
        : `Exploring worship profile for selected planet ${primaryPlanet}.`
      : twelfthOccupantsD9.length > 0
        ? lang === "hi"
          ? `कारकांश लग्न (${kmSign}) से 12वें भाव (${twelfthSign}) में स्थित ग्रह ${twelfthOccupantsD9.join(", ")} के आधार पर प्रमुख ग्रह ${primaryPlanet} निर्धारित।`
          : `Planet(s) ${twelfthOccupantsD9.join(", ")} occupy the 12th sign (${twelfthSign}) from Karakamsa (${kmSign}) in Navamsa D9; strongest indicator is ${primaryPlanet}.`
        : lang === "hi"
          ? `कारकांश लग्न (${kmSign}) से 12वाँ भाव (${twelfthSign}) रिक्त है; अतः इसके राशि स्वामी ${twelfthLord} इष्ट देव निर्धारित करते हैं।`
          : `12th sign (${twelfthSign}) from Karakamsa (${kmSign}) in D9 is unoccupied, so its lord ${twelfthLord} governs your Isht Devata.`;

  return {
    atmakaraka: ak,
    karakamsaSign: kmSign,
    twelfthSign,
    twelfthOccupantsD9,
    twelfthLord,
    primaryPlanet,
    ruleBasis,
    deity: profile.deity[lang],
    avatar: profile.avatar[lang],
    mantra: profile.mantra,
    stotra: profile.stotra[lang],
    worshipDay: profile.worshipDay[lang],
    offering: profile.offering[lang],
    guidance: profile.guidance[lang],
    palanPlanet,
    palanDeity: (DEVATA_BY_PLANET[palanPlanet] ?? DEVATA_BY_PLANET.Jupiter).deity[lang],
    guruPlanet,
    guruDeity: (DEVATA_BY_PLANET[guruPlanet] ?? DEVATA_BY_PLANET.Jupiter).deity[lang],
  };
}

// ---------- Health Index (Immunity & Vitality Score Card) ----------

export type HealthPillar = {
  id: string;
  label: string;
  score: number; // 0..100
  weight?: number;
  tone: "good" | "mixed" | "bad";
  detail: string;
};

export type HealthIndexResult = {
  score: number; // 0..100
  grade: string;
  tone: "good" | "mixed" | "bad";
  prakriti: string;
  summary: string;
  pillars: HealthPillar[];
  watchAreas: string[];
  dailyHabits: string[];
};

function dignityScore(d: string): number {
  if (d === "exalted") return 92;
  if (d === "own") return 86;
  if (d === "friend") return 76;
  if (d === "neutral") return 64;
  if (d === "enemy") return 48;
  if (d === "debilitated") return 34;
  return 62;
}

const SIGN_ELEMENT: Record<string, "Fire" | "Earth" | "Air" | "Water"> = {
  Aries: "Fire", Leo: "Fire", Sagittarius: "Fire",
  Taurus: "Earth", Virgo: "Earth", Capricorn: "Earth",
  Gemini: "Air", Libra: "Air", Aquarius: "Air",
  Cancer: "Water", Scorpio: "Water", Pisces: "Water",
};

const clampPct = (n: number) => Math.max(25, Math.min(98, Math.round(n)));
const pctTone = (n: number): "good" | "mixed" | "bad" => (n >= 72 ? "good" : n >= 55 ? "mixed" : "bad");

export function computeHealthIndex(
  chart: Chart,
  kundli: Pick<Kundli, "datetime_local">,
  sade?: SadeSati,
  lang: Lang = "en",
): HealthIndexResult {
  const bala = computeShadBhavBala(chart, kundli.datetime_local);
  const av = computeAshtakavarga(chart);
  const lagnaIdx = chart.lagna.sign_index - 1;
  const lagnaLord = SIGN_LORD_FULL[lagnaIdx];
  const lagnaLordPos = chart.planets[lagnaLord];
  const sixthLord = SIGN_LORD_FULL[(lagnaIdx + 5) % 12];
  const sixthLordPos = chart.planets[sixthLord];
  const eighthLord = SIGN_LORD_FULL[(lagnaIdx + 7) % 12];
  const sun = chart.planets.Sun;
  const moon = chart.planets.Moon;
  const mars = chart.planets.Mars;
  const saturn = chart.planets.Saturn;

  const findPlanetBala = (name: string) => bala.planets.find((p) => p.planet === name);
  const savForHouse = (h: number) => av.sav[(lagnaIdx + h - 1) % 12] ?? 28;
  const hb6 = bala.houses.find((x) => x.house === 6);
  const h6Rupas = hb6 ? hb6.totalRupas : 6.5;

  // Pillar 1: Physical Vitality (Lagna) — 25%
  const lagnaSav = savForHouse(1);
  const llRatio = findPlanetBala(lagnaLord)?.ratio ?? 1;
  const llDig = lagnaLordPos?.dignity ?? "neutral";
  const p1 = clampPct(
    dignityScore(llDig) * 0.45 + Math.min(100, llRatio * 50) * 0.30 + Math.min(100, lagnaSav * 2.2) * 0.25,
  );

  // Pillar 2: Immunity & Prana (Sun) — 20%
  const sunRatio = findPlanetBala("Sun")?.ratio ?? 1;
  const sunBav = av.bav?.Sun?.[sun.sign_index - 1] ?? 4;
  const p2 = clampPct(
    dignityScore(sun.dignity) * 0.4 + Math.min(100, sunRatio * 55) * 0.35 + Math.min(100, sunBav * 14) * 0.25,
  );

  // Pillar 3: Mental Resilience (Moon) — 15%
  const moonRatio = findPlanetBala("Moon")?.ratio ?? 1;
  const sunMoonDiff = (moon.longitude - sun.longitude + 360) % 360;
  const isWaxing = sunMoonDiff < 180;
  const phaseLabel = lang === "hi" ? (isWaxing ? "शुक्ल" : "कृष्ण") : (isWaxing ? "Waxing" : "Waning");
  const sadePenalty = sade?.now?.sade_sati ? -8 : sade?.now?.dhaiya ? -4 : 0;
  const p3 = clampPct(
    dignityScore(moon.dignity) * 0.35 + Math.min(100, moonRatio * 55) * 0.45 + (isWaxing ? 72 : 52) * 0.2 + sadePenalty,
  );

  // Pillar 4: Disease Resistance (6th House) — 15%
  const sav6 = savForHouse(6);
  const p4 = clampPct(
    dignityScore(sixthLordPos?.dignity ?? "neutral") * 0.35 +
      Math.min(100, sav6 * 2.4) * 0.35 +
      Math.min(100, 35 + h6Rupas * 6) * 0.3,
  );

  // Pillar 5: Longevity Shield (8th & Saturn) — 15%
  const satRatio = findPlanetBala("Saturn")?.ratio ?? 1;
  const sav8 = savForHouse(8);
  const p5 = clampPct(
    dignityScore(saturn.dignity) * 0.3 + Math.min(100, satRatio * 52) * 0.4 + Math.min(100, sav8 * 2.1) * 0.3,
  );

  // Pillar 6: Shashtamsa (D6) Constitution — 10%
  const d6 = chart.vargas?.D6;
  const d6Mars = d6?.planets?.Mars ?? mars.sign;
  const d6Sun = d6?.planets?.Sun ?? sun.sign;
  const p6 = clampPct((dignityScore(mars.dignity) + dignityScore(sun.dignity)) / 2);

  const score = clampPct(
    p1 * 0.25 + p2 * 0.20 + p3 * 0.15 + p4 * 0.15 + p5 * 0.15 + p6 * 0.10,
  );
  const tone = pctTone(score);
  const grade =
    score >= 80
      ? lang === "hi" ? "उत्तम (मजबूत रोग-प्रतिरोध)" : "Strong Vitality"
      : score >= 68
        ? lang === "hi" ? "अच्छा (संतुलित स्वास्थ्य)" : "Good Immunity"
        : score >= 55
          ? lang === "hi" ? "मध्यम (दिनचर्या आवश्यक)" : "Moderate (Routine Care)"
          : lang === "hi" ? "संवेदनशील (विशेष ध्यान दें)" : "Sensitive (Preventive Care)";

  // Ayurvedic Prakriti inference from Lagna + Moon element
  const el1 = SIGN_ELEMENT[chart.lagna.sign];
  const el2 = SIGN_ELEMENT[moon.sign];
  const doshaOf = (el: "Fire" | "Earth" | "Air" | "Water") =>
    el === "Fire" ? "Pitta" : el === "Air" ? "Vata" : "Kapha";
  const dA = doshaOf(el1);
  const dB = doshaOf(el2);
  const prakriti = dA === dB
    ? (lang === "hi" ? (dA === "Pitta" ? "पित्त प्रधान" : dA === "Vata" ? "वात प्रधान" : "कफ प्रधान") : `${dA} Dominant`)
    : (lang === "hi" ? `${dA === "Pitta" ? "पित्त" : dA === "Vata" ? "वात" : "कफ"}-${dB === "Pitta" ? "पित्त" : dB === "Vata" ? "वात" : "कफ"} मिश्रित` : `${dA}–${dB} Dual`);

  const summary =
    lang === "hi"
      ? `लग्न (${chart.lagna.sign}), लग्नेश ${lagnaLord} (भाव ${lagnaLordPos?.house ?? 1}), सूर्य-चन्द्र बल तथा 6वें/8वें भाव के अष्टकवर्ग से आपका स्वास्थ्य सूचकांक ${score}/100 (${grade}) प्राप्त हुआ है।`
      : `Based on Lagna (${chart.lagna.sign}), Lagna Lord ${lagnaLord} (H${lagnaLordPos?.house ?? 1}), Sun/Moon ShadBala, and H6/H8 Ashtakavarga strength, your composite Health & Vitality Index is ${score}/100 (${grade}).`;

  const pillars: HealthPillar[] = [
    {
      id: "lagna",
      label: lang === "hi" ? "शारीरिक जीवनी शक्ति (लग्न)" : "Physical Vitality (Lagna)",
      score: p1,
      weight: 25,
      tone: pctTone(p1),
      detail:
        lang === "hi"
          ? `लग्नेश ${lagnaLord} (${llDig}) · षड्बल अनुपात ${llRatio.toFixed(2)} · H1 SAV ${lagnaSav}`
          : `Lagna Lord ${lagnaLord} (${llDig}) · Shad Bala ratio ${llRatio.toFixed(2)} · H1 SAV ${lagnaSav}`,
    },
    {
      id: "prana",
      label: lang === "hi" ? "प्रतिरक्षा और प्राण (सूर्य)" : "Immunity & Prana (Sun)",
      score: p2,
      weight: 20,
      tone: pctTone(p2),
      detail:
        lang === "hi"
          ? `सूर्य (${sun.dignity}) · षड्बल अनुपात ${sunRatio.toFixed(2)} · Sun BAV ${sunBav}`
          : `Sun (${sun.dignity}) · Shad Bala ratio ${sunRatio.toFixed(2)} · Sun BAV ${sunBav}`,
    },
    {
      id: "mind",
      label: lang === "hi" ? "मानसिक लचीलापन (चन्द्र)" : "Mental Resilience (Moon)",
      score: p3,
      weight: 15,
      tone: pctTone(p3),
      detail:
        lang === "hi"
          ? `चन्द्र (${moon.dignity}, ${phaseLabel}) · अनुपात ${moonRatio.toFixed(2)}`
          : `Moon (${moon.dignity}, ${phaseLabel}) · ratio ${moonRatio.toFixed(2)}`,
    },
    {
      id: "resistance",
      label: lang === "hi" ? "रोग प्रतिरोध (षष्ठ भाव)" : "Disease Resistance (6th House)",
      score: p4,
      weight: 15,
      tone: pctTone(p4),
      detail:
        lang === "hi"
          ? `षष्ठेश ${sixthLord} भाव ${sixthLordPos?.house ?? 6} · H6 SAV ${sav6} · भाव बल ${h6Rupas.toFixed(1)} रूप`
          : `6th Lord ${sixthLord} in H${sixthLordPos?.house ?? 6} · H6 SAV ${sav6} · Bhava Bala ${h6Rupas.toFixed(1)} Rupas`,
    },
    {
      id: "endurance",
      label: lang === "hi" ? "दीर्घायु कवच (अष्टम व शनि)" : "Longevity Shield (8th & Saturn)",
      score: p5,
      weight: 15,
      tone: pctTone(p5),
      detail:
        lang === "hi"
          ? `शनि अनुपात ${satRatio.toFixed(2)} · अष्टमेश ${eighthLord} · H8 SAV ${sav8}`
          : `Saturn ratio ${satRatio.toFixed(2)} · 8th Lord ${eighthLord} · H8 SAV ${sav8}`,
    },
    {
      id: "d6",
      label: lang === "hi" ? "षष्टांश (D6) संविधान" : "Shashtamsa (D6) Constitution",
      score: p6,
      weight: 10,
      tone: pctTone(p6),
      detail: `D6 Mars: ${d6Mars} · Sun: ${d6Sun}`,
    },
  ];

  const watchAreas: string[] = [];
  if (p2 < 68 || dA === "Pitta") {
    watchAreas.push(lang === "hi" ? "पाचन उष्णता, पित्त, अम्लता व नेत्र थकान से बचाव रखें।" : "Digestive heat/acidity, hydration, and eye rest during peak screen hours.");
  }
  if (p3 < 70 || dB === "Kapha") {
    watchAreas.push(lang === "hi" ? "नींद की नियमितता, साइनस/मौसमी बदलाव व मानसिक तनाव प्रबंधन।" : "Consistent sleep rhythm, seasonal cold/sinus care, and stress decompression.");
  }
  if (p5 < 68 || dA === "Vata" || dB === "Vata") {
    watchAreas.push(lang === "hi" ? "जोड़ों/कमर की लचक, हड्डी व स्नायु विश्राम पर ध्यान दें।" : "Joint flexibility, lower-back posture, and steady meal timing for Vata balance.");
  }
  if (watchAreas.length === 0) {
    watchAreas.push(lang === "hi" ? "कोई गंभीर कमज़ोरी संकेतित नहीं; मौसमी दिनचर्या बनाए रखें।" : "No major planetary strain flagged — preserve baseline resilience across seasons.");
  }

  const dailyHabits: BiList = {
    en: [
      "Morning sunlight walk + 10 mins slow Anulom-Vilom pranayama.",
      dA === "Pitta" || dB === "Pitta" ? "Favor cooling hydrating meals; limit late-night spice and fried food." : "Prefer freshly cooked warm meals at consistent daytime hours.",
      "Maintain 7–8 hours sleep with digital wind-down 30 minutes prior.",
    ],
    hi: [
      "प्रातः 15 मिनट ताज़ी हवा में टहलना व 10 मिनट अनुलोम-विलोम प्राणायाम।",
      dA === "Pitta" || dB === "Pitta" ? "ताज़ा व सुपाच्य भोजन लें; रात में अधिक मिर्च-तला भोजन न करें।" : "नियमित समय पर ताज़ा और हल्का गर्म भोजन लें।",
      "प्रतिदिन 7–8 घंटे नियमित निद्रा व सोने से 30 मिनट पहले स्क्रीन विश्राम।",
    ],
  };

  return {
    score,
    grade,
    tone,
    prakriti,
    summary,
    pillars,
    watchAreas,
    dailyHabits: dailyHabits[lang],
  };
}
