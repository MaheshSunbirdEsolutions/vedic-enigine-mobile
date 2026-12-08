/**
 * Vedic Baby Names Suggestion engine based on Birth Nakshatra (1..27) and Pada (1..4) syllables,
 * enriched with Avakahada Chakra attributes and Chaldean Numerology harmony for the baby's DOB.
 */
import type { Chart, Kundli, Lang } from "@/types/api";
import { computeNameNumber, parseBirthDate, reduceToDigit, sumAllDigits, type NumDigit, type NumTone } from "./numerology";
import { computeAvakahada } from "./predictionsCalculators";

export type BabyGender = "boy" | "girl";

export type BabyNameEntry = {
  syllable: string;
  nameEn: string;
  nameHi: string;
  gender: BabyGender;
  meaningEn: string;
  meaningHi: string;
};

type NakSeed = {
  nakshatra: string;
  padas: [string, string, string, string];
  names: BabyNameEntry[];
};

/**
 * Curated Vedic & modern Indian names aligned to the starting syllables (Akshara)
 * of all 27 Nakshatras (and all 4 Padas per Nakshatra).
 */
export const NAKSHATRA_BABY_NAMES: readonly NakSeed[] = [
  {
    nakshatra: "Ashwini",
    padas: ["Chu", "Che", "Cho", "La"],
    names: [
      { syllable: "Chu", nameEn: "Chudamani", nameHi: "चूड़ामणि", gender: "boy", meaningEn: "Crest jewel", meaningHi: "शिरोमणि रत्न" },
      { syllable: "Chu", nameEn: "Chumbita", nameHi: "चुम्बिता", gender: "girl", meaningEn: "Graceful & cherished", meaningHi: "सौम्य और प्रिय" },
      { syllable: "Che", nameEn: "Chetan", nameHi: "चेतन", gender: "boy", meaningEn: "Consciousness & vitality", meaningHi: "जागरूक व जीवंत" },
      { syllable: "Che", nameEn: "Chetana", nameHi: "चेतना", gender: "girl", meaningEn: "Intelligence & awareness", meaningHi: "बुद्धि व चेतना" },
      { syllable: "Cho", nameEn: "Chola", nameHi: "चोल", gender: "boy", meaningEn: "Ancient royal dynasty", meaningHi: "प्रसिद्ध राजवंश" },
      { syllable: "La", nameEn: "Lakshya", nameHi: "लक्ष्य", gender: "boy", meaningEn: "Aim & clear purpose", meaningHi: "उद्देश्य व ध्येय" },
      { syllable: "La", nameEn: "Lavanya", nameHi: "लावण्या", gender: "girl", meaningEn: "Grace & radiance", meaningHi: "सौंदर्य व आभा" },
    ],
  },
  {
    nakshatra: "Bharani",
    padas: ["Li", "Lu", "Le", "Lo"],
    names: [
      { syllable: "Li", nameEn: "Likhit", nameHi: "लिखित", gender: "boy", meaningEn: "Destined & well-versed", meaningHi: "सुपठित व भाग्यशाली" },
      { syllable: "Li", nameEn: "Lipika", nameHi: "लिपिका", gender: "girl", meaningEn: "Articulate script", meaningHi: "सुंदर लेख व वाणी" },
      { syllable: "Lu", nameEn: "Luv", nameHi: "लव", gender: "boy", meaningEn: "Son of Sri Rama", meaningHi: "श्री राम के पुत्र" },
      { syllable: "Lu", nameEn: "Lubhna", nameHi: "लुभना", gender: "girl", meaningEn: "Graceful charm", meaningHi: "मनमोहक सौंदर्य" },
      { syllable: "Le", nameEn: "Lekhesh", nameHi: "लेखेश", gender: "boy", meaningEn: "Master of learning", meaningHi: "लेखन व ज्ञान के स्वामी" },
      { syllable: "Le", nameEn: "Lekha", nameHi: "लेखा", gender: "girl", meaningEn: "Sacred line & destiny", meaningHi: "सौभाग्य की रेखा" },
      { syllable: "Lo", nameEn: "Lokesh", nameHi: "लोकेश", gender: "boy", meaningEn: "Lord of the universe", meaningHi: "तीनों लोकों के स्वामी" },
      { syllable: "Lo", nameEn: "Lochana", nameHi: "लोचना", gender: "girl", meaningEn: "Radiant eyes", meaningHi: "सुंदर नेत्रों वाली" },
    ],
  },
  {
    nakshatra: "Krittika",
    padas: ["A", "Ee", "U", "E"],
    names: [
      { syllable: "A", nameEn: "Aarav", nameHi: "आरव", gender: "boy", meaningEn: "Peaceful & wise sound", meaningHi: "शांत व मधुर ध्वनि" },
      { syllable: "A", nameEn: "Ananya", nameHi: "अनन्या", gender: "girl", meaningEn: "Matchless & unique", meaningHi: "अद्वितीय व अनुपम" },
      { syllable: "Ee", nameEn: "Eeshan", nameHi: "ईशान", gender: "boy", meaningEn: "Lord Shiva; north-east light", meaningHi: "भगवान शिव" },
      { syllable: "Ee", nameEn: "Eesha", nameHi: "ईशा", gender: "girl", meaningEn: "Goddess Parvati; protector", meaningHi: "माँ पार्वती; रक्षिका" },
      { syllable: "U", nameEn: "Utkarsh", nameHi: "उत्कर्ष", gender: "boy", meaningEn: "Prosperity & ascent", meaningHi: "उन्नति व समृद्धि" },
      { syllable: "U", nameEn: "Urvi", nameHi: "उर्वी", gender: "girl", meaningEn: "Earth & abundance", meaningHi: "पृथ्वी व समृद्धि" },
      { syllable: "E", nameEn: "Ekansh", nameHi: "एकांश", gender: "boy", meaningEn: "Whole & undivided spirit", meaningHi: "सम्पूर्ण व एकाग्र" },
      { syllable: "E", nameEn: "Ekta", nameHi: "एकता", gender: "girl", meaningEn: "Unity & harmony", meaningHi: "समरसता व एकता" },
    ],
  },
  {
    nakshatra: "Rohini",
    padas: ["O", "Va", "Vi", "Vu"],
    names: [
      { syllable: "O", nameEn: "Omkar", nameHi: "ओंकार", gender: "boy", meaningEn: "Sacred primordial sound Om", meaningHi: "पवित्र प्रणव ध्वनि" },
      { syllable: "O", nameEn: "Ojasvi", nameHi: "ओजस्वी", gender: "girl", meaningEn: "Lustrous & energetic", meaningHi: "तेजस्वी व ऊर्जावान" },
      { syllable: "Va", nameEn: "Varun", nameHi: "वरुण", gender: "boy", meaningEn: "Lord of cosmic waters", meaningHi: "जल के देवता" },
      { syllable: "Va", nameEn: "Vamika", nameHi: "वामिका", gender: "girl", meaningEn: "Goddess Durga", meaningHi: "माँ दुर्गा का नाम" },
      { syllable: "Vi", nameEn: "Vihaan", nameHi: "विहान", gender: "boy", meaningEn: "First ray of dawn", meaningHi: "भोर की प्रथम किरण" },
      { syllable: "Vi", nameEn: "Vidya", nameHi: "विद्या", gender: "girl", meaningEn: "Wisdom & sacred knowledge", meaningHi: "ज्ञान व विद्या" },
      { syllable: "Vu", nameEn: "Vrishti", nameHi: "वृष्टि", gender: "girl", meaningEn: "Nourishing rain", meaningHi: "पावन वर्षा" },
    ],
  },
  {
    nakshatra: "Mrigashira",
    padas: ["Ve", "Vo", "Ka", "Ki"],
    names: [
      { syllable: "Ve", nameEn: "Vedant", nameHi: "वेदांत", gender: "boy", meaningEn: "Crown of the Vedas", meaningHi: "वेदों का सार" },
      { syllable: "Ve", nameEn: "Vedika", nameHi: "वेदिका", gender: "girl", meaningEn: "Sacred altar & consciousness", meaningHi: "पवित्र वेदी व ज्ञान" },
      { syllable: "Vo", nameEn: "Voma", nameHi: "वोम", gender: "girl", meaningEn: "Heavenly grace", meaningHi: "दिव्य कृपा" },
      { syllable: "Ka", nameEn: "Kartikeya", nameHi: "कार्तिकेय", gender: "boy", meaningEn: "Lord Subrahmanya", meaningHi: "भगवान स्कंद" },
      { syllable: "Ka", nameEn: "Kavya", nameHi: "काव्या", gender: "girl", meaningEn: "Poetry & beauty", meaningHi: "सुंदर काव्य" },
      { syllable: "Ki", nameEn: "Kiran", nameHi: "किरण", gender: "boy", meaningEn: "Ray of light", meaningHi: "प्रकाश की किरण" },
      { syllable: "Ki", nameEn: "Kirti", nameHi: "कीर्ति", gender: "girl", meaningEn: "Fame & nobility", meaningHi: "सुयश व कीर्ति" },
    ],
  },
  {
    nakshatra: "Ardra",
    padas: ["Ku", "Gha", "Nga", "Chha"],
    names: [
      { syllable: "Ku", nameEn: "Kushal", nameHi: "कुशल", gender: "boy", meaningEn: "Skilled & auspicious", meaningHi: "दक्ष व मंगलमय" },
      { syllable: "Ku", nameEn: "Kumud", nameHi: "कुमुद", gender: "girl", meaningEn: "Moon-lotus flower", meaningHi: "श्वेत कमल" },
      { syllable: "Gha", nameEn: "Ghanashyam", nameHi: "घनश्याम", gender: "boy", meaningEn: "Lord Krishna (dark cloud)", meaningHi: "श्री कृष्ण" },
      { syllable: "Nga", nameEn: "Nganba", nameHi: "ंगनबा", gender: "boy", meaningEn: "Bright & noble", meaningHi: "उज्ज्वल व श्रेष्ठ" },
      { syllable: "Chha", nameEn: "Chhaya", nameHi: "छाया", gender: "girl", meaningEn: "Sheltering grace", meaningHi: "शीतल छाया" },
    ],
  },
  {
    nakshatra: "Punarvasu",
    padas: ["Ke", "Ko", "Ha", "Hi"],
    names: [
      { syllable: "Ke", nameEn: "Keshav", nameHi: "केशव", gender: "boy", meaningEn: "Lord Vishnu / Krishna", meaningHi: "भगवान श्री विष्णु" },
      { syllable: "Ke", nameEn: "Keya", nameHi: "केया", gender: "girl", meaningEn: "Monsoon flower", meaningHi: "वर्षा ऋतु का पुष्प" },
      { syllable: "Ko", nameEn: "Kovid", nameHi: "कोविद", gender: "boy", meaningEn: "Learned scholar", meaningHi: "विद्वान व बुद्धिमान" },
      { syllable: "Ko", nameEn: "Komal", nameHi: "कोमल", gender: "girl", meaningEn: "Gentle & delicate", meaningHi: "सौम्य व कोमल" },
      { syllable: "Ha", nameEn: "Harsh", nameHi: "हर्ष", gender: "boy", meaningEn: "Joy & radiance", meaningHi: "आनंद व उल्लास" },
      { syllable: "Ha", nameEn: "Harshita", nameHi: "हर्षिता", gender: "girl", meaningEn: "Full of joy", meaningHi: "प्रसन्नचित्त" },
      { syllable: "Hi", nameEn: "Himanshu", nameHi: "हिमांशु", gender: "boy", meaningEn: "Cooling Moon", meaningHi: "शीतल चंद्रमा" },
      { syllable: "Hi", nameEn: "Himani", nameHi: "हिमानी", gender: "girl", meaningEn: "Goddess Parvati", meaningHi: "माँ पार्वती" },
    ],
  },
  {
    nakshatra: "Pushya",
    padas: ["Hu", "He", "Ho", "Da"],
    names: [
      { syllable: "Hu", nameEn: "Hulash", nameHi: "हुलास", gender: "boy", meaningEn: "Joyous spirit", meaningHi: "आनंदमयी भावना" },
      { syllable: "He", nameEn: "Hemant", nameHi: "हेमंत", gender: "boy", meaningEn: "Golden early winter", meaningHi: "स्वर्णिम ऋतु" },
      { syllable: "He", nameEn: "Hema", nameHi: "हेमा", gender: "girl", meaningEn: "Golden & pure", meaningHi: "स्वर्ण जैसी पवित्र" },
      { syllable: "Ho", nameEn: "Hotesh", nameHi: "होतेश", gender: "boy", meaningEn: "Lord of sacred yajna", meaningHi: "यज्ञ के स्वामी" },
      { syllable: "Da", nameEn: "Darshan", nameHi: "दर्शन", gender: "boy", meaningEn: "Sacred vision & philosophy", meaningHi: "दिव्य दृष्टि" },
      { syllable: "Da", nameEn: "Damini", nameHi: "दामिनी", gender: "girl", meaningEn: "Luminous lightning", meaningHi: "प्रकाशमान दामिनी" },
    ],
  },
  {
    nakshatra: "Ashlesha",
    padas: ["Di", "Du", "De", "Do"],
    names: [
      { syllable: "Di", nameEn: "Divyansh", nameHi: "दिव्यांश", gender: "boy", meaningEn: "Divine light part", meaningHi: "दिव्य अंश" },
      { syllable: "Di", nameEn: "Divya", nameHi: "दिव्या", gender: "girl", meaningEn: "Heavenly brilliance", meaningHi: "दिव्य आभा" },
      { syllable: "Du", nameEn: "Durgesh", nameHi: "दुर्गेश", gender: "boy", meaningEn: "Lord of strength", meaningHi: "शक्ति व दुर्ग स्वामी" },
      { syllable: "Du", nameEn: "Durga", nameHi: "दुर्गा", gender: "girl", meaningEn: "Goddess Durga", meaningHi: "माँ दुर्गा" },
      { syllable: "De", nameEn: "Devansh", nameHi: "देवांश", gender: "boy", meaningEn: "Part of the divine", meaningHi: "ईश्वर का अंश" },
      { syllable: "De", nameEn: "Devika", nameHi: "देविका", gender: "girl", meaningEn: "Goddess", meaningHi: "देवी स्वरूपा" },
      { syllable: "Do", nameEn: "Dolon", nameHi: "डोलन", gender: "girl", meaningEn: "Graceful fragrance", meaningHi: "सुगंधित व सौम्य" },
    ],
  },
  {
    nakshatra: "Magha",
    padas: ["Ma", "Mi", "Mu", "Me"],
    names: [
      { syllable: "Ma", nameEn: "Madhav", nameHi: "माधव", gender: "boy", meaningEn: "Lord Krishna", meaningHi: "भगवान श्रीकृष्ण" },
      { syllable: "Ma", nameEn: "Mahima", nameHi: "महिमा", gender: "girl", meaningEn: "Greatness & glory", meaningHi: "गौरव व महिमा" },
      { syllable: "Mi", nameEn: "Mihir", nameHi: "मिहिर", gender: "boy", meaningEn: "Radiant Sun", meaningHi: "तेजस्वी सूर्य" },
      { syllable: "Mi", nameEn: "Meera", nameHi: "मीरा", gender: "girl", meaningEn: "Devotee of Krishna", meaningHi: "कृष्ण भक्ति स्वरूपा" },
      { syllable: "Mu", nameEn: "Mukund", nameHi: "मुकुंद", gender: "boy", meaningEn: "Giver of liberation (Vishnu)", meaningHi: "मोक्षदाता श्रीविष्णु" },
      { syllable: "Me", nameEn: "Meghna", nameHi: "मेघना", gender: "girl", meaningEn: "Sacred river; cloud-born", meaningHi: "पावन सरिता" },
    ],
  },
  {
    nakshatra: "Purva Phalguni",
    padas: ["Mo", "Ta", "Ti", "Tu"],
    names: [
      { syllable: "Mo", nameEn: "Mohit", nameHi: "मोहित", gender: "boy", meaningEn: "Charming & graceful", meaningHi: "आकर्षक व सौम्य" },
      { syllable: "Mo", nameEn: "Mohini", nameHi: "मोहिनी", gender: "girl", meaningEn: "Graceful beauty", meaningHi: "मनमोहिनी" },
      { syllable: "Ta", nameEn: "Tanmay", nameHi: "तन्मय", gender: "boy", meaningEn: "Deeply absorbed & focused", meaningHi: "एकाग्र व लीन" },
      { syllable: "Ta", nameEn: "Tara", nameHi: "तारा", gender: "girl", meaningEn: "Guiding star", meaningHi: "नक्षत्र ज्योति" },
      { syllable: "Ti", nameEn: "Tilak", nameHi: "तिलक", gender: "boy", meaningEn: "Sacred mark of honour", meaningHi: "गौरव का तिलक" },
      { syllable: "Ti", nameEn: "Tisha", nameHi: "तिषा", gender: "girl", meaningEn: "Auspicious joy", meaningHi: "शुभ आनंद" },
      { syllable: "Tu", nameEn: "Tushar", nameHi: "तुषार", gender: "boy", meaningEn: "Pure snow / dew drop", meaningHi: "निर्मल हिम कण" },
      { syllable: "Tu", nameEn: "Tulsi", nameHi: "तुलसी", gender: "girl", meaningEn: "Sacred basil plant", meaningHi: "पवित्र तुलसी" },
    ],
  },
  {
    nakshatra: "Uttara Phalguni",
    padas: ["Te", "To", "Pa", "Pi"],
    names: [
      { syllable: "Te", nameEn: "Tejas", nameHi: "तेजस", gender: "boy", meaningEn: "Brilliance & spiritual glow", meaningHi: "दिव्य तेज व आभा" },
      { syllable: "Te", nameEn: "Tejaswini", nameHi: "तेजस्विनी", gender: "girl", meaningEn: "Luminous & strong", meaningHi: "तेजस्विनी" },
      { syllable: "To", nameEn: "Toshit", nameHi: "तोषित", gender: "boy", meaningEn: "Contented & cheerful", meaningHi: "संतुष्ट व प्रसन्न" },
      { syllable: "Pa", nameEn: "Parth", nameHi: "पार्थ", gender: "boy", meaningEn: "Arjuna (focused archer)", meaningHi: "अर्जुन" },
      { syllable: "Pa", nameEn: "Pallavi", nameHi: "पल्लवी", gender: "girl", meaningEn: "Fresh young sprout", meaningHi: "नवीन कोपल" },
      { syllable: "Pi", nameEn: "Piyush", nameHi: "पीयूष", gender: "boy", meaningEn: "Sacred nectar (Amrit)", meaningHi: "पावन अमृत" },
      { syllable: "Pi", nameEn: "Pihu", nameHi: "पीहू", gender: "girl", meaningEn: "Sweet bird song", meaningHi: "मधुर ध्वनि" },
    ],
  },
  {
    nakshatra: "Hasta",
    padas: ["Pu", "Sha", "Na", "Tha"],
    names: [
      { syllable: "Pu", nameEn: "Pulkit", nameHi: "पुलकित", gender: "boy", meaningEn: "Joyful & thrilled", meaningHi: "हर्षित व प्रफुल्लित" },
      { syllable: "Pu", nameEn: "Purnima", nameHi: "पूर्णिमा", gender: "girl", meaningEn: "Full Moon night", meaningHi: "पूर्ण चंद्र रात्रि" },
      { syllable: "Sha", nameEn: "Shashank", nameHi: "शशांक", gender: "boy", meaningEn: "Radiant Moon", meaningHi: "चंद्रमा" },
      { syllable: "Sha", nameEn: "Shambhavi", nameHi: "शांभवी", gender: "girl", meaningEn: "Goddess Durga / Parvati", meaningHi: "माँ दुर्गा" },
      { syllable: "Na", nameEn: "Nakul", nameHi: "नकुल", gender: "boy", meaningEn: "Graceful & wise Pandava", meaningHi: "चतुर व सुंदर" },
      { syllable: "Na", nameEn: "Nandini", nameHi: "नंदिनी", gender: "girl", meaningEn: "Bringer of joy", meaningHi: "आनंददायिनी" },
      { syllable: "Tha", nameEn: "Thakur", nameHi: "ठाकुर", gender: "boy", meaningEn: "Lord & respected leader", meaningHi: "सम्मानित स्वामी" },
    ],
  },
  {
    nakshatra: "Chitra",
    padas: ["Pe", "Po", "Ra", "Ri"],
    names: [
      { syllable: "Pe", nameEn: "Prerana", nameHi: "प्रेरणा", gender: "girl", meaningEn: "Inspiration", meaningHi: "सत्प्रेरणा" },
      { syllable: "Po", nameEn: "Poshan", nameHi: "पोषण", gender: "boy", meaningEn: "Nourisher", meaningHi: "पोषक व संवर्धक" },
      { syllable: "Ra", nameEn: "Raghav", nameHi: "राघव", gender: "boy", meaningEn: "Descendant of Raghu (Rama)", meaningHi: "श्री रघुनाथ" },
      { syllable: "Ra", nameEn: "Radhika", nameHi: "राधिका", gender: "girl", meaningEn: "Beloved Radha", meaningHi: "श्री राधा" },
      { syllable: "Ri", nameEn: "Rishabh", nameHi: "ऋषभ", gender: "boy", meaningEn: "Superior & musical note", meaningHi: "श्रेष्ठ व संगीत स्वर" },
      { syllable: "Ri", nameEn: "Riddhi", nameHi: "ऋद्धि", gender: "girl", meaningEn: "Prosperity & fortune", meaningHi: "समृद्धि व सौभाग्य" },
    ],
  },
  {
    nakshatra: "Swati",
    padas: ["Ru", "Re", "Ro", "Ta"],
    names: [
      { syllable: "Ru", nameEn: "Rudra", nameHi: "रुद्र", gender: "boy", meaningEn: "Lord Shiva", meaningHi: "भगवान शिव" },
      { syllable: "Ru", nameEn: "Ruchika", nameHi: "रुचिका", gender: "girl", meaningEn: "Radiant & graceful", meaningHi: "मनोहर व तेजस्वी" },
      { syllable: "Re", nameEn: "Revant", nameHi: "रेवंत", gender: "boy", meaningEn: "Son of Surya", meaningHi: "सूर्यपुत्र रेवंत" },
      { syllable: "Re", nameEn: "Revati", nameHi: "रेवती", gender: "girl", meaningEn: "Prosperity star", meaningHi: "शुभ नक्षत्र व समृद्धि" },
      { syllable: "Ro", nameEn: "Rohan", nameHi: "रोहन", gender: "boy", meaningEn: "Ascending spirit", meaningHi: "प्रगतिशील व आरोही" },
      { syllable: "Ro", nameEn: "Rohini", nameHi: "रोहिणी", gender: "girl", meaningEn: "Moon's favourite star", meaningHi: "शुभ रोहिणी नक्षत्र" },
      { syllable: "Ta", nameEn: "Tarun", nameHi: "तरुण", gender: "boy", meaningEn: "Youthful & fresh", meaningHi: "नवयौवन व ऊर्जावान" },
      { syllable: "Ta", nameEn: "Tanvi", nameHi: "तन्वी", gender: "girl", meaningEn: "Slender goddess", meaningHi: "कोमल व दिव्या" },
    ],
  },
  {
    nakshatra: "Vishakha",
    padas: ["Ti", "Tu", "Te", "To"],
    names: [
      { syllable: "Ti", nameEn: "Tirth", nameHi: "तीर्थ", gender: "boy", meaningEn: "Sacred place", meaningHi: "पावन तीर्थ" },
      { syllable: "Tu", nameEn: "Tushar", nameHi: "तुषार", gender: "boy", meaningEn: "Pure dew / snow", meaningHi: "निर्मल तुषार" },
      { syllable: "Tu", nameEn: "Tulika", nameHi: "तूलिका", gender: "girl", meaningEn: "Artist's brush", meaningHi: "चित्रकला की तूलिका" },
      { syllable: "Te", nameEn: "Tejendra", nameHi: "तेजेंद्र", gender: "boy", meaningEn: "Lord of splendour", meaningHi: "तेज के स्वामी" },
      { syllable: "Te", nameEn: "Tejal", nameHi: "तेजल", gender: "girl", meaningEn: "Lustrous", meaningHi: "तेजमयी" },
      { syllable: "To", nameEn: "Toral", nameHi: "तोरल", gender: "girl", meaningEn: "Folk grace & devotion", meaningHi: "भक्ति व सौम्यता" },
    ],
  },
  {
    nakshatra: "Anuradha",
    padas: ["Na", "Ni", "Nu", "Ne"],
    names: [
      { syllable: "Na", nameEn: "Narayan", nameHi: "नारायण", gender: "boy", meaningEn: "Lord Vishnu", meaningHi: "भगवान विष्णु" },
      { syllable: "Na", nameEn: "Navya", nameHi: "नव्या", gender: "girl", meaningEn: "Young & praiseworthy", meaningHi: "नवीन व प्रशंसनीय" },
      { syllable: "Ni", nameEn: "Nikhil", nameHi: "निखिल", gender: "boy", meaningEn: "Complete & universal", meaningHi: "सम्पूर्ण व व्यापक" },
      { syllable: "Ni", nameEn: "Niharika", nameHi: "निहारिका", gender: "girl", meaningEn: "Dew drops & nebula", meaningHi: "तारामंडल व ओस" },
      { syllable: "Nu", nameEn: "Nutan", nameHi: "नूतन", gender: "girl", meaningEn: "Fresh & new", meaningHi: "नव व ताज़ा" },
      { syllable: "Ne", nameEn: "Neeraj", nameHi: "नीरज", gender: "boy", meaningEn: "Born of water (Lotus)", meaningHi: "पावन कमल" },
      { syllable: "Ne", nameEn: "Neha", nameHi: "नेहा", gender: "girl", meaningEn: "Affection & rain", meaningHi: "स्नेह व वर्षा" },
    ],
  },
  {
    nakshatra: "Jyeshtha",
    padas: ["No", "Ya", "Yi", "Yu"],
    names: [
      { syllable: "No", nameEn: "Noman", nameHi: "नोमन", gender: "boy", meaningEn: "Blessed & grateful", meaningHi: "सौभाग्यशाली" },
      { syllable: "Ya", nameEn: "Yash", nameHi: "यश", gender: "boy", meaningEn: "Fame & triumph", meaningHi: "कीर्ति व विजय" },
      { syllable: "Ya", nameEn: "Yamini", nameHi: "यामिनी", gender: "girl", meaningEn: "Starry serene night", meaningHi: "तारों भरी रात्रि" },
      { syllable: "Yi", nameEn: "Yogesh", nameHi: "योगेश", gender: "boy", meaningEn: "Master of Yoga (Shiva/Krishna)", meaningHi: "योग के स्वामी" },
      { syllable: "Yu", nameEn: "Yuvraj", nameHi: "युवराज", gender: "boy", meaningEn: "Crown prince", meaningHi: "राजकुमार" },
      { syllable: "Yu", nameEn: "Yukti", nameHi: "युक्ति", gender: "girl", meaningEn: "Skill & harmony", meaningHi: "उपाय व कौशल" },
    ],
  },
  {
    nakshatra: "Mula",
    padas: ["Ye", "Yo", "Bha", "Bhi"],
    names: [
      { syllable: "Ye", nameEn: "Yeeshu", nameHi: "येशु", gender: "boy", meaningEn: "Compassionate soul", meaningHi: "करुणावान" },
      { syllable: "Yo", nameEn: "Yogeshwar", nameHi: "योगेश्वर", gender: "boy", meaningEn: "Lord of Yoga", meaningHi: "योगेश्वर श्रीकृष्ण" },
      { syllable: "Yo", nameEn: "Yogita", nameHi: "योगिता", gender: "girl", meaningEn: "Focused & balanced", meaningHi: "संयमित व योग्य" },
      { syllable: "Bha", nameEn: "Bhavesh", nameHi: "भावेश", gender: "boy", meaningEn: "Lord of existence (Shiva)", meaningHi: "भगवान शिव" },
      { syllable: "Bha", nameEn: "Bhavna", nameHi: "भावना", gender: "girl", meaningEn: "Pure sentiment", meaningHi: "सद्भावना" },
      { syllable: "Bhi", nameEn: "Bhishma", nameHi: "भीष्म", gender: "boy", meaningEn: "Steadfast & noble vow", meaningHi: "दृढ़ प्रतिज्ञ" },
      { syllable: "Bhi", nameEn: "Bhumi", nameHi: "भूमि", gender: "girl", meaningEn: "Mother Earth", meaningHi: "धरा व भूमि" },
    ],
  },
  {
    nakshatra: "Purva Ashadha",
    padas: ["Bhu", "Dha", "Pha", "Dha"],
    names: [
      { syllable: "Bhu", nameEn: "Bhupesh", nameHi: "भूपेश", gender: "boy", meaningEn: "King & protector of earth", meaningHi: "पृथ्वीपति व रक्षक" },
      { syllable: "Bhu", nameEn: "Bhumika", nameHi: "भूमिका", gender: "girl", meaningEn: "Foundation & Earth", meaningHi: "आधार व धरा" },
      { syllable: "Dha", nameEn: "Dhananjay", nameHi: "धनंजय", gender: "boy", meaningEn: "Conqueror of wealth (Arjuna)", meaningHi: "अर्जुन; वैभव विजेता" },
      { syllable: "Dha", nameEn: "Dhanya", nameHi: "धन्या", gender: "girl", meaningEn: "Blessed & grateful", meaningHi: "सौभाग्यवती" },
      { syllable: "Pha", nameEn: "Phalguni", nameHi: "फाल्गुनी", gender: "girl", meaningEn: "Spring star brightness", meaningHi: "वसंत ऋतु की आभा" },
    ],
  },
  {
    nakshatra: "Uttara Ashadha",
    padas: ["Bhe", "Bho", "Ja", "Ji"],
    names: [
      { syllable: "Bhe", nameEn: "Bhairav", nameHi: "भैरव", gender: "boy", meaningEn: "Protector form of Shiva", meaningHi: "भगवान शिव स्वरूप" },
      { syllable: "Bho", nameEn: "Bhoopendra", nameHi: "भूपेंद्र", gender: "boy", meaningEn: "Lord of monarchs", meaningHi: "राजाओं के स्वामी" },
      { syllable: "Ja", nameEn: "Jayesh", nameHi: "जयेश", gender: "boy", meaningEn: "Lord of victory", meaningHi: "विजय के स्वामी" },
      { syllable: "Ja", nameEn: "Jhanvi", nameHi: "जाह्नवी", gender: "girl", meaningEn: "Sacred River Ganga", meaningHi: "पावन माँ गंगा" },
      { syllable: "Ji", nameEn: "Jitesh", nameHi: "जितेश", gender: "boy", meaningEn: "Conqueror of heart", meaningHi: "विजेता" },
      { syllable: "Ji", nameEn: "Jigyasa", nameHi: "जिज्ञासा", gender: "girl", meaningEn: "Thirst for wisdom", meaningHi: "ज्ञान की जिज्ञासा" },
    ],
  },
  {
    nakshatra: "Shravana",
    padas: ["Khi", "Khu", "Khe", "Kho"],
    names: [
      { syllable: "Khi", nameEn: "Kshitij", nameHi: "क्षितिज", gender: "boy", meaningEn: "Horizon where sky meets earth", meaningHi: "क्षितिज" },
      { syllable: "Khi", nameEn: "Khushi", nameHi: "खुशी", gender: "girl", meaningEn: "Pure happiness", meaningHi: "आनंद व प्रसन्नता" },
      { syllable: "Khu", nameEn: "Khushal", nameHi: "खुशाल", gender: "boy", meaningEn: "Prosperous & joyous", meaningHi: "समृद्ध व प्रसन्न" },
      { syllable: "Khe", nameEn: "Khemraj", nameHi: "खेमराज", gender: "boy", meaningEn: "Lord of peace & welfare", meaningHi: "कल्याण के स्वामी" },
      { syllable: "Kho", nameEn: "Khushboo", nameHi: "खुशबू", gender: "girl", meaningEn: "Sweet fragrance", meaningHi: "सुगंध" },
    ],
  },
  {
    nakshatra: "Dhanishta",
    padas: ["Ga", "Gi", "Gu", "Ge"],
    names: [
      { syllable: "Ga", nameEn: "Gaurav", nameHi: "गौरव", gender: "boy", meaningEn: "Pride & dignity", meaningHi: "सम्मान व गौरव" },
      { syllable: "Ga", nameEn: "Gayatri", nameHi: "गायत्री", gender: "girl", meaningEn: "Mother of the Vedas", meaningHi: "वेदमाता गायत्री" },
      { syllable: "Gi", nameEn: "Girish", nameHi: "गिरीश", gender: "boy", meaningEn: "Lord of mountains (Shiva)", meaningHi: "पर्वतराज शिव" },
      { syllable: "Gi", nameEn: "Gita", nameHi: "गीता", gender: "girl", meaningEn: "Sacred song of wisdom", meaningHi: "पावन श्रीमद्भगवद्गीता" },
      { syllable: "Gu", nameEn: "Gunjan", nameHi: "गुंजन", gender: "girl", meaningEn: "Melodic humming", meaningHi: "मधुर गुंजन" },
      { syllable: "Ge", nameEn: "Geetesh", nameHi: "गीतेश", gender: "boy", meaningEn: "Lord of sacred hymns", meaningHi: "संगीत के स्वामी" },
    ],
  },
  {
    nakshatra: "Shatabhisha",
    padas: ["Go", "Sa", "Si", "Su"],
    names: [
      { syllable: "Go", nameEn: "Govind", nameHi: "गोविंद", gender: "boy", meaningEn: "Lord Krishna", meaningHi: "श्री कृष्ण" },
      { syllable: "Sa", nameEn: "Samarth", nameHi: "समर्थ", gender: "boy", meaningEn: "Capable & powerful", meaningHi: "सक्षम व समर्थ" },
      { syllable: "Sa", nameEn: "Saanvi", nameHi: "सान्वी", gender: "girl", meaningEn: "Goddess Lakshmi", meaningHi: "माँ लक्ष्मी" },
      { syllable: "Si", nameEn: "Siddharth", nameHi: "सिद्धार्थ", gender: "boy", meaningEn: "One who attains his goal", meaningHi: "सिद्ध लक्ष्य" },
      { syllable: "Si", nameEn: "Siya", nameHi: "सिया", gender: "girl", meaningEn: "Goddess Sita", meaningHi: "माता सीता" },
      { syllable: "Su", nameEn: "Surya", nameHi: "सूर्य", gender: "boy", meaningEn: "Radiant Sun", meaningHi: "तेजस्वी सूर्य" },
      { syllable: "Su", nameEn: "Suhani", nameHi: "सुहानी", gender: "girl", meaningEn: "Pleasant & graceful", meaningHi: "मनोरम व सुहानी" },
    ],
  },
  {
    nakshatra: "Purva Bhadrapada",
    padas: ["Se", "So", "Da", "Di"],
    names: [
      { syllable: "Se", nameEn: "Sevak", nameHi: "सेवक", gender: "boy", meaningEn: "Humble servant of dharma", meaningHi: "धर्मनिष्ठ सेवक" },
      { syllable: "Se", nameEn: "Sejal", nameHi: "सेजल", gender: "girl", meaningEn: "Pure flowing river water", meaningHi: "निर्मल जल" },
      { syllable: "So", nameEn: "Somesh", nameHi: "सोमेश", gender: "boy", meaningEn: "Lord Shiva (Lord of Moon)", meaningHi: "भगवान सोमनाथ" },
      { syllable: "Da", nameEn: "Darsh", nameHi: "दर्श", gender: "boy", meaningEn: "Sight & Lord Krishna", meaningHi: "शुभ दर्शन" },
      { syllable: "Da", nameEn: "Daksha", nameHi: "दक्षा", gender: "girl", meaningEn: "Skilled & righteous", meaningHi: "निपुण व समर्थ" },
      { syllable: "Di", nameEn: "Dipesh", nameHi: "दीपेश", gender: "boy", meaningEn: "Lord of light", meaningHi: "प्रकाश के स्वामी" },
      { syllable: "Di", nameEn: "Disha", nameHi: "दिशा", gender: "girl", meaningEn: "Clear direction", meaningHi: "सही दिशा" },
    ],
  },
  {
    nakshatra: "Uttara Bhadrapada",
    padas: ["Du", "Tha", "Jha", "Da"],
    names: [
      { syllable: "Du", nameEn: "Dushyant", nameHi: "दुष्यंत", gender: "boy", meaningEn: "Protector king of Bharat", meaningHi: "प्रतापी सम्राट" },
      { syllable: "Tha", nameEn: "Thakur", nameHi: "ठाकुर", gender: "boy", meaningEn: "Respected Lord", meaningHi: "आदरणीय स्वामी" },
      { syllable: "Jha", nameEn: "Jharna", nameHi: "झरना", gender: "girl", meaningEn: "Pure mountain spring", meaningHi: "निर्मल जलप्रपात" },
      { syllable: "Da", nameEn: "Damodar", nameHi: "दामोदर", gender: "boy", meaningEn: "Lord Krishna", meaningHi: "भगवान श्रीकृष्ण" },
      { syllable: "Da", nameEn: "Damayanti", nameHi: "दमयंती", gender: "girl", meaningEn: "Graceful & soothing", meaningHi: "सौम्य व शीतल" },
    ],
  },
  {
    nakshatra: "Revati",
    padas: ["De", "Do", "Cha", "Chi"],
    names: [
      { syllable: "De", nameEn: "Devrat", nameHi: "देवव्रत", gender: "boy", meaningEn: "Devoted & steadfast", meaningHi: "धर्मनिष्ठ" },
      { syllable: "De", nameEn: "Devanshi", nameHi: "देवांशी", gender: "girl", meaningEn: "Divine part", meaningHi: "ईश्वरीय अंश" },
      { syllable: "Do", nameEn: "Dolar", nameHi: "डोलर", gender: "girl", meaningEn: "Adorned & precious", meaningHi: "अमूल्य व प्रिय" },
      { syllable: "Cha", nameEn: "Chaitanya", nameHi: "चैतन्य", gender: "boy", meaningEn: "Pure consciousness", meaningHi: "चेतना व आनंद" },
      { syllable: "Cha", nameEn: "Charvi", nameHi: "चार्वी", gender: "girl", meaningEn: "Graceful beauty", meaningHi: "सौम्य सुंदरी" },
      { syllable: "Chi", nameEn: "Chirag", nameHi: "चिराग", gender: "boy", meaningEn: "Guiding lamp", meaningHi: "उज्ज्वल दीपक" },
      { syllable: "Chi", nameEn: "Chitra", nameHi: "चित्रा", gender: "girl", meaningEn: "Radiant painting & star", meaningHi: "उज्ज्वल कला व नक्षत्र" },
    ],
  },
];

export type EvaluatedBabyName = BabyNameEntry & {
  chaldeanSingle: NumDigit;
  chaldeanCompound: number;
  harmonyTone: NumTone;
  harmonyLabel: string;
  matchesBirthPada: boolean;
};

export type CustomBabyNameCheck = {
  name: string;
  matchesBirthPada: boolean;
  matchesAnyNakPada: boolean;
  chaldeanSingle: NumDigit;
  chaldeanCompound: number;
  harmonyTone: NumTone;
  harmonyLabel: string;
  guidance: string;
};

export type BabyNamesReportData = {
  moonSign: string;
  nakshatra: string;
  pada: number;
  primarySyllable: string;
  allPadaSyllables: [string, string, string, string];
  gana: string;
  nadi: string;
  yoni: string;
  varna: string;
  paya: string;
  mulank: NumDigit;
  bhagyank: NumDigit;
  suggestions: EvaluatedBabyName[];
};

function findSeed(nakName: string): NakSeed {
  const norm = nakName.toLowerCase().trim();
  return NAKSHATRA_BABY_NAMES.find((n) => n.nakshatra.toLowerCase() === norm) ?? NAKSHATRA_BABY_NAMES[0];
}

export function evaluateCustomBabyName(
  rawName: string,
  primarySyllable: string,
  allSyllables: readonly string[],
  mulank: NumDigit,
  bhagyank: NumDigit,
  lang: Lang = "en",
): CustomBabyNameCheck {
  const trimmed = rawName.trim();
  const lower = trimmed.toLowerCase();
  const matchesPrefix = (syl: string) => {
    const s = syl.toLowerCase();
    if (lower.startsWith(s)) return true;
    // Also check first letter fallback for short 1-char / vowel-aligned starts
    if (s.length > 1 && s[0] === lower[0]) return false;
    return false;
  };
  const matchesBirthPada = Boolean(lower && matchesPrefix(primarySyllable));
  const matchesAnyNakPada = Boolean(lower && allSyllables.some(matchesPrefix));
  const num = computeNameNumber(trimmed || primarySyllable, mulank, bhagyank, lang);
  const harmonyLabel =
    num.overallTone === "good"
      ? lang === "hi" ? "शुभ (अंक अनुकूल)" : "Favourable Harmony"
      : num.overallTone === "bad"
        ? lang === "hi" ? "सावधानी (अंक प्रतिकूल)" : "Challenging Number"
        : lang === "hi" ? "मध्यम (संतुलित)" : "Balanced Harmony";

  const guidance = !trimmed
    ? lang === "hi"
      ? `अपना पसंदीदा नाम लिखकर जन्म पाद अक्षर (${primarySyllable}) व अंक ज्योतिष तालमेल जाँचें।`
      : `Type any candidate name to check Birth Pada (${primarySyllable}) syllable match and numerology harmony.`
    : matchesBirthPada
      ? lang === "hi"
        ? `"${trimmed}" सीधे जन्म पाद अक्षर "${primarySyllable}" से शुरू होता है और नामांक ${num.chaldeanSingle} (${num.chaldeanCompound}) है।`
        : `"${trimmed}" starts with the exact Birth Pada syllable "${primarySyllable}" (Chaldean ${num.chaldeanSingle} / ${num.chaldeanCompound}).`
      : matchesAnyNakPada
        ? lang === "hi"
          ? `"${trimmed}" इसी जन्म नक्षत्र के पाद अक्षरों (${allSyllables.join(", ")}) में से एक से शुरू होता है।`
          : `"${trimmed}" matches one of this Nakshatra's Pada syllables (${allSyllables.join(", ")}).`
        : lang === "hi"
          ? `"${trimmed}" जन्म पाद "${primarySyllable}" से शुरू नहीं होता (नामांक ${num.chaldeanSingle})। नक्षत्र-आधारित नाम के लिए ${primarySyllable} से शुरू करें।`
          : `"${trimmed}" does not start with Birth Pada "${primarySyllable}" (Chaldean ${num.chaldeanSingle}). Prefer names starting with "${primarySyllable}".`;

  return {
    name: trimmed,
    matchesBirthPada,
    matchesAnyNakPada,
    chaldeanSingle: num.chaldeanSingle,
    chaldeanCompound: num.chaldeanCompound,
    harmonyTone: num.overallTone,
    harmonyLabel,
    guidance,
  };
}

export function computeBabyNamesReport(
  chart: Chart,
  kundli: Pick<Kundli, "datetime_local">,
  lang: Lang = "en",
  nakshatraOverride?: string,
  padaOverride?: number,
): BabyNamesReportData {
  const av = computeAvakahada(chart, lang);
  const seed = findSeed(nakshatraOverride || av.nakshatra);
  const pada = padaOverride && padaOverride >= 1 && padaOverride <= 4 ? padaOverride : Math.max(1, Math.min(4, av.pada || 1));
  const primarySyllable = seed.padas[pada - 1];

  const { year, month, day } = parseBirthDate(kundli.datetime_local);
  const mulank = reduceToDigit(day);
  const bhagyank = reduceToDigit(sumAllDigits(`${day}${month}${year}`));

  const suggestions: EvaluatedBabyName[] = seed.names.map((entry) => {
    const num = computeNameNumber(entry.nameEn, mulank, bhagyank, lang);
    const harmonyLabel =
      num.overallTone === "good"
        ? lang === "hi" ? "शुभ अंक" : "Friendly"
        : num.overallTone === "bad"
          ? lang === "hi" ? "संतुलन" : "Neutral/Watch"
          : lang === "hi" ? "मध्यम" : "Balanced";

    return {
      ...entry,
      chaldeanSingle: num.chaldeanSingle,
      chaldeanCompound: num.chaldeanCompound,
      harmonyTone: num.overallTone,
      harmonyLabel,
      matchesBirthPada: entry.syllable === primarySyllable,
    };
  });

  // Order exact Birth Pada matches first
  suggestions.sort((a, b) => Number(b.matchesBirthPada) - Number(a.matchesBirthPada));

  return {
    moonSign: av.moonSign,
    nakshatra: seed.nakshatra,
    pada,
    primarySyllable,
    allPadaSyllables: seed.padas,
    gana: av.gana,
    nadi: av.nadi,
    yoni: av.yoni,
    varna: av.varna,
    paya: av.paya,
    mulank,
    bhagyank,
    suggestions,
  };
}
