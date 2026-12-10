import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import chart from "@/__fixtures__/chart.json";
import dasha from "@/__fixtures__/dasha.json";
import kp from "@/__fixtures__/reports/kp.json";
import kpToday from "@/__fixtures__/reports/kp-today.json";
import sade from "@/__fixtures__/sade.json";
import { KpTab } from "@/components/tabs/KpTab";
import { renderWithProviders } from "@/test/render";
import type { Kundli } from "@/types/api";

jest.mock("expo-print", () => ({
  printAsync: jest.fn().mockResolvedValue(undefined),
  printToFileAsync: jest.fn().mockResolvedValue({ uri: "file:///tmp/kp-report.pdf" }),
}));

jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/api", () => ({
  ...jest.requireActual("@/api"),
  engineApi: {
    astro: { chart: jest.fn(), dasha: jest.fn(), sadeSati: jest.fn() },
    reports: { simple: jest.fn(), daily: jest.fn(), raw: jest.fn(), kpToday: jest.fn(), bookStatus: jest.fn() },
  },
}));
const mockApi = jest.requireMock("@/api").engineApi;

const K: Kundli = {
  id: "k1",
  name: "Mahesh",
  datetime_local: "1990-05-15T10:30:00",
  tz: "Asia/Kolkata",
  lat: 28.6139,
  lon: 77.209,
  place: "Delhi",
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.astro.chart.mockResolvedValue(chart);
  mockApi.astro.dasha.mockResolvedValue(dasha);
  mockApi.astro.sadeSati.mockResolvedValue(sade);
  mockApi.reports.raw.mockResolvedValue(kp);
  mockApi.reports.kpToday.mockResolvedValue(kpToday);
});

describe("KpTab", () => {
  it("loads KP report, switches across all 7 KP sections, fetches custom KP Today date, and exports PDF", async () => {
    await renderWithProviders(<KpTab kundli={K} />);

    expect(await screen.findByTestId("kp-section-planets")).toBeTruthy();
    expect(screen.getByText("KP Planets")).toBeTruthy();
    expect(screen.getByText("Placidus House Cusps")).toBeTruthy();
    expect(screen.getByText("Node Agents")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("kp-sub-significators"));
    expect(screen.getByTestId("kp-section-significators")).toBeTruthy();
    expect(screen.getByText("KP Ruling Planets (RPs)")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("kp-sub-four_step"));
    expect(screen.getByTestId("kp-section-four_step")).toBeTruthy();
    expect(screen.getAllByText("Step 1:").length).toBe(9);

    await fireEvent.press(screen.getByTestId("kp-sub-planets"));
    expect(screen.getByTestId("kp-cusp-chart")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("kp-sub-interlinks"));
    expect(screen.getByTestId("kp-section-interlinks")).toBeTruthy();
    expect(screen.getByTestId("kp-interlink-mode-both")).toBeTruthy();
    expect(screen.getByText("Cuspal Interlink (SUB)")).toBeTruthy();
    expect(screen.getByText("Cuspal Interlink (SUB - SUB)")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("kp-interlink-mode-sub"));
    expect(screen.queryByText("Cuspal Interlink (SUB - SUB)")).toBeNull();

    await fireEvent.press(screen.getByTestId("kp-sub-nadi"));
    expect(screen.getByTestId("kp-section-nadi")).toBeTruthy();
    expect(screen.getByTestId("kp-nadi-mode-both")).toBeTruthy();
    expect(screen.getByText("Nakshatra Nadi (View 1)")).toBeTruthy();
    expect(screen.getByText("Signification View 2")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("kp-nadi-mode-view1"));
    expect(screen.queryByText("Signification View 2")).toBeNull();

    await fireEvent.press(screen.getByTestId("kp-sub-aspects"));
    expect(screen.getByTestId("kp-section-aspects")).toBeTruthy();
    expect(screen.getByText("Notable Aspect Hits")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("kp-sub-today"));
    expect(screen.getByTestId("kp-section-today")).toBeTruthy();
    expect(screen.getByTestId("kp-today-time")).toBeTruthy();
    expect(screen.getByTestId("kp-today-now")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("kp-today-date"), "2026-12-10");
    await waitFor(() =>
      expect(mockApi.reports.kpToday).toHaveBeenCalledWith(expect.objectContaining({ day: "2026-12-10", lang: "en" }), expect.anything()),
    );

    await fireEvent.press(screen.getByTestId("kp-print"));
    await waitFor(() => expect(Print.printAsync).toHaveBeenCalledWith({ html: expect.stringContaining("Placidus House Cusps") }));

    await fireEvent.press(screen.getByTestId("kp-download-pdf"));
    await waitFor(() => expect(Print.printToFileAsync).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalledWith("file:///tmp/kp-report.pdf", expect.objectContaining({ mimeType: "application/pdf" })));
  });

  it("renders KP headings in Hindi", async () => {
    await renderWithProviders(<KpTab kundli={K} />, { lang: "hi" });
    expect(await screen.findByText("कृष्णमूर्ति पद्धति")).toBeTruthy();
    expect(await screen.findByText("केपी ग्रह")).toBeTruthy();
  });
});
