/**
 * Screen-level tests: real hooks and React Query, with the engine API mocked.
 * They check the four states every data screen must handle: loading, empty, error, data.
 */
import { Alert } from "react-native";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import ask from "@/__fixtures__/ask.json";
import askStatus from "@/__fixtures__/askstatus.json";
import chart from "@/__fixtures__/chart.json";
import dasha from "@/__fixtures__/dasha.json";
import sade from "@/__fixtures__/sade.json";
import kp from "@/__fixtures__/reports/kp.json";
import { ApiError } from "@/api/errors";
import { KUNDLI_TABS, KundliView } from "@/components/kundli/KundliView";
import { renderWithProviders } from "@/test/render";
import KundlisScreen from "../(tabs)/index";
import MatchScreen from "../(tabs)/match";

const mockPush = jest.fn(), mockReplace = jest.fn(), mockBack = jest.fn(), mockCanGoBack = jest.fn(() => true);
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack, canGoBack: mockCanGoBack }) }));

jest.mock("@/api", () => ({
  ...jest.requireActual("@/api"),
  engineApi: {
    kundlis: { list: jest.fn(), get: jest.fn(), create: jest.fn(), update: jest.fn(), remove: jest.fn() },
    astro: { chart: jest.fn(), dasha: jest.fn(), sadeSati: jest.fn(), interpret: jest.fn() },
    reports: { simple: jest.fn(), daily: jest.fn(), raw: jest.fn(), kpToday: jest.fn(), bookStatus: jest.fn() },
    ask: { status: jest.fn(), ask: jest.fn() },
    meta: { places: jest.fn() },
  },
}));
const mockApi = jest.requireMock("@/api").engineApi;

const K = { id: "k1", name: "Mahesh", datetime_local: "1980-12-27T22:46:00", tz: "Asia/Kolkata", lat: 31.71, lon: 76.93, place: "Mandi" };

beforeEach(() => {
  jest.clearAllMocks();
  mockCanGoBack.mockReturnValue(true);
});

describe("Kundlis list screen", () => {
  it("shows the skeleton, then the saved kundlis", async () => {
    let resolve!: (v: unknown) => void;
    mockApi.kundlis.list.mockReturnValue(new Promise((r) => { resolve = r; }));
    await renderWithProviders(<KundlisScreen />);
    expect(screen.getByTestId("skeleton-list")).toBeTruthy();
    await act(async () => resolve([K]));
    expect(await screen.findByText("Mahesh")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("kundli-k1"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/kundli/[id]", params: { id: "k1" } });
  });

  it("shows the empty state with a call to action", async () => {
    mockApi.kundlis.list.mockResolvedValue([]);
    await renderWithProviders(<KundlisScreen />);
    expect(await screen.findByTestId("empty-state")).toBeTruthy();
  });

  it("shows the error state and retries", async () => {
    mockApi.kundlis.list.mockRejectedValueOnce(new ApiError({ kind: "network", path: "/kundlis" })).mockResolvedValueOnce([K]);
    await renderWithProviders(<KundlisScreen />);
    await fireEvent.press(await screen.findByTestId("error-state-retry"));
    expect(await screen.findByText("Mahesh")).toBeTruthy();
  });

  it("searches as you type (debounced)", async () => {
    mockApi.kundlis.list.mockResolvedValue([K]);
    await renderWithProviders(<KundlisScreen />);
    await screen.findByText("Mahesh");
    await fireEvent.changeText(screen.getByTestId("kundli-search"), "zzz");
    await waitFor(() => expect(mockApi.kundlis.list).toHaveBeenCalledWith("zzz", expect.anything()));
  });
});

describe("Kundli view", () => {
  beforeEach(() => {
    mockApi.astro.chart.mockResolvedValue(chart);
    mockApi.astro.dasha.mockResolvedValue(dasha);
    mockApi.astro.sadeSati.mockResolvedValue(sade);
    mockApi.reports.raw.mockResolvedValue(kp);
    mockApi.reports.daily.mockResolvedValue({
      date: "2026-12-04",
      chandrabala: { moon_sign: "Gemini", house_from_moon: 11, house_from_lagna: 11, favourable: true, chandrashtama: false, status: "good", label: "Favourable", bindus: 5, sav: 30, note: "Good" },
      transits: [{ planet: "Moon", sign: "Gemini", nakshatra: "Mrigashira", house_from_moon: 11, house_from_lagna: 11, good: true, bindus: 5, score: 1.1, text: "Favourable transit" }],
    });
  });

  it("loads the chart bundle and switches tabs", async () => {
    await renderWithProviders(<KundliView initial={K} />);
    expect(screen.getByTestId("skeleton-chart")).toBeTruthy();
    expect(await screen.findByTestId("chart-tab")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("kundli-tab-dasha"));
    expect(screen.getByTestId("dasha-tab")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("kundli-tab-sade"));
    expect(screen.getByTestId("sade-tab")).toBeTruthy();
    expect(KUNDLI_TABS.indexOf("kp")).toBe(KUNDLI_TABS.indexOf("sade") + 1);
    mockApi.reports.raw.mockResolvedValue(kp);
    await fireEvent.press(screen.getByTestId("kundli-tab-kp"));
    expect(await screen.findByTestId("kp-tab")).toBeTruthy();
    expect(await screen.findByTestId("kp-section-planets")).toBeTruthy();
    expect(mockApi.astro.chart).toHaveBeenCalledTimes(1); // one fetch serves three tabs
  });

  it("shows an error with retry when the engine fails", async () => {
    mockApi.astro.chart.mockRejectedValueOnce(new ApiError({ kind: "http", status: 500, path: "/chart", detail: "boom" }));
    await renderWithProviders(<KundliView initial={K} />);
    expect(await screen.findByText("boom")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("error-state-retry"));
    expect(await screen.findByTestId("chart-tab")).toBeTruthy();
  });

  it("saves an unsaved kundli and moves to its saved route", async () => {
    const unsaved = { ...K, id: undefined };
    mockApi.kundlis.create.mockResolvedValue({ ...K, id: "new1" });
    await renderWithProviders(<KundliView initial={unsaved} />);
    expect(screen.queryByText("Not saved yet")).toBeNull();
    await fireEvent.press(screen.getByTestId("save-kundli"));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith({ pathname: "/kundli/[id]", params: { id: "new1" } }));
    expect(mockApi.kundlis.create).toHaveBeenCalledWith(expect.objectContaining({ name: "Mahesh" }));
  });

  it("shows a save error inline", async () => {
    mockApi.kundlis.update.mockRejectedValue(new ApiError({ kind: "http", status: 422, path: "/kundlis/k1" }));
    await renderWithProviders(<KundliView initial={K} />);
    await fireEvent.press(screen.getByTestId("save-kundli"));
    expect(await screen.findByText(/Some details were not accepted/)).toBeTruthy();
  });

  it("asks a question and keeps the answer in the history", async () => {
    mockApi.ask.status.mockResolvedValue(askStatus);
    mockApi.ask.ask.mockResolvedValue(ask);
    await renderWithProviders(<KundliView initial={K} />);
    await fireEvent.press(screen.getByTestId("kundli-tab-ask"));
    await fireEvent.changeText(screen.getByTestId("ask-input"), "When will I get a promotion?");
    await fireEvent.press(screen.getByTestId("ask-send"));
    expect(await screen.findByText(ask.sections[0].title)).toBeTruthy();
    expect(mockApi.ask.ask).toHaveBeenCalledWith(expect.objectContaining({ question: "When will I get a promotion?", use_ai: false }));
  });

  it("replaces to tabs on delete when there is no back stack", async () => {
    mockCanGoBack.mockReturnValue(false);
    mockApi.kundlis.remove.mockResolvedValue({});
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation((_t, _m, buttons) => {
      buttons?.find((b) => b.style === "destructive")?.onPress?.();
    });
    await renderWithProviders(<KundliView initial={K} />);
    await fireEvent.press(screen.getByTestId("delete-kundli"));
    await waitFor(() => expect(mockApi.kundlis.remove).toHaveBeenCalledWith("k1"));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/(tabs)"));
    expect(mockBack).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });
});

describe("Match screen", () => {
  it("offers save, edit, and remove for newly entered groom and bride kundlis", async () => {
    mockApi.kundlis.list.mockResolvedValue([]);
    mockApi.kundlis.create.mockImplementation(async (k: Record<string, unknown>) => ({ ...k, id: `saved-${String(k.name)}` }));
    await renderWithProviders(<MatchScreen />, {
      auth: { isConfigured: true, isLoaded: true, isSignedIn: true },
    });

    for (const [role, name] of [["groom", "Rohan"], ["bride", "Meera"]] as const) {
      await fireEvent.press(screen.getByTestId(`${role}-manual`));
      await fireEvent.changeText(screen.getByTestId("field-name"), name);
      await fireEvent.changeText(screen.getByTestId("field-date"), "1994-04-12");
      await fireEvent.changeText(screen.getByTestId("field-time"), "08:30");
      await fireEvent.press(screen.getByTestId("toggle-advanced"));
      await fireEvent.changeText(screen.getByTestId("field-lat"), "28.61");
      await fireEvent.changeText(screen.getByTestId("field-lon"), "77.21");
      await fireEvent.changeText(screen.getByTestId("field-tz"), "Asia/Kolkata");
      await fireEvent.press(screen.getByTestId("submit-birth"));

      expect(await screen.findByTestId(`${role}-value`)).toHaveTextContent(new RegExp(name));
      expect(screen.getByTestId(`${role}-save`)).toBeTruthy();
      expect(screen.getByTestId(`${role}-edit`)).toBeTruthy();
      expect(screen.getByTestId(`${role}-remove`)).toBeTruthy();
    }

    await fireEvent.press(screen.getByTestId("bride-save"));
    await waitFor(() => expect(mockApi.kundlis.create).toHaveBeenCalledWith(expect.objectContaining({ name: "Meera" })));
    await waitFor(() => expect(screen.queryByTestId("bride-save")).toBeNull());

    await fireEvent.press(screen.getByTestId("groom-remove"));
    expect(screen.queryByTestId("groom-value")).toBeNull();
  });
});
