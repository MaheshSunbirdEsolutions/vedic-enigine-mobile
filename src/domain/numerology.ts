import type { Kundli, Lang } from "@/types/api";

export type NumDigit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type NumTone = "good" | "mixed" | "bad";

type Bi = { en: string; hi: string };
type BiList = { en: string[]; hi: string[] };

const CHALDEAN_MAP: Record<string, number> = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1,
  B: 2, K: 2, R: 2,
  C: 3, G: 3, L: 3, S: 3,
  D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5,
  U: 6, V: 6, W: 6,
  O: 7, Z: 7,
  F: 8, P: 8,
};

const PYTHAGOREAN_MAP: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, I: 9,
  J: 1, K: 2, L: 3, M: 4, N: 5, O: 6, P: 7, Q: 8, R: 9,
  S: 1, T: 2, U: 3, V: 4, W: 5, X: 6, Y: 7, Z: 8,
};

export function reduceToDigit(n: number): NumDigit {
  let x = Math.abs(Math.trunc(n));
  if (x === 0) return 9;
  while (x > 9) {
    let sum = 0;
    while (x > 0) {
      sum += x % 10;
      x = Math.floor(x / 10);
    }
    x = sum;
  }
  return (x >= 1 && x <= 9 ? x : 1) as NumDigit;
}

export function sumAllDigits(text: string): number {
  let total = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 48 && code <= 57) total += code - 48;
  }
  return total;
}

export function parseBirthDate(datetimeLocal: string): { year: number; month: number; day: number; formatted: string } {
  const datePart = String(datetimeLocal || "").slice(0, 10);
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(datePart);
  if (!m) {
    return { year: 2000, month: 1, day: 1, formatted: datePart || "—" };
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const dd = String(day).padStart(2, "0");
  const mm = String(month).padStart(2, "0");
  return { year, month, day, formatted: `${dd}-${mm}-${year}` };
}

type NumberProfile = {
  planet: Bi;
  deity: Bi;
  gem: Bi;
  metal: Bi;
  friendly: NumDigit[];
  neutral: NumDigit[];
  enemy: NumDigit[];
  luckyDates: number[];
  luckyDays: BiList;
  luckyColors: BiList;
  avoidColors: BiList;
  direction: Bi;
  favourableMonths: BiList;
  places: BiList;
  bestTime: Bi;
  radicalSummary: Bi;
  strengths: BiList;
  cautions: BiList;
  destinySummary: Bi;
  healthRisks: BiList;
  healthAdvice: BiList;
  careerFields: BiList;
  workStyle: Bi;
  fastDay: Bi;
  fastPractice: Bi;
  mantra: string;
  charities: BiList;
  remedies: BiList;
};

const PROFILES: Record<NumDigit, NumberProfile> = {
  1: {
    planet: { en: "Sun", hi: "सूर्य" },
    deity: { en: "Lord Surya (Sun God)", hi: "भगवान सूर्य" },
    gem: { en: "Ruby (Manik)", hi: "माणिक्य" },
    metal: { en: "Gold / Copper", hi: "सोना / ताँबा" },
    friendly: [1, 2, 3, 5, 9],
    neutral: [4, 7],
    enemy: [6, 8],
    luckyDates: [1, 10, 19, 28],
    luckyDays: { en: ["Sunday", "Monday", "Thursday"], hi: ["रविवार", "सोमवार", "गुरुवार"] },
    luckyColors: { en: ["Gold", "Saffron", "Light Yellow", "Copper"], hi: ["सुनहरा", "केसरिया", "हल्का पीला", "ताम्र"] },
    avoidColors: { en: ["Black", "Dark Blue"], hi: ["काला", "गहरा नीला"] },
    direction: { en: "East", hi: "पूर्व" },
    favourableMonths: {
      en: ["Mid-March to Mid-April", "Mid-July to Mid-August", "Mid-November to Mid-December"],
      hi: ["मध्य मार्च से मध्य अप्रैल", "मध्य जुलाई से मध्य अगस्त", "मध्य नवंबर से मध्य दिसंबर"],
    },
    places: {
      en: ["East-facing homes & sunlit workspaces", "Open plateaus, government hubs & capital cities"],
      hi: ["पूर्वमुखी घर व धूपदार कार्यस्थल", "खुले ऊँचे स्थान, प्रशासनिक केंद्र व राजधानी शहर"],
    },
    bestTime: { en: "Sunrise hours & morning before noon", hi: "सूर्योदय काल व दोपहर से पूर्व का समय" },
    radicalSummary: {
      en: "Ruled by the Sun, Mulank 1 confers natural leadership, dignity, originality, and decisive willpower. You prefer taking initiative rather than following crowds and excel when given clear authority.",
      hi: "सूर्य द्वारा शासित मूलांक 1 स्वाभाविक नेतृत्व, आत्मसम्मान, मौलिक सोच और दृढ़ इच्छाशक्ति देता है। आप भीड़ का अनुसरण करने के बजाय पहल करना पसंद करते हैं और स्वतंत्र अधिकार मिलने पर श्रेष्ठ प्रदर्शन करते हैं।",
    },
    strengths: {
      en: ["Independent judgment and executive courage", "High self-respect and clarity of purpose", "Loyal mentor to family and team"],
      hi: ["स्वतंत्र निर्णय व प्रशासनिक साहस", "उच्च आत्मसम्मान व लक्ष्य की स्पष्टता", "परिवार व टीम के लिए निष्ठावान मार्गदर्शक"],
    },
    cautions: {
      en: ["Guard against stubbornness or ego clashes", "Share credit generously to build lasting allies"],
      hi: ["हठ या अहं के टकराव से बचें", "स्थायी सहयोग के लिए दूसरों को भी श्रेय दें"],
    },
    destinySummary: {
      en: "Destiny 1 calls you toward self-made achievement, pioneering ventures, and visible public or institutional responsibility over the course of life.",
      hi: "भाग्यांक 1 जीवन भर स्व-निर्मित उपलब्धियों, नई पहलों और समाज या संस्था में प्रमुख उत्तरदायित्व की ओर प्रेरित करता है।",
    },
    healthRisks: {
      en: ["Eyesight strain & headaches", "Blood pressure & cardiac heat", "Sunburn or digestive acidity"],
      hi: ["नेत्र थकान व सिरदर्द", "रक्तचाप व हृदय की उष्णता", "धूप से एलर्जी या अम्लता"],
    },
    healthAdvice: {
      en: ["Morning walk in gentle sunlight", "Hydrate well and limit excess salt & spicy foods", "Practice slow breathing to cool pitta"],
      hi: ["प्रातः हल्की धूप में टहलें", "पर्याप्त जल पिएँ तथा अधिक नमक व तीखे भोजन से बचें", "पित्त शांत रखने हेतु शीतली/अनुुलोम-विलोम प्राणायाम करें"],
    },
    careerFields: {
      en: ["Administration & civil services", "Executive leadership & entrepreneurship", "Engineering, surgery, solar/energy & defense"],
      hi: ["प्रशासन व सिविल सेवा", "उच्च प्रबंधन व उद्यमिता", "इंजीनियरिंग, शल्य-चिकित्सा, ऊर्जा व रक्षा क्षेत्र"],
    },
    workStyle: {
      en: "Thrives in decision-making roles with autonomy rather than subordinate micro-managed posts.",
      hi: "सूक्ष्म नियंत्रण वाले अधीनस्थ कार्यों की अपेक्षा स्वायत्त और निर्णयकारी भूमिकाओं में सर्वाधिक फलते हैं।",
    },
    fastDay: { en: "Sunday", hi: "रविवार" },
    fastPractice: {
      en: "Offer water to the rising Sun (Surya Arghya) in a copper vessel and eat one salt-free meal on Sundays when feasible.",
      hi: "ताँबे के लोटे से उगते सूर्य को अर्घ्य दें और संभव हो तो रविवार को बिना नमक का सात्विक भोजन करें।",
    },
    mantra: "ॐ घृणि सूर्याय नमः (Om Ghrini Suryaya Namah)",
    charities: {
      en: ["Wheat, jaggery (gud), copper utensils", "Saffron/red clothes on Sundays"],
      hi: ["गेहूँ, गुड़ व ताँबे का पात्र", "रविवार को केसरिया/लाल वस्त्र का दान"],
    },
    remedies: {
      en: ["Carry a small square of copper or wear gold on the ring finger", "Keep a glass of water by your bedside only on doctor-safe advice and stay respectful toward father/elders"],
      hi: ["ताँबे का छोटा टुकड़ा पास रखें या अनामिका में स्वर्ण धारण करें", "पिता व गुरुजनों का सम्मान करें तथा सूर्योदय से पूर्व उठने का अभ्यास रखें"],
    },
  },
  2: {
    planet: { en: "Moon", hi: "चन्द्रमा" },
    deity: { en: "Lord Shiva & Goddess Parvati", hi: "भगवान शिव व माता पार्वती" },
    gem: { en: "Pearl (Moti)", hi: "मोती" },
    metal: { en: "Silver", hi: "चाँदी" },
    friendly: [1, 2, 3, 5],
    neutral: [4, 7],
    enemy: [8, 9],
    luckyDates: [2, 11, 20, 29],
    luckyDays: { en: ["Monday", "Sunday", "Friday"], hi: ["सोमवार", "रविवार", "शुक्रवार"] },
    luckyColors: { en: ["White", "Cream", "Light Green", "Silver"], hi: ["सफ़ेद", "क्रीम", "हल्का हरा", "चाँदी जैसा"] },
    avoidColors: { en: ["Crimson Red", "Pitch Black"], hi: ["गहरा लाल", "गहरा काला"] },
    direction: { en: "North-West", hi: "वायव्य (उत्तर-पश्चिम)" },
    favourableMonths: {
      en: ["Mid-May to Mid-June", "Mid-June to Mid-July", "Mid-October to Mid-November"],
      hi: ["मध्य मई से मध्य जून", "मध्य जून से मध्य जुलाई", "मध्य अक्टूबर से मध्य नवंबर"],
    },
    places: {
      en: ["Coastal towns, riverbanks & lakefront areas", "Peaceful green neighbourhoods with gardens"],
      hi: ["समुद्रतट, नदी व झील के निकट के स्थान", "बाग-बगीचों वाले शांत हरे क्षेत्र"],
    },
    bestTime: { en: "Early evening, dusk & full-moon fortnight", hi: "प्रदोष वेला (संध्या) व शुक्ल पक्ष" },
    radicalSummary: {
      en: "Ruled by the Moon, Mulank 2 grants emotional depth, diplomacy, artistic sensitivity, and strong intuition. You connect effortlessly with people and resolve conflicts gracefully.",
      hi: "चन्द्रमा द्वारा शासित मूलांक 2 भावनात्मक संवेदनशीलता, कूटनीति, कलात्मक रुचि और तीव्र अंतर्ज्ञान देता है। आप लोगों से सहजता से जुड़ते हैं और विवादों को शांति से सुलझाते हैं।",
    },
    strengths: {
      en: ["Gentle persuasion and peacemaking skill", "Imaginative mind and refined taste", "Nurturing and loyal partner"],
      hi: ["मधुर संवाद व मध्यस्थता की क्षमता", "कल्पनाशील मस्तिष्क व सुरुचिपूर्ण दृष्टिकोण", "स्नेही व निष्ठावान साथी"],
    },
    cautions: {
      en: ["Avoid over-worrying or mood swings during stress", "Build steady routines to support follow-through"],
      hi: ["तनाव में अनावश्यक चिंता या मनोदशा के उतार-चढ़ाव से बचें", "काम पूर्ण करने हेतु नियमित दिनचर्या बनाएँ"],
    },
    destinySummary: {
      en: "Destiny 2 favours partnerships, advisory roles, creative arts, public relations, and steady growth achieved through cooperation.",
      hi: "भाग्यांक 2 साझेदारी, परामर्श, रचनात्मक कला, जनसंपर्क और सहयोग के माध्यम से निरंतर उन्नति दिलाता है।",
    },
    healthRisks: {
      en: ["Colds, sinus & respiratory sensitivity", "Digestive sluggishness & water retention", "Sleep disturbance from mental restlessness"],
      hi: ["सर्दी-जुकाम व साइनस संवेदनशीलता", "पाचन मंद होना व कफ-प्रकृति", "मानसिक चंचलता से अनिद्रा"],
    },
    healthAdvice: {
      en: ["Prefer warm, freshly cooked meals", "Keep feet warm and avoid icy drinks late at night", "Evening meditation or pranayama stabilizes sleep"],
      hi: ["ताज़ा व सुपाच्य गर्म भोजन लें", "रात्रि में अत्यंत ठंडे पेय से बचें", "शाम को ध्यान व प्राणायाम से नींद गहरी करें"],
    },
    careerFields: {
      en: ["Hospitality, travel, dairy & liquids/beverages", "Psychology, nursing, HR & counselling", "Music, design, writing & diplomacy"],
      hi: ["आतिथ्य, पर्यटन व पेय/दुग्ध व्यवसाय", "मनोविज्ञान, चिकित्सा सेवा, मानव संसाधन व परामर्श", "संगीत, डिज़ाइन, लेखन व कूटनीति"],
    },
    workStyle: {
      en: "Excels in collaborative environments and client-facing roles where empathy matters.",
      hi: "सहयोगपूर्ण वातावरण तथा जनसंपर्क से जुड़े कार्यों में विशेष सफलता मिलती है।",
    },
    fastDay: { en: "Monday", hi: "सोमवार" },
    fastPractice: {
      en: "Observe Monday fast or eat a simple evening milk-and-fruit meal after worshipping Lord Shiva.",
      hi: "सोमवार का व्रत रखें या भगवान शिव की पूजा के पश्चात दूध-फलाहार लें।",
    },
    mantra: "ॐ सों सोमाय नमः (Om Som Somaya Namah)",
    charities: {
      en: ["Rice, milk, white sweets (kheer/misri)", "White cloth or silver to the needy on Mondays"],
      hi: ["चावल, दूध, मिश्री या सफ़ेद मिठाई", "सोमवार को सफ़ेद वस्त्र का दान"],
    },
    remedies: {
      en: ["Drink water from a silver cup or wear a silver ring/chain", "Respect mother and elderly women; seek their blessings"],
      hi: ["चाँदी के गिलास में जल पिएँ या चाँदी धारण करें", "माता व वृद्ध स्त्रियों का सम्मान कर आशीर्वाद लें"],
    },
  },
  3: {
    planet: { en: "Jupiter", hi: "बृहस्पति (गुरु)" },
    deity: { en: "Lord Vishnu / Dakshinamurthy", hi: "भगवान विष्णु / बृहस्पति देव" },
    gem: { en: "Yellow Sapphire (Pukhraj)", hi: "पुखराज" },
    metal: { en: "Gold", hi: "सोना" },
    friendly: [1, 2, 3, 9],
    neutral: [4, 7, 8],
    enemy: [5, 6],
    luckyDates: [3, 12, 21, 30],
    luckyDays: { en: ["Thursday", "Tuesday", "Monday"], hi: ["गुरुवार", "मंगलवार", "सोमवार"] },
    luckyColors: { en: ["Yellow", "Saffron", "Warm Cream", "Gold"], hi: ["पीला", "केसरिया", "क्रीम", "सुनहरा"] },
    avoidColors: { en: ["Dark Green", "Charcoal"], hi: ["गहरा हरा", "गहरा स्लेटी"] },
    direction: { en: "North-East", hi: "ईशान (उत्तर-पूर्व)" },
    favourableMonths: {
      en: ["Mid-February to Mid-March", "Mid-November to Mid-December", "Mid-May to Mid-June"],
      hi: ["मध्य फ़रवरी से मध्य मार्च", "मध्य नवंबर से मध्य दिसंबर", "मध्य मई से मध्य जून"],
    },
    places: {
      en: ["University towns, temple/cultural cities & North-East zones", "Bright, spacious rooms with books"],
      hi: ["विश्वविद्यालय नगर, धार्मिक/सांस्कृतिक केंद्र व ईशान दिशा", "पुस्तकों से सुसज्जित खुला व स्वच्छ कक्ष"],
    },
    bestTime: { en: "Morning sunrise to mid-morning", hi: "प्रातःकाल व पूर्वाह्न" },
    radicalSummary: {
      en: "Ruled by Jupiter, Mulank 3 brings wisdom, optimism, teaching talent, and ethical ambition. You seek meaningful growth, knowledge, and respected standing.",
      hi: "गुरु द्वारा शासित मूलांक 3 विवेक, आशावाद, शिक्षण-कौशल और नैतिक महत्वाकांक्षा प्रदान करता है। आप ज्ञान, सार्थक प्रगति और सम्मानजनक प्रतिष्ठा को महत्व देते हैं।",
    },
    strengths: {
      en: ["Clear judgement and inspiring articulation", "Disciplined expansion and financial foresight", "Generous spirit with steady values"],
      hi: ["स्पष्ट विवेक व प्रेरक वाणी", "अनुशासित विस्तार व आर्थिक दूरदर्शिता", "उदार स्वभाव व स्थिर सिद्धांत"],
    },
    cautions: {
      en: ["Avoid over-promising or taking on too many projects at once", "Keep promises realistic and rest your voice"],
      hi: ["एक साथ बहुत अधिक दायित्व न लें", "व्यावहारिक वादे ही करें और स्वयं को अधिक थकाएँ नहीं"],
    },
    destinySummary: {
      en: "Destiny 3 points toward authority in education, law, finance, publishing, mentoring, and advisory institutions.",
      hi: "भाग्यांक 3 शिक्षा, विधि, वित्त, प्रकाशन, मार्गदर्शन व परामर्श क्षेत्रों में उच्च प्रतिष्ठा का संकेत देता है।",
    },
    healthRisks: {
      en: ["Liver & lipid metabolism sensitivity", "Weight gain if sedentary", "Throat or sciatic nerve fatigue"],
      hi: ["यकृत (लिवर) व चयापचय की संवेदनशीलता", "निष्क्रियता से वजन बढ़ना", "गले या कमर-नस (सियाटिका) में खिंचाव"],
    },
    healthAdvice: {
      en: ["Keep sugar & fried foods moderate", "Daily brisk walking and stretching", "Include turmeric & warm water in routine"],
      hi: ["मीठे व तले भोजन का संयमित सेवन करें", "नियमित तेज़ चाल से टहलना व स्ट्रेचिंग करें", "दिनचर्या में हल्दी व गुनगुने जल का उपयोग रखें"],
    },
    careerFields: {
      en: ["Teaching, academia & training", "Law, banking, wealth advisory & audit", "Publishing, spiritual leadership & administration"],
      hi: ["शिक्षण, शोध व प्रशिक्षण", "कानून, बैंकिंग, वित्त परामर्श व लेखा", "प्रकाशन, आध्यात्मिक मार्गदर्शन व प्रशासन"],
    },
    workStyle: {
      en: "Natural mentor and strategist who performs best when trusted to guide teams and standards.",
      hi: "टीम का मार्गदर्शन करने और नीतियाँ बनाने में स्वाभाविक दक्षता रहती है।",
    },
    fastDay: { en: "Thursday", hi: "गुरुवार" },
    fastPractice: {
      en: "Wear yellow on Thursdays, offer chana dal/jaggery at a temple or water a banana tree.",
      hi: "गुरुवार को पीले वस्त्र धारण करें, चने की दाल व गुड़ अर्पित करें या केले के वृक्ष में जल दें।",
    },
    mantra: "ॐ बृं बृहस्पतये नमः (Om Brim Brihaspataye Namah)",
    charities: {
      en: ["Yellow lentils (chana dal), turmeric, bananas", "Books or stationery to students"],
      hi: ["चने की दाल, हल्दी, केला व पीला वस्त्र", "विद्यार्थियों को पुस्तकें या लेखन-सामग्री"],
    },
    remedies: {
      en: ["Apply a mild saffron/turmeric tilak on forehead or neck", "Respect teachers and elders; keep study desk clutter-free"],
      hi: ["माथे पर हल्दी या केसर का तिलक लगाएँ", "गुरुजनों का आदर करें व अध्ययन-स्थल स्वच्छ रखें"],
    },
  },
  4: {
    planet: { en: "Rahu", hi: "राहु" },
    deity: { en: "Lord Bhairava / Goddess Durga", hi: "भगवान भैरव / माँ दुर्गा" },
    gem: { en: "Hessonite (Gomed) — only on expert review", hi: "गोमेद — विशेषज्ञ परामर्श के बाद" },
    metal: { en: "Mixed alloy / Steel", hi: "मिश्रित धातु / इस्पात" },
    friendly: [1, 5, 6, 8],
    neutral: [2, 3, 7],
    enemy: [4, 9],
    luckyDates: [4, 13, 22, 31],
    luckyDays: { en: ["Saturday", "Wednesday", "Sunday"], hi: ["शनिवार", "बुधवार", "रविवार"] },
    luckyColors: { en: ["Electric Blue", "Light Grey", "Khaki", "Off-White"], hi: ["आसमानी नीला", "हल्का स्लेटी", "खाकी", "हल्का सफ़ेद"] },
    avoidColors: { en: ["Deep Black", "Fiery Red"], hi: ["गहरा काला", "चटक लाल"] },
    direction: { en: "South-West", hi: "नैऋत्य (दक्षिण-पश्चिम)" },
    favourableMonths: {
      en: ["Mid-January to Mid-February", "Mid-May to Mid-June", "Mid-August to Mid-September"],
      hi: ["मध्य जनवरी से मध्य फ़रवरी", "मध्य मई से मध्य जून", "मध्य अगस्त से मध्य सितंबर"],
    },
    places: {
      en: ["Modern industrial/tech cities & cosmopolitan hubs", "Organized South-West workspaces with clear structure"],
      hi: ["आधुनिक तकनीक/औद्योगिक नगर व महानगर", "सुव्यवस्थित नैऋत्य दिशा वाला कार्यक्षेत्र"],
    },
    bestTime: { en: "Late afternoon & planned focused blocks", hi: "अपराह्न व सुव्यवस्थित एकाग्र समय" },
    radicalSummary: {
      en: "Associated with Rahu, Mulank 4 brings sharp practicality, unconventional insight, technical mastery, and steady persistence through sudden shifts.",
      hi: "राहु से प्रभावित मूलांक 4 तीव्र व्यावहारिकता, लीक से हटकर सोच, तकनीकी दक्षता और आकस्मिक बदलावों में भी स्थिर धैर्य देता है।",
    },
    strengths: {
      en: ["Original problem-solving under pressure", "Detail-oriented builder & systems thinker", "Loyal to close friends once trust is earned"],
      hi: ["दबाव में भी मौलिक समाधान खोजने की क्षमता", "बारीकियों पर ध्यान व सिस्टम-निर्माण", "विश्वास बनने पर गहरी मित्रता"],
    },
    cautions: {
      en: ["Avoid unnecessary arguments or abrupt changes without backup", "Guard against overthinking before major choices"],
      hi: ["अनावश्यक विवाद व बिना तैयारी अचानक बदलाव से बचें", "बड़े निर्णयों में अति-चिंतन से बचें"],
    },
    destinySummary: {
      en: "Destiny 4 rewards methodical building, technology, architecture, research, and turning bold ideas into durable systems.",
      hi: "भाग्यांक 4 व्यवस्थित निर्माण, तकनीक, वास्तुकला, शोध और नए विचारों को ठोस रूप देने में सफलता दिलाता है।",
    },
    healthRisks: {
      en: ["Nerve & joint stiffness", "Blood pressure swings & digestive gas", "Diagnostic clarity matters — don't ignore subtle symptoms"],
      hi: ["नसों व जोड़ों में जकड़न", "रक्तचाप में उतार-चढ़ाव व वायु विकार", "छोटे लक्षणों की अनदेखी न करें — समय पर जाँच कराएँ"],
    },
    healthAdvice: {
      en: ["Maintain consistent meal and sleep timings", "Include fresh greens and light evening walks", "Avoid stimulants late in the day"],
      hi: ["भोजन व शयन का समय नियमित रखें", "ताज़ी हरी सब्ज़ियाँ लें व शाम को टहलें", "शाम को चाय/कॉफी अधिक न लें"],
    },
    careerFields: {
      en: ["Software, electronics, aviation & engineering", "Research, analytics & journalism", "Contracting, architecture & logistics"],
      hi: ["सॉफ्टवेयर, इलेक्ट्रॉनिक्स, विमानन व अभियांत्रिकी", "शोध, डेटा विश्लेषण व पत्रकारिता", "निर्माण-ठेका, वास्तुकला व लॉजिस्टिक्स"],
    },
    workStyle: {
      en: "Excels when designing systems, debugging complex problems, and managing technical operations.",
      hi: "जटिल समस्याओं को सुलझाने और तकनीकी संचालन सँभालने में विशिष्ट दक्षता रहती है।",
    },
    fastDay: { en: "Saturday or Wednesday", hi: "शनिवार या बुधवार" },
    fastPractice: {
      en: "Keep mind calm on Saturdays; feed birds/stray dogs and chant Lord Ganesha or Durga prayers.",
      hi: "शनिवार को मन शांत रखें, पक्षियों या श्वान को भोजन दें तथा गणेश जी या माँ दुर्गा का स्मरण करें।",
    },
    mantra: "ॐ गं गणपतये नमः / ॐ रां राहवे नमः (Om Gam Ganapataye Namah)",
    charities: {
      en: ["Whole urad, black/white sesame, coconut", "Footwear or blankets to sanitation/manual workers"],
      hi: ["साबुत उड़द, तिल व नारियल", "श्रमजीवियों को कंबल या जूते-चप्पल दान"],
    },
    remedies: {
      en: ["Keep a clean silver piece or square in pocket/wallet", "Keep home clutter-free, especially the South-West corner"],
      hi: ["जेब या पर्स में चाँदी का छोटा चौकोर टुकड़ा रखें", "घर विशेषकर नैऋत्य कोने को साफ-सुथरा रखें"],
    },
  },
  5: {
    planet: { en: "Mercury", hi: "बुध" },
    deity: { en: "Lord Ganesha & Lord Vishnu", hi: "भगवान गणेश व भगवान विष्णु" },
    gem: { en: "Emerald (Panna)", hi: "पन्ना" },
    metal: { en: "Bronze / Gold", hi: "काँसा / सोना" },
    friendly: [1, 2, 5, 6],
    neutral: [4, 7, 8, 9],
    enemy: [3],
    luckyDates: [5, 14, 23],
    luckyDays: { en: ["Wednesday", "Friday", "Saturday"], hi: ["बुधवार", "शुक्रवार", "शनिवार"] },
    luckyColors: { en: ["Leaf Green", "Cream", "Light Grey", "White"], hi: ["हरा", "क्रीम", "हल्का स्लेटी", "सफ़ेद"] },
    avoidColors: { en: ["Very Dark shades"], hi: ["अत्यंत गहरे रंग"] },
    direction: { en: "North", hi: "उत्तर" },
    favourableMonths: {
      en: ["Mid-May to Mid-June", "Mid-August to Mid-September", "Mid-November to Mid-December"],
      hi: ["मध्य मई से मध्य जून", "मध्य अगस्त से मध्य सितंबर", "मध्य नवंबर से मध्य दिसंबर"],
    },
    places: {
      en: ["Commercial centres, market hubs & North-facing spaces", "Lively, well-connected cities"],
      hi: ["व्यापारिक केंद्र, बाज़ार व उत्तरमुखी स्थान", "सक्रिय और सुगम यातायात वाले शहर"],
    },
    bestTime: { en: "Mid-morning to afternoon", hi: "पूर्वाह्न से दोपहर तक" },
    radicalSummary: {
      en: "Ruled by Mercury, Mulank 5 brings brisk intelligence, persuasive speech, business acumen, and adaptability. You grasp trends quickly and thrive on variety.",
      hi: "बुध द्वारा शासित मूलांक 5 तीव्र बुद्धि, प्रभावी संवाद, व्यापारिक सूझबूझ और परिस्थितियों के अनुरूप ढलने की कला देता है। आप नए अवसरों को शीघ्र पहचानते हैं।",
    },
    strengths: {
      en: ["Quick wit and commercial calculation", "Versatile across industries and social circles", "Calm and witty under pressure"],
      hi: ["हाजिरजवाबी व त्वरित गणना-बुद्धि", "विविध क्षेत्रों व लोगों के बीच सहज समायोजन", "दबाव में भी शांत व विनोदी स्वभाव"],
    },
    cautions: {
      en: ["Watch scattered focus — finish one priority before chasing the next", "Double-check contracts and fine print"],
      hi: ["ध्यान बिखरने से बचाएँ — एक काम पूरा करके दूसरा उठाएँ", "अनुबंध व दस्तावेज़ ध्यानपूर्वक पढ़ें"],
    },
    destinySummary: {
      en: "Destiny 5 brings growth through trade, media, communication, travel, brokerage, technology, and multi-channel ventures.",
      hi: "भाग्यांक 5 व्यापार, मीडिया, संचार, यात्रा, तकनीक और बहुआयामी उपक्रमों से उन्नति दिलाता है।",
    },
    healthRisks: {
      en: ["Mental fatigue & nervous tension", "Skin sensitivity & digestion irregularity", "Insomnia from late-night screen work"],
      hi: ["मानसिक थकान व स्नायु तनाव", "त्वचा संवेदनशीलता व अनियमित पाचन", "देर रात स्क्रीन के कारण अनिद्रा"],
    },
    healthAdvice: {
      en: ["Include soaked moong/greens and adequate B-vitamins", "Take short breaks away from screens", "Gentle evening walk calms the nervous system"],
      hi: ["अंकुरित मूँग व हरी पत्तेदार सब्ज़ियाँ आहार में रखें", "काम के बीच स्क्रीन से छोटे विश्राम लें", "शाम को टहलने से स्नायु तंत्र शांत होता है"],
    },
    careerFields: {
      en: ["Commerce, trading, stock markets & brokerage", "Marketing, journalism, writing & telecom", "IT, logistics, tourism & consultancy"],
      hi: ["व्यापार, वाणिज्य, शेयर बाज़ार व दलाली", "मार्केटिंग, पत्रकारिता, लेखन व दूरसंचार", "आईटी, पर्यटन, लॉजिस्टिक्स व परामर्श"],
    },
    workStyle: {
      en: "Fast-moving negotiator and communicator who dislikes rigid monotony.",
      hi: "तेज़ गति वाले वार्ताकार और संचारक, जिन्हें एकरसता पसंद नहीं होती।",
    },
    fastDay: { en: "Wednesday", hi: "बुधवार" },
    fastPractice: {
      en: "Offer green durva grass to Lord Ganesha and feed green fodder to cows on Wednesdays.",
      hi: "बुधवार को श्री गणेश जी को दूर्वा अर्पित करें और गौमाता को हरा चारा खिलाएँ।",
    },
    mantra: "ॐ बुं बुधाय नमः (Om Bum Budhaya Namah)",
    charities: {
      en: ["Green moong dal, spinach/fodder", "Notebooks or green clothing on Wednesdays"],
      hi: ["हरी मूँग की दाल, पालक/हरा चारा", "बुधवार को कॉपियाँ या हरे वस्त्र दान"],
    },
    remedies: {
      en: ["Keep plants or green accents at your work desk", "Use a silver pen or keep a small copper coin/green handkerchief when closing deals"],
      hi: ["कार्य डेस्क पर हरा पौधा रखें", "बुधवार को गणेश जी का स्मरण कर महत्वपूर्ण कार्य प्रारंभ करें"],
    },
  },
  6: {
    planet: { en: "Venus", hi: "शुक्र" },
    deity: { en: "Goddess Lakshmi & Maa Santoshi", hi: "माँ लक्ष्मी व संतोषी माता" },
    gem: { en: "Diamond / White Zircon / Opal", hi: "हीरा / सफेद ज़रकन / ओपल" },
    metal: { en: "Silver / Platinum", hi: "चाँदी / प्लैटिनम" },
    friendly: [4, 5, 6, 8],
    neutral: [2, 7, 9],
    enemy: [1, 3],
    luckyDates: [6, 15, 24],
    luckyDays: { en: ["Friday", "Wednesday", "Saturday"], hi: ["शुक्रवार", "बुधवार", "शनिवार"] },
    luckyColors: { en: ["Pure White", "Sky Blue", "Pastel Pink", "Cream"], hi: ["सफ़ेद", "आसमानी", "हल्का गुलाबी", "क्रीम"] },
    avoidColors: { en: ["Harsh Red", "Muddy Yellow"], hi: ["गहरा लाल", "गंदा पीला"] },
    direction: { en: "South-East", hi: "आग्नेय (दक्षिण-पूर्व)" },
    favourableMonths: {
      en: ["Mid-April to Mid-May", "Mid-September to Mid-October", "Mid-January to Mid-February"],
      hi: ["मध्य अप्रैल से मध्य मई", "मध्य सितंबर से मध्य अक्टूबर", "मध्य जनवरी से मध्य फ़रवरी"],
    },
    places: {
      en: ["Aesthetic homes, cultural districts & South-East brightness", "Clean, harmonious spaces with music or flowers"],
      hi: ["सुसज्जित घर, कलात्मक क्षेत्र व आग्नेय दिशा", "स्वच्छ, शांत व पुष्प-सुगंधित वातावरण"],
    },
    bestTime: { en: "Late morning & pleasant evening hours", hi: "पूर्वाह्न के उत्तरार्ध व संध्या समय" },
    radicalSummary: {
      en: "Ruled by Venus, Mulank 6 bestows charm, refined aesthetics, social grace, and a desire for comfort, harmony, and beauty in life.",
      hi: "शुक्र द्वारा शासित मूलांक 6 आकर्षण, सुरुचिपूर्ण सौंदर्यबोध, सामाजिक सौम्यता तथा जीवन में सुख-शांति व समृद्धि की चाह प्रदान करता है।",
    },
    strengths: {
      en: ["Magnetic diplomacy and warm hospitality", "Creative eye for design, quality & luxury", "Devoted family caretaker"],
      hi: ["मधुर व्यवहार व श्रेष्ठ आतिथ्य-सत्कार", "डिज़ाइन, गुणवत्ता व कला की गहरी समझ", "परिवार के प्रति समर्पित व स्नेही"],
    },
    cautions: {
      en: ["Avoid overspending on impulse luxuries", "Don't neglect practical boundaries to please everyone"],
      hi: ["आवेग में आकर विलासिता पर अधिक व्यय से बचें", "सबको प्रसन्न रखने के चक्कर में अपनी सीमाएँ न भूलें"],
    },
    destinySummary: {
      en: "Destiny 6 attracts prosperity through creative arts, hospitality, luxury retail, finance, architecture, and harmonious partnerships.",
      hi: "भाग्यांक 6 कला, आतिथ्य, सौंदर्य/परिधान, वित्त, वास्तुकला और सुखद साझेदारियों के माध्यम से समृद्धि दिलाता है।",
    },
    healthRisks: {
      en: ["Throat, sugar & hormonal/kidney balance", "Lethargy from rich sweets", "Lower-back strain"],
      hi: ["गला, शर्करा (शुगर) व हार्मोन/किडनी संतुलन", "अधिक मीठे व गरिष्ठ भोजन से आलस्य", "कमर के निचले भाग में खिंचाव"],
    },
    healthAdvice: {
      en: ["Moderate refined sweets & late-night desserts", "Stay hydrated with plain water", "Keep regular light cardio"],
      hi: ["मीठे व तला-भुना भोजन सीमित रखें", "पर्याप्त सादा जल पिएँ", "नियमित हल्का व्यायाम या नृत्य/टहलना अपनाएँ"],
    },
    careerFields: {
      en: ["Fashion, jewellery, interiors & cosmetics", "Film, music, photography & hospitality", "Banking, real estate & wellness services"],
      hi: ["फ़ैशन, आभूषण, इंटीरियर व सौंदर्य उद्योग", "फ़िल्म, संगीत, फोटोग्राफी व होटल व्यवसाय", "बैंकिंग, रियल एस्टेट व वेलनेस सेवाएँ"],
    },
    workStyle: {
      en: "Polishes presentation and client experience to turn ordinary offerings into sought-after brands.",
      hi: "प्रस्तुति व ग्राहक-अनुभव को निखारकर किसी भी कार्य को आकर्षक बना देते हैं।",
    },
    fastDay: { en: "Friday", hi: "शुक्रवार" },
    fastPractice: {
      en: "Wear clean white/cream on Fridays, worship Goddess Lakshmi and offer kheer or white sweets to family/girls.",
      hi: "शुक्रवार को स्वच्छ सफ़ेद/क्रीम वस्त्र पहनें, माँ लक्ष्मी की आराधना करें व कन्याओं/परिवार को खीर भेंट करें।",
    },
    mantra: "ॐ शुं शुक्राय नमः (Om Shum Shukraya Namah)",
    charities: {
      en: ["Rice, sugar, ghee, white cloth, curd", "Fragrance/camphor at temples on Fridays"],
      hi: ["चावल, शक्कर, घी, दही व सफ़ेद वस्त्र", "शुक्रवार को मंदिर में कपूर या सुगंध अर्पण"],
    },
    remedies: {
      en: ["Wear clean ironed clothes and keep personal space fragrant & tidy", "Respect spouse and women; avoid torn footwear or clutter"],
      hi: ["स्वच्छ और सुव्यवस्थित वस्त्र पहनें तथा घर साफ रखें", "जीवनसाथी व महिलाओं का आदर करें"],
    },
  },
  7: {
    planet: { en: "Ketu", hi: "केतु" },
    deity: { en: "Lord Ganesha & Matsya Avatar", hi: "भगवान गणेश व मत्स्य अवतार" },
    gem: { en: "Cat's Eye (Lehsunia) — only on expert review", hi: "लहसुनिया — विशेषज्ञ परामर्श के बाद" },
    metal: { en: "Silver / Gold mix", hi: "चाँदी / मिश्रित स्वर्ण" },
    friendly: [1, 2, 4, 6],
    neutral: [3, 5, 7],
    enemy: [8, 9],
    luckyDates: [7, 16, 25],
    luckyDays: { en: ["Monday", "Thursday", "Sunday"], hi: ["सोमवार", "गुरुवार", "रविवार"] },
    luckyColors: { en: ["Pale Green", "Cream White", "Light Yellow", "Smoky Grey"], hi: ["हल्का हरा", "क्रीम सफ़ेद", "हल्का पीला", "हल्का स्लेटी"] },
    avoidColors: { en: ["Dark Black", "Blood Red"], hi: ["गहरा काला", "गहरा लाल"] },
    direction: { en: "North-East", hi: "ईशान (उत्तर-पूर्व)" },
    favourableMonths: {
      en: ["Mid-June to Mid-July", "Mid-February to Mid-March", "Mid-November to Mid-December"],
      hi: ["मध्य जून से मध्य जुलाई", "मध्य फ़रवरी से मध्य मार्च", "मध्य नवंबर से मध्य दिसंबर"],
    },
    places: {
      en: ["Quiet hill towns, retreats, seashores & libraries", "Serene study corners away from noisy crowds"],
      hi: ["शांत पर्वतीय स्थल, आश्रम, समुद्रतट व पुस्तकालय", "शोर-शराबे से दूर शांत अध्ययन कक्ष"],
    },
    bestTime: { en: "Dawn (Brahma Muhurta) & quiet twilight", hi: "ब्रह्ममुहूर्त (प्रातः) व शांत संध्या" },
    radicalSummary: {
      en: "Ruled by Ketu, Mulank 7 endows deep analytical insight, spiritual curiosity, research brilliance, and an independent inner life beyond surface appearances.",
      hi: "केतु द्वारा शासित मूलांक 7 गहरी शोध-दृष्टि, आध्यात्मिक जिज्ञासा, अंतर्ज्ञान और बाहरी दिखावे से परे स्वतंत्र चिंतन प्रदान करता है।",
    },
    strengths: {
      en: ["Razor-sharp intuition and philosophical depth", "Calm under crisis and original researcher", "Sincere spiritual/ethical compass"],
      hi: ["तीक्ष्ण अंतर्ज्ञान व दार्शनिक गहराई", "संकट में शांत व मौलिक शोधकर्ता", "सच्ची आध्यात्मिक व नैतिक दृष्टि"],
    },
    cautions: {
      en: ["Avoid over-isolation or keeping doubts bottled up", "Ground abstract ideas with practical timelines"],
      hi: ["अत्यधिक एकाकीपन या संदेह मन में दबाकर रखने से बचें", "विचारों को व्यावहारिक समय-सीमा से जोड़ें"],
    },
    destinySummary: {
      en: "Destiny 7 leads to mastery in research, medicine, Occult/Vedic sciences, IT architecture, law, writing, and advisory wisdom.",
      hi: "भाग्यांक 7 शोध, चिकित्सा, वैदिक/ज्योतिष ज्ञान, आईटी आर्किटेक्चर, विधि व लेखन में गहन निपुणता प्रदान करता है।",
    },
    healthRisks: {
      en: ["Stress-linked digestion or skin allergy", "Sleep disturbances & neck/nerve strain", "Sensitivity to caffeine"],
      hi: ["तनाव जनित पाचन या त्वचा एलर्जी", "निद्रा में व्यवधान व गर्दन/स्नायु थकान", "कैफ़ीन के प्रति संवेदनशीलता"],
    },
    healthAdvice: {
      en: ["Keep quiet nature walks in daily schedule", "Prefer light vegetarian sattvic food", "Digital sunset 45 mins before bed"],
      hi: ["प्रतिदिन प्रकृति के निकट शांत सैर करें", "हल्का सात्विक भोजन लें", "सोने से 45 मिनट पहले मोबाइल/स्क्रीन बंद करें"],
    },
    careerFields: {
      en: ["Scientific R&D, software & cybersecurity", "Medicine, healing, psychology & astrology", "Investigation, writing & academia"],
      hi: ["वैज्ञानिक शोध, सॉफ्टवेयर व साइबर सुरक्षा", "चिकित्सा, हीलिंग, मनोविज्ञान व ज्योतिष", "अन्वेषण, लेखन व उच्च शिक्षा"],
    },
    workStyle: {
      en: "Deep specialist who excels at solving mysteries others miss when given quiet focus.",
      hi: "गहन विशेषज्ञ, जो शांत वातावरण में उन रहस्यों व त्रुटियों को सुलझा लेते हैं जिन्हें अन्य नहीं देख पाते।",
    },
    fastDay: { en: "Thursday or Tuesday", hi: "गुरुवार या मंगलवार" },
    fastPractice: {
      en: "Feed stray dogs or offer black-and-white sesame sweets; meditate quietly before starting key tasks.",
      hi: "श्वान को रोटी/भोजन दें या काले-सफ़ेद तिल अर्पित करें; महत्वपूर्ण कार्य से पूर्व मौन ध्यान करें।",
    },
    mantra: "ॐ गं गणपतये नमः / ॐ कें केतवे नमः (Om Kem Ketave Namah)",
    charities: {
      en: ["Dual-colour blanket, sesame, bananas", "Support educational or animal welfare causes"],
      hi: ["दो-रंगा कंबल, तिल व केले का दान", "शिक्षा या पशु-सेवा में सहयोग"],
    },
    remedies: {
      en: ["Wear gold/silver touch (ring or chain) to stay grounded", "Respect spiritual elders and maintain regular sleep hours"],
      hi: ["मन को स्थिर रखने हेतु चाँदी या स्वर्ण स्पर्श धारण करें", "संतों/वरिष्ठों का सम्मान व नियमित निद्रा बनाए रखें"],
    },
  },
  8: {
    planet: { en: "Saturn", hi: "शनि" },
    deity: { en: "Lord Shani & Lord Hanuman", hi: "शनि देव व श्री हनुमान जी" },
    gem: { en: "Blue Sapphire (Neelam) / Amethyst — only on expert review", hi: "नीलम / जमुनिया — विशेषज्ञ परामर्श के बाद" },
    metal: { en: "Iron / Steel", hi: "लोहा / इस्पात" },
    friendly: [3, 4, 5, 6],
    neutral: [8],
    enemy: [1, 2, 9],
    luckyDates: [8, 17, 26],
    luckyDays: { en: ["Saturday", "Wednesday", "Friday"], hi: ["शनिवार", "बुधवार", "शुक्रवार"] },
    luckyColors: { en: ["Navy Blue", "Slate", "Light Blue", "White"], hi: ["गहरा नीला", "स्लेटी", "हल्का नीला", "सफ़ेद"] },
    avoidColors: { en: ["Bright Red", "Harsh Maroon"], hi: ["चटक लाल", "गहरा मैरून"] },
    direction: { en: "West", hi: "पश्चिम" },
    favourableMonths: {
      en: ["Mid-January to Mid-February", "Mid-December to Mid-January", "Mid-September to Mid-October"],
      hi: ["मध्य जनवरी से मध्य फ़रवरी", "मध्य दिसंबर से मध्य जनवरी", "मध्य सितंबर से मध्य अक्टूबर"],
    },
    places: {
      en: ["Industrial belts, real-estate/infrastructure hubs & West-facing offices", "Quiet, disciplined workspaces"],
      hi: ["औद्योगिक क्षेत्र, निर्माण केंद्र व पश्चिममुखी कार्यालय", "अनुशासित व शांत कार्यस्थल"],
    },
    bestTime: { en: "Evening hours & patient long-term planning", hi: "संध्या समय व दीर्घकालिक धैर्यपूर्ण योजना" },
    radicalSummary: {
      en: "Ruled by Saturn, Mulank 8 represents endurance, karmic justice, executive scale, and slow-built wealth. Early effort matures into unshakeable authority.",
      hi: "शनि द्वारा शासित मूलांक 8 सहनशक्ति, कर्म-न्याय, बड़े स्तर के प्रबंधन और स्थायी समृद्धि का प्रतीक है। प्रारंभिक परिश्रम आगे चलकर अटूट प्रतिष्ठा देता है।",
    },
    strengths: {
      en: ["Unmatched stamina and organizational grit", "Fairness, realism, and long-horizon patience", "Capable of managing large assets/teams"],
      hi: ["अतुलनीय धैर्य व संगठनात्मक दृढ़ता", "न्यायप्रियता, यथार्थवाद व दीर्घकालिक दृष्टिकोण", "बड़ी संपत्ति व टीम के प्रबंधन में समर्थ"],
    },
    cautions: {
      en: ["Avoid pessimism or carrying work stress home", "Do not cut corners — steady ethics bring Saturn's best gifts"],
      hi: ["निराशावाद या कार्य-तनाव घर तक लाने से बचें", "शॉर्टकट न अपनाएँ — निष्ठा व ईमानदारी से शनि श्रेष्ठ फल देते हैं"],
    },
    destinySummary: {
      en: "Destiny 8 shapes major responsibility in finance, real estate, industry, law, public infrastructure, and institutional leadership.",
      hi: "भाग्यांक 8 वित्त, रियल एस्टेट, उद्योग, विधि, बुनियादी ढाँचे और संस्थागत नेतृत्व में बड़ा उत्तरदायित्व दिलाता है।",
    },
    healthRisks: {
      en: ["Knee, joint & spinal stiffness", "Dental/bone sensitivity & slow digestion", "Chronic fatigue without proper rest"],
      hi: ["घुटनों, जोड़ों व रीढ़ में जकड़न", "दाँत/हड्डी संवेदनशीलता व मंद पाचन", "पर्याप्त विश्राम के बिना थकान"],
    },
    healthAdvice: {
      en: ["Daily warm oil massage/stretching for joints", "Eat warm, freshly cooked fiber-rich food", "Protect knees and lower back from cold"],
      hi: ["जोड़ों हेतु हल्की मालिश व नियमित स्ट्रेचिंग करें", "ताज़ा, गर्म व रेशेदार भोजन लें", "घुटनों व कमर को ठंड से बचाएँ"],
    },
    careerFields: {
      en: ["Real estate, infrastructure, mining & metals", "Judiciary, compliance, banking & corporate leadership", "Manufacturing, logistics & social service"],
      hi: ["रियल एस्टेट, निर्माण, खनन व धातु उद्योग", "न्यायपालिका, अनुपालन, बैंकिंग व कॉर्पोरेट नेतृत्व", "विनिर्माण, परिवहन व समाज-सेवा"],
    },
    workStyle: {
      en: "Methodical marathoner who turns discipline into lasting wealth and institutional legacy.",
      hi: "सधे हुए परिश्रमी, जो अनुशासन से स्थायी संपत्ति व संस्थागत विरासत निर्मित करते हैं।",
    },
    fastDay: { en: "Saturday", hi: "शनिवार" },
    fastPractice: {
      en: "Light a mustard-oil lamp under a Peepal tree on Saturday evening and recite Hanuman Chalisa.",
      hi: "शनिवार सायं पीपल वृक्ष के नीचे सरसों के तेल का दीपक जलाएँ तथा श्री हनुमान चालीसा का पाठ करें।",
    },
    mantra: "ॐ शं शनैश्चराय नमः (Om Sham Shanaischaraya Namah)",
    charities: {
      en: ["Black sesame, mustard oil, black urad", "Meals or warm clothes to elderly & workers"],
      hi: ["काला तिल, सरसों का तेल, काली उड़द", "वृद्धों व श्रमिकों को भोजन या वस्त्र दान"],
    },
    remedies: {
      en: ["Treat subordinates and elders with fairness and dignity", "Keep workplace clean and honour deadlines consistently"],
      hi: ["अधीनस्थों व वृद्धों के प्रति न्यायपूर्ण और विनम्र रहें", "कार्यस्थल स्वच्छ रखें व समय-सीमा का पालन करें"],
    },
  },
  9: {
    planet: { en: "Mars", hi: "मंगल" },
    deity: { en: "Lord Hanuman & Kartikeya", hi: "श्री हनुमान जी व कार्तिकेय" },
    gem: { en: "Red Coral (Moonga)", hi: "मूँगा" },
    metal: { en: "Copper / Gold", hi: "ताँबा / सोना" },
    friendly: [1, 3, 5, 9],
    neutral: [2, 6, 7],
    enemy: [4, 8],
    luckyDates: [9, 18, 27],
    luckyDays: { en: ["Tuesday", "Thursday", "Sunday"], hi: ["मंगलवार", "गुरुवार", "रविवार"] },
    luckyColors: { en: ["Coral Red", "Crimson", "Saffron", "Light Pink"], hi: ["सिंदूरी लाल", "गहरा लाल", "केसरिया", "हल्का गुलाबी"] },
    avoidColors: { en: ["Black", "Dark Green"], hi: ["काला", "गहरा हरा"] },
    direction: { en: "South", hi: "दक्षिण" },
    favourableMonths: {
      en: ["Mid-March to Mid-April", "Mid-October to Mid-November", "Mid-July to Mid-August"],
      hi: ["मध्य मार्च से मध्य अप्रैल", "मध्य अक्टूबर से मध्य नवंबर", "मध्य जुलाई से मध्य अगस्त"],
    },
    places: {
      en: ["Active urban centres, hills & South-facing sunny venues", "Dynamic campuses & athletic/operational hubs"],
      hi: ["ऊर्जावान शहरी केंद्र, पहाड़ी स्थल व धूपयुक्त दक्षिण दिशा", "प्रशिक्षण व संचालन केंद्र"],
    },
    bestTime: { en: "Early morning workout hours & noon peak", hi: "प्रातःकाल ऊर्जा समय व मध्याह्न" },
    radicalSummary: {
      en: "Ruled by Mars, Mulank 9 grants courage, protective passion, humanitarian drive, and decisive energy. You face challenges head-on and inspire others through action.",
      hi: "मंगल द्वारा शासित मूलांक 9 साहस, रक्षात्मक ऊर्जा, परोपकारी भावना और निर्णायक कर्मशक्ति देता है। आप चुनौतियों का डटकर सामना करते हैं और कर्म से दूसरों को प्रेरित करते हैं।",
    },
    strengths: {
      en: ["Fearless initiative and crisis leadership", "Protective loyalty toward family & causes", "High physical and executive vitality"],
      hi: ["निडर पहल व संकट-नेतृत्व", "परिवार व न्याय के प्रति रक्षात्मक निष्ठा", "उच्च शारीरिक व कार्य-ऊर्जा"],
    },
    cautions: {
      en: ["Channel quick temper into constructive exercise or work", "Avoid rushed speech or impulsive vehicle speed"],
      hi: ["तात्कालिक क्रोध को व्यायाम या सार्थक कार्य में लगाएँ", "उतावली वाणी व वाहन की तेज़ गति से बचें"],
    },
    destinySummary: {
      en: "Destiny 9 supports humanitarian service, uniformed forces, surgery, real estate, sports, and courageous public enterprise.",
      hi: "भाग्यांक 9 लोक-सेवा, रक्षा/प्रशासन, शल्य-चिकित्सा, भूमि-संपत्ति, खेल और साहसिक उद्यमों में श्रेष्ठ सफलता देता है।",
    },
    healthRisks: {
      en: ["Heat/inflammation & blood pressure spikes", "Minor cuts/accidents when hurried", "Acidity & fever sensitivity"],
      hi: ["उष्णता/सूजन व रक्तचाप में उछाल", "जल्दबाजी में छोटी चोट लगने का जोखिम", "अम्लता व ज्वर की संवेदनशीलता"],
    },
    healthAdvice: {
      en: ["Daily morning exercise channels Martian fire constructively", "Avoid excessive chilies & fried spice", "Drive calmly and practice patience"],
      hi: ["प्रातःकालीन नियमित व्यायाम से मंगल-ऊर्जा संतुलित रखें", "अधिक मिर्च-मसाले से परहेज़ करें", "वाहन सावधानी से चलाएँ व धैर्य रखें"],
    },
    careerFields: {
      en: ["Defense, police, fire & emergency leadership", "Surgery, mechanical/civil engineering & real estate", "Sports, philanthropy & high-impact entrepreneurship"],
      hi: ["रक्षा, पुलिस, अग्निशमन व आपात नेतृत्व", "शल्य-चिकित्सा, सिविल/मैकेनिकल इंजीनियरिंग व भूमि-संपत्ति", "खेल, जनसेवा व प्रभावशाली उद्यमिता"],
    },
    workStyle: {
      en: "Action-first commander who thrives in high-stakes projects requiring courage and completion.",
      hi: "कर्म-प्रधान नायक, जो साहस व पूर्ण निष्पादन वाले महत्वपूर्ण अभियानों में उत्कृष्ट प्रदर्शन करते हैं।",
    },
    fastDay: { en: "Tuesday", hi: "मंगलवार" },
    fastPractice: {
      en: "Recite Hanuman Chalisa or Sundarkand on Tuesdays and offer red flowers or boondi prasad.",
      hi: "मंगलवार को श्री हनुमान चालीसा या सुंदरकांड का पाठ करें तथा लाल पुष्प या बूँदी का प्रसाद चढ़ाएँ।",
    },
    mantra: "ॐ अं अंगारकाय नमः (Om Am Angarakaya Namah)",
    charities: {
      en: ["Masoor dal (red lentils), jaggery, sweet boondi", "Blood donation (if medically fit) or support to injured/soldiers"],
      hi: ["मसूर की दाल, गुड़, लाल फल व मीठी बूँदी", "रक्तदान (चिकित्सीय अनुकूलता होने पर) या सैनिक/घायल सेवा"],
    },
    remedies: {
      en: ["Keep a copper bangle or red-threads only with clean intent; respect siblings", "Start physical fitness early in the morning"],
      hi: ["ताँबे का कड़ा धारण करें व भाई-बहनों से मधुर संबंध रखें", "सुबह जल्दी उठकर व्यायाम करने से मंगल शुभ फल देते हैं"],
    },
  },
};

function friendshipBetween(a: NumDigit, b: NumDigit, lang: Lang): { label: string; tone: NumTone } {
  const p = PROFILES[a];
  if (a === b || p.friendly.includes(b)) {
    return { label: lang === "hi" ? "मित्र (शुभ)" : "Friendly (Favourable)", tone: "good" };
  }
  if (p.enemy.includes(b)) {
    return { label: lang === "hi" ? "शत्रु (सावधानी)" : "Challenging (Adjust)", tone: "bad" };
  }
  return { label: lang === "hi" ? "सम (सामान्य)" : "Neutral (Balanced)", tone: "mixed" };
}

export type LetterValue = {
  char: string;
  chaldean: number;
  pythagorean: number;
};

export type NameAnalysisResult = {
  name: string;
  chaldeanCompound: number;
  chaldeanSingle: NumDigit;
  pythagoreanCompound: number;
  pythagoreanSingle: NumDigit;
  planet: string;
  breakdown: LetterValue[];
  verdictWithRadical: string;
  verdictWithRadicalTone: NumTone;
  verdictWithDestiny: string;
  verdictWithDestinyTone: NumTone;
  overallTone: NumTone;
  guidance: string;
};

export function computeNameNumber(
  rawName: string,
  radical: NumDigit,
  destiny: NumDigit,
  lang: Lang = "en",
): NameAnalysisResult {
  const name = rawName.trim() || (lang === "hi" ? "जातक" : "Native");
  const breakdown: LetterValue[] = [];
  let chaldeanCompound = 0;
  let pythagoreanCompound = 0;

  for (const ch of name) {
    const up = ch.toUpperCase();
    if (up >= "A" && up <= "Z") {
      const c = CHALDEAN_MAP[up] ?? 0;
      const p = PYTHAGOREAN_MAP[up] ?? 0;
      chaldeanCompound += c;
      pythagoreanCompound += p;
      breakdown.push({ char: up, chaldean: c, pythagorean: p });
    }
  }

  const chaldeanSingle = breakdown.length > 0 ? reduceToDigit(chaldeanCompound) : radical;
  const pythagoreanSingle = breakdown.length > 0 ? reduceToDigit(pythagoreanCompound) : radical;

  const vr = friendshipBetween(radical, chaldeanSingle, lang);
  const vd = friendshipBetween(destiny, chaldeanSingle, lang);

  const overallTone: NumTone =
    vr.tone === "bad" || vd.tone === "bad"
      ? vr.tone === "bad" && vd.tone === "bad"
        ? "bad"
        : "mixed"
      : vr.tone === "good" && vd.tone === "good"
        ? "good"
        : "mixed";

  const planet = PROFILES[chaldeanSingle].planet[lang];
  const targetNums = Array.from(
    new Set([...PROFILES[radical].friendly, ...PROFILES[destiny].friendly].filter(
      (n) => !PROFILES[radical].enemy.includes(n) && !PROFILES[destiny].enemy.includes(n),
    )),
  ).sort((a, b) => a - b);

  const guidance =
    breakdown.length === 0
      ? lang === "hi"
        ? "नाम संख्या देखने के लिए अंग्रेज़ी अक्षरों (A–Z) में नाम लिखें।"
        : "Enter a name using A–Z letters to compute its Chaldean & Pythagorean vibration."
      : overallTone === "good"
        ? lang === "hi"
          ? `वर्तमान नाम का चाल्डियन नामांक ${chaldeanSingle} (${chaldeanCompound}) आपके मूलांक ${radical} और भाग्यांक ${destiny} दोनों के अनुकूल है।`
          : `Your Chaldean Name Number ${chaldeanSingle} (compound ${chaldeanCompound}) harmonises well with both Radical ${radical} and Destiny ${destiny}.`
        : lang === "hi"
          ? `चाल्डियन नामांक ${chaldeanSingle} (${chaldeanCompound}) मिश्रित या संवेदनशील है। सर्वोत्तम संतुलन के लिए ${targetNums.join(", ")} पर आने वाले नाम-अक्षर विशेष शुभ रहते हैं।`
          : `Chaldean Name Number ${chaldeanSingle} (compound ${chaldeanCompound}) shows mixed/sensitive resonance. Harmonious target totals for your birth numbers are: ${targetNums.join(", ")}.`;

  return {
    name,
    chaldeanCompound,
    chaldeanSingle,
    pythagoreanCompound,
    pythagoreanSingle,
    planet,
    breakdown,
    verdictWithRadical: vr.label,
    verdictWithRadicalTone: vr.tone,
    verdictWithDestiny: vd.label,
    verdictWithDestinyTone: vd.tone,
    overallTone,
    guidance,
  };
}

export type NumerologyReportData = {
  lang: Lang;
  keyDetails: {
    name: string;
    dob: string;
    place: string;
    mulank: NumDigit;
    bhagyank: NumDigit;
    namank: NumDigit;
    chaldeanCompound: number;
    pythagoreanNamank: NumDigit;
    pythagoreanCompound: number;
    rulingPlanet: string;
    destinyPlanet: string;
    namePlanet?: string;
    friendlyNumbers: NumDigit[];
    neutralNumbers: NumDigit[];
    enemyNumbers: NumDigit[];
    luckyColors: string[];
    avoidColors: string[];
    luckyDays: string[];
    luckyDates: number[];
    luckyGem: string;
    luckyMetal: string;
    luckyDirection: string;
    deity: string;
    mantra?: string;
  };
  radical: {
    number: NumDigit;
    dayCompound: number;
    planet: string;
    summary: string;
    strengths: string[];
    cautions: string[];
  };
  destiny: {
    number: NumDigit;
    dateCompound: number;
    planet: string;
    summary: string;
    synergyWithRadical?: string;
    points?: string[];
    mulankSynergy: string;
    mulankSynergyTone: NumTone;
  };
  nameAnalysis: NameAnalysisResult & { summary?: string };
  auspiciousPlaceTime: {
    directions: string;
    destinyDirection?: string;
    places: string[];
    placesText?: string;
    luckyDates: number[];
    favourableDays: string[];
    favourableMonths: string[];
    bestTimeOfDay: string;
    timesText?: string;
  };
  healthCareer: {
    healthRisks: string[];
    healthAdvice: string[];
    careerFields: string[];
    workStyle: string;
    healthText?: string;
    careerText?: string;
    destinyCareerText?: string;
  };
  fastsRemedies: {
    fastDay: string;
    fastPractice: string;
    mantra: string;
    deity: string;
    gem?: string;
    metal?: string;
    charities: string[];
    remedies: string[];
  };
  source?: string;
};

export function computeNumerologyReport(
  kundli: Pick<Kundli, "name" | "datetime_local" | "place">,
  lang: Lang = "en",
  nameOverride?: string,
): NumerologyReportData {
  const { year, month, day, formatted } = parseBirthDate(kundli.datetime_local);
  const mulank = reduceToDigit(day);
  const dateCompound = sumAllDigits(`${day}${month}${year}`);
  const bhagyank = reduceToDigit(dateCompound);

  const rp = PROFILES[mulank];
  const dp = PROFILES[bhagyank];

  const effectiveName = (nameOverride !== undefined ? nameOverride : kundli.name) || "";
  const nameAnalysis = computeNameNumber(effectiveName, mulank, bhagyank, lang);
  const synergy = friendshipBetween(mulank, bhagyank, lang);

  const combinedDates = Array.from(new Set([...rp.luckyDates, ...dp.luckyDates])).sort((a, b) => a - b);
  const combinedDays = Array.from(new Set([...rp.luckyDays[lang], ...dp.luckyDays[lang]]));
  const combinedMonths = Array.from(new Set([...rp.favourableMonths[lang], ...dp.favourableMonths[lang]]));
  const combinedPlaces = Array.from(new Set([...rp.places[lang], ...dp.places[lang]]));
  const combinedCareers = Array.from(new Set([...rp.careerFields[lang], ...dp.careerFields[lang]]));
  const combinedHealthRisks = Array.from(new Set([...rp.healthRisks[lang], ...dp.healthRisks[lang].slice(0, 2), ...dp.healthRisks[lang].slice(0, 1)]));
  const combinedHealthAdvice = Array.from(new Set([...rp.healthAdvice[lang], ...dp.healthAdvice[lang].slice(0, 2)]));
  const combinedCharities = Array.from(new Set([...rp.charities[lang], ...dp.charities[lang].slice(0, 1)]));
  const combinedRemedies = Array.from(new Set([...rp.remedies[lang], ...dp.remedies[lang].slice(0, 1)]));

  return {
    lang,
    keyDetails: {
      name: effectiveName || (lang === "hi" ? "जातक" : "Native"),
      dob: formatted,
      place: kundli.place || "—",
      mulank,
      bhagyank,
      namank: nameAnalysis.chaldeanSingle,
      chaldeanCompound: nameAnalysis.chaldeanCompound,
      pythagoreanNamank: nameAnalysis.pythagoreanSingle,
      pythagoreanCompound: nameAnalysis.pythagoreanCompound,
      rulingPlanet: rp.planet[lang],
      destinyPlanet: dp.planet[lang],
      namePlanet: nameAnalysis.planet,
      friendlyNumbers: rp.friendly,
      neutralNumbers: rp.neutral,
      enemyNumbers: rp.enemy,
      luckyColors: rp.luckyColors[lang],
      avoidColors: rp.avoidColors[lang],
      luckyDays: rp.luckyDays[lang],
      luckyDates: rp.luckyDates,
      luckyGem: rp.gem[lang],
      luckyMetal: rp.metal[lang],
      luckyDirection: rp.direction[lang],
      deity: rp.deity[lang],
      mantra: rp.mantra,
    },
    radical: {
      number: mulank,
      dayCompound: day,
      planet: rp.planet[lang],
      summary: rp.radicalSummary[lang],
      strengths: rp.strengths[lang],
      cautions: rp.cautions[lang],
    },
    destiny: {
      number: bhagyank,
      dateCompound,
      planet: dp.planet[lang],
      summary: dp.destinySummary[lang],
      points: dp.strengths[lang],
      mulankSynergy: synergy.label,
      mulankSynergyTone: synergy.tone,
    },
    nameAnalysis,
    auspiciousPlaceTime: {
      directions:
        rp.direction[lang] === dp.direction[lang]
          ? rp.direction[lang]
          : `${rp.direction[lang]} / ${dp.direction[lang]}`,
      destinyDirection: dp.direction[lang],
      places: combinedPlaces,
      luckyDates: combinedDates,
      favourableDays: combinedDays,
      favourableMonths: combinedMonths,
      bestTimeOfDay: rp.bestTime[lang],
    },
    healthCareer: {
      healthRisks: combinedHealthRisks,
      healthAdvice: combinedHealthAdvice,
      careerFields: combinedCareers,
      workStyle: rp.workStyle[lang],
    },
    fastsRemedies: {
      fastDay: rp.fastDay[lang],
      fastPractice: rp.fastPractice[lang],
      mantra: rp.mantra,
      deity: rp.deity[lang],
      gem: rp.gem[lang],
      metal: rp.metal[lang],
      charities: combinedCharities,
      remedies: combinedRemedies,
    },
    source: lang === "hi"
      ? "वैदिक एवं चाल्डियन अंक ज्योतिष (मूलांक, भाग्यांक एवं नामांक पद्धति)"
      : "Vedic & Chaldean Numerology (Mulank, Bhagyank & Namank system)",
  };
}
