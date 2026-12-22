import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import kp from "@/__fixtures__/reports/kp.json";
import { KpTab } from "@/components/tabs/KpTab";
import { renderWithProviders } from "@/test/render";
import type { Kundli } from "@/types/api";

jest.mock("expo-print", () => ({
  printAsync: jest.fn().mockResolvedValue(undefined),
  printToFileAsync: jest.fn().mockResolvedValue({ uri: "file:///tmp/kp.pdf" }),
}));

jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/api", () => ({
  ...jest.requireActual("@/api"),
  engineApi: {
    reports: {
      raw: jest.fn(),
      kpToday: jest.fn(),
    },
  },
}));
const mockApi = jest.requireMock("@/api").engineApi;

const K: Kundli = {
  id: "k1",
  name: "Mahesh",
  datetime_local: "1980-12-27T22:46:00",
  tz: "Asia/Kolkata",
  lat: 31.71,
  lon: 76.93,
  place: "Mandi",
};

describe("KpTab — My Krishnamurti Paddhati Today", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApi.reports.raw.mockResolvedValue(kp);
    mockApi.reports.kpToday.mockResolvedValue({
      ...kp.today,
      at: "2026-12-18T11:17:00",
    });
  });

  it("renders summary cards, paired charts, dasha breakdown, and transits table with RP/Sync chips", async () => {
    await renderWithProviders(<KpTab kundli={K} />);
    await fireEvent.press(await screen.findByTestId("kp-sub-today"));

    expect(await screen.findByTestId("kp-section-today")).toBeTruthy();
    expect(screen.getByText("My Krishnamurti Paddhati Today")).toBeTruthy();
    expect(screen.getByText("Update Krishnamurti Paddhati Today")).toBeTruthy();

    // 4 summary cards
    expect(screen.getByText("Krishnamurti Paddhati Running now (MD / AD / PD / SD)")).toBeTruthy();
    expect(screen.getByText("Rahu / Sun / Saturn / Ketu")).toBeTruthy();
    expect(screen.getByText("Active Dasha Houses")).toBeTruthy();
    expect(screen.getByText("Dasha + RP Sync")).toBeTruthy();
    expect(screen.getByText("Saturn, Sun")).toBeTruthy();
    expect(screen.getByText("Key Focus Houses Today")).toBeTruthy();

    // Paired Natal KP Cusp Chart + Today's KP Chart
    expect(screen.getByTestId("kp-natal-cusp-chart")).toBeTruthy();
    expect(screen.getByTestId("kp-today-chart")).toBeTruthy();
    expect(screen.getByText("KP Cusp Chart (Nirayana Bhava Chalit)")).toBeTruthy();
    expect(screen.getByText(/Today's KP Chart/)).toBeTruthy();

    // Switch chart comparison modes
    await fireEvent.press(screen.getByTestId("kp-today-chart-mode-natal_transit"));
    expect(screen.getByText(/Transits on Natal Cusps \(2026-12-03 10:18\)/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("kp-today-chart-mode-today_rashi"));
    expect(screen.getByText(/Today's Rashi \(2026-12-03 10:18\)/)).toBeTruthy();

    // Running Dasha Breakdown
    expect(screen.getByTestId("kp-today-dasha-breakdown")).toBeTruthy();
    expect(screen.getByText("Running Krishnamurti Paddhati Dasha Breakdown")).toBeTruthy();

    // Transits table headers, RP chips, and Active sync badge
    expect(screen.getByTestId("kp-today-transits-table")).toBeTruthy();
    expect(screen.getByText("Today's Krishnamurti Paddhati Planetary Transits on Natal Cusps")).toBeTruthy();
    expect(screen.getByText("Natal Krishnamurti Paddhati House")).toBeTruthy();
    expect(screen.getByText("Today House")).toBeTruthy();
    expect(screen.getAllByText("RP").length).toBeGreaterThan(0);
    expect(screen.queryByText("Krishnamurti Paddhati Ruling Planets (RPs)")).toBeNull();

    // Update with chosen date and time
    await fireEvent.changeText(screen.getByTestId("kp-today-date"), "2026-12-18");
    await fireEvent.changeText(screen.getByTestId("kp-today-time"), "11:17");
    await fireEvent.press(screen.getByTestId("kp-today-time-meridiem-AM"));
    await fireEvent.press(screen.getByTestId("kp-today-update"));
    await waitFor(() => expect(mockApi.reports.kpToday).toHaveBeenCalledWith(
      expect.objectContaining({ at: "2026-12-18T11:17:00" }),
      expect.anything(),
    ));
  });

  it("renders Nakshatra Nadi View 1 and Signification View 2 as tables matching web columns", async () => {
    await renderWithProviders(<KpTab kundli={K} />);
    await fireEvent.press(await screen.findByTestId("kp-sub-nadi"));

    expect(await screen.findByTestId("kp-section-nadi")).toBeTruthy();
    expect(screen.getByText("Planet Signification (Nakshatra Nadi) & View 2")).toBeTruthy();

    // View 1 table
    expect(screen.getByTestId("kp-nadi-view1-table")).toBeTruthy();
    expect(screen.getByText("Line 1 · Planet (PL)")).toBeTruthy();
    expect(screen.getByText("Line 2 · Star Lord (NL)")).toBeTruthy();
    expect(screen.getByText("Line 3 · Sub Lord (SL)")).toBeTruthy();
    expect(screen.getByText("Strong (PL+NL)")).toBeTruthy();
    expect(screen.getByText("Combined Nadi")).toBeTruthy();
    expect(screen.getAllByText("1, 2, 6, 7, 8, 10").length).toBeGreaterThan(0);

    // View 2 table
    expect(screen.getByTestId("kp-nadi-view2-table")).toBeTruthy();
    expect(screen.getByText("I (1)")).toBeTruthy();
    expect(screen.getByText("XII (12)")).toBeTruthy();
    expect(screen.getByText("Strong (PL / NL Hit)")).toBeTruthy();
    expect(screen.getByText("Sub-Lord Level")).toBeTruthy();
    expect(screen.getByText("All Signifying Planets")).toBeTruthy();

    // Toggle between View 1 and View 2
    await fireEvent.press(screen.getByTestId("kp-nadi-mode-view1"));
    expect(screen.getByTestId("kp-nadi-view1-table")).toBeTruthy();
    expect(screen.queryByTestId("kp-nadi-view2-table")).toBeNull();

    await fireEvent.press(screen.getByTestId("kp-nadi-mode-view2"));
    expect(screen.queryByTestId("kp-nadi-view1-table")).toBeNull();
    expect(screen.getByTestId("kp-nadi-view2-table")).toBeTruthy();
  });

  it("renders Cuspal Interlink SUB and SUB - SUB as tables matching web columns", async () => {
    await renderWithProviders(<KpTab kundli={K} />);
    await fireEvent.press(await screen.findByTestId("kp-sub-interlinks"));

    expect(await screen.findByTestId("kp-section-interlinks")).toBeTruthy();
    expect(screen.getAllByText("Cuspal Interlinks").length).toBeGreaterThan(0);

    // SUB table
    expect(screen.getByTestId("kp-interlink-sub-table")).toBeTruthy();
    expect(screen.getByText("RL / NL / CSL")).toBeTruthy();
    expect(screen.getByText("Involvement (CSL + NL)")).toBeTruthy();
    expect(screen.getByText("SL(CSL)")).toBeTruthy();
    expect(screen.getByText("Commitment")).toBeTruthy();
    expect(screen.getByText("Combined")).toBeTruthy();
    expect(screen.getAllByText("Promise").length).toBe(2);

    // SUB - SUB table
    expect(screen.getByTestId("kp-interlink-subsub-table")).toBeTruthy();
    expect(screen.getByText("CSL → CSSL")).toBeTruthy();
    expect(screen.getByText("NL(CSSL)")).toBeTruthy();
    expect(screen.getByText("CSL Houses")).toBeTruthy();
    expect(screen.getByText("CSSL Houses")).toBeTruthy();
    expect(screen.getByText("NL(CSSL) Houses")).toBeTruthy();
    expect(screen.getByText("Final Interlink")).toBeTruthy();
    expect(screen.getAllByText("I (1)").length).toBe(2);

    // Toggle SUB and SUB - SUB modes
    await fireEvent.press(screen.getByTestId("kp-interlink-mode-sub"));
    expect(screen.getByTestId("kp-interlink-sub-table")).toBeTruthy();
    expect(screen.queryByTestId("kp-interlink-subsub-table")).toBeNull();

    await fireEvent.press(screen.getByTestId("kp-interlink-mode-subsub"));
    expect(screen.queryByTestId("kp-interlink-sub-table")).toBeNull();
    expect(screen.getByTestId("kp-interlink-subsub-table")).toBeTruthy();
  });

  it("renders 4-Step Significator as a table", async () => {
    await renderWithProviders(<KpTab kundli={K} />);
    await fireEvent.press(await screen.findByTestId("kp-sub-four_step"));

    expect(await screen.findByTestId("kp-section-four_step")).toBeTruthy();
    expect(screen.getByTestId("kp-four-step-table")).toBeTruthy();
    expect(screen.getByText("Step 1 · Planet")).toBeTruthy();
    expect(screen.getByText("Step 2 · Star Lord")).toBeTruthy();
    expect(screen.getByText("Step 3 · Sub Lord")).toBeTruthy();
    expect(screen.getByText("Step 4 · Sub's Star")).toBeTruthy();
    expect(screen.getByText("All Houses")).toBeTruthy();
    expect(screen.getAllByText("1, 2, 6, 7, 8, 10").length).toBeGreaterThan(0);
  });

  it("renders Krishnamurti Paddhati Ruling Planets, House Significators, and Planet Significators & Rahu/Ketu Agents", async () => {
    await renderWithProviders(<KpTab kundli={K} />);
    await fireEvent.press(await screen.findByTestId("kp-sub-significators"));

    expect(await screen.findByTestId("kp-section-significators")).toBeTruthy();
    expect(screen.getByTestId("kp-ruling-planets-card")).toBeTruthy();
    expect(screen.getByText("Krishnamurti Paddhati Ruling Planets (RPs)")).toBeTruthy();
    expect(screen.getByText("Day Lord")).toBeTruthy();
    expect(screen.getByText("Moon Sign / Star / Sub")).toBeTruthy();
    expect(screen.getByText("Ascendant Sign / Star / Sub")).toBeTruthy();
    expect(screen.getByText("Calculated At")).toBeTruthy();
    expect(screen.getByText("Combined Ruling Planets (Priority Order):")).toBeTruthy();

    expect(screen.getByTestId("kp-house-significators-table")).toBeTruthy();
    expect(screen.getByText("House Significators (Grades A–D)")).toBeTruthy();
    expect(screen.getByText("1 (Cancer)")).toBeTruthy();
    expect(screen.getByText("A · Star of Occupants")).toBeTruthy();
    expect(screen.getByText("B · Occupants")).toBeTruthy();
    expect(screen.getByText("C · Star of Owner")).toBeTruthy();
    expect(screen.getByText("D · House Owner")).toBeTruthy();
    expect(screen.getByText("Combined Significators")).toBeTruthy();

    expect(screen.getByTestId("kp-planet-significators-table")).toBeTruthy();
    expect(screen.getByText("Planet Significators & Rahu/Ketu Agents")).toBeTruthy();
    expect(screen.getByTestId("kp-node-agents-cards")).toBeTruthy();
    expect(screen.getByText("Rahu Agents")).toBeTruthy();
    expect(screen.getByText("Ketu Agents")).toBeTruthy();
  });

  it("renders Planets & Cusps summary cards, paired charts, cusp shifts, and tables", async () => {
    await renderWithProviders(<KpTab kundli={K} />);

    expect(await screen.findByTestId("kp-section-planets")).toBeTruthy();
    expect(screen.getByText("Lagna (KP)")).toBeTruthy();
    expect(screen.getByText("Ayanamsa (KP)")).toBeTruthy();
    expect(screen.getByText("23.625687°")).toBeTruthy();
    expect(screen.getByText("Cusp I (CSL / CSSL)")).toBeTruthy();
    expect(screen.getByText("Venus → Mercury")).toBeTruthy();
    expect(screen.getByText("Cusp VII (CSL)")).toBeTruthy();
    expect(screen.getByText("Cusp X (CSL)")).toBeTruthy();

    expect(screen.getByTestId("kp-planets-chart-style-north")).toBeTruthy();
    expect(screen.getByTestId("kp-planets-chart-style-south")).toBeTruthy();
    expect(screen.getByText("KP Cusp Chart (Nirayana Bhava Chalit)")).toBeTruthy();
    expect(screen.getByText("KP Rashi Chart (D1)")).toBeTruthy();
    expect(screen.getByTestId("kp-cusp-chart")).toBeTruthy();
    expect(screen.getByTestId("kp-rashi-chart")).toBeTruthy();
    expect(screen.getByTestId("kp-cusp-shifts")).toBeTruthy();
    expect(screen.getByText("Rashi → KP Cusp Shifts:")).toBeTruthy();

    expect(screen.getByText("Krishnamurti Paddhati Planets")).toBeTruthy();
    expect(screen.getByTestId("kp-planets-table")).toBeTruthy();
    expect(screen.getByText("Krishnamurti Paddhati Cusps (Placidus I–XII)")).toBeTruthy();
    expect(screen.getByTestId("kp-cusps-table")).toBeTruthy();
  });
});
