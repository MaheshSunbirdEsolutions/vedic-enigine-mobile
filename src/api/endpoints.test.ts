import type { HttpClient } from "./client";
import { createEngineApi } from "./index";
import { birthKey, queryKeys } from "./queryKeys";

const birth = { datetime_local: "1990-05-14T06:30:00", tz: "Asia/Kolkata", lat: 28.6, lon: 77.2 };

function fakeClient() {
  const request = jest.fn().mockResolvedValue({});
  return { client: { request } as unknown as HttpClient, request };
}

describe("engine endpoints", () => {
  it("builds the documented requests", async () => {
    const { client, request } = fakeClient();
    const api = createEngineApi(client);
    await api.kundlis.list("ram");
    await api.kundlis.get("a/b");
    await api.kundlis.update("1", { ...birth, name: "X" });
    await api.kundlis.remove("1");
    await api.astro.dasha(birth, "2026-01-01T00:00:00");
    await api.astro.match(birth, birth);
    await api.astro.dailyHoroscope({ day: "2026-11-27", tz: "Asia/Kolkata", lat: 28.6139, lon: 77.209, lang: "en" });
    await api.reports.simple({ ...birth, lang: "hi", at: "2026-01-01T00:00:00" });
    await api.reports.daily({ ...birth, lang: "en", day: "2026-11-27", at: "2026-11-27T10:00:00" });
    await api.ask.ask({ ...birth, lang: "en", at: "x", question: "q?", use_ai: true });
    await api.email.status();
    await api.email.previewHoroscope({ kind: "rashi", sign: "Aries", tz: "Asia/Kolkata", lat: 28.6139, lon: 77.209, lang: "en", day: "2026-11-27" });
    await api.email.sendHoroscope({ to_email: "a@b.com", kind: "rashi", sign: "Aries", tz: "Asia/Kolkata", lat: 28.6139, lon: 77.209, lang: "en", day: "2026-11-27" });
    await api.auth.deleteMe();
    await api.meta.places("mandi");
    await api.reports.raw("kp", { ...birth, lang: "en" });
    await api.reports.kpToday({ ...birth, lang: "en", day: "2026-12-03" });
    await api.astro.chartDetails({ ...birth, lang: "en", at: "2026-01-01T00:00:00" });
    await api.astro.dashaSystems({ ...birth, lang: "en", at: "2026-01-01T00:00:00" });
    await api.reports.sarvatobhadra({ ...birth, lang: "en", day: "2026-12-03" });
    await api.reports.lalKitabWorksheet({ houses: { Sun: 1, Moon: 4 }, lang: "en" });

    const calls = request.mock.calls.map(([path, o]) => [path, o]);
    expect(calls[0]).toEqual(["/kundlis", expect.objectContaining({ query: { q: "ram" } })]);
    expect(calls[1][0]).toBe("/kundlis/a%2Fb");
    expect(calls[2]).toEqual(["/kundlis/1", expect.objectContaining({ method: "PUT" })]);
    expect(calls[3]).toEqual(["/kundlis/1", { method: "DELETE" }]);
    expect(calls[4][1].body).toMatchObject({ levels: 4, at: "2026-01-01T00:00:00", tz: "Asia/Kolkata" });
    expect(calls[5][1].body).toEqual({ groom: birth, bride: birth });
    expect(calls[6]).toEqual(["/horoscope/daily", expect.objectContaining({ body: expect.objectContaining({ day: "2026-11-27", lang: "en" }) })]);
    expect(calls[7]).toEqual(["/report/simple", expect.objectContaining({ body: expect.objectContaining({ lang: "hi" }) })]);
    expect(calls[8]).toEqual(["/report/daily", expect.objectContaining({ body: expect.objectContaining({ day: "2026-11-27" }) })]);
    expect(calls[9][1].timeoutMs).toBe(120000); // AI answers get a longer timeout
    expect(calls[10]).toEqual(["/email/status", expect.anything()]);
    expect(calls[11]).toEqual(["/email/horoscope", expect.objectContaining({ body: expect.objectContaining({ preview_only: true }) })]);
    expect(calls[12]).toEqual(["/email/horoscope", expect.objectContaining({ body: expect.objectContaining({ preview_only: false, to_email: "a@b.com" }) })]);
    expect(calls[13]).toEqual(["/me", { method: "DELETE" }]);
    expect(calls[14]).toEqual(["/places", expect.objectContaining({ query: { q: "mandi", limit: 10 } })]);
    expect(calls[15]).toEqual(["/report/kp", expect.objectContaining({ body: expect.objectContaining({ lang: "en" }) })]);
    expect(calls[16]).toEqual(["/report/kp/today", expect.objectContaining({ body: expect.objectContaining({ day: "2026-12-03" }) })]);
    expect(calls[17]).toEqual(["/chart/details", expect.objectContaining({ body: expect.objectContaining({ lang: "en" }) })]);
    expect(calls[18]).toEqual(["/dasha/systems", expect.objectContaining({ body: expect.objectContaining({ lang: "en" }) })]);
    expect(calls[19]).toEqual(["/report/sarvatobhadra", expect.objectContaining({ body: expect.objectContaining({ day: "2026-12-03" }) })]);
    expect(calls[20]).toEqual(["/report/lal-kitab/worksheet", expect.objectContaining({ body: expect.objectContaining({ houses: { Sun: 1, Moon: 4 } }) })]);
  });
});

describe("query keys", () => {
  it("change when any calculation input changes", () => {
    const a = queryKeys.chartBundle(birth);
    expect(queryKeys.chartBundle({ ...birth })).toEqual(a);
    expect(queryKeys.chartBundle({ ...birth, settings: { ayanamsa: "raman", node: "mean" } })).not.toEqual(a);
    expect(birthKey(birth)).toContain("lahiri");
  });
});
