import { useState } from "react";
import { fireEvent, screen, waitFor, within } from "@testing-library/react-native";
import { engineApi } from "@/api";
import chart from "@/__fixtures__/chart.json";
import dasha from "@/__fixtures__/dasha.json";
import interp from "@/__fixtures__/interp.json";
import kp from "@/__fixtures__/reports/kp.json";
import match from "@/__fixtures__/match.json";
import panchang from "@/__fixtures__/panchang.json";
import sade from "@/__fixtures__/sade.json";
import simple from "@/__fixtures__/simple.json";
import { KundliChart } from "@/components/kundli/KundliChart";
import { MatchResultView } from "@/components/match/MatchResultView";
import { PersonPicker } from "@/components/match/PersonPicker";
import { PanchangView } from "@/components/panchang/PanchangView";
import { ChartTab } from "@/components/tabs/ChartTab";
import { DashaTab } from "@/components/tabs/DashaTab";
import { InterpretationTab } from "@/components/tabs/InterpretationTab";
import { SadeSatiTab } from "@/components/tabs/SadeSatiTab";
import { SimpleReportView } from "@/components/tabs/SimpleReportView";
import { usePreferences } from "@/state/preferences";
import { renderWithProviders } from "@/test/render";
import type { Chart, DailyReport, Dasha, Interpretation, Kundli, MatchResult, Panchang, SadeSati, SarvatobhadraReport, SimpleReport } from "@/types/api";

const now = new Date("2026-11-24T10:00:00+05:30");
const dailySample = {
  date: "2026-12-04",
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
    note: "Good",
  },
  transits: [
    {
      planet: "Jupiter",
      sign: "Gemini",
      nakshatra: "Punarvasu",
      house_from_moon: 11,
      house_from_lagna: 11,
      good: true,
      bindus: 6,
      score: 1.2,
      text: "Supportive Jupiter transit today",
    },
  ],
} as unknown as DailyReport;

describe("kundli drawing", () => {
  const by = Array.from({ length: 12 }, (_, i) => (i === 0 ? ["Su", "Mo"] : []));
  it.each(["north", "south", "east"] as const)("%s style draws planet labels and the ascendant", async (variant) => {
    await renderWithProviders(<KundliChart testID="k" variant={variant} lagna={0} bySign={by} ascLabel="Asc" />);
    // SVG text is not a host <Text>, so read the rendered tree instead of getByText.
    const tree = JSON.stringify(screen.toJSON());
    for (const label of ["Su", "Mo", "Asc"]) expect(tree).toContain(`"${label}"`);
    if (variant !== "north") expect(tree).toContain('"Ari"');
  });
});

describe("tabs render real engine responses", () => {
  it("chart tab: stats and all sections visible by default", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} />);
    expect(screen.getByTestId("chart-D1")).toBeTruthy();
    expect(screen.getByTestId("chart-Chandra")).toBeTruthy();
    expect(screen.getByTestId("chart-D9")).toBeTruthy();
    expect(screen.getByText("Rashi chart")).toBeTruthy();
    expect(screen.getByText("Navamsa chart")).toBeTruthy();
    expect(screen.queryByText("D1 · Rashi chart")).toBeNull();
    expect(screen.queryByText("D9 · Navamsa chart")).toBeNull();
    expect(screen.getByTestId("ashtakavarga-section")).toBeTruthy();
    expect(screen.getByTestId("prastharashtakvarga-section")).toBeTruthy();
    expect(screen.getByTestId("friendship-section")).toBeTruthy();
    expect(screen.getByTestId("shadbala-section")).toBeTruthy();
    expect(screen.getByTestId("lal-kitab-section")).toBeTruthy();
    expect(screen.getByTestId("bhav-aspects-section")).toBeTruthy();
    expect(screen.getByTestId("shodashvarga-section")).toBeTruthy();
    expect(screen.getByTestId("char-dasha-section")).toBeTruthy();
    expect(screen.getByTestId("western-section")).toBeTruthy();
    expect(screen.getByTestId("chalit-section")).toBeTruthy();
    expect(screen.getByTestId("karakamsa-arudha-section")).toBeTruthy();
    expect(screen.getByTestId("chart-karakamsa")).toBeTruthy();
    expect(screen.getByTestId("chart-swamsa")).toBeTruthy();
    expect(screen.getByTestId("chart-arudha")).toBeTruthy();
    expect(screen.getAllByText("Char Dasha").length).toBeGreaterThan(0);
    expect(screen.queryByText(/Jaimini/)).toBeNull();
    expect(screen.getAllByText("Leo").length).toBeGreaterThan(0); // lagna sign in the fixture
    expect(screen.getByText(chart.planets.Sun.degree_in_sign)).toBeTruthy();
  });

  it("chart tab: Lagna & Chandra, D9 view options, and style switch", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} />);
    await fireEvent.press(screen.getByTestId("chart-view-lagna_chandra"));
    expect(screen.getByTestId("chart-D1")).toBeTruthy();
    expect(screen.getByTestId("chart-Chandra")).toBeTruthy();
    expect(screen.queryByTestId("chart-D9")).toBeNull();
    expect(screen.queryByTestId("prastharashtakvarga-section")).toBeNull();
    expect(screen.queryByTestId("bhav-aspects-section")).toBeNull();

    await fireEvent.press(screen.getByTestId("chart-style-south"));
    expect(usePreferences.getState().chartStyle).toBe("south");

    await fireEvent.press(screen.getByTestId("chart-style-east"));
    expect(usePreferences.getState().chartStyle).toBe("east");

    await fireEvent.press(screen.getByTestId("chart-view-d9"));
    expect(screen.getByText("Navamsa")).toBeTruthy();
    expect(screen.queryByText("D9 · Navamsa")).toBeNull();
    expect(screen.getByText("Navamsa chart")).toBeTruthy();
    expect(screen.queryByText("D9 · Navamsa chart")).toBeNull();
    expect(screen.queryByTestId("chart-D1")).toBeNull();
    expect(screen.queryByTestId("chart-Chandra")).toBeNull();
    expect(screen.getByTestId("chart-D9")).toBeTruthy();
  });

  it("chart tab: Prastharashtakvarga and Aspect on Bhav Madhya options", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} dasha={dasha as Dasha} now={now} />);
    expect(screen.getByTestId("vimshottari-section")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("chart-view-prastharashtakvarga"));
    expect(screen.queryByTestId("chart-D1")).toBeNull();
    expect(screen.queryByTestId("chart-D9")).toBeNull();
    expect(screen.getByTestId("prastharashtakvarga-section")).toBeTruthy();
    expect(screen.queryByTestId("friendship-section")).toBeNull();
    expect(screen.queryByTestId("bhav-aspects-section")).toBeNull();
    expect(screen.queryByTestId("vimshottari-section")).toBeNull();
    expect(screen.getByText("48")).toBeTruthy(); // Sun BAV grand total
    expect(screen.getByText("337")).toBeTruthy(); // SAV total

    await fireEvent.press(screen.getByTestId("prasthara-planet-Moon"));
    expect(screen.getByText("49")).toBeTruthy(); // Moon BAV grand total

    await fireEvent.press(screen.getByTestId("chart-view-bhav_aspects"));
    expect(screen.queryByTestId("chart-D1")).toBeNull();
    expect(screen.queryByTestId("prastharashtakvarga-section")).toBeNull();
    expect(screen.queryByTestId("shodashvarga-section")).toBeNull();
    expect(screen.getByTestId("bhav-aspects-section")).toBeTruthy();
    expect(screen.getAllByText(/21°12′/).length).toBe(12); // Leo 21°11'48" rounded across 12 equal bhav madhyas
  });

  it("chart tab: vertical Shodashvarga Charts option", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} dasha={dasha as Dasha} now={now} />);
    await fireEvent.press(screen.getByTestId("chart-view-shodashvarga"));
    expect(screen.queryByTestId("chart-D1")).toBeNull();
    expect(screen.queryByTestId("bhav-aspects-section")).toBeNull();
    expect(screen.getByTestId("shodashvarga-section")).toBeTruthy();
    expect(screen.getByTestId("shodashvarga-list")).toBeTruthy();
    for (const v of ["D1", "D2", "D3", "D4", "D7", "D9", "D10", "D12", "D16", "D20", "D24", "D27", "D30", "D40", "D45", "D60"]) {
      expect(screen.getByTestId(`shodash-${v}`)).toBeTruthy();
    }
    const vargasTable = within(screen.getByTestId("chart-vargas-all-table"));
    for (const [v, sub] of [
      ["D1", "Rashi"], ["D2", "Hora"], ["D3", "Drekkana"], ["D4", "Chaturthamsa"],
      ["D7", "Saptamsa"], ["D9", "Navamsa"], ["D10", "Dashamsa"], ["D12", "Dwadashamsa"],
      ["D16", "Shodashamsa"], ["D20", "Vimsamsa"], ["D24", "Chaturvimsamsa"],
      ["D27", "Nakshatramsa / Bhamsa"], ["D30", "Trimsamsa"], ["D40", "Khavedamsa"],
      ["D45", "Akshavedamsa"], ["D60", "Shashtiamsa"],
    ] as const) {
      expect(vargasTable.getByText(v)).toBeTruthy();
      expect(vargasTable.getByText(sub)).toBeTruthy();
    }
  }, 15000);

  it("chart tab: Vimshottari Dasha option shows simple filters, level badges, and expandable MD/AD periods", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} dasha={dasha as Dasha} now={now} />);
    await fireEvent.press(screen.getByTestId("chart-view-vimshottari"));
    expect(screen.queryByTestId("chart-D1")).toBeNull();
    expect(screen.queryByTestId("shodashvarga-section")).toBeNull();
    expect(screen.getByTestId("vimshottari-section")).toBeTruthy();
    expect(screen.getByText(/Jupiter – Saturn/)).toBeTruthy();
    expect(screen.getAllByText("Active").length).toBe(3); // running MD, AD, PD

    await fireEvent.press(screen.getByTestId("vimshottari-filter-running"));
    expect(screen.getByText(/Jupiter – Saturn/)).toBeTruthy();
    expect(screen.queryByTestId("vimshottari-0")).toBeNull(); // Venus MD is in the past

    await fireEvent.press(screen.getByTestId("vimshottari-filter-md"));
    expect(screen.getByTestId("vimshottari-0")).toBeTruthy();
    expect(screen.queryByText(/Jupiter – Saturn/)).toBeNull(); // sub-periods hidden in Main Only

    await fireEvent.press(screen.getByTestId("vimshottari-filter-all"));
    await fireEvent.press(screen.getByTestId("vimshottari-0"));
    expect(screen.getAllByText(/Venus – Venus/).length).toBeGreaterThan(0);
  }, 15000);

  it("chart tab: Char Dasha and Western System options", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} dasha={dasha as Dasha} now={now} />);
    await fireEvent.press(screen.getByTestId("chart-view-char"));
    expect(screen.queryByTestId("vimshottari-section")).toBeNull();
    expect(screen.getByTestId("char-dasha-section")).toBeTruthy();
    expect(screen.getAllByText("Char Dasha").length).toBeGreaterThan(0);
    expect(screen.queryByText(/Jaimini/)).toBeNull();
    expect(screen.getAllByText(/Leo/).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByTestId("chart-view-western"));
    expect(screen.queryByTestId("char-dasha-section")).toBeNull();
    expect(screen.getByTestId("western-section")).toBeTruthy();
    expect(screen.getByTestId("western-wheel")).toBeTruthy();
    expect(screen.getAllByText(/Virgo/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Capricorn/).length).toBeGreaterThan(0);
  });

  it("chart tab: Transit Today and Chalit options", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} dailyReport={dailySample} kpReport={kp} now={now} />);
    expect(screen.getByTestId("transit-section")).toBeTruthy();
    expect(screen.getByTestId("kp-aspects-section")).toBeTruthy();
    expect(screen.getByText("Supportive Jupiter transit today")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("chart-view-transit"));
    expect(screen.queryByTestId("chart-D1")).toBeNull();
    expect(screen.queryByTestId("western-section")).toBeNull();
    expect(screen.queryByTestId("chalit-section")).toBeNull();
    expect(screen.getByTestId("transit-section")).toBeTruthy();
    expect(screen.getByTestId("transit-chart-rashi")).toBeTruthy();
    expect(screen.getByTestId("transit-chart-moon")).toBeTruthy();
    expect(screen.getByText(/5\/8 \(SAV 30\)/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId("chart-view-chalit"));
    expect(screen.queryByTestId("transit-section")).toBeNull();
    expect(screen.getByTestId("chalit-section")).toBeTruthy();
    expect(screen.getByTestId("chart-chalit")).toBeTruthy();
    expect(screen.getByText("Mars (6 → 5)")).toBeTruthy();
  });

  it("chart tab: Ashtak Varga and Aspect on KP Cusp options", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} kpReport={kp} now={now} />);
    await fireEvent.press(screen.getByTestId("chart-view-ashtakavarga"));
    expect(screen.queryByTestId("chalit-section")).toBeNull();
    expect(screen.queryByTestId("prastharashtakvarga-section")).toBeNull();
    expect(screen.getByTestId("ashtakavarga-section")).toBeTruthy();
    expect(screen.getByText("48")).toBeTruthy();
    expect(screen.getByText("337")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("chart-view-kp_aspects"));
    expect(screen.queryByTestId("ashtakavarga-section")).toBeNull();
    expect(screen.getByTestId("kp-aspects-section")).toBeTruthy();
    expect(screen.getByTestId("chart-kp-aspects-body")).toBeTruthy();
    expect(screen.getByText("Notable Aspect Hits")).toBeTruthy();
  });

  it("chart tab: Friendship and ShadBala & BhavBala options", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} now={now} />);
    await fireEvent.press(screen.getByTestId("chart-view-friendship"));
    expect(screen.getByTestId("friendship-section")).toBeTruthy();
    expect(screen.queryByTestId("shadbala-section")).toBeNull();
    expect(screen.getAllByText("Best Friend").length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByTestId("friendship-mode-natural"));
    expect(screen.queryByText("Best Friend")).toBeNull();

    await fireEvent.press(screen.getByTestId("chart-view-shadbala"));
    expect(screen.queryByTestId("friendship-section")).toBeNull();
    expect(screen.getByTestId("shadbala-section")).toBeTruthy();
    expect(screen.getByTestId("shadbala-planets-table")).toBeTruthy();
    expect(screen.getByTestId("bhavbala-houses-table")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("shadbala-mode-bhavbala"));
    expect(screen.queryByTestId("shadbala-planets-table")).toBeNull();
    expect(screen.getByTestId("bhavbala-houses-table")).toBeTruthy();
  });

  it("chart tab: Lal Kitab Chart & Houses option", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} now={now} />);
    await fireEvent.press(screen.getByTestId("chart-view-lal_kitab"));
    expect(screen.queryByTestId("shadbala-section")).toBeNull();
    expect(screen.getByTestId("lal-kitab-section")).toBeTruthy();
    expect(screen.getByTestId("chart-lal-kitab")).toBeTruthy();
    expect(screen.getByText(/3, 7, 8, 9, 10, 11/)).toBeTruthy();
  });

  it("chart tab: Karakamsa, Swamsa & Arudha Chart option", async () => {
    await renderWithProviders(<ChartTab chart={chart as unknown as Chart} now={now} />);
    await fireEvent.press(screen.getByTestId("chart-view-karakamsa_arudha"));
    expect(screen.queryByTestId("lal-kitab-section")).toBeNull();
    expect(screen.getByTestId("karakamsa-arudha-section")).toBeTruthy();
    expect(screen.getByTestId("chart-karakamsa")).toBeTruthy();
    expect(screen.getByTestId("chart-swamsa")).toBeTruthy();
    expect(screen.getByTestId("chart-arudha")).toBeTruthy();
    expect(screen.getByTestId("karaka-table")).toBeTruthy();
    expect(screen.getByTestId("arudha-table")).toBeTruthy();
    expect(screen.getAllByText("Scorpio").length).toBeGreaterThan(0); // Karakamsa lagna
    expect(screen.getAllByText("Aries").length).toBeGreaterThan(0); // AL

    // Toggle Arudha Chart between Padas (Lagna) and Planets (AL)
    await fireEvent.press(screen.getByTestId("arudha-chart-mode-al"));
    expect(screen.getByTestId("chart-arudha")).toBeTruthy();
  });

  it("dasha tab: running periods are open and highlighted; rows toggle", async () => {
    await renderWithProviders(<DashaTab dasha={dasha as Dasha} chart={chart as unknown as Chart} now={now} />);
    expect(screen.getByTestId("dasha-system-vimshottari")).toBeTruthy();
    expect(screen.getByText(/Jupiter – Saturn/)).toBeTruthy(); // running AD visible
    expect(screen.getByText(/Saturn – Ketu/)).toBeTruthy(); // running PD visible
    await fireEvent.press(screen.getByTestId("dasha-0"));
    expect(screen.getAllByText(/Venus – Venus/).length).toBeTruthy();

    await fireEvent.press(screen.getByTestId("dasha-system-char"));
    expect(screen.getByText("Char Dasha")).toBeTruthy();
    expect(screen.queryByText(/Jaimini/)).toBeNull();
    expect(screen.getAllByText(/Leo/).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByTestId("dasha-system-yogini"));
    expect(screen.getAllByText(/Ulka/).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByTestId("dasha-system-lalkitab"));
    expect(screen.getAllByText(/Saturn Mahadasha/).length).toBeGreaterThan(0);
  });

  it("interpretation tab groups findings", async () => {
    const d = interp as unknown as Interpretation;
    await renderWithProviders(<InterpretationTab data={d} />);
    expect(screen.getByText(d.findings[0].name)).toBeTruthy();
  });

  it("sade sati tab shows the current status", async () => {
    await renderWithProviders(<SadeSatiTab data={sade as SadeSati} now={now} />);
    expect(screen.getByText("Ashtama (8th)")).toBeTruthy();
  });

  it("simple report renders every section and the remedy plans", async () => {
    const r = simple as unknown as SimpleReport;
    await renderWithProviders(<SimpleReportView report={r} />);
    for (const s of r.sections) expect(screen.getByText(s.title)).toBeTruthy();
    expect(screen.getByText(r.closing)).toBeTruthy();
  });

  it("panchang view shows limbs and times", async () => {
    await renderWithProviders(<PanchangView p={panchang as Panchang} />);
    expect(screen.getByText("06:57")).toBeTruthy();
    expect(screen.getByText("Shukla Purnima (15)")).toBeTruthy();
  });

  it("match result shows the score and verdict", async () => {
    await renderWithProviders(<MatchResultView m={match as MatchResult} />);
    expect(screen.getByTestId("match-total")).toHaveTextContent(/25.5/);
    expect(screen.getByText("Acceptable", { exact: false })).toBeTruthy();
  });

  it("person picker renders clean New kundli button and opens manual birth form", async () => {
    await renderWithProviders(<PersonPicker testID="groom" title="Groom" saved={[]} value={null} onChange={jest.fn()} />);
    expect(screen.getByText("New kundli")).toBeTruthy();
    expect(screen.queryByText(/New kundli\s*…/)).toBeNull();
    await fireEvent.press(screen.getByTestId("groom-manual"));
    expect(screen.getByTestId("birth-form")).toBeTruthy();
  });

  it("person picker supports editing, saving, and removing a newly entered kundli", async () => {
    const draft = {
      name: "Arjun",
      datetime_local: "1992-08-15T09:30:00",
      tz: "Asia/Kolkata",
      lat: 28.6139,
      lon: 77.209,
      place: "Delhi",
    };
    const createSpy = jest.spyOn(engineApi.kundlis, "create").mockResolvedValue({ ...draft, id: "saved-1" });

    function Harness() {
      const [val, setVal] = useState<Kundli | null>(draft);
      return <PersonPicker testID="groom" title="Groom" saved={[]} value={val} onChange={setVal} onSaved={setVal} />;
    }

    await renderWithProviders(<Harness />, { auth: { isConfigured: true, isLoaded: true, isSignedIn: true } });
    expect(screen.getByTestId("groom-save")).toBeTruthy();
    expect(screen.getByTestId("groom-edit")).toBeTruthy();
    expect(screen.getByTestId("groom-remove")).toBeTruthy();

    // Edit pre-fills the new kundli details and updates on submit.
    await fireEvent.press(screen.getByTestId("groom-edit"));
    expect(screen.getByTestId("field-name").props.value).toBe("Arjun");
    await fireEvent.changeText(screen.getByTestId("field-name"), "Arjun Sharma");
    await fireEvent.press(screen.getByTestId("submit-birth"));
    await waitFor(() => expect(screen.getByTestId("groom-value")).toHaveTextContent(/Arjun Sharma/));

    // Save stores the new kundli and hides the Save button once it has an id.
    await fireEvent.press(screen.getByTestId("groom-save"));
    await waitFor(() => expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({ name: "Arjun Sharma" })));
    await waitFor(() => expect(screen.queryByTestId("groom-save")).toBeNull());

    // Remove clears the selected kundli.
    await fireEvent.press(screen.getByTestId("groom-remove"));
    expect(screen.queryByTestId("groom-value")).toBeNull();
    createSpy.mockRestore();
  });

  it("works in Hindi", async () => {
    await renderWithProviders(<DashaTab dasha={dasha as Dasha} now={now} />, { lang: "hi" });
    expect(screen.queryByText(/Jupiter – Saturn/)).toBeNull();
    expect(screen.getAllByText(/गुरु|बृहस्पति/).length).toBeGreaterThan(0);
  });

  it("chart tab supports Astro Sketch, Yogini Dasha, Upagraha, and Sarvatobhadra sections", async () => {
    const details = {
      upagraha: {
        upagrahas: [
          { name: "Gulika", category: "Kalavela", sign: "Gemini", sign_index: 3, house: 11, degree_in_sign: "14°10′", conjunctions: ["Jupiter"] },
          { name: "Dhooma", category: "Aprakasha", sign: "Aries", sign_index: 1, house: 9, degree_in_sign: "25°52′", conjunctions: [] },
        ],
      },
    };
    const sbcReport = {
      as_of: "2026-12-09",
      native: {
        nakshatra: { name: "Purva Phalguni", pada: 4 },
        rashi: { sign: "Leo" },
        akshara: { syllable_en: "Tu", syllable_hi: "तु", letter_en: "T", letter_hi: "त" },
        tithi: { name: "Dashami", group_en: "Purna", group_hi: "पूर्णा" },
        vara: { name_en: "Saturday", name_hi: "शनिवार" },
      },
      grid: {
        size: 9,
        cells: [{ row: 0, col: 1, kind: "nakshatra", label_en: "PPh", label_hi: "पूफा", highlight_native: true }],
      },
      transit: {
        vedhas: [{ planet: "Sun", cell: [0, 1] as [number, number], nakshatra: "Purva Phalguni", pada: 4, directions: { front: { cells: [[8, 1]] as [number, number][], targets: ["Shravana"] } } }],
        pillar_status: [{ target: "nakshatra", label_en: "Janma Nakshatra", native_value: "Purva Phalguni", piercing_planets: ["Sun"], status_label_en: "Afflicted" }],
      },
      natal: { vedhas: [], pillar_status: [] },
    };

    await renderWithProviders(
      <ChartTab chart={chart as unknown as Chart} dasha={dasha as Dasha} chartDetails={details} sarvatobhadraReport={sbcReport} now={now} />,
    );

    await fireEvent.press(screen.getByTestId("chart-view-astro_sketch"));
    expect(await screen.findByTestId("astro-sketch-section")).toBeTruthy();
    expect(screen.getByTestId("astro-sketch-wheel")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("chart-view-yogini"));
    expect(await screen.findByTestId("yogini-dasha-section")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("chart-view-upagraha"));
    expect(await screen.findByTestId("upagraha-section")).toBeTruthy();
    expect(screen.getByText("Gulika")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("chart-view-sarvatobhadra"));
    expect(await screen.findByTestId("sarvatobhadra-section")).toBeTruthy();
    expect(screen.getByText("Janma Nakshatra")).toBeTruthy();
  });

  it("dasha tab expands level-4 Sookshmadasha and match view shows parihara cancellations", async () => {
    const dasha4 = {
      birth_dasha: { lord: "Venus", balance_years: 4 },
      current: ["Jupiter", "Saturn", "Ketu", "Venus"],
      mahadashas: [
        {
          lord: "Jupiter",
          start: "2020-01-01T00:00:00",
          end: "2036-01-01T00:00:00",
          sub: [
            {
              lord: "Saturn",
              start: "2024-01-01T00:00:00",
              end: "2027-01-01T00:00:00",
              sub: [
                {
                  lord: "Ketu",
                  start: "2026-10-01T00:00:00",
                  end: "2027-01-01T00:00:00",
                  sub: [
                    { lord: "Venus", start: "2026-11-01T00:00:00", end: "2026-12-20T00:00:00" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
    await renderWithProviders(<DashaTab dasha={dasha4 as Dasha} now={now} />);
    expect(screen.getByText(/Ketu – Venus/)).toBeTruthy();
    expect(screen.getAllByText("Sookshma (SD)").length).toBeGreaterThan(0);

    const enhancedMatch: MatchResult = {
      ...(match as MatchResult),
      raw_total: 20,
      doshas: {
        nadi_dosha: false,
        bhakoot_dosha: false,
        nadi_cancelled: true,
        nadi_cancellations: ["Same Rashi different Nakshatra cancellation"],
      },
      manglik: { groom: true, bride: true, compatible: true, mutual_cancellation: true, reason_en: "Mutual Manglik cancellation applied." },
    };
    await renderWithProviders(<MatchResultView m={enhancedMatch} />);
    expect(screen.getByText("Raw: 20")).toBeTruthy();
    expect(screen.getByText("Mutual Manglik cancellation applied.")).toBeTruthy();
  });

  it("chart tab: Western System renders backend Tropical/Placidus object payload & style switch", async () => {
    const apiDetails = {
      western: {
        zodiac: "Tropical (Sayana)",
        house_system: "Placidus",
        ascendant: { sign: "Taurus", sign_index: 2, degree: "9°20'50\"", longitude: 39.3472 },
        mc: { sign: "Capricorn", sign_index: 10, degree: "25°42'20\"", longitude: 295.7056 },
        dc: { sign: "Scorpio", sign_index: 8, degree: "9°20'50\"", longitude: 219.3472 },
        ic: { sign: "Cancer", sign_index: 4, degree: "25°42'20\"", longitude: 115.7056 },
        elements: { Fire: 2, Earth: 3, Air: 0, Water: 5 },
        modalities: { Cardinal: 5, Fixed: 1, Mutable: 4 },
        hemispheres: { eastern: 5, western: 5, northern: 4, southern: 6 },
        dominant_element: "Water",
        dominant_modality: "Cardinal",
        planets: {
          Sun: { longitude: 108.5, sign: "Cancer", sign_index: 4, degree_in_sign: "18°30'00\"", house: 3, element: "Water", modality: "Cardinal", retrograde: false },
          Moon: { longitude: 264.2, sign: "Sagittarius", sign_index: 9, degree_in_sign: "24°12'00\"", house: 8, element: "Fire", modality: "Mutable", retrograde: false },
          Uranus: { longitude: 298.8, sign: "Capricorn", sign_index: 10, degree_in_sign: "28°48'00\"", house: 9, element: "Earth", modality: "Cardinal", retrograde: true },
        },
        cusps: Array.from({ length: 12 }, (_, i) => ({
          house: i + 1,
          sign: i === 0 ? "Taurus" : "Aries",
          degree: "9°20'50\"",
          longitude: (39.3472 + i * 30) % 360,
          lord: "Venus",
          planets: i === 2 ? ["Sun"] : [],
        })),
        aspects: [
          { planet1: "Sun", planet2: "Moon", aspect: "Trine", angle: 120, orb: 4.3, orb_dms: "4°18'00\"", nature: "harmonious" },
        ],
      },
    };
    await renderWithProviders(
      <ChartTab
        chart={chart as unknown as Chart}
        chartDetails={apiDetails as unknown as import("@/types/api").ChartDetailsResponse}
        initialView="western"
      />,
    );
    expect(screen.getByTestId("western-section")).toBeTruthy();
    expect(screen.getByTestId("western-wheel")).toBeTruthy();
    expect(screen.getByText("Taurus 9°20'50\"")).toBeTruthy();
    expect(screen.getByText("Capricorn 25°42'20\"")).toBeTruthy();
    expect(screen.getByText("East 5 / West 5 · North (Below) 4 / South (Above) 6")).toBeTruthy();
    expect(screen.getAllByText("5 (50%)")).toHaveLength(2);
    expect(screen.getByText("Planetary positions")).toBeTruthy();
    expect(screen.getByText("Bhava Chalit Cusps (Sripati)")).toBeTruthy();
    expect(screen.getByText("Planets in it")).toBeTruthy();
    expect(screen.getAllByText("Aspect").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Graha 1")).toBeTruthy();
    expect(screen.getByText("Graha 2")).toBeTruthy();
    expect(screen.getAllByText("Status").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText("Placidus House Cusps")).toBeNull();
    expect(screen.queryByText("Major Aspects")).toBeNull();
    expect(screen.queryByText("Occupants")).toBeNull();
    expect(screen.queryByText("Nature")).toBeNull();
    expect(screen.getByText("Uranus")).toBeTruthy();
    expect(screen.getByText("4°18'00\"")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("western-chart-style-north"));
    expect(screen.getByTestId("western-kundli")).toBeTruthy();
  });

  it("chart tab: Sarvatobhadra Chakra renders web API grid/stats/vedhas and zoom controls", async () => {
    const apiSbc = {
      as_of: "2026-12-18T12:00:00",
      native: {
        nakshatra: { name: "Mula", pada: 1, cell: [8, 5] },
        rashi: { sign: "Sagittarius", cell: [6, 4] },
        akshara: { syllable_en: "Ye", syllable_hi: "ये", letter_en: "Ya", letter_hi: "य", cell: [7, 6] },
        tithi: { number: 14, name: "Chaturdashi", group_en: "Rikta", group_hi: "रिक्ता", paksha: "Shukla", cell: [4, 3] },
        vara: { lord: "Moon", name_en: "Monday", name_hi: "सोमवार", group_en: "Bhadra", group_hi: "भद्रा", cell: [4, 5] },
      },
      grid: [
        { row: 0, col: 0, kind: "swara", en: "A", hi: "अ" },
        { row: 8, col: 5, kind: "nakshatra", en: "Mula", hi: "मूल" },
        { row: 6, col: 4, kind: "rashi", en: "Sagittarius", hi: "धनु" },
        { row: 4, col: 3, kind: "tithi_vara", en: "Rikta", hi: "रिक्ता", sub_en: "4/9/14·Fri", sub_hi: "4/9/14·शुक्र" },
      ],
      transit: {
        summary: { benefic_vedhas: 6, malefic_vedhas: 9, overall: "challenging" },
        planets: [
          {
            planet: "Sun",
            sign: "Sagittarius",
            degree_in_sign: "2°14'02\"",
            nakshatra: "Mula",
            cell: [8, 5],
            benefic: false,
            retrograde: false,
            occupies: ["nakshatra"],
            hits_pillars: ["nakshatra", "akshara", "vara"],
            vedha: {
              left: { cells: [[7, 6]], end_en: "Chitra", end_hi: "चित्रा", hits: ["akshara"] },
              front: { cells: [[4, 5]], end_en: "Punarvasu", end_hi: "पुनर्वसु", hits: ["vara"] },
              right: { cells: [[7, 4]], end_en: "Revati", end_hi: "रेवती", hits: [] },
            },
          },
          {
            planet: "Jupiter",
            sign: "Leo",
            degree_in_sign: "2°44'28\"",
            nakshatra: "Magha",
            cell: [1, 8],
            benefic: true,
            retrograde: true,
            occupies: [],
            hits_pillars: ["vara"],
            vedha: {
              left: { cells: [[4, 5]], end_en: "Shravana", end_hi: "श्रवण", hits: ["vara"] },
              front: { cells: [[1, 0]], end_en: "Bharani", end_hi: "भरणी", hits: [] },
              right: { cells: [[0, 7]], end_en: "Ashlesha", end_hi: "आश्लेषा", hits: [] },
            },
          },
        ],
        pillars: {
          nakshatra: { status: "afflicted", vedhas: [{ planet: "Sun", direction: "occupies", benefic: false }] },
          rashi: { status: "clear", vedhas: [] },
          akshara: { status: "afflicted", vedhas: [{ planet: "Sun", direction: "left", benefic: false }] },
          tithi: { status: "clear", vedhas: [] },
          vara: { status: "mixed", vedhas: [{ planet: "Sun", direction: "front", benefic: false }, { planet: "Jupiter", direction: "left", benefic: true }] },
        },
      },
      natal: { summary: { benefic_vedhas: 0, malefic_vedhas: 0, overall: "clear" }, planets: [], pillars: {} },
    };

    await renderWithProviders(
      <ChartTab
        chart={chart as unknown as Chart}
        sarvatobhadraReport={apiSbc as unknown as SarvatobhadraReport}
        initialView="sarvatobhadra"
      />,
    );

    expect(screen.getByTestId("sarvatobhadra-section")).toBeTruthy();
    expect(screen.getByTestId("sbc-grid-svg")).toBeTruthy();
    expect(screen.getByText("Mula (1)")).toBeTruthy();
    expect(screen.getByText("Ye (Ya)")).toBeTruthy();
    expect(screen.getByText("6 benefic · 9 malefic")).toBeTruthy();
    expect(screen.getByText("Trace Vedha Rays:")).toBeTruthy();
    expect(screen.getByText("5 Native Targets — Sarvatobhadra Vedha Status")).toBeTruthy();
    expect(screen.getByText("Planetary Positions & Tri-Directional Vedhas")).toBeTruthy();
    expect(screen.getByText("100%")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("sbc-zoom-in"));
    expect(screen.getByText("125%")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("sbc-zoom-in"));
    expect(screen.getByText("150%")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("sbc-zoom-reset"));
    expect(screen.getByText("100%")).toBeTruthy();
  });
});
