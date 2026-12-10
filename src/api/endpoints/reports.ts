import type { HttpClient } from "../client";
import type {
  DailyReport, LkWorksheetRequest, LkWorksheetResponse, ReportRequest, SarvatobhadraReport, SimpleReport,
} from "@/types/api";

type Opt = { signal?: AbortSignal };

/** Report ids as the engine names them: POST /report/{id}. */
export type ReportId =
  | "simple" | "daily" | "lifelong" | "yearly" | "issues" | "full" | "life-areas"
  | "varshphal" | "lal-kitab" | "nakshatra" | "tirtha" | "bhrigu" | "kp"
  | "sarvatobhadra" | "baby-names" | "isht-devata" | "health-index" | "ascendant"
  | "moon-sign" | "love" | "career" | "nature" | "key-points" | "planets-consideration"
  | "brihat-kundli" | "numerology";

export const reportEndpoints = (c: HttpClient) => ({
  simple: (r: ReportRequest, o: Opt = {}) => c.request<SimpleReport>("/report/simple", { body: r, signal: o.signal }),
  daily: (r: ReportRequest, o: Opt = {}) => c.request<DailyReport>("/report/daily", { body: r, signal: o.signal }),
  /** The detailed reports (payloads are rendered by components/reports). */
  raw: <T = unknown>(id: ReportId, r: ReportRequest, o: Opt = {}) =>
    c.request<T>(`/report/${id}`, { body: r, signal: o.signal }),
  /** My KP Today snapshot for a chosen date/time. */
  kpToday: <T = unknown>(r: ReportRequest, o: Opt = {}) =>
    c.request<T>("/report/kp/today", { body: r, signal: o.signal }),
  /** Sarvatobhadra Chakra report (natal + transit for a date). */
  sarvatobhadra: (r: ReportRequest, o: Opt = {}) =>
    c.request<SarvatobhadraReport>("/report/sarvatobhadra", { body: r, signal: o.signal }),
  /** Interactive Lal Kitab worksheet (planets in houses -> phal/remedies). */
  lalKitabWorksheet: (r: LkWorksheetRequest, o: Opt = {}) =>
    c.request<LkWorksheetResponse>("/report/lal-kitab/worksheet", { body: r, signal: o.signal }),
  /** How many scanned book pages the engine has (Lal Kitab, Bhrigu Samhita). */
  bookStatus: (o: Opt = {}) => c.request<{ lalkitab: number; bhrigu: number }>("/books/status", { signal: o.signal }),
});
