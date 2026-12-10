import type { HttpClient } from "../client";
import type {
  Birth, Chart, ChartDetailsResponse, DailyHoroscopeRequest, DailyHoroscopeResponse, Dasha,
  DashaSystemsRequest, DashaSystemsResponse, Interpretation, Lang, MatchResult, Panchang,
  PanchangRequest, SadeSati,
} from "@/types/api";

type Opt = { signal?: AbortSignal };

/** Calculations: chart, dasha, chart details, dasha systems, sade sati, interpretation, panchang, daily horoscope, matching. */
export const astroEndpoints = (c: HttpClient) => ({
  chart: (b: Birth, o: Opt = {}) => c.request<Chart>("/chart", { body: b, signal: o.signal }),
  dasha: (b: Birth, at: string, o: Opt & { levels?: number } = {}) =>
    c.request<Dasha>("/dasha", { body: { ...b, levels: o.levels ?? 4, at }, signal: o.signal }),
  chartDetails: (req: DashaSystemsRequest, o: Opt = {}) =>
    c.request<ChartDetailsResponse>("/chart/details", { body: req, signal: o.signal }),
  dashaSystems: (req: DashaSystemsRequest, o: Opt = {}) =>
    c.request<DashaSystemsResponse>("/dasha/systems", { body: req, signal: o.signal }),
  sadeSati: (b: Birth, o: Opt = {}) => c.request<SadeSati>("/sade-sati", { body: b, signal: o.signal }),
  interpret: (b: Birth, lang: Lang, o: Opt = {}) =>
    c.request<Interpretation>("/interpret", { body: { ...b, lang }, signal: o.signal }),
  panchang: (p: PanchangRequest, o: Opt = {}) => c.request<Panchang>("/panchang", { body: p, signal: o.signal }),
  dailyHoroscope: (req: DailyHoroscopeRequest, o: Opt = {}) =>
    c.request<DailyHoroscopeResponse>("/horoscope/daily", { body: req, signal: o.signal }),
  match: (groom: Birth, bride: Birth, o: Opt = {}) =>
    c.request<MatchResult>("/match", { body: { groom, bride }, signal: o.signal }),
});
