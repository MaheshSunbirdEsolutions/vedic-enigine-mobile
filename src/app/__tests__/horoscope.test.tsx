/**
 * Horoscope screen tests: personalized daily horoscope flow (auth gate, inline BirthForm
 * creation, saved kundli switcher & per-user persistence, natal summary chips & cards,
 * Dasha backdrop, Health watch, 7-day strip, expanded transits, error/retry, and
 * email sharing locked to the signed-in account email).
 */
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "@/api/errors";
import { EmailShareSection } from "@/components/horoscope/EmailShareSection";
import { usePreferences } from "@/state/preferences";
import { renderWithProviders } from "@/test/render";
import HoroscopeScreen from "../(tabs)/horoscope";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));

jest.mock("@/api", () => ({
  ...jest.requireActual("@/api"),
  engineApi: {
    kundlis: { list: jest.fn(), create: jest.fn(), update: jest.fn() },
    astro: { chart: jest.fn() },
    reports: { daily: jest.fn() },
    email: { status: jest.fn(), previewHoroscope: jest.fn(), sendHoroscope: jest.fn() },
    meta: { places: jest.fn() },
    auth: { me: jest.fn() },
  },
}));
const mockApi = jest.requireMock("@/api").engineApi;

const K1 = {
  id: "k1",
  name: "Mahesh",
  datetime_local: "1980-12-27T22:46:00",
  tz: "Asia/Kolkata",
  lat: 31.71,
  lon: 76.93,
  place: "Mandi",
};

const K2 = {
  id: "k2",
  name: "Asha",
  datetime_local: "1990-05-14T18:30:00",
  tz: "Asia/Kolkata",
  lat: 28.61,
  lon: 77.21,
  place: "Delhi",
};

const chartPayload = {
  ayanamsa: { name: "lahiri", dms: "23°35'" },
  lagna: { longitude: 130, sign: "Leo", sign_index: 5, degree_in_sign: "10°00'", nakshatra: { name: "Magha", pada: 4, lord: "Ketu" } },
  planets: {
    Sun: { longitude: 252, sign: "Sagittarius", sign_index: 9, degree_in_sign: "12°00'", nakshatra: { name: "Mula", pada: 4, lord: "Ketu" }, house: 5, vargas: {}, retrograde: false, dignity: "friendly" },
    Moon: { longitude: 140, sign: "Leo", sign_index: 5, degree_in_sign: "20°00'", nakshatra: { name: "Purva Phalguni", pada: 3, lord: "Venus" }, house: 1, vargas: {}, retrograde: false, dignity: "friendly" },
  },
  houses: [{ house: 5, sign: "Leo", lord: "Sun", planets: ["Moon"] }],
  vargas: {},
  doshas: { manglik: { present: false }, kaal_sarp: { present: false } },
};

const dailyReportPayload = {
  date: "2026-11-27",
  tz: "Asia/Kolkata",
  score: 1.2,
  rating: "good",
  rating_label: "Good",
  summary: "Personalized daily outlook for Mahesh.",
  natal: {
    lagna: "Leo",
    lagna_sanskrit: "Simha",
    moon_sign: "Leo",
    moon_rashi_sanskrit: "Simha",
    moon_lord: "Sun",
    nakshatra: "Purva Phalguni",
    pada: 3,
    ghat_nakshatra: "Hasta",
  },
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
    abhijit: { start: "2026-11-27T11:48:00+05:30", end: "2026-11-27T12:30:00+05:30" },
  },
  chandrabala: {
    moon_sign: "Gemini",
    house_from_moon: 11,
    house_from_lagna: 11,
    favourable: true,
    chandrashtama: false,
    status: "good",
    label: "Favourable",
    bindus: 5,
    sav: 30,
    note: "Moon in 11th.",
  },
  tarabala: { index: 6, name: "Sadhaka", good: true, meaning: "Achievement" },
  yogas: ["Sarvartha-siddhi yoga"],
  cautions: [],
  dasha_now: ["Jupiter", "Saturn", "Ketu"],
  dasha_period: { start: "2026-09-01", end: "2027-01-15" },
  dasha_reading: {
    rating: "mixed",
    rating_label: "Mixed",
    themes: ["Structured growth", "Patience in communication"],
    karaka_focus: "Jupiter wisdom & Saturn discipline",
    reasons: ["Saturn sub-period demands steady effort."],
  },
  sade_sati: { sade_sati: false, phase: null, dhaiya: null },
  areas: [
    {
      area: "career",
      title: "Career & Work",
      score: 0.7,
      rating: "good",
      rating_label: "Good",
      text: "Supportive planetary alignment today – good momentum for progress here.",
      reasons: ["Supportive transit"],
    },
  ],
  transits: [
    {
      planet: "Moon",
      sign: "Gemini",
      nakshatra: "Mrigashira",
      house_from_moon: 11,
      house_from_lagna: 11,
      good: true,
      bindus: 5,
      score: 1.1,
      text: "Moon in Gemini (11th from Moon)",
    },
  ],
  health_watch: [
    { kind: "birth", nakshatra: "Purva Phalguni", parts: "Heart & spine", watch: "Avoid overexertion." },
    { kind: "today", nakshatra: "Mrigashira", parts: "Shoulders & voice", watch: "Keep hydrated." },
  ],
  guidance: { favour: ["Good Chandrabala"], avoid: ["Avoid Rahu Kaal"] },
  daily_tip: {
    planet: "Venus",
    colour: "cream / pastel",
    lucky_numbers: [2, 6, 9],
    deity: "Lakshmi (Parashurama)",
    mantra: "Om Shum Shukraya Namah",
    practice: "Donate white sweets",
    daana: "Rice",
  },
  week: [
    { date: "2026-11-27", weekday: "Fri", vara: "Friday", nakshatra: "Mrigashira", moon_sign: "Gemini", house_from_moon: 11, chandrashtama: false, tara: "Sadhaka", tara_good: true, score: 1.2, rating: "good", rating_label: "Good" },
    { date: "2026-11-28", weekday: "Sat", vara: "Saturday", nakshatra: "Ardra", moon_sign: "Cancer", house_from_moon: 12, chandrashtama: false, tara: "Vipat", tara_good: false, score: 0.2, rating: "mixed", rating_label: "Mixed" },
  ],
  method: "Chandrabala + Tarabala",
  disclaimer: "Daily readings show general tendencies.",
};

beforeEach(() => {
  jest.clearAllMocks();
  usePreferences.setState({ horoscopeKundliByUser: {} });
  mockApi.kundlis.list.mockResolvedValue([K1]);
  mockApi.kundlis.create.mockResolvedValue(K2);
  mockApi.astro.chart.mockResolvedValue(chartPayload);
  mockApi.reports.daily.mockResolvedValue(dailyReportPayload);
  mockApi.meta.places.mockResolvedValue([]);
  mockApi.auth.me.mockResolvedValue({ id: "user_test", email: "test@example.com", full_name: "Test User", preferred_lang: "en" });
  mockApi.email.status.mockResolvedValue({ configured: true, host: "smtp.example.com", port: 587, security: "starttls", from_email: "bot@example.com" });
  mockApi.email.previewHoroscope.mockResolvedValue({ subject: "Mahesh — Daily Horoscope", text: "Preview text body", html: "<p>Preview</p>", date: "2026-11-27" });
  mockApi.email.sendHoroscope.mockResolvedValue({ sent: true, to: ["test@example.com"], subject: "Mahesh — Daily Horoscope", date: "2026-11-27", status: { configured: true, host: "smtp.example.com", port: 587, security: "starttls", from_email: "bot@example.com" } });
});

describe("Horoscope screen", () => {
  it("renders personalized DailyView with identity chips, natal cards, dasha backdrop, health watch, and expanded transits", async () => {
    await renderWithProviders(<HoroscopeScreen />);

    expect(await screen.findByText(dailyReportPayload.summary)).toBeTruthy();
    expect(screen.getByTestId("horoscope-identity-chips")).toBeTruthy();
    expect(screen.getByText(/Janma Rashi \(Moon\): Leo \(Simha\)/)).toBeTruthy();
    expect(screen.getByText(/Lagna: Leo/)).toBeTruthy();
    expect(screen.getByText(/Sun: Sagittarius/)).toBeTruthy();
    expect(screen.getByText(/Signed in as: Test User · test@example.com/)).toBeTruthy();

    expect(screen.getByText("Score: 1.2")).toBeTruthy();
    expect(screen.getByText(/Structured growth · Patience in communication/)).toBeTruthy();
    expect(screen.getByText(/Sadhaka \(#6\)/)).toBeTruthy();
    expect(screen.getByText(/Abhijit muhurta: 11:48–12:30/)).toBeTruthy();
    expect(screen.getByText(/2, 6, 9/)).toBeTruthy();
    expect(screen.getByText(/Lakshmi \(Parashurama\)/)).toBeTruthy();
    expect(screen.getByTestId("daily-health-watch")).toBeTruthy();
    expect(screen.getByText("Health watch from nakshatras (body parts & tendencies)")).toBeTruthy();
    expect(screen.getByText(/Birth star \(Purva Phalguni\):/)).toBeTruthy();
    expect(screen.getByText(/Today's star \(Mrigashira\):/)).toBeTruthy();
    expect(screen.queryByText(/Body watch \(today's nakshatra\)/)).toBeNull();
    expect(screen.getByText(/Moon in Gemini \(11th from Moon\)/)).toBeTruthy();
  });

  it("retries when daily report fails", async () => {
    mockApi.reports.daily
      .mockRejectedValueOnce(new ApiError({ kind: "network", path: "/report/daily" }))
      .mockResolvedValueOnce(dailyReportPayload);

    await renderWithProviders(<HoroscopeScreen />);
    await fireEvent.press(await screen.findByTestId("error-state-retry"));
    expect(await screen.findByText(dailyReportPayload.summary)).toBeTruthy();
  });

  it("switches saved kundlis, remembers choice per user, and switches day from 7-day strip", async () => {
    mockApi.kundlis.list.mockResolvedValue([K1, K2]);
    await renderWithProviders(<HoroscopeScreen />);
    expect(await screen.findByTestId("daily-view")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("horoscope-kundli-k2"));
    await waitFor(() =>
      expect(mockApi.reports.daily).toHaveBeenLastCalledWith(
        expect.objectContaining({ lat: K2.lat, lon: K2.lon }),
        expect.anything(),
      ),
    );
    expect(usePreferences.getState().horoscopeKundliByUser.user_test).toBe("k2");

    await fireEvent.press(screen.getByTestId("horoscope-day-2026-11-28"));
    await waitFor(() =>
      expect(mockApi.reports.daily).toHaveBeenLastCalledWith(
        expect.objectContaining({ day: "2026-11-28" }),
        expect.anything(),
      ),
    );
  });

  it("previews and sends daily horoscope locked to the signed-in user email", async () => {
    await renderWithProviders(<HoroscopeScreen />);
    expect(await screen.findByTestId("daily-view")).toBeTruthy();

    const toggle = screen.getByTestId("email-share-toggle");
    expect(screen.getByText(/Send to my email \(test@example.com\)/)).toBeTruthy();
    await fireEvent.press(toggle);

    expect(await screen.findByText(/SMTP ready/)).toBeTruthy();
    expect(screen.getByTestId("email-locked-to")).toBeTruthy();
    expect(screen.queryByTestId("email-to-input")).toBeNull();

    await fireEvent.press(screen.getByTestId("email-preview-btn"));
    expect(await screen.findByText("Preview text body")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("email-send-btn"));
    await waitFor(() => expect(mockApi.email.sendHoroscope).toHaveBeenCalledWith(expect.objectContaining({
      to_email: "test@example.com",
      kind: "kundli",
      kundli_id: "k1",
      name: "Mahesh",
    })));
    expect(await screen.findByText(/Sent via SMTP to test@example.com/)).toBeTruthy();
  });

  it("validates custom recipient email when EmailShareSection is unlocked", async () => {
    await renderWithProviders(
      <EmailShareSection kind="kundli" kundli={K1} tz={K1.tz} lat={K1.lat} lon={K1.lon} day="2026-11-27" />,
    );
    await fireEvent.press(screen.getByTestId("email-share-toggle"));
    await fireEvent.press(screen.getByTestId("email-send-btn"));
    expect(await screen.findByText(/Enter at least one recipient email address/)).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId("email-to-input"), "custom@example.com");
    await fireEvent.press(screen.getByTestId("email-send-btn"));
    await waitFor(() => expect(mockApi.email.sendHoroscope).toHaveBeenCalledWith(expect.objectContaining({
      to_email: "custom@example.com",
      kind: "kundli",
    })));
  });

  it("gates Horoscope behind sign-in when signed out", async () => {
    await renderWithProviders(<HoroscopeScreen />, {
      auth: { isConfigured: true, isLoaded: true, isSignedIn: false },
    });

    expect(screen.getByTestId("horoscope-auth-gate")).toBeTruthy();
    expect(mockApi.kundlis.list).not.toHaveBeenCalled();
    expect(mockApi.reports.daily).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText("Sign in"));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/(auth)/sign-in",
      params: { redirectTo: "/(tabs)/horoscope" },
    });
  });

  it("shows inline BirthForm when user has no saved kundlis and creates one directly", async () => {
    mockApi.kundlis.list.mockResolvedValue([]);
    await renderWithProviders(<HoroscopeScreen />);

    expect(await screen.findByTestId("horoscope-create-kundli-gate")).toBeTruthy();
    expect(screen.getByTestId("birth-form")).toBeTruthy();
    expect(screen.getByText("Save my birth details")).toBeTruthy();
    expect(mockApi.reports.daily).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId("field-name"), "Asha");
    await fireEvent.changeText(screen.getByTestId("field-date"), "1990-05-14");
    await fireEvent.changeText(screen.getByTestId("field-time"), "6:30");
    await fireEvent.press(screen.getByTestId("field-time-meridiem-PM"));
    await fireEvent.press(screen.getByTestId("toggle-advanced"));
    await fireEvent.changeText(screen.getByTestId("field-lat"), "28.61");
    await fireEvent.changeText(screen.getByTestId("field-lon"), "77.21");
    await fireEvent.changeText(screen.getByTestId("field-tz"), "Asia/Kolkata");

    await fireEvent.press(screen.getByTestId("submit-birth"));
    await waitFor(() => expect(mockApi.kundlis.create).toHaveBeenCalledWith(expect.objectContaining({
      name: "Asha",
      datetime_local: "1990-05-14T18:30:00",
      tz: "Asia/Kolkata",
    })));
    expect(usePreferences.getState().horoscopeKundliByUser.user_test).toBe("k2");
    expect(mockPush).not.toHaveBeenCalledWith("/kundli/new");
  });

  it("toggles inline add-kundli form and opens full kundli detail", async () => {
    await renderWithProviders(<HoroscopeScreen />);
    expect(await screen.findByTestId("horoscope-open-kundli")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("horoscope-open-kundli"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/kundli/[id]", params: { id: "k1" } });

    await fireEvent.press(screen.getByTestId("horoscope-add-kundli-btn"));
    expect(screen.getByTestId("birth-form")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("horoscope-add-kundli-btn"));
    expect(screen.queryByTestId("birth-form")).toBeNull();
  });
});
