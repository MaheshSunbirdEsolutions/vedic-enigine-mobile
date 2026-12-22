/**
 * Every report renders a real engine response (fixtures from POST /report/<id>), and the
 * Reports tab offers all 12 categories with the same labels as the web app.
 */
import { fireEvent, screen, waitFor, within } from "@testing-library/react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import full from "@/__fixtures__/reports/full.json";
import issues from "@/__fixtures__/reports/issues.json";
import issuesHi from "@/__fixtures__/reports/issues.hi.json";
import lalkitab from "@/__fixtures__/reports/lal-kitab.json";
import lifeAreas from "@/__fixtures__/reports/life-areas.json";
import lifelong from "@/__fixtures__/reports/lifelong.json";
import nakshatra from "@/__fixtures__/reports/nakshatra.json";
import tirtha from "@/__fixtures__/reports/tirtha.json";
import varshphal from "@/__fixtures__/reports/varshphal.json";
import yearly from "@/__fixtures__/reports/yearly.json";
import bhrigu from "@/__fixtures__/reports/bhrigu.json";
import chart from "@/__fixtures__/chart.json";
import dasha from "@/__fixtures__/dasha.json";
import sade from "@/__fixtures__/sade.json";
import simple from "@/__fixtures__/simple.json";
import en from "@/__fixtures__/i18n_en.json";
import {
  BhriguReport, DoshaReport, FullReport, IssuesReport, LalKitabReport, LifeAreasReport, LifelongReport,
  NakshatraReport, TirthaReport, VarshphalReport, YearlyReport,
} from "@/components/reports/ReportViews";
import { REPORTS, ReportsTab } from "@/components/tabs/ReportsTab";
import { renderWithProviders } from "@/test/render";

const books = { lalkitab: 251, bhrigu: 531 };

jest.mock("expo-print", () => ({
  printAsync: jest.fn().mockResolvedValue(undefined),
  printToFileAsync: jest.fn().mockResolvedValue({ uri: "file:///tmp/report.pdf" }),
}));

jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/api", () => ({
  ...jest.requireActual("@/api"),
  engineApi: {
    astro: { chart: jest.fn(), dasha: jest.fn(), sadeSati: jest.fn(), chartDetails: jest.fn(), dashaSystems: jest.fn() },
    reports: {
      simple: jest.fn(),
      daily: jest.fn(),
      raw: jest.fn(),
      kpToday: jest.fn(),
      sarvatobhadra: jest.fn(),
      lalKitabWorksheet: jest.fn(),
      bookStatus: jest.fn(),
    },
    email: { status: jest.fn(), previewHoroscope: jest.fn(), sendHoroscope: jest.fn() },
  },
}));
const mockApi = jest.requireMock("@/api").engineApi;

describe("report views render real engine data", () => {
  const cases: [string, () => React.ReactElement, string][] = [
    ["life-long", () => <LifelongReport r={lifelong} />, lifelong.story.chapters[0].title],
    ["year-wise", () => <YearlyReport r={yearly} onYear={() => {}} />, yearly.summary],
    ["current issues", () => <IssuesReport r={issues} />, `1. ${issues.issues[0].area_name}`],
    ["dosha analysis", () => <DoshaReport r={full} />, full.afflictions[0].text],
    ["full kundli", () => <FullReport r={full} />, full.placements[0].text],
    ["life areas", () => <LifeAreasReport r={lifeAreas} />, lifeAreas.areas[0].title],
    ["varshphal", () => <VarshphalReport r={varshphal} books={books} />, en.ui.tp],
    ["lal kitab", () => <LalKitabReport r={lalkitab} books={books} />, en.ui.lk_note],
    ["nakshatra", () => <NakshatraReport r={nakshatra} />, en.ui.taras],
    ["temples & tantra", () => <TirthaReport r={tirtha} />, tirtha.suggested[0].name],
    ["bhrigu", () => <BhriguReport r={bhrigu} books={books} />, bhrigu.source],
  ];
  it.each(cases)("%s", async (_name, ui, expected) => {
    await renderWithProviders(ui());
    expect(screen.getAllByText(expected, { exact: false }).length).toBeGreaterThan(0);
  });

  it("renders the Hindi payload in Hindi", async () => {
    await renderWithProviders(<IssuesReport r={issuesHi} />, { lang: "hi" });
    expect(screen.getAllByText(issuesHi.issues[0].area_name, { exact: false }).length).toBeGreaterThan(0);
  });

  it("renders Bhrigu reading text according to the selected language with text_hi fallback", async () => {
    const localizedBhrigu = {
      ...bhrigu,
      readings: [
        { ...bhrigu.readings[0], text_en: "Sun in 5th house English reading" },
        { ...bhrigu.readings[2], text: "Mars in 6th house localized reading" },
      ],
    };

    await renderWithProviders(<BhriguReport r={localizedBhrigu} books={books} />, { lang: "en" });
    expect(screen.getByText("Sun in 5th house English reading")).toBeTruthy();
    expect(screen.getByText("Mars in 6th house localized reading")).toBeTruthy();

    await renderWithProviders(<BhriguReport r={localizedBhrigu} books={books} />, { lang: "hi" });
    expect(screen.getByText(bhrigu.readings[0].text_hi!)).toBeTruthy();
    expect(screen.queryByText("Sun in 5th house English reading")).toBeNull();
  });

  it("renders Lal Kitab 12 Months charts and filters by month", async () => {
    await renderWithProviders(<LalKitabReport r={lalkitab} books={books} />);
    expect(screen.getByTestId("lk-months-section")).toBeTruthy();
    for (let m = 1; m <= 12; m++) {
      expect(screen.getByTestId(`lk-month-chart-${m}`)).toBeTruthy();
    }
    await fireEvent.press(screen.getByTestId("lk-month-picker-5"));
    expect(screen.getByTestId("lk-month-chart-5")).toBeTruthy();
    expect(screen.queryByTestId("lk-month-chart-1")).toBeNull();
    expect(screen.getByText(/Khana 1 focus: Sun, Mercury/)).toBeTruthy();
  });

  it("renders Lal Kitab Teva and Interactive Worksheet with live planet movers and 43-day tracker", async () => {
    await renderWithProviders(<LalKitabReport r={lalkitab} books={books} />);
    expect(screen.getByTestId("lk-teva-section")).toBeTruthy();
    expect(screen.getByTestId("lk-teva-house-table")).toBeTruthy();
    expect(screen.getByTestId("lk-teva-planet-table")).toBeTruthy();
    expect(screen.getByTestId("lk-upay-tracker")).toBeTruthy();

    // Switch to Worksheet mode
    await fireEvent.press(screen.getByText("Worksheet"));
    expect(screen.getByTestId("lk-worksheet-section")).toBeTruthy();
    expect(screen.getByTestId("lk-ws-live-chart")).toBeTruthy();
    expect(screen.getByTestId("lk-ws-house-Sun").props.children).toEqual(["Khana ", 5]);

    // Move Sun to Khana 6 and check live state updates
    await fireEvent.press(screen.getByTestId("lk-ws-move-Sun-next"));
    expect(screen.getByTestId("lk-ws-house-Sun").props.children).toEqual(["Khana ", 6]);

    // Load Annual preset (Mars becomes house 3)
    await fireEvent.press(screen.getByTestId("lk-ws-load-annual"));
    expect(screen.getByTestId("lk-ws-house-Mars").props.children).toEqual(["Khana ", 3]);

    // Increment 43-day Upay tracker for Sun
    await fireEvent.press(screen.getByTestId("lk-upay-inc-Sun"));
    expect(screen.getByText("1/43 Days")).toBeTruthy();
  });

  it("renders all D1-D60 Shodashvarga charts (without D6 or D1 · D9 · D10 toggle) in Full kundli", async () => {
    await renderWithProviders(<FullReport r={full} />);
    expect(screen.queryByTestId("full-chart-set")).toBeNull();
    expect(screen.queryByText("D1 · D9 · D10")).toBeNull();
    expect(screen.queryByTestId("full-chart-D6")).toBeNull();
    for (const d of ["D1", "D2", "D3", "D4", "D7", "D9", "D10", "D12", "D16", "D20", "D24", "D27", "D30", "D40", "D45", "D60"]) {
      expect(screen.getByTestId(`full-chart-${d}`)).toBeTruthy();
    }
    const vargasTable = within(screen.getByTestId("full-vargas-all-table"));
    for (const [d, sub] of [
      ["D1", "Rashi"], ["D2", "Hora"], ["D3", "Drekkana"], ["D4", "Chaturthamsa"],
      ["D7", "Saptamsa"], ["D9", "Navamsa"], ["D10", "Dashamsa"], ["D12", "Dwadashamsa"],
      ["D16", "Shodashamsa"], ["D20", "Vimsamsa"], ["D24", "Chaturvimsamsa"],
      ["D27", "Nakshatramsa / Bhamsa"], ["D30", "Trimsamsa"], ["D40", "Khavedamsa"],
      ["D45", "Akshavedamsa"], ["D60", "Shashtiamsa"],
    ] as const) {
      expect(vargasTable.getByText(d)).toBeTruthy();
      expect(vargasTable.getByText(sub)).toBeTruthy();
    }
  });

  it("collapsible sections open on tap", async () => {
    await renderWithProviders(<LifelongReport r={lifelong} />);
    expect(screen.getByTestId("life-story-grid")).toBeTruthy();
    for (const c of lifelong.story.chapters) {
      expect(screen.getAllByText(c.lord, { exact: false }).length).toBeGreaterThan(0);
    }
    expect(screen.queryByText(lifelong.overview.text)).toBeNull();
    await fireEvent.press(screen.getByText(en.ui.detailed_analysis));
    expect(screen.getByText(lifelong.overview.text)).toBeTruthy();
  });
});

describe("Reports tab", () => {
  const K = { id: "k1", name: "Mahesh", datetime_local: "1980-12-27T22:46:00", tz: "Asia/Kolkata", lat: 31.71, lon: 76.93, place: "Mandi" };
  beforeEach(() => {
    mockApi.astro.chart.mockResolvedValue(chart);
    mockApi.astro.dasha.mockResolvedValue(dasha);
    mockApi.astro.sadeSati.mockResolvedValue(sade);
    mockApi.reports.simple.mockResolvedValue(simple);
    mockApi.reports.bookStatus.mockResolvedValue(books);
    mockApi.reports.raw.mockImplementation((id: string) => Promise.resolve({ lifelong, yearly }[id as "lifelong" | "yearly"]));
  });

  it("offers all 26 web-aligned reports without Expand all", async () => {
    await renderWithProviders(<ReportsTab kundli={K} />);
    expect(REPORTS).toHaveLength(26);
    for (const r of REPORTS) expect(screen.getByTestId(`report-${r.key}`)).toBeTruthy();
    expect(screen.queryByTestId("expand-all")).toBeNull();
    expect(screen.queryByText(/web app/i)).toBeNull();
  });

  it("shows Print and Download PDF only after each sub-tab finishes loading and exports unique content", async () => {
    let resolveYearly!: (v: unknown) => void;
    mockApi.reports.raw.mockImplementation((id: string) =>
      id === "yearly" ? new Promise((r) => { resolveYearly = r; }) : Promise.resolve(lifelong),
    );
    await renderWithProviders(<ReportsTab kundli={K} />);
    expect(await screen.findByTestId("report-print-simple")).toBeTruthy();
    expect(screen.getByTestId("report-download-simple")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("report-yearpred"));
    expect(screen.queryByTestId("report-print-yearpred")).toBeNull();
    expect(screen.queryByTestId("report-download-yearpred")).toBeNull();

    resolveYearly(yearly);
    expect(await screen.findByTestId("report-print-yearpred")).toBeTruthy();
    expect(screen.getByTestId("report-download-yearpred")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("report-print-yearpred"));
    await waitFor(() => expect(Print.printAsync).toHaveBeenCalledWith({ html: expect.stringContaining("2026: overall a challenging year.") }));

    await fireEvent.press(screen.getByTestId("report-download-yearpred"));
    await waitFor(() => expect(Print.printToFileAsync).toHaveBeenCalledWith({ html: expect.stringContaining("2026: overall a challenging year.") }));
    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalledWith("file:///tmp/report.pdf", expect.objectContaining({ mimeType: "application/pdf" })));
  });

  it("loads the chosen report and its year", async () => {
    await renderWithProviders(<ReportsTab kundli={K} />);
    await fireEvent.press(screen.getByTestId("report-yearpred"));
    await waitFor(() => expect(screen.getByText(yearly.summary)).toBeTruthy());
    await fireEvent.press(screen.getByTestId("year-next"));
    await waitFor(() => expect(mockApi.reports.raw).toHaveBeenLastCalledWith("yearly", expect.objectContaining({ year: new Date().getFullYear() + 1 }), expect.anything()));
  });

  it("loads the daily horoscope report sub-tab", async () => {
    mockApi.reports.daily.mockResolvedValue({
      date: "2026-11-27",
      tz: "Asia/Kolkata",
      score: 1.2,
      rating: "good",
      rating_label: "Good",
      summary: "Personalized daily report summary",
      panchang: {
        vara: "Friday",
        vara_lord: "Venus",
        tithi: { number: 3, name: "Tritiya", paksha: "Shukla", ends: "2026-11-27T18:00:00+05:30" },
        nakshatra: { name: "Mrigashira", ends: "2026-11-27T15:10:00+05:30" },
        yoga: { name: "Shubha", ends: "2026-11-27T20:00:00+05:30" },
        karana: { name: "Taitila", ends: "2026-11-27T12:00:00+05:30" },
        sunrise: "2026-11-27T06:53:00+05:30",
        sunset: "2026-11-27T17:24:00+05:30",
        rahu_kaal: { start: "2026-11-27T10:30:00+05:30", end: "2026-11-27T12:00:00+05:30" },
      },
      chandrabala: { moon_sign: "Gemini", house_from_moon: 3, house_from_lagna: 11, favourable: true, chandrashtama: false, status: "good", label: "Favourable", bindus: 5, sav: 30, note: "Good" },
      tarabala: null,
      yogas: [],
      cautions: [],
      dasha_now: ["Jupiter", "Saturn", "Ketu"],
      areas: [],
      transits: [],
      guidance: { favour: ["Work steadily"], avoid: ["Rahu Kaal"] },
      daily_tip: null,
      week: [],
      method: "Chandrabala",
      disclaimer: "General tendencies.",
    });
    await renderWithProviders(<ReportsTab kundli={K} />);
    await fireEvent.press(screen.getByTestId("report-daily"));
    expect(await screen.findByText("Personalized daily report summary")).toBeTruthy();
    expect(screen.getByTestId("report-daily-date")).toBeTruthy();
  });

  it("loads backend Numerology API with all 7 sections, supports live name check & PDF export", async () => {
    const makeNumRes = (nm: string) => ({
      dob: "1980-12-27",
      name: nm,
      key_details: {
        dob: "27-12-1980",
        name: nm,
        radical_number: 9,
        destiny_number: 3,
        name_number: nm === "Ram" ? 7 : 5,
        name_compound: nm === "Ram" ? 7 : 23,
        ruling_planet: "Mars",
        destiny_planet: "Jupiter",
        name_planet: nm === "Ram" ? "Ketu" : "Mercury",
        friendly_numbers: [1, 2, 3],
        neutral_numbers: [4, 7],
        enemy_numbers: [5],
        lucky_dates: [9, 18, 27],
        lucky_days: "Tuesday, Thursday",
        lucky_colors: "Red, Saffron",
        lucky_gem: "Red Coral",
        lucky_metal: "Copper",
        direction: "South",
        deity: "Lord Hanuman",
        mantra: "Om Kram Krim Kraum Sah Bhaumaya Namah",
      },
      radical: { number: 9, planet: "Mars", summary: "Bold leader", points: ["Courageous", "Focused"] },
      destiny: {
        number: 3,
        planet: "Jupiter",
        summary: "Wisdom path",
        synergy_with_radical: "Friendly synergy",
        points: ["Integrity builds wealth"],
        compatibility: { code: "friendly", label: "Friendly" },
      },
      name_analysis: {
        clean_name: nm,
        chaldean_compound: nm === "Ram" ? 7 : 23,
        chaldean_number: nm === "Ram" ? 7 : 5,
        pythagorean_compound: 7,
        pythagorean_number: 7,
        planet: "Mercury",
        vs_radical: { code: "friendly", label: "Harmonious" },
        vs_destiny: { code: "friendly", label: "Harmonious" },
        verdict: "Supportive name vibration",
        summary: "Sharp communication and intellect",
      },
      auspicious_place_time: { direction: "South", destiny_direction: "North-East", places: "South-facing zones", times: "Morning", lucky_dates: [9, 18], lucky_days: "Tuesday" },
      health_career: { health: "Steady vitality", career: "Management, Engineering", destiny_career: "Advisory & leadership" },
      fasts_remedies: { fast: "Tuesday", deity: "Hanuman", mantra: "Om Hanumate Namah", gem: "Red Coral", metal: "Copper", remedies: ["Donate copper on Tuesdays"] },
    });
    mockApi.reports.raw.mockImplementation((id: string, body: { name?: string }) =>
      id === "numerology" ? Promise.resolve(makeNumRes(body?.name ?? "Mahesh")) : Promise.resolve(lifelong),
    );
    await renderWithProviders(<ReportsTab kundli={K} />);
    await fireEvent.press(screen.getByTestId("report-numerology"));
    expect(await screen.findByTestId("numerology-report")).toBeTruthy();
    expect(mockApi.reports.raw).toHaveBeenCalledWith("numerology", expect.objectContaining({ name: "Mahesh" }), expect.anything());

    expect(screen.getByText("Key Details")).toBeTruthy();
    expect(screen.getByText("Radical Number (Mulank)")).toBeTruthy();
    expect(screen.getByText("Destiny Number (Bhagyank)")).toBeTruthy();
    expect(screen.getByText("Name Number (Namank)")).toBeTruthy();
    expect(screen.getByText("9 · Mars")).toBeTruthy();
    expect(screen.getByText("3 · Jupiter")).toBeTruthy();
    expect(screen.getByText("5 (23)")).toBeTruthy();
    expect(screen.getByText(/Om Kram Krim Kraum Sah Bhaumaya Namah/)).toBeTruthy();
    expect(screen.getByText("Integrity builds wealth")).toBeTruthy();
    expect(screen.getByText("Chaldean System")).toBeTruthy();
    expect(screen.getByText("Pythagorean System")).toBeTruthy();
    expect(screen.getByText("Sharp communication and intellect")).toBeTruthy();
    expect(screen.getByText("Auspicious Time Periods")).toBeTruthy();
    expect(screen.getByText("Health & Vitality")).toBeTruthy();
    expect(screen.getByText("Career & Professions")).toBeTruthy();
    expect(screen.getByText("Recommended Fast")).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId("numerology-name-input"), "Ram");
    expect(await screen.findByText("7 (7)")).toBeTruthy();
    expect(mockApi.reports.raw).toHaveBeenCalledWith("numerology", expect.objectContaining({ name: "Ram" }), expect.anything());

    await fireEvent.press(screen.getByTestId("report-print-numerology"));
    await waitFor(() => expect(Print.printAsync).toHaveBeenCalledWith({ html: expect.stringContaining("Ram") }));
  });

  it("calls dedicated web backend endpoints for baby-names, isht-devata, health-index, focused reports, parihara, and brihat-kundli", async () => {
    const mockPayloads: Record<string, unknown> = {
      "baby-names": {
        nakshatra: "Purva Phalguni",
        pada: 4,
        birth_syllable: "Tu",
        padas: [{ pada: 1, syllable: "Mo" }, { pada: 2, syllable: "Ta" }, { pada: 3, syllable: "Ti" }, { pada: 4, syllable: "Tu" }],
        rashi: "Leo",
        avakhada: { gana: "Manushya", nadi: "Madhya", yoni: "Rat", varna: "Kshatriya", paya: "Gold" },
        names: [
          { name: "Tushar", name_hi: "तुषार", gender: "boy", syllable: "Tu", meaning: "Dew", matches_birth_pada: true, chaldean_single: 3, chaldean_compound: 21, harmony_tone: "good", harmony_label: "Harmonious" },
          { name: "Tulsi", name_hi: "तुलसी", gender: "girl", syllable: "Tu", meaning: "Sacred basil", matches_birth_pada: true, chaldean_single: 1, chaldean_compound: 19, harmony_tone: "good", harmony_label: "Harmonious" },
        ],
      },
      "isht-devata": {
        atmakaraka: { planet: "Venus", sign: "Scorpio" },
        karakamsa_sign: "Sagittarius",
        ishta: { planet: "Venus", sign: "Scorpio", deity: "Goddess Lakshmi / Para Shakti", mantra: "Om Shreem Hreem" },
        dharma: { planet: "Sun", deity: "Surya Narayan" },
        palana: { planet: "Moon", deity: "Lord Shiva" },
      },
      "health-index": {
        overall_score: 78,
        tier_label: "Good",
        tier_chip: "good",
        tridosha: { dominant: "Pitta", balance_note: "Balanced fire vitality" },
        dasha_health_note: "Steady immunity",
        pillars: [{ id: "lagna", name: "Lagna Strength", score: 80, max_score: 100, status: "good", note: "Strong" }],
        health_watch: ["Avoid excess heat"],
      },
      ascendant: { sign: "Leo", degree: "21°11′", lord: "Sun", nakshatra: { name: "Purva Phalguni", pada: 3 }, element: "Fire", quality: "Fixed", summary: "Royal solar energy", lord_placement: { house: 5, sign: "Sagittarius", text: "Creative focus" } },
      "moon-sign": { sign: "Leo", lord: "Sun", avakhada: { nakshatra: "Purva Phalguni", pada: 4, moon_element: "Fire", gana: "Manushya", nadi: "Madhya", yoni: "Rat", varna: "Kshatriya", vashya: "Vanachara", paya: "Gold", syllable_en: "Tu" }, summary: "Warmhearted" },
      love: { venus: { house: 4, sign: "Scorpio" }, d9_7th_sign: "Aries", upapada: { sign: "Taurus" }, darakaraka: { planet: "Moon" }, lord7: { planet: "Saturn", sign: "Virgo", house: 2 }, area: { summary: "Devoted bond", reasons: ["Venus strong"] } },
      career: { tenth_sign: "Taurus", tenth_lord: "Venus", lord10: { planet: "Venus", house: 4, sign: "Scorpio" }, d10_lagna: "Pisces", amatyakaraka: { planet: "Mercury" }, area: { summary: "Leadership & strategy", reasons: ["Mercury strong"] } },
      nature: { lagna: "Leo", sun_sign: "Sagittarius", moon_sign: "Leo", gana: "Manushya", ruling_element: "Fire", elements: { Fire: 4, Earth: 2, Air: 1, Water: 2 }, modalities: { Movable: 3, Fixed: 3, Dual: 3 }, summary: "Balanced temperament" },
      "key-points": { name: "Mahesh", datetime: "1980-12-27T22:46:00", avakhada: { rashi: "Leo", nakshatra: "Purva Phalguni", pada: 4 }, lagna: { sign: "Leo", degree: "21°11′" }, sun_sign: "Sagittarius", atmakaraka: "Venus", amatyakaraka: "Mercury", strongest_planet: "Mars", strongest_house: "6" },
      "planets-consideration": { planets: [{ planet: "Sun", house: 5, sign: "Sagittarius", degree_in_sign: "12°32′", dignity: "friend", nakshatra: { name: "Mula", pada: 4 }, consideration: "Sun in 5th brings clarity." }] },
      full: { ...full, chart },
      "brihat-kundli": { chart, placements: [{ planet: "Sun", sign: "Sagittarius", house: 5, text: "Radiant 5th" }], bhavas: [{ house: 1, sign: "Leo", summary: "Strong Lagna" }], interpretation: [] },
    };
    mockApi.reports.raw.mockImplementation((id: string) => Promise.resolve(mockPayloads[id] ?? lifelong));

    await renderWithProviders(<ReportsTab kundli={K} />);

    // Baby Names -> POST /report/baby-names
    await fireEvent.press(screen.getByTestId("report-babynames"));
    expect(await screen.findByTestId("baby-names-report")).toBeTruthy();
    expect(mockApi.reports.raw).toHaveBeenCalledWith("baby-names", expect.any(Object), expect.anything());
    expect(screen.getByText("Tushar")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("baby-gender-filter-girl"));
    expect(screen.queryByText("Tushar")).toBeNull();
    expect(screen.getByText("Tulsi")).toBeTruthy();

    // Isht Devata -> POST /report/isht-devata
    await fireEvent.press(screen.getByTestId("report-ishtdevata"));
    expect(await screen.findByTestId("isht-devata-report")).toBeTruthy();
    expect(mockApi.reports.raw).toHaveBeenCalledWith("isht-devata", expect.any(Object), expect.anything());
    expect(screen.getAllByText(/Lakshmi/).length).toBeGreaterThan(0);

    // Health Index -> POST /report/health-index
    await fireEvent.press(screen.getByTestId("report-healthindex"));
    expect(await screen.findByTestId("health-index-report")).toBeTruthy();
    expect(mockApi.reports.raw).toHaveBeenCalledWith("health-index", expect.any(Object), expect.anything());
    expect(screen.getByText("78/100")).toBeTruthy();

    // Standalone reports
    await fireEvent.press(screen.getByTestId("report-ascendant"));
    expect(await screen.findByTestId("ascendant-report")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("report-moonsign"));
    expect(await screen.findByTestId("moonsign-report")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("report-love"));
    expect(await screen.findByTestId("love-horoscope-report")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("report-career"));
    expect(await screen.findByTestId("career-horoscope-report")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("report-nature"));
    expect(await screen.findByTestId("nature-horoscope-report")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("report-keypoints"));
    expect(await screen.findByTestId("key-points-report")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("report-planets"));
    expect(await screen.findByTestId("planets-consideration-report")).toBeTruthy();
    expect(mockApi.reports.raw).toHaveBeenCalledWith("planets-consideration", expect.any(Object), expect.anything());

    await fireEvent.press(screen.getByTestId("report-parihara"));
    expect(await screen.findByTestId("dosha-parihara-report")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("report-brihat"));
    expect(await screen.findByTestId("brihat-kundli-report")).toBeTruthy();
    expect(mockApi.reports.raw).toHaveBeenCalledWith("brihat-kundli", expect.any(Object), expect.anything());
  });

  it("renders Tri-Pataki Chakra single-row banner cards and Masapravesha table with Year lord and Hora lord", async () => {
    const varsh = {
      age: 32,
      tajika: {
        year_lord: "Jupiter",
        muntha: { sign: "Virgo", in_house: 2 },
        tri_pataki: {
          moon_banner: 2,
          vedha_note: "Moon banner receives Jupiter influence.",
          banners: {
            1: [{ planet: "Sun", house: 3, malefic: true }],
            2: [{ planet: "Jupiter", house: 5, malefic: false }],
            3: [],
          },
        },
        masapravesha: [
          {
            month: 1,
            active: true,
            moment: "2026-12-18T10:15",
            lagna: "Leo",
            lagna_degree: "12°30′",
            moon_sign: "Sagittarius",
            moon_house: 5,
            muntha_sign: "Virgo",
            vara_lord: "Friday",
            hora_lord: "Venus",
          },
        ],
      },
    };
    await renderWithProviders(<VarshphalReport r={varsh} books={books} />);
    expect(screen.getByText("Tri-Pataki Chakra & Masapravesha (12 Monthly Returns)")).toBeTruthy();
    expect(screen.getByTestId("tripataki-banner-1")).toBeTruthy();
    expect(screen.getByTestId("tripataki-banner-2")).toBeTruthy();
    expect(screen.getByTestId("tripataki-banner-3")).toBeTruthy();
    expect(screen.getByText("Now")).toBeTruthy();
    expect(screen.getByText("Friday")).toBeTruthy();
    expect(screen.getByText("Venus")).toBeTruthy();
  });

  it("renders Tajika Aspects (Deepthaamsha) and Sahams tables with web columns and counts", async () => {
    const varsh = {
      age: 32,
      tajika: {
        year_lord: "Jupiter",
        muntha: { sign: "Virgo", in_house: 2 },
        tajika_aspects: [
          {
            fast: "Mercury",
            slow: "Jupiter",
            aspect: "Trine",
            angle: 120,
            orb_dms: "1°12'00\"",
            max_orb: 8,
            applying: true,
            nature: "favorable",
          },
        ],
        sahams: [
          {
            key: "punya",
            name: "Punya Saham",
            formula: "Moon - Sun + Asc",
            sign: "Taurus",
            degree: "14°20'10\"",
            nakshatra: "Rohini",
            pada: 2,
            house: 10,
            saham_lord: "Venus",
            lord_house: 4,
            lord_dignity: "own",
            lord_aspects_saham: true,
            aspect: "Opposition (180°)",
            fructifies: true,
            meaning: "Merit and good fortune",
          },
          {
            key: "vidya",
            name: "Vidya Saham",
            formula: "Sun - Moon + Asc",
            sign: "Gemini",
            degree: "5°00'00\"",
            nakshatra: "Mrigashira",
            pada: 4,
            house: 11,
            saham_lord: "Mercury",
            lord_house: 2,
            lord_dignity: "friend",
            lord_aspects_saham: false,
            fructifies: false,
            meaning: "Education and learning",
          },
        ],
      },
    };
    await renderWithProviders(<VarshphalReport r={varsh} books={books} />);
    await fireEvent.press(screen.getByText("Tajika Aspects (Deepthaamsha) (1)"));
    expect(screen.getByText("Fast")).toBeTruthy();
    expect(screen.getByText("Slow")).toBeTruthy();
    expect(screen.getByText("Max Orb")).toBeTruthy();
    expect(screen.getByText("Motion")).toBeTruthy();
    expect(screen.getByText("Trine (120°)")).toBeTruthy();
    expect(screen.getByText("8°")).toBeTruthy();
    expect(screen.getByText("Applying (Ithasala)")).toBeTruthy();

    expect(screen.getByText("All Sahams (2)")).toBeTruthy();
    expect(screen.getByText("Active / Fructifying (1)")).toBeTruthy();
    expect(screen.getByText("Saham")).toBeTruthy();
    expect(screen.getByText("Formula")).toBeTruthy();
    expect(screen.getByText("Lord Aspect")).toBeTruthy();
    expect(screen.queryByText("Status")).toBeNull();
    expect(screen.getByText("Venus (H4, own)")).toBeTruthy();
    expect(screen.getByText("Vidya Saham")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("saham-filter-active"));
    expect(screen.queryByText("Vidya Saham")).toBeNull();
    expect(screen.getByText("Punya Saham")).toBeTruthy();
  });

  it("renders Solar Return Chart, Planetary Positions, Panchavargiya Raw/Score, and Mudda & Patyayini tables", async () => {
    const varsh = {
      age: 32,
      tajika: {
        year: 2026,
        overview: "Year Lord (Varshash) is Mars.",
        moment: "2026-07-10T23:46+05:30",
        valid_until: "2027-07-11T05:50+05:30",
        daytime: false,
        vara_lord: "Venus",
        hora_lord: "Saturn",
        varshash: {
          planet: "Jupiter",
          sign: "Gemini",
          house: 11,
          dignity: "enemy",
          panchavargiya_bala: 10,
          selection_basis: "Strongest Pancha-Adhikari planet aspecting Varsha Lagna",
        },
        muntha: {
          sign: "Virgo",
          house: 2,
          natal_lagna: "Aries",
          lord: "Mercury",
          lord_house: 11,
          lord_dignity: "own",
          lord_aspects_muntha: true,
          nature: "favorable",
          note: "Muntha brings steady progress.",
        },
        chart: {
          lagna: { sign: "Leo", sign_index: 5, degree_in_sign: "10°15'" },
          ayanamsa: { dms: "24°12'00\"" },
          planets: {
            Jupiter: {
              sign: "Gemini",
              sign_index: 3,
              degree_in_sign: "14°10'",
              longitude: 74.17,
              nakshatra: { name: "Ardra", pada: 3 },
              house: 11,
              dignity: "enemy",
              speed: 0.12,
              retrograde: false,
            },
          },
        },
        panchavargiya_bala: [
          { planet: "Jupiter", kshetra: 15, uchcha: 10, hadda: 7.5, drekkana: 5, navamsha: 2.5, raw_total: 40, total: 10, grade: "moderate" },
        ],
        harsha_bala: [
          { planet: "Jupiter", sthana: 5, uchcha_own: 0, gender_sign: 5, dina_ratri: 5, total: 15 },
        ],
        mudda_dasha: {
          starting_lord: "Jupiter",
          year_days: 365.25,
          periods: [
            {
              lord: "Jupiter",
              house: 11,
              owned_houses: [5, 8],
              strength: "moderate",
              days: 48.7,
              start: "2026-12-18T10:15",
              end: "2027-02-05T10:15",
              active: true,
              sub: [
                { lord: "Saturn", days: 7.7, start: "2026-12-26T00:00", end: "2027-01-03T00:00", active: true },
              ],
            },
          ],
        },
        patyayini_dasha: {
          periods: [
            { lord: "Lagna", degree_in_sign: 10.25, span_deg: 3.9, house: 1, days: 30.1, start: "2026-12-18T10:15", end: "2027-01-17T12:00", active: true },
          ],
        },
      },
      lal_kitab: {
        annual_houses: { Sun: 1, Moon: 4, Mars: 3 },
      },
    };
    await renderWithProviders(<VarshphalReport r={varsh} books={books} />);
    expect(screen.getByText("Tajika Varsha (Solar Return) — 2026")).toBeTruthy();
    expect(screen.getByText(/Annual Overview:/)).toBeTruthy();
    expect(screen.getByText("Aspected by Muntha Lord")).toBeTruthy();
    expect(screen.getByTestId("varsh-tajika-chart")).toBeTruthy();
    expect(screen.getByTestId("varsh-tajika-lk-chart")).toBeTruthy();
    expect(screen.getByText(/Solar Return Chart \(Tajika\)/)).toBeTruthy();
    expect(screen.getByText("Solar Return Planetary Positions")).toBeTruthy();
    expect(screen.getByText("Raw (/80)")).toBeTruthy();
    expect(screen.getByText("Score (/20)")).toBeTruthy();
    expect(screen.getByText("40")).toBeTruthy();
    expect(screen.getByText("Mudda Dasha (Vimshottari) & Patyayini Dasha")).toBeTruthy();
    expect(screen.getByText("Span°")).toBeTruthy();
    expect(screen.getByText("3.9°")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("mudda-row-Jupiter"));
    expect(screen.getByText(/Jupiter \/ Saturn/)).toBeTruthy();
  });
});
