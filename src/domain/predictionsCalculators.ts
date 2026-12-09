/**
 * Client-side Predictions and Vedic Calculators engines for Reports:
 * - General Predictions (Ascendant, Moon Sign, Lagna Lord, Running Dasha, Sade Sati, Strengths)
 * - Avakahada Chakra (108-Pada Nama Akshara, Gana, Nadi, Yoni, Varna, Vashya, Tatva, Paya)
 * - Gemstone & Rudraksha Calculator (Life / Fortune / Benefic stones from any Lagna)
 * - Dasha Date Lookup & Age Calculator
 * - Rashi Compatibility / Friendship & Dosha Quick Calculator
 */
import type { Chart, Dasha, Kundli, Lang, SadeSati } from "@/types/api";
import { signIndex, SIGNS } from "./chart";
import { isCurrent } from "./dasha";
import { computeJaiminiCharts } from "./jaiminiCharts";
import { reduceToDigit } from "./numerology";

type Bi = { en: string; hi: string };
type BiList = { en: string[]; hi: string[] };

const SIGN_LORDS = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"] as const;

type SignProfile = {
  element: Bi;
  quality: Bi;
  lagnaTraits: Bi;
  moonTraits: Bi;
  careerHints: Bi;
  luckyNumbers: number[];
  luckyColors: Bi;
  luckyDay: Bi;
  varna: Bi;
  vashya: Bi;
  tatva: Bi;
};

export const SIGN_PROFILES: Record<string, SignProfile> = {
  Aries: {
    element: { en: "Fire", hi: "अग्नि" },
    quality: { en: "Movable (Chara)", hi: "चर" },
    lagnaTraits: {
      en: "Aries Ascendant endows pioneering drive, direct speech, fast decision-making, and strong personal stamina. You lead from the front and value fairness and independence.",
      hi: "मेष लग्न साहस, स्पष्ट वाणी, त्वरित निर्णय-क्षमता और प्रबल कार्य-ऊर्जा प्रदान करता है। आप नेतृत्व करना पसंद करते हैं और स्वतंत्रता व न्याय को महत्व देते हैं।",
    },
    moonTraits: {
      en: "Aries Moon gives a spirited, enthusiastic, and decisive emotional core that recovers quickly from setbacks when engaged in active goals.",
      hi: "मेष राशि का चंद्रमा उत्साही, सक्रिय और शीघ्र निर्णय लेने वाला मन देता है, जो लक्ष्य मिलने पर तेज़ी से आगे बढ़ता है।",
    },
    careerHints: { en: "Leadership, engineering, defense, entrepreneurship, sports", hi: "प्रशासन, अभियांत्रिकी, रक्षा, उद्यमिता, खेल" },
    luckyNumbers: [1, 8, 9],
    luckyColors: { en: "Coral Red, Saffron, White", hi: "सिंदूरी लाल, केसरिया, सफ़ेद" },
    luckyDay: { en: "Tuesday", hi: "मंगलवार" },
    varna: { en: "Kshatriya", hi: "क्षत्रिय" },
    vashya: { en: "Quadruped (Chatushpada)", hi: "चतुष्पद" },
    tatva: { en: "Agni (Fire)", hi: "अग्नि" },
  },
  Taurus: {
    element: { en: "Earth", hi: "पृथ्वी" },
    quality: { en: "Fixed (Sthira)", hi: "स्थिर" },
    lagnaTraits: {
      en: "Taurus Ascendant brings calm steadiness, refined artistic taste, practical financial instincts, and warm hospitality. You build wealth patiently and protect your close circle.",
      hi: "वृषभ लग्न स्थिर स्वभाव, कलात्मक रुचि, व्यावहारिक आर्थिक सूझबूझ और मधुर आतिथ्य देता है। आप धैर्य से स्थायी संपत्ति का निर्माण करते हैं।",
    },
    moonTraits: {
      en: "Moon is exalted in Taurus, granting emotional composure, love of harmony, music, beauty, and reliable loyalty in family matters.",
      hi: "वृषभ में चंद्रमा उच्च का होता है, जो मानसिक संतुलन, सौंदर्य-प्रेम, संगीत रुचि और पारिवारिक निष्ठा प्रदान करता है।",
    },
    careerHints: { en: "Finance, luxury, real estate, architecture, food, music", hi: "वित्त, विलासिता, भूमि-भवन, वास्तुकला, संगीत" },
    luckyNumbers: [2, 6, 7],
    luckyColors: { en: "White, Cream, Light Pink, Emerald Green", hi: "सफ़ेद, क्रीम, हल्का गुलाबी, हरा" },
    luckyDay: { en: "Friday", hi: "शुक्रवार" },
    varna: { en: "Vaishya", hi: "वैश्य" },
    vashya: { en: "Quadruped (Chatushpada)", hi: "चतुष्पद" },
    tatva: { en: "Prithvi (Earth)", hi: "पृथ्वी" },
  },
  Gemini: {
    element: { en: "Air", hi: "वायु" },
    quality: { en: "Dual (Dwiswabhava)", hi: "द्विस्वभाव" },
    lagnaTraits: {
      en: "Gemini Ascendant gives quick intellect, articulate communication, curiosity across fields, and youthful adaptability. You connect ideas and people effortlessly.",
      hi: "मिथुन लग्न तीव्र बुद्धि, प्रभावी संवाद कला, बहुमुखी जिज्ञासा और लचीला स्वभाव प्रदान करता है। आप लोगों और विचारों को सहज जोड़ते हैं।",
    },
    moonTraits: {
      en: "Gemini Moon brings an alert, analytical, witty mind that flourishes on reading, conversation, writing, and varied mental stimulation.",
      hi: "मिथुन राशि का चंद्रमा सजग, तार्किक और विनोदी मन देता है, जिसे अध्ययन, लेखन और संवाद से विशेष ऊर्जा मिलती है।",
    },
    careerHints: { en: "IT, media, commerce, journalism, consulting, teaching", hi: "आईटी, मीडिया, वाणिज्य, पत्रकारिता, परामर्श, शिक्षण" },
    luckyNumbers: [3, 5, 6],
    luckyColors: { en: "Green, Cream, Sky Blue", hi: "हरा, क्रीम, आसमानी" },
    luckyDay: { en: "Wednesday", hi: "बुधवार" },
    varna: { en: "Shudra", hi: "शूद्र" },
    vashya: { en: "Human (Nara / Dwipada)", hi: "द्विपद (नर)" },
    tatva: { en: "Vayu (Air)", hi: "वायु" },
  },
  Cancer: {
    element: { en: "Water", hi: "जल" },
    quality: { en: "Movable (Chara)", hi: "चर" },
    lagnaTraits: {
      en: "Cancer Ascendant bestows empathy, sharp intuition, protective care toward home and heritage, and resilient determination behind a gentle manner.",
      hi: "कर्क लग्न संवेदनशीलता, तीव्र अंतर्ज्ञान, परिवार व परंपरा के प्रति गहरा लगाव और सौम्य व्यवहार के भीतर दृढ़ संकल्प देता है।",
    },
    moonTraits: {
      en: "Moon rules Cancer in its own sign, nurturing deep emotional memory, hospitality, devotion, and creative imagination.",
      hi: "कर्क स्वराशि का चंद्रमा गहरी भावनात्मक समझ, सेवाभाव, स्मरण शक्ति और कल्पनाशीलता प्रदान करता है।",
    },
    careerHints: { en: "Healthcare, education, hospitality, real estate, public service", hi: "चिकित्सा, शिक्षा, आतिथ्य, भूमि-भवन, लोकसेवा" },
    luckyNumbers: [2, 7, 9],
    luckyColors: { en: "Pearl White, Silver, Pale Yellow", hi: "मोती सफ़ेद, चाँदी, हल्का पीला" },
    luckyDay: { en: "Monday", hi: "सोमवार" },
    varna: { en: "Brahmin", hi: "ब्राह्मण" },
    vashya: { en: "Watery (Jalachara)", hi: "जलचर" },
    tatva: { en: "Jala (Water)", hi: "जल" },
  },
  Leo: {
    element: { en: "Fire", hi: "अग्नि" },
    quality: { en: "Fixed (Sthira)", hi: "स्थिर" },
    lagnaTraits: {
      en: "Leo Ascendant confers royal dignity, warm generosity, principled confidence, and natural executive presence. You shine when trusted with moral authority.",
      hi: "सिंह लग्न आत्मसम्मान, उदार हृदय, सिद्धांतनिष्ठा और स्वाभाविक नेतृत्व क्षमता प्रदान करता है। उत्तरदायित्व मिलने पर आपका तेज निखरता है।",
    },
    moonTraits: {
      en: "Leo Moon gives proud integrity, high aspirations, fierce loyalty to loved ones, and creative dramatic expression.",
      hi: "सिंह राशि का चंद्रमा उच्च महत्वाकांक्षा, स्वाभिमान, अपनों के प्रति अटूट निष्ठा और रचनात्मक अभिव्यक्ति देता है।",
    },
    careerHints: { en: "Government, senior leadership, medicine, arts, law, power sector", hi: "प्रशासन, उच्च प्रबंधन, चिकित्सा, कला, विधि, ऊर्जा क्षेत्र" },
    luckyNumbers: [1, 5, 9],
    luckyColors: { en: "Gold, Copper, Ruby Red, Light Yellow", hi: "सुनहरा, ताँबा, लाल, हल्का पीला" },
    luckyDay: { en: "Sunday", hi: "रविवार" },
    varna: { en: "Kshatriya", hi: "क्षत्रिय" },
    vashya: { en: "Wild (Vanachara)", hi: "वनचर" },
    tatva: { en: "Agni (Fire)", hi: "अग्नि" },
  },
  Virgo: {
    element: { en: "Earth", hi: "पृथ्वी" },
    quality: { en: "Dual (Dwiswabhava)", hi: "द्विस्वभाव" },
    lagnaTraits: {
      en: "Virgo Ascendant grants analytical precision, organizational craft, conscientious service, and modest perfectionism. You spot flaws early and refine systems patiently.",
      hi: "कन्या लग्न सूक्ष्म विश्लेषण, व्यवस्थित कार्यशैली, कर्तव्यनिष्ठा और सुधार की अद्भुत दृष्टि देता है। आप त्रुटियों को शीघ्र पकड़ते हैं।",
    },
    moonTraits: {
      en: "Virgo Moon favours thoughtful order, practical problem-solving, health awareness, and clear communication.",
      hi: "कन्या राशि का चंद्रमा सुव्यवस्थित विचार, व्यावहारिक समाधान-दृष्टि, स्वास्थ्य-सजगता और स्पष्ट संवाद को बढ़ाता है।",
    },
    careerHints: { en: "Analytics, finance/audit, software engineering, healthcare, writing", hi: "विश्लेषण, लेखा-वित्त, सॉफ्टवेयर, चिकित्सा, लेखन" },
    luckyNumbers: [5, 6, 3],
    luckyColors: { en: "Mint Green, White, Light Grey", hi: "हल्का हरा, सफ़ेद, स्लेटी" },
    luckyDay: { en: "Wednesday", hi: "बुधवार" },
    varna: { en: "Vaishya", hi: "वैश्य" },
    vashya: { en: "Human (Nara / Dwipada)", hi: "द्विपद (नर)" },
    tatva: { en: "Prithvi (Earth)", hi: "पृथ्वी" },
  },
  Libra: {
    element: { en: "Air", hi: "वायु" },
    quality: { en: "Movable (Chara)", hi: "चर" },
    lagnaTraits: {
      en: "Libra Ascendant imparts social grace, diplomatic fairness, balanced judgement, and appreciation for culture and partnership.",
      hi: "तुला लग्न संतुलित न्यायदृष्टि, कूटनीतिक सौम्यता, कला-प्रेम और साझेदारी की श्रेष्ठ समझ प्रदान करता है।",
    },
    moonTraits: {
      en: "Libra Moon seeks peace, refined surroundings, mutual respect in relationships, and thoughtful consensus.",
      hi: "तुला राशि का चंद्रमा शांति, सुरुचिपूर्ण परिवेश और संबंधों में परस्पर सम्मान व संतुलन चाहता है।",
    },
    careerHints: { en: "Law, diplomacy, design, commerce, luxury retail, HR", hi: "कानून, कूटनीति, डिज़ाइन, व्यापार, जनसंपर्क" },
    luckyNumbers: [6, 5, 8],
    luckyColors: { en: "White, Sky Blue, Pastel shades", hi: "सफ़ेद, आसमानी, हल्के रंग" },
    luckyDay: { en: "Friday", hi: "शुक्रवार" },
    varna: { en: "Shudra", hi: "शूद्र" },
    vashya: { en: "Human (Nara / Dwipada)", hi: "द्विपद (नर)" },
    tatva: { en: "Vayu (Air)", hi: "वायु" },
  },
  Scorpio: {
    element: { en: "Water", hi: "जल" },
    quality: { en: "Fixed (Sthira)", hi: "स्थिर" },
    lagnaTraits: {
      en: "Scorpio Ascendant bestows penetrating research insight, quiet tenacity, crisis resilience, and deep transformative willpower.",
      hi: "वृश्चिक लग्न गहन शोध-दृष्टि, गुप्त धैर्य, संकट में अदम्य साहस और रूपांतरणकारी इच्छाशक्ति प्रदान करता है।",
    },
    moonTraits: {
      en: "Scorpio Moon experiences emotions intensely; spiritual practice, calm routine, and trusted companionship bring deep strength.",
      hi: "वृश्चिक राशि का चंद्रमा गहन भावनाएँ व अंतर्ज्ञान देता है; ध्यान, नियमित दिनचर्या व विश्वासपात्र साथ से मानसिक बल बढ़ता है।",
    },
    careerHints: { en: "Research, surgery, cybersecurity, occult/psychology, taxation, mining", hi: "शोध, शल्य-चिकित्सा, साइबर सुरक्षा, मनोविज्ञान, कराधान" },
    luckyNumbers: [9, 1, 2],
    luckyColors: { en: "Maroon, Saffron, White, Pale Yellow", hi: "मैरून, केसरिया, सफ़ेद, हल्का पीला" },
    luckyDay: { en: "Tuesday", hi: "मंगलवार" },
    varna: { en: "Brahmin", hi: "ब्राह्मण" },
    vashya: { en: "Insect (Keeta)", hi: "कीट" },
    tatva: { en: "Jala (Water)", hi: "जल" },
  },
  Sagittarius: {
    element: { en: "Fire", hi: "अग्नि" },
    quality: { en: "Dual (Dwiswabhava)", hi: "द्विस्वभाव" },
    lagnaTraits: {
      en: "Sagittarius Ascendant brings optimism, philosophical breadth, ethical courage, and love for higher learning and exploration.",
      hi: "धनु लग्न आशावाद, दार्शनिक विस्तार, नैतिक साहस तथा उच्च ज्ञान व यात्रा के प्रति प्रेम देता है।",
    },
    moonTraits: {
      en: "Sagittarius Moon is truthful, upbeat, generous, and guided by strong ideals and dharma.",
      hi: "धनु राशि का चंद्रमा सत्यनिष्ठ, सकारात्मक, उदार और उच्च आदर्शों व धर्म से प्रेरित मन देता है।",
    },
    careerHints: { en: "Law, education, publishing, advisory, banking, spiritual/travel", hi: "विधि, शिक्षा, प्रकाशन, परामर्श, बैंकिंग, पर्यटन" },
    luckyNumbers: [3, 1, 9],
    luckyColors: { en: "Yellow, Gold, Saffron, Orange", hi: "पीला, सुनहरा, केसरिया, नारंगी" },
    luckyDay: { en: "Thursday", hi: "गुरुवार" },
    varna: { en: "Kshatriya", hi: "क्षत्रिय" },
    vashya: { en: "Human/Quadruped (Dwi-swabhava)", hi: "द्विपद-चतुष्पद" },
    tatva: { en: "Agni (Fire)", hi: "अग्नि" },
  },
  Capricorn: {
    element: { en: "Earth", hi: "पृथ्वी" },
    quality: { en: "Movable (Chara)", hi: "चर" },
    lagnaTraits: {
      en: "Capricorn Ascendant bestows disciplined endurance, strategic patience, respect for structure, and steady ascent over time.",
      hi: "मकर लग्न अनुशासित परिश्रम, रणनीतिक धैर्य, व्यवस्था के प्रति सम्मान और समय के साथ निरंतर उन्नति दिलाता है।",
    },
    moonTraits: {
      en: "Capricorn Moon is pragmatic, dependable, duty-conscious, and strengthens notably through steady achievement.",
      hi: "मकर राशि का चंद्रमा व्यावहारिक, कर्तव्यनिष्ठ और विश्वसनीय मन देता है, जो ठोस कर्म से संतुष्ट होता है।",
    },
    careerHints: { en: "Engineering, infrastructure, corporate governance, law, mining, IT systems", hi: "अभियांत्रिकी, निर्माण, कॉर्पोरेट प्रबंधन, विधि, सिस्टम आर्किटेक्चर" },
    luckyNumbers: [8, 5, 6],
    luckyColors: { en: "Navy Blue, Dark Green, White", hi: "गहरा नीला, गहरा हरा, सफ़ेद" },
    luckyDay: { en: "Saturday", hi: "शनिवार" },
    varna: { en: "Vaishya", hi: "वैश्य" },
    vashya: { en: "Watery/Quadruped", hi: "जलचर-चतुष्पद" },
    tatva: { en: "Prithvi (Earth)", hi: "पृथ्वी" },
  },
  Aquarius: {
    element: { en: "Air", hi: "वायु" },
    quality: { en: "Fixed (Sthira)", hi: "स्थिर" },
    lagnaTraits: {
      en: "Aquarius Ascendant fosters original humanitarian vision, scientific detachment, independent inquiry, and concern for wider communities.",
      hi: "कुंभ लग्न मौलिक जनहितैषी दृष्टि, वैज्ञानिक चिंतन, स्वतंत्र शोध व समाज-कल्याण की भावना प्रदान करता है।",
    },
    moonTraits: {
      en: "Aquarius Moon thinks unconventionally yet calmly, finding purpose in collective causes, science, and deep ideas.",
      hi: "कुंभ राशि का चंद्रमा शांत व मौलिक विचारधारा देता है तथा विज्ञान, तकनीक या सामाजिक उद्देश्यों में संतोष पाता है।",
    },
    careerHints: { en: "Science, technology, aviation, policy, social reform, large networks", hi: "विज्ञान, तकनीक, विमानन, नीति-निर्माण, समाज सुधार, नेटवर्क" },
    luckyNumbers: [8, 4, 6],
    luckyColors: { en: "Electric Blue, Violet, Sky Blue", hi: "नीला, बैंगनी, आसमानी" },
    luckyDay: { en: "Saturday", hi: "शनिवार" },
    varna: { en: "Shudra", hi: "शूद्र" },
    vashya: { en: "Human (Nara / Dwipada)", hi: "द्विपद (नर)" },
    tatva: { en: "Vayu (Air)", hi: "वायु" },
  },
  Pisces: {
    element: { en: "Water", hi: "जल" },
    quality: { en: "Dual (Dwiswabhava)", hi: "द्विस्वभाव" },
    lagnaTraits: {
      en: "Pisces Ascendant confers compassionate wisdom, artistic sensitivity, philosophical faith, and quiet spiritual receptivity.",
      hi: "मीन लग्न करुणामय विवेक, कलात्मक संवेदनशीलता, आध्यात्मिक आस्था और शांत अंतर्दृष्टि प्रदान करता है।",
    },
    moonTraits: {
      en: "Pisces Moon is deeply empathetic, imaginative, intuitive, and nourished by peace, music, and higher devotion.",
      hi: "मीन राशि का चंद्रमा अत्यंत दयालु, कल्पनाशील व अंतर्ज्ञानी होता है और भक्ति, संगीत व शांति से ऊर्जा पाता है।",
    },
    careerHints: { en: "Healing, education, counseling, music/film, marine/overseas, charities", hi: "चिकित्सा, शिक्षा, परामर्श, संगीत/कला, विदेश कार्य, सेवा संस्थान" },
    luckyNumbers: [3, 7, 2],
    luckyColors: { en: "Golden Yellow, Sea Green, Cream White", hi: "सुनहरा पीला, समुद्री हरा, क्रीम" },
    luckyDay: { en: "Thursday", hi: "गुरुवार" },
    varna: { en: "Brahmin", hi: "ब्राह्मण" },
    vashya: { en: "Watery (Jalachara)", hi: "जलचर" },
    tatva: { en: "Jala (Water)", hi: "जल" },
  },
};

type PlanetGemInfo = {
  stone: Bi;
  sub: Bi;
  metal: Bi;
  finger: Bi;
  day: Bi;
  rudraksha: Bi;
  mantra: string;
};

export const PLANET_GEM: Record<string, PlanetGemInfo> = {
  Sun: {
    stone: { en: "Ruby (Manikya)", hi: "माणिक्य" },
    sub: { en: "Red Garnet / Sunstone", hi: "तामड़ा / सनस्टोन" },
    metal: { en: "Gold / Copper", hi: "सोना / ताँबा" },
    finger: { en: "Ring finger (Right hand)", hi: "अनामिका (दायाँ हाथ)" },
    day: { en: "Sunday morning", hi: "रविवार प्रातः" },
    rudraksha: { en: "1 Mukhi or 12 Mukhi", hi: "1 मुखी या 12 मुखी" },
    mantra: "ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः",
  },
  Moon: {
    stone: { en: "Natural Pearl (Moti)", hi: "सच्चा मोती" },
    sub: { en: "Moonstone", hi: "चंद्रमणि (मूनस्टोन)" },
    metal: { en: "Silver", hi: "चाँदी" },
    finger: { en: "Little finger", hi: "कनिष्ठा" },
    day: { en: "Monday evening", hi: "सोमवार सायं" },
    rudraksha: { en: "2 Mukhi", hi: "2 मुखी" },
    mantra: "ॐ श्रां श्रीं श्रौं सः चन्द्राय नमः",
  },
  Mars: {
    stone: { en: "Red Coral (Moonga)", hi: "मूँगा" },
    sub: { en: "Carnelian", hi: "हकीक / कार्नेलियन" },
    metal: { en: "Gold / Copper", hi: "सोना / ताँबा" },
    finger: { en: "Ring finger", hi: "अनामिका" },
    day: { en: "Tuesday morning", hi: "मंगलवार प्रातः" },
    rudraksha: { en: "3 Mukhi", hi: "3 मुखी" },
    mantra: "ॐ क्रां क्रीं क्रौं सः भौमाय नमः",
  },
  Mercury: {
    stone: { en: "Emerald (Panna)", hi: "पन्ना" },
    sub: { en: "Peridot / Green Tourmaline", hi: "पेरीडॉट / हरा टूरमलीन" },
    metal: { en: "Gold", hi: "सोना" },
    finger: { en: "Little finger", hi: "कनिष्ठा" },
    day: { en: "Wednesday morning", hi: "बुधवार प्रातः" },
    rudraksha: { en: "4 Mukhi", hi: "4 मुखी" },
    mantra: "ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः",
  },
  Jupiter: {
    stone: { en: "Yellow Sapphire (Pukhraj)", hi: "पुखराज" },
    sub: { en: "Yellow Topaz / Citrine", hi: "सुनहला / सिट्रीन" },
    metal: { en: "Gold", hi: "सोना" },
    finger: { en: "Index finger", hi: "तर्जनी" },
    day: { en: "Thursday morning", hi: "गुरुवार प्रातः" },
    rudraksha: { en: "5 Mukhi", hi: "5 मुखी" },
    mantra: "ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः",
  },
  Venus: {
    stone: { en: "Diamond (Heera) / White Sapphire", hi: "हीरा / सफेद पुखराज" },
    sub: { en: "White Zircon / Opal", hi: "सफेद ज़रकन / ओपल" },
    metal: { en: "Silver / Platinum / White Gold", hi: "चाँदी / प्लैटिनम" },
    finger: { en: "Middle or Ring finger", hi: "मध्यमा या अनामिका" },
    day: { en: "Friday morning", hi: "शुक्रवार प्रातः" },
    rudraksha: { en: "6 Mukhi", hi: "6 मुखी" },
    mantra: "ॐ द्रां द्रीं द्रौं सः शुक्राय नमः",
  },
  Saturn: {
    stone: { en: "Blue Sapphire (Neelam)", hi: "नीलम" },
    sub: { en: "Amethyst / Iolite (Neeli)", hi: "जमुनिया / नीली" },
    metal: { en: "Silver / Panchdhatu", hi: "चाँदी / पंचधातु" },
    finger: { en: "Middle finger", hi: "मध्यमा" },
    day: { en: "Saturday evening", hi: "शनिवार सायं" },
    rudraksha: { en: "7 Mukhi or 14 Mukhi", hi: "7 मुखी या 14 मुखी" },
    mantra: "ॐ प्रां प्रीं प्रौं सः शनये नमः",
  },
};

// Classical 27 Nakshatras in order (0..26): [gana, nadi, yoni, padasEn[4]]
type NakMeta = {
  gana: Bi;
  nadi: Bi;
  yoni: Bi;
  padas: [string, string, string, string];
};

const NAK_TABLE: NakMeta[] = [
  { gana: { en: "Deva", hi: "देव" }, nadi: { en: "Adi", hi: "आदि" }, yoni: { en: "Horse", hi: "अश्व" }, padas: ["Chu", "Che", "Cho", "La"] },
  { gana: { en: "Manushya", hi: "मनुष्य" }, nadi: { en: "Madhya", hi: "मध्य" }, yoni: { en: "Elephant", hi: "गज" }, padas: ["Li", "Lu", "Le", "Lo"] },
  { gana: { en: "Rakshasa", hi: "राक्षस" }, nadi: { en: "Antya", hi: "अन्त्य" }, yoni: { en: "Sheep", hi: "मेष" }, padas: ["A", "Ee", "U", "E"] },
  { gana: { en: "Manushya", hi: "मनुष्य" }, nadi: { en: "Antya", hi: "अन्त्य" }, yoni: { en: "Serpent", hi: "सर्प" }, padas: ["O", "Va", "Vi", "Vu"] },
  { gana: { en: "Deva", hi: "देव" }, nadi: { en: "Madhya", hi: "मध्य" }, yoni: { en: "Serpent", hi: "सर्प" }, padas: ["Ve", "Vo", "Ka", "Ki"] },
  { gana: { en: "Manushya", hi: "मनुष्य" }, nadi: { en: "Adi", hi: "आदि" }, yoni: { en: "Dog", hi: "श्वान" }, padas: ["Ku", "Gha", "Nga", "Chha"] },
  { gana: { en: "Deva", hi: "देव" }, nadi: { en: "Adi", hi: "आदि" }, yoni: { en: "Cat", hi: "मार्जार" }, padas: ["Ke", "Ko", "Ha", "Hi"] },
  { gana: { en: "Deva", hi: "देव" }, nadi: { en: "Madhya", hi: "मध्य" }, yoni: { en: "Sheep", hi: "मेष" }, padas: ["Hu", "He", "Ho", "Da"] },
  { gana: { en: "Rakshasa", hi: "राक्षस" }, nadi: { en: "Antya", hi: "अन्त्य" }, yoni: { en: "Cat", hi: "मार्जार" }, padas: ["Di", "Du", "De", "Do"] },
  { gana: { en: "Rakshasa", hi: "राक्षस" }, nadi: { en: "Antya", hi: "अन्त्य" }, yoni: { en: "Rat", hi: "मूषक" }, padas: ["Ma", "Mi", "Mu", "Me"] },
  { gana: { en: "Manushya", hi: "मनुष्य" }, nadi: { en: "Madhya", hi: "मध्य" }, yoni: { en: "Rat", hi: "मूषक" }, padas: ["Mo", "Ta", "Ti", "Tu"] },
  { gana: { en: "Manushya", hi: "मनुष्य" }, nadi: { en: "Adi", hi: "आदि" }, yoni: { en: "Cow", hi: "गौ" }, padas: ["Te", "To", "Pa", "Pi"] },
  { gana: { en: "Deva", hi: "देव" }, nadi: { en: "Adi", hi: "आदि" }, yoni: { en: "Buffalo", hi: "महिष" }, padas: ["Pu", "Sha", "Na", "Tha"] },
  { gana: { en: "Rakshasa", hi: "राक्षस" }, nadi: { en: "Madhya", hi: "मध्य" }, yoni: { en: "Tiger", hi: "व्याघ्र" }, padas: ["Pe", "Po", "Ra", "Ri"] },
  { gana: { en: "Deva", hi: "देव" }, nadi: { en: "Antya", hi: "अन्त्य" }, yoni: { en: "Buffalo", hi: "महिष" }, padas: ["Ru", "Re", "Ro", "Ta"] },
  { gana: { en: "Rakshasa", hi: "राक्षस" }, nadi: { en: "Antya", hi: "अन्त्य" }, yoni: { en: "Tiger", hi: "व्याघ्र" }, padas: ["Ti", "Tu", "Te", "To"] },
  { gana: { en: "Deva", hi: "देव" }, nadi: { en: "Madhya", hi: "मध्य" }, yoni: { en: "Deer", hi: "मृग" }, padas: ["Na", "Ni", "Nu", "Ne"] },
  { gana: { en: "Rakshasa", hi: "राक्षस" }, nadi: { en: "Adi", hi: "आदि" }, yoni: { en: "Deer", hi: "मृग" }, padas: ["No", "Ya", "Yi", "Yu"] },
  { gana: { en: "Rakshasa", hi: "राक्षस" }, nadi: { en: "Adi", hi: "आदि" }, yoni: { en: "Dog", hi: "श्वान" }, padas: ["Ye", "Yo", "Bha", "Bhi"] },
  { gana: { en: "Manushya", hi: "मनुष्य" }, nadi: { en: "Madhya", hi: "मध्य" }, yoni: { en: "Monkey", hi: "वानर" }, padas: ["Bhu", "Dha", "Pha", "Dha"] },
  { gana: { en: "Manushya", hi: "मनुष्य" }, nadi: { en: "Antya", hi: "अन्त्य" }, yoni: { en: "Mongoose", hi: "नकुल" }, padas: ["Bhe", "Bho", "Ja", "Ji"] },
  { gana: { en: "Deva", hi: "देव" }, nadi: { en: "Antya", hi: "अन्त्य" }, yoni: { en: "Monkey", hi: "वानर" }, padas: ["Khi", "Khu", "Khe", "Kho"] },
  { gana: { en: "Rakshasa", hi: "राक्षस" }, nadi: { en: "Madhya", hi: "मध्य" }, yoni: { en: "Lion", hi: "सिंह" }, padas: ["Ga", "Gi", "Gu", "Ge"] },
  { gana: { en: "Rakshasa", hi: "राक्षस" }, nadi: { en: "Adi", hi: "आदि" }, yoni: { en: "Horse", hi: "अश्व" }, padas: ["Go", "Sa", "Si", "Su"] },
  { gana: { en: "Manushya", hi: "मनुष्य" }, nadi: { en: "Adi", hi: "आदि" }, yoni: { en: "Lion", hi: "सिंह" }, padas: ["Se", "So", "Da", "Di"] },
  { gana: { en: "Manushya", hi: "मनुष्य" }, nadi: { en: "Madhya", hi: "मध्य" }, yoni: { en: "Cow", hi: "गौ" }, padas: ["Du", "Tha", "Jha", "Da"] },
  { gana: { en: "Deva", hi: "देव" }, nadi: { en: "Antya", hi: "अन्त्य" }, yoni: { en: "Elephant", hi: "गज" }, padas: ["De", "Do", "Cha", "Chi"] },
];

const NAK_NAMES = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

function findNakshatraIndex(nakName: string, fallbackLon: number): number {
  const norm = nakName.toLowerCase().trim();
  const hit = NAK_NAMES.findIndex((n) => n.toLowerCase() === norm);
  if (hit >= 0) return hit;
  return Math.max(0, Math.min(26, Math.floor((fallbackLon % 360) / (360 / 27))));
}

function payaFromMoonHouse(house: number, lang: Lang): string {
  if ([1, 6, 11].includes(house)) return lang === "hi" ? "स्वर्ण (Gold)" : "Gold (Swarna)";
  if ([2, 5, 9].includes(house)) return lang === "hi" ? "चाँदी (Silver)" : "Silver (Rajata)";
  if ([3, 7, 10].includes(house)) return lang === "hi" ? "ताँबा (Copper)" : "Copper (Tamra)";
  return lang === "hi" ? "लोहा (Iron)" : "Iron (Loha)";
}

export type GeneralPredictionsData = {
  lagnaSign: string;
  lagnaLord: string;
  lagnaLordHouse: number;
  lagnaLordSign: string;
  moonSign: string;
  sunSign: string;
  nakshatra: string;
  pada: number;
  atmakaraka: string;
  runningDasha: string[];
  sadeSatiLabel: string;
  lagnaPrediction: string;
  moonPrediction: string;
  lagnaLordPrediction: string;
  careerOutlook: string;
  dashaOutlook: string;
  strengths: string[];
  cautions: string[];
  lifeStone: { name: string; sub: string; metal: string; finger: string; day: string; mantra: string; rudraksha: string };
  luckySummary: { numbers: string; colors: string; day: string };
};

export function computeGeneralPredictions(
  chart: Chart,
  dasha?: Dasha,
  sade?: SadeSati,
  lang: Lang = "en",
): GeneralPredictionsData {
  const lagnaSign = chart.lagna.sign;
  const lagnaIdx = Math.max(0, signIndex(lagnaSign));
  const lagnaLord = SIGN_LORDS[lagnaIdx];
  const lagnaLordPos = chart.planets[lagnaLord];
  const lagnaLordHouse = lagnaLordPos?.house ?? 1;
  const lagnaLordSign = lagnaLordPos?.sign ?? lagnaSign;

  const moon = chart.planets.Moon;
  const sun = chart.planets.Sun;
  const lp = SIGN_PROFILES[lagnaSign] ?? SIGN_PROFILES.Aries;
  const mp = SIGN_PROFILES[moon.sign] ?? SIGN_PROFILES.Aries;
  const jaimini = computeJaiminiCharts(chart);
  const gemInfo = PLANET_GEM[lagnaLord] ?? PLANET_GEM.Sun;

  const runningDasha = dasha?.current ?? [];
  const dashaStr = runningDasha.join(" / ");
  const sadeNow = sade?.now;
  const sadeSatiLabel = sadeNow
    ? sadeNow.sade_sati
      ? `${lang === "hi" ? "साढ़ेसाती सक्रिय" : "Active Sade Sati"} (${sadeNow.phase ?? ""})`
      : sadeNow.dhaiya
        ? `${lang === "hi" ? "ढैया सक्रिय" : "Dhaiya Active"} (${sadeNow.dhaiya})`
        : lang === "hi"
          ? "सामान्य (सक्रिय नहीं)"
          : "Not active"
    : "—";

  const lagnaLordPrediction =
    lang === "hi"
      ? `लग्नेश ${lagnaLord} कुंडली के भाव ${lagnaLordHouse} (${lagnaLordSign}) में स्थित हैं। इससे आपके जीवन की मुख्य दिशा व व्यक्तित्व प्रभाव भाव ${lagnaLordHouse} के विषयों से जुड़ते हैं।`
      : `Lagna Lord ${lagnaLord} is placed in House ${lagnaLordHouse} (${lagnaLordSign}), channelling your personal vitality and life direction through ${lagnaLordHouse}th-house affairs.`;

  const dashaOutlook =
    runningDasha.length > 0
      ? lang === "hi"
        ? `वर्तमान में ${dashaStr} की विंशोत्तरी दशा चल रही है। दशा स्वामी ग्रहों के कारकत्व व भावों पर ध्यान केंद्रित करने से सर्वोत्तम परिणाम प्राप्त होंगे।`
        : `You are currently running ${dashaStr} Vimshottari Dasha. Align major decisions with the houses ruled and occupied by ${runningDasha[0]} and ${runningDasha[1] ?? runningDasha[0]}.`
      : lang === "hi"
        ? "दशा डेटा लोड होने पर सक्रिय महादशा व अंतर्दशा का फलादेश दिखेगा।"
        : "Current Mahadasha and Antardasha guidance aligns with natal planetary dignity.";

  const strongPlanets = Object.entries(chart.planets)
    .filter(([, p]) => p.dignity === "exalted" || p.dignity === "own")
    .map(([name, p]) => (lang === "hi" ? `${name} (${p.dignity === "exalted" ? "उच्च" : "स्वराशि"} · भाव ${p.house})` : `${name} (${p.dignity}, H${p.house})`));

  const strengths: BiList = {
    en: [
      `Ascendant temperament (${lagnaSign}): ${lp.element.en}, ${lp.quality.en}.`,
      `Jaimini Atmakaraka: ${jaimini.atmakaraka.planet} (Navamsa ${jaimini.karakamsaSign}).`,
      strongPlanets.length > 0 ? `Strong natal planets: ${strongPlanets.join(", ")}.` : `Balanced planetary distribution across Kendra & Trikona houses.`,
    ],
    hi: [
      `लग्न प्रकृति (${lagnaSign}): ${lp.element.hi}, ${lp.quality.hi}।`,
      `जैमिनी आत्मकारक: ${jaimini.atmakaraka.planet} (नवांश ${jaimini.karakamsaSign})।`,
      strongPlanets.length > 0 ? `बलवान ग्रह: ${strongPlanets.join(", ")}।` : `केंद्र व त्रिकोण भावों में संतुलित ग्रह स्थिति।`,
    ],
  };

  const cautions: BiList = {
    en: [
      chart.doshas.kaal_sarp.present
        ? "Kaal Sarp pattern noted: maintain calm routines and gradual long-term planning."
        : "No Kaal Sarp yoga at birth.",
      chart.doshas.manglik.present
        ? "Manglik combination noted: mutual patience and thorough chart matching recommended."
        : "Balance daily work and rest; consult detailed remedies report before wearing gemstones.",
    ],
    hi: [
      chart.doshas.kaal_sarp.present
        ? "कुंडली में कालसर्प योग: धैर्यपूर्ण दीर्घकालिक योजना और नियमित दिनचर्या लाभप्रद है।"
        : "जन्म कुंडली में कालसर्प योग नहीं है।",
      chart.doshas.manglik.present
        ? "मांगलिक प्रभाव उपस्थित: संवाद में संयम व विवाह से पूर्व पूर्ण गुण-दोष मिलान उपयोगी है।"
        : "रत्न धारण से पूर्व लग्न व दशा अनुसार योग्य ज्योतिषी से परामर्श अवश्य लें।",
    ],
  };

  return {
    lagnaSign,
    lagnaLord,
    lagnaLordHouse,
    lagnaLordSign,
    moonSign: moon.sign,
    sunSign: sun.sign,
    nakshatra: moon.nakshatra.name,
    pada: moon.nakshatra.pada,
    atmakaraka: jaimini.atmakaraka.planet,
    runningDasha,
    sadeSatiLabel,
    lagnaPrediction: lp.lagnaTraits[lang],
    moonPrediction: mp.moonTraits[lang],
    lagnaLordPrediction,
    careerOutlook: lp.careerHints[lang],
    dashaOutlook,
    strengths: strengths[lang],
    cautions: cautions[lang],
    lifeStone: {
      name: gemInfo.stone[lang],
      sub: gemInfo.sub[lang],
      metal: gemInfo.metal[lang],
      finger: gemInfo.finger[lang],
      day: gemInfo.day[lang],
      mantra: gemInfo.mantra,
      rudraksha: gemInfo.rudraksha[lang],
    },
    luckySummary: {
      numbers: lp.luckyNumbers.join(", "),
      colors: lp.luckyColors[lang],
      day: lp.luckyDay[lang],
    },
  };
}

export type AvakahadaData = {
  moonSign: string;
  rashiLord: string;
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
  luckyNumbers: string;
  luckyColors: string;
  luckyDay: string;
};

export function computeAvakahada(chart: Chart, lang: Lang = "en"): AvakahadaData {
  const moon = chart.planets.Moon;
  const nakIdx = findNakshatraIndex(moon.nakshatra.name, moon.longitude);
  const meta = NAK_TABLE[nakIdx];
  const padaIdx = Math.max(0, Math.min(3, (moon.nakshatra.pada || 1) - 1));
  const sp = SIGN_PROFILES[moon.sign] ?? SIGN_PROFILES.Aries;
  const lp = SIGN_PROFILES[chart.lagna.sign] ?? SIGN_PROFILES.Aries;
  const rashiLord = SIGN_LORDS[Math.max(0, signIndex(moon.sign))];

  return {
    moonSign: moon.sign,
    rashiLord,
    nakshatra: moon.nakshatra.name,
    pada: moon.nakshatra.pada,
    nameAlphabet: meta.padas[padaIdx],
    gana: meta.gana[lang],
    nadi: meta.nadi[lang],
    yoni: meta.yoni[lang],
    varna: sp.varna[lang],
    vashya: sp.vashya[lang],
    tatva: sp.tatva[lang],
    paya: payaFromMoonHouse(moon.house, lang),
    luckyNumbers: lp.luckyNumbers.join(", "),
    luckyColors: lp.luckyColors[lang],
    luckyDay: lp.luckyDay[lang],
  };
}

export type LagnaGemstonesResult = {
  lagnaSign: string;
  lifeStone: { house: number; planet: string; stone: string; sub: string; metal: string; finger: string; day: string; rudraksha: string };
  beneficStone: { house: number; planet: string; stone: string; sub: string };
  fortuneStone: { house: number; planet: string; stone: string; sub: string };
};

export function computeGemstonesForLagna(lagnaSign: string, lang: Lang = "en"): LagnaGemstonesResult {
  const idx = Math.max(0, signIndex(lagnaSign));
  const l1 = SIGN_LORDS[idx];
  const l5 = SIGN_LORDS[(idx + 4) % 12];
  const l9 = SIGN_LORDS[(idx + 8) % 12];
  const g1 = PLANET_GEM[l1] ?? PLANET_GEM.Sun;
  const g5 = PLANET_GEM[l5] ?? PLANET_GEM.Sun;
  const g9 = PLANET_GEM[l9] ?? PLANET_GEM.Sun;

  return {
    lagnaSign: SIGNS[idx],
    lifeStone: {
      house: 1,
      planet: l1,
      stone: g1.stone[lang],
      sub: g1.sub[lang],
      metal: g1.metal[lang],
      finger: g1.finger[lang],
      day: g1.day[lang],
      rudraksha: g1.rudraksha[lang],
    },
    beneficStone: { house: 5, planet: l5, stone: g5.stone[lang], sub: g5.sub[lang] },
    fortuneStone: { house: 9, planet: l9, stone: g9.stone[lang], sub: g9.sub[lang] },
  };
}

export type DashaLookupResult = {
  valid: boolean;
  targetDate: string;
  lords: string[];
  ageYears: number | null;
  mahadashaEnd: string | null;
};

export function lookupDashaAtDate(
  dasha: Dasha | undefined,
  targetDay: string,
  birthDatetime: string,
): DashaLookupResult {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDay) || !dasha?.mahadashas?.length) {
    return { valid: false, targetDate: targetDay, lords: [], ageYears: null, mahadashaEnd: null };
  }
  const targetIso = `${targetDay}T12:00:00`;
  const targetDateObj = new Date(targetIso);
  if (Number.isNaN(targetDateObj.getTime())) {
    return { valid: false, targetDate: targetDay, lords: [], ageYears: null, mahadashaEnd: null };
  }

  const md = dasha.mahadashas.find((m) => isCurrent(m, targetDateObj));
  const ad = md?.sub?.find((a) => isCurrent(a, targetDateObj));
  const pd = ad?.sub?.find((p) => isCurrent(p, targetDateObj));
  const lords = [md?.lord, ad?.lord, pd?.lord].filter((x): x is string => Boolean(x));

  const birthMs = new Date(birthDatetime).getTime();
  const ageYears = Number.isNaN(birthMs)
    ? null
    : Math.max(0, Math.floor((targetDateObj.getTime() - birthMs) / (365.2425 * 24 * 3600 * 1000)));

  return {
    valid: true,
    targetDate: targetDay,
    lords,
    ageYears,
    mahadashaEnd: md?.end?.slice(0, 10) ?? null,
  };
}

export type RashiCompatResult = {
  signA: string;
  signB: string;
  lordA: string;
  lordB: string;
  spacing: string;
  verdict: string;
  tone: "good" | "mixed" | "bad";
};

const NATURAL_FRIENDS: Record<string, readonly string[]> = {
  Sun: ["Moon", "Mars", "Jupiter"],
  Moon: ["Sun", "Mercury"],
  Mars: ["Sun", "Moon", "Jupiter"],
  Mercury: ["Sun", "Venus"],
  Jupiter: ["Sun", "Moon", "Mars"],
  Venus: ["Mercury", "Saturn"],
  Saturn: ["Mercury", "Venus"],
};

export function computeRashiCompatibility(signA: string, signB: string, lang: Lang = "en"): RashiCompatResult {
  const idxA = Math.max(0, signIndex(signA));
  const idxB = Math.max(0, signIndex(signB));
  const a = SIGNS[idxA];
  const b = SIGNS[idxB];
  const lordA = SIGN_LORDS[idxA];
  const lordB = SIGN_LORDS[idxB];

  const stepAB = ((idxB - idxA + 12) % 12) + 1;
  const stepBA = ((idxA - idxB + 12) % 12) + 1;
  const minStep = Math.min(stepAB, stepBA);
  const maxStep = Math.max(stepAB, stepBA);
  const spacing = stepAB === 1 ? "1-1" : `${minStep}-${maxStep}`;

  const abFriend = lordA === lordB || NATURAL_FRIENDS[lordA]?.includes(lordB);
  const baFriend = lordA === lordB || NATURAL_FRIENDS[lordB]?.includes(lordA);

  const difficultSpacing = spacing === "6-8" || spacing === "2-12";
  const goodSpacing = spacing === "1-1" || spacing === "1-7" || spacing === "5-9" || spacing === "3-11" || spacing === "4-10";

  let tone: "good" | "mixed" | "bad" = "mixed";
  if ((abFriend && baFriend) && !difficultSpacing) tone = "good";
  else if (difficultSpacing && !abFriend && !baFriend) tone = "bad";
  else if (goodSpacing && (abFriend || baFriend)) tone = "good";

  const verdict =
    tone === "good"
      ? lang === "hi"
        ? `शुभ तालमेल (${spacing} भकूट व मैत्रीपूर्ण राशि स्वामी)`
        : `Harmonious Match (${spacing} Bhakoot & friendly lords)`
      : tone === "bad"
        ? lang === "hi"
          ? `भकूट सावधानी (${spacing} — पूर्ण गुण मिलान जांचें)`
          : `Challenging (${spacing} Bhakoot — full Ashtakoota review advised)`
        : lang === "hi"
          ? `मध्यम तालमेल (${spacing} स्थिति व मिश्रित मैत्री)`
          : `Balanced / Moderate (${spacing} spacing)`;

  return { signA: a, signB: b, lordA, lordB, spacing, verdict, tone };
}

export function computeVedicCalculators(
  chart: Chart,
  dasha: Dasha | undefined,
  kundli: Pick<Kundli, "name" | "datetime_local">,
  lang: Lang = "en",
  gemLagnaOverride?: string,
  dashaTargetDate?: string,
  partnerSign?: string,
) {
  const avakahada = computeAvakahada(chart, lang);
  const gemstones = computeGemstonesForLagna(gemLagnaOverride || chart.lagna.sign, lang);
  const dashaLookup = lookupDashaAtDate(
    dasha,
    dashaTargetDate || kundli.datetime_local.slice(0, 10),
    kundli.datetime_local,
  );
  const moonDigit = reduceToDigit(signIndex(chart.planets.Moon.sign) + 1);
  const rashiCompat = computeRashiCompatibility(
    chart.planets.Moon.sign,
    partnerSign || SIGNS[(signIndex(chart.planets.Moon.sign) + 6) % 12],
    lang,
  );

  return { avakahada, gemstones, dashaLookup, moonDigit, rashiCompat };
}

export type GocharConjunction = {
  transitPlanet: string;
  sign: string;
  houseFromLagna: number;
  houseFromMoon: number;
  natalPlanets: string[];
  onLagna: boolean;
};

export type GocharOverlayResult = {
  overlayBySign: string[][];
  conjunctions: GocharConjunction[];
};

/**
 * Builds combined Natal + Live Transit (Gochar) sign labels (`Su` natal + `Su*` transit)
 * and identifies active conjunctions where transiting planets cross natal planets or Lagna.
 */
export function buildGocharOverlay(
  chart: Chart | null | undefined,
  transits: { planet: string; sign: string; house_from_lagna?: number; house_from_moon?: number }[],
  abbr: (planet: string) => string,
): GocharOverlayResult {
  const overlayBySign: string[][] = Array.from({ length: 12 }, () => []);
  const natalBySignIdx: Record<number, string[]> = {};
  for (let i = 0; i < 12; i++) natalBySignIdx[i] = [];

  if (chart) {
    for (const [planet, pos] of Object.entries(chart.planets)) {
      const idx = pos.sign_index - 1;
      if (idx >= 0 && idx < 12) {
        natalBySignIdx[idx].push(planet);
        overlayBySign[idx].push(abbr(planet));
      }
    }
  }

  const conjunctions: GocharConjunction[] = [];
  const lagnaIdx = chart ? chart.lagna.sign_index - 1 : -1;

  for (const tr of transits) {
    const idx = signIndex(tr.sign);
    if (idx < 0 || idx >= 12) continue;
    overlayBySign[idx].push(`${abbr(tr.planet)}*`);

    const natalHere = natalBySignIdx[idx] ?? [];
    const onLagna = idx === lagnaIdx;
    if (natalHere.length > 0 || onLagna) {
      conjunctions.push({
        transitPlanet: tr.planet,
        sign: tr.sign,
        houseFromLagna: tr.house_from_lagna ?? ((idx - Math.max(0, lagnaIdx) + 12) % 12) + 1,
        houseFromMoon: tr.house_from_moon ?? 1,
        natalPlanets: natalHere,
        onLagna,
      });
    }
  }

  return { overlayBySign, conjunctions };
}
