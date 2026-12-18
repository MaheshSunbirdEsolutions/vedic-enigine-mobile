import type { HttpClient } from "../client";
import type { Kundli } from "@/types/api";

type Opt = { signal?: AbortSignal; timeoutMs?: number };
const READ_TIMEOUT_MS = 15_000;

/** Saved kundlis (SQLite store on the engine). */
export const kundliEndpoints = (c: HttpClient) => ({
  list: (q = "", o: Opt = {}) =>
    c.request<Kundli[]>("/kundlis", { query: { q }, signal: o.signal, timeoutMs: o.timeoutMs ?? READ_TIMEOUT_MS }),
  get: (id: string, o: Opt = {}) =>
    c.request<Kundli>(`/kundlis/${encodeURIComponent(id)}`, { signal: o.signal, timeoutMs: o.timeoutMs ?? READ_TIMEOUT_MS }),
  create: (k: Kundli) => c.request<Kundli>("/kundlis", { method: "POST", body: k }),
  update: (id: string, k: Kundli) => c.request<Kundli>(`/kundlis/${encodeURIComponent(id)}`, { method: "PUT", body: k }),
  remove: (id: string) => c.request<{ deleted: string }>(`/kundlis/${encodeURIComponent(id)}`, { method: "DELETE" }),
  exportAll: (o: Opt = {}) =>
    c.request<Kundli[]>("/kundlis/export", { signal: o.signal, timeoutMs: o.timeoutMs ?? READ_TIMEOUT_MS }),
  importAll: (kundlis: Kundli[]) =>
    c.request<{ imported: number }>("/kundlis/import", { method: "POST", body: kundlis }),
});
