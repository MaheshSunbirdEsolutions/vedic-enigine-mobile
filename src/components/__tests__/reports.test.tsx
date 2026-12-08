/**
 * Every report renders a real engine response (fixtures from POST /report/<id>), and the
 * Reports tab offers all 12 categories with the same labels as the web app.
 */
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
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
    astro: { chart: jest.fn(), dasha: jest.fn(), sadeSati: jest.fn() },
    reports: { simple: jest.fn(), daily: jest.fn(), raw: jest.fn(), bookStatus: jest.fn() },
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

  it("offers all 20 reports without Expand all", async () => {
    await renderWithProviders(<ReportsTab kundli={K} />);
    expect(REPORTS).toHaveLength(20);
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

  it("renders the client-side Numerology report with all 7 sections and supports live name check + PDF export", async () => {
    await renderWithProviders(<ReportsTab kundli={K} />);
    await fireEvent.press(screen.getByTestId("report-numerology"));
    expect(await screen.findByTestId("numerology-report")).toBeTruthy();
    expect(mockApi.reports.raw).not.toHaveBeenCalledWith("numerology", expect.anything(), expect.anything());

    expect(screen.getByText("Key Details")).toBeTruthy();
    expect(screen.getByText("Radical Number (Mulank)")).toBeTruthy();
    expect(screen.getByText("Destiny Number (Bhagyank)")).toBeTruthy();
    expect(screen.getByText("Name Number (Namank)")).toBeTruthy();
    expect(screen.getAllByText("Auspicious Place & Time").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Health & Career").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Fasts & Remedies").length).toBeGreaterThan(0);
    expect(screen.getByText("9 · Mars")).toBeTruthy();
    expect(screen.getByText("3 · Jupiter")).toBeTruthy();
    expect(screen.getByText("5 (23)")).toBeTruthy();

    // Update name input and verify Chaldean recomputation & Print HTML
    await fireEvent.changeText(screen.getByTestId("numerology-name-input"), "Ram");
    expect(screen.getByText("7 (7)")).toBeTruthy(); // R(2)+A(1)+M(4)=7

    await fireEvent.press(screen.getByTestId("report-print-numerology"));
    await waitFor(() => expect(Print.printAsync).toHaveBeenCalledWith({ html: expect.stringContaining("Ram") }));
  });

  it("renders Predictions, Daily Transits & Calculators sub-tabs in Reports", async () => {
    mockApi.reports.daily.mockResolvedValue({
      date: "2026-12-08",
      tz: "Asia/Kolkata",
      score: 1.5,
      rating: "good",
      rating_label: "Good",
      summary: "Daily transits summary marker",
      panchang: {
        vara: "Tuesday",
        vara_lord: "Mars",
        tithi: { number: 10, name: "Dashami", paksha: "Shukla", ends: "2026-12-08T19:00:00+05:30" },
        nakshatra: { name: "Revati", ends: "2026-12-08T16:00:00+05:30" },
        yoga: { name: "Siddha", ends: "2026-12-08T20:00:00+05:30" },
        karana: { name: "Bava", ends: "2026-12-08T12:00:00+05:30" },
        sunrise: "2026-12-08T07:00:00+05:30",
        sunset: "2026-12-08T17:25:00+05:30",
        rahu_kaal: { start: "2026-12-08T15:00:00+05:30", end: "2026-12-08T16:30:00+05:30" },
      },
      chandrabala: { moon_sign: "Leo", house_from_moon: 1, house_from_lagna: 1, favourable: true, chandrashtama: false, status: "good", label: "Good", bindus: 6, sav: 32, note: "Supportive" },
      tarabala: null,
      yogas: [],
      cautions: [],
      dasha_now: ["Jupiter", "Saturn"],
      areas: [],
      transits: [
        { planet: "Sun", sign: "Scorpio", nakshatra: "Jyeshtha", house_from_moon: 4, house_from_lagna: 4, bindus: 4, text: "Steady" },
        { planet: "Moon", sign: "Pisces", nakshatra: "Revati", house_from_moon: 8, house_from_lagna: 8, bindus: 5, text: "Reflective" },
      ],
      guidance: { favour: ["Focus"], avoid: [] },
      daily_tip: null,
      week: [],
      method: "Gochar",
      disclaimer: "General.",
    });

    await renderWithProviders(<ReportsTab kundli={K} />);

    // 1. Predictions
    await fireEvent.press(screen.getByTestId("report-predictions"));
    expect(await screen.findByTestId("predictions-report")).toBeTruthy();
    expect(mockApi.reports.raw).not.toHaveBeenCalledWith("predictions", expect.anything(), expect.anything());
    expect(screen.getAllByText(/Ruby \(Manikya\)/).length).toBeGreaterThan(0);

    // 2. Daily Transits with Live Gochar Overlay
    await fireEvent.press(screen.getByTestId("report-transits"));
    expect(await screen.findByTestId("daily-transits-report")).toBeTruthy();
    expect(screen.getAllByText("Transit Today Chart").length).toBeGreaterThan(0);
    expect(screen.queryByText("Transit Today (Chart)")).toBeNull();
    expect(screen.getByTestId("transits-chart-mode-overlay")).toBeTruthy();
    expect(screen.getByTestId("report-transit-rashi")).toBeTruthy();
    expect(screen.getByTestId("report-transit-moon")).toBeTruthy();
    expect(screen.getByTestId("transits-overlay-hits")).toBeTruthy();
    expect(screen.getByText(/Sun \(Scorpio · H4\) → Venus/)).toBeTruthy();
    expect(screen.getByText("Daily transits summary marker")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("transits-chart-mode-only"));
    expect(screen.getByText("Rashi Chart (Transit)")).toBeTruthy();

    // 3. Baby Names Suggestion
    await fireEvent.press(screen.getByTestId("report-babynames"));
    expect(await screen.findByTestId("baby-names-report")).toBeTruthy();
    expect(mockApi.reports.raw).not.toHaveBeenCalledWith("babynames", expect.anything(), expect.anything());
    expect(screen.getByText("Tushar")).toBeTruthy();
    expect(screen.getByText("Tulsi")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("baby-gender-filter-girl"));
    expect(screen.queryByText("Tushar")).toBeNull();
    expect(screen.getByText("Tulsi")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("baby-custom-name-input"), "Tushar");
    expect(screen.getByText(/starts with the exact Birth Pada syllable "Tu"/)).toBeTruthy();

    // 4. Calculators
    await fireEvent.press(screen.getByTestId("report-calculators"));
    expect(await screen.findByTestId("calculators-report")).toBeTruthy();
    expect(mockApi.reports.raw).not.toHaveBeenCalledWith("calculators", expect.anything(), expect.anything());
    expect(screen.getByTestId("calc-avakahada")).toBeTruthy();
    expect(screen.getByText(/Name Alphabet.*Tu/)).toBeTruthy();

    // Step gemstone Lagna forward from Leo to Virgo -> Emerald (Panna)
    await fireEvent.press(screen.getByTestId("calc-gem-lagna-next"));
    expect(screen.getByText(/Emerald \(Panna\)/)).toBeTruthy();

    // 5. Your Isht Devata
    await fireEvent.press(screen.getByTestId("report-ishtdevata"));
    expect(await screen.findByTestId("isht-devata-report")).toBeTruthy();
    expect(mockApi.reports.raw).not.toHaveBeenCalledWith("ishtdevata", expect.anything(), expect.anything());
    expect(screen.getAllByText(/Lakshmi/).length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByTestId("isht-planet-selector-Mars"));
    expect(screen.getAllByText(/Hanuman/).length).toBeGreaterThan(0);

    // 6. Health Index
    await fireEvent.press(screen.getByTestId("report-healthindex"));
    expect(await screen.findByTestId("health-index-report")).toBeTruthy();
    expect(mockApi.reports.raw).not.toHaveBeenCalledWith("healthindex", expect.anything(), expect.anything());
    expect(screen.getAllByText(/\/100/).length).toBeGreaterThan(0);
    expect(screen.getByText("Immunity & Vitality Score Card")).toBeTruthy();
  });
});
