/** Calculation queries. Each takes birth data and returns a React Query result. */
import { useMutation, useQuery } from "@tanstack/react-query";
import { engineApi, queryKeys, type ReportId } from "@/api";
import { birthOf, nowIn, todayIn } from "@/domain/birth";
import type {
  Birth, Chart, DailyHoroscopeRequest, Dasha, Lang, PanchangRequest, SadeSati,
} from "@/types/api";

/**
 * While a query for the same kundli in the other language loads, keep showing the previous
 * language's result (no skeleton flash on a language switch). `langIndex` is where the language
 * sits in the query key; every other part must match.
 */
export function keepAcrossLanguage<T>(prev: T | undefined, prevQuery: { queryKey: readonly unknown[] } | undefined, key: readonly unknown[], langIndex: number): T | undefined {
  if (prev === undefined || !prevQuery) return undefined;
  const a = prevQuery.queryKey;
  return a.length === key.length && a.every((v, i) => i === langIndex || v === key[i]) ? prev : undefined;
}

export type ChartBundle = { chart: Chart; dasha: Dasha; sade: SadeSati };

/** Chart, dasha (3 levels, "now" in the birth zone) and Sade Sati, fetched together. */
export function useChartBundle(k: Birth) {
  const b = birthOf(k);
  return useQuery({
    queryKey: queryKeys.chartBundle(b),
    queryFn: async ({ signal }): Promise<ChartBundle> => {
      const [chart, dasha, sade] = await Promise.all([
        engineApi.astro.chart(b, { signal }),
        engineApi.astro.dasha(b, nowIn(b.tz), { signal }),
        engineApi.astro.sadeSati(b, { signal }),
      ]);
      return { chart, dasha, sade };
    },
  });
}

/** Natal chart alone (lighter than useChartBundle when only Rashi/Lagna/Sun are needed). */
export function useChart(k: Birth | null, enabled = true) {
  const b = k ? birthOf(k) : null;
  return useQuery({
    queryKey: b ? queryKeys.chart(b) : (["chart", "idle"] as const),
    queryFn: ({ signal }) => engineApi.astro.chart(b!, { signal }),
    enabled: !!b && enabled,
  });
}

export function useInterpretation(k: Birth, lang: Lang, enabled = true) {
  const b = birthOf(k);
  const queryKey = queryKeys.interpretation(b, lang);
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => engineApi.astro.interpret(b, lang, { signal }),
    placeholderData: (prev, prevQuery) => keepAcrossLanguage(prev, prevQuery, queryKey, 1),
    enabled,
  });
}

/** The plain-language summary report, as of today in the birth zone. */
export function useSimpleReport(k: Birth, lang: Lang, enabled = true) {
  const b = birthOf(k);
  const day = todayIn(b.tz);
  const queryKey = queryKeys.simpleReport(b, lang, day);
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => engineApi.reports.simple({ ...b, lang, at: nowIn(b.tz) }, { signal }),
    placeholderData: (prev, prevQuery) => keepAcrossLanguage(prev, prevQuery, queryKey, 2),
    enabled,
  });
}

/** Panchang runs only once a place is chosen (`req` is null until then). */
export function usePanchang(req: PanchangRequest | null) {
  return useQuery({
    queryKey: req ? queryKeys.panchang(req.day, req.lat, req.lon, req.tz) : ["panchang", "idle"],
    queryFn: ({ signal }) => engineApi.astro.panchang(req!, { signal }),
    enabled: !!req,
  });
}

/** 12-Rashi daily horoscope for a date and place. Keeps previous language text while switching. */
export function useDailyHoroscope(req: DailyHoroscopeRequest | null) {
  const queryKey = req
    ? queryKeys.dailyHoroscope(req.day ?? "", req.lat ?? 28.6139, req.lon ?? 77.209, req.tz ?? "Asia/Kolkata", req.lang)
    : (["horoscope", "daily", "idle"] as const);
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => engineApi.astro.dailyHoroscope(req!, { signal }),
    placeholderData: (prev, prevQuery) => (req ? keepAcrossLanguage(prev, prevQuery, queryKey, 2) : undefined),
    enabled: !!req,
  });
}

/** Personalized daily horoscope report for a kundli on `day`. */
export function useDailyReport(k: Birth | null, lang: Lang, day: string, enabled = true) {
  const b = k ? birthOf(k) : null;
  const queryKey = b ? queryKeys.dailyReport(b, lang, day) : (["report", "daily", "idle"] as const);
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => engineApi.reports.daily({ ...b!, lang, day, at: nowIn(b!.tz) }, { signal }),
    placeholderData: (prev, prevQuery) => (b ? keepAcrossLanguage(prev, prevQuery, queryKey, 2) : undefined),
    staleTime: 30 * 60_000,
    enabled: !!b && enabled,
  });
}

/** SMTP configuration status for daily horoscope email sharing. */
export function useEmailStatus(enabled = true) {
  return useQuery({
    queryKey: queryKeys.emailStatus,
    queryFn: ({ signal }) => engineApi.email.status({ signal }),
    staleTime: 5 * 60_000,
    retry: false,
    enabled,
  });
}

/** Matching is an explicit user action, so it is a mutation. */
export function useMatch() {
  return useMutation({
    mutationFn: ({ groom, bride }: { groom: Birth; bride: Birth }) => engineApi.astro.match(birthOf(groom), birthOf(bride)),
  });
}

/**
 * One detailed report (POST /report/<id>) for a year, as of now in the birth zone.
 * Switching language keeps the previous text on screen until the new one arrives.
 */
export function useReport<T = unknown>(id: ReportId, k: Birth, lang: Lang, year: number, enabled = true, name?: string) {
  const b = birthOf(k);
  const day = todayIn(b.tz);
  const queryKey = queryKeys.report(id, b, lang, year, day, name ?? "");
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => engineApi.reports.raw<T>(id, { ...b, name, lang, year, at: nowIn(b.tz) }, { signal }),
    placeholderData: (prev, prevQuery) => keepAcrossLanguage(prev, prevQuery, queryKey, 2),
    staleTime: 30 * 60_000,
    enabled,
  });
}

/** Extended Chart Tab sections: Western, Upagraha, Transit Today, Char/Yogini Dasha, Lal Kitab, KP Cusp. */
export function useChartDetails(k: Birth | null, lang: Lang, enabled = true) {
  const b = k ? birthOf(k) : null;
  const hasFn = typeof engineApi.astro?.chartDetails === "function";
  const queryKey = b ? queryKeys.chartDetails(b, lang) : (["chart-details", "idle"] as const);
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => engineApi.astro.chartDetails({ ...b!, lang, at: nowIn(b!.tz) }, { signal }),
    placeholderData: (prev, prevQuery) => (b ? keepAcrossLanguage(prev, prevQuery, queryKey, 1) : undefined),
    staleTime: 30 * 60_000,
    enabled: !!b && hasFn && enabled,
  });
}

/** Additional Dasha systems: Char Dasha, Yogini Dasha, Lal Kitab Dasha. */
export function useDashaSystems(k: Birth | null, lang: Lang, enabled = true) {
  const b = k ? birthOf(k) : null;
  const hasFn = typeof engineApi.astro?.dashaSystems === "function";
  const queryKey = b ? queryKeys.dashaSystems(b, lang) : (["dasha-systems", "idle"] as const);
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => engineApi.astro.dashaSystems({ ...b!, lang, at: nowIn(b!.tz) }, { signal }),
    placeholderData: (prev, prevQuery) => (b ? keepAcrossLanguage(prev, prevQuery, queryKey, 1) : undefined),
    staleTime: 30 * 60_000,
    enabled: !!b && hasFn && enabled,
  });
}

/** Sarvatobhadra Chakra report (natal + transit for `day`). */
export function useSarvatobhadra(k: Birth | null, lang: Lang, day: string, enabled = true) {
  const b = k ? birthOf(k) : null;
  const hasFn = typeof engineApi.reports?.sarvatobhadra === "function";
  const queryKey = b ? queryKeys.sarvatobhadra(b, lang, day) : (["report", "sarvatobhadra", "idle"] as const);
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => engineApi.reports.sarvatobhadra({ ...b!, lang, day, at: `${day}T12:00:00` }, { signal }),
    placeholderData: (prev, prevQuery) => (b ? keepAcrossLanguage(prev, prevQuery, queryKey, 2) : undefined),
    staleTime: 30 * 60_000,
    enabled: !!b && hasFn && enabled,
  });
}

/** Full KP System (Krishnamurti Paddhati) report. */
export function useKpReport<T = unknown>(k: Birth | null, lang: Lang, enabled = true) {
  const b = k ? birthOf(k) : null;
  const day = todayIn(b?.tz ?? "Asia/Kolkata");
  const queryKey = b ? queryKeys.report("kp", b, lang, 0, day) : (["report", "kp", "idle"] as const);
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => engineApi.reports.raw<T>("kp", { ...b!, lang, at: nowIn(b!.tz) }, { signal }),
    placeholderData: (prev, prevQuery) => (b ? keepAcrossLanguage(prev, prevQuery, queryKey, 2) : undefined),
    staleTime: 30 * 60_000,
    enabled: !!b && enabled,
  });
}

/** My KP Today snapshot for a chosen date (`day`: YYYY-MM-DD) and optional ISO datetime (`at`). */
export function useKpToday<T = unknown>(k: Birth, lang: Lang, day: string, enabled = true, at?: string) {
  const b = birthOf(k);
  const queryKey = queryKeys.kpToday(b, lang, day, at ?? "");
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => engineApi.reports.kpToday<T>({ ...b, lang, day, ...(at ? { at } : {}) }, { signal }),
    placeholderData: (prev, prevQuery) => keepAcrossLanguage(prev, prevQuery, queryKey, 2),
    staleTime: 30 * 60_000,
    enabled,
  });
}

/** Which scanned book pages exist on the engine (used for "view page" links). */
export function useBookStatus() {
  return useQuery({ queryKey: queryKeys.bookStatus, queryFn: ({ signal }) => engineApi.reports.bookStatus({ signal }), staleTime: Infinity, retry: false });
}
