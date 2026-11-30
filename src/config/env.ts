/**
 * Environment configuration. This is the only module that reads `process.env`.
 *
 * Expo inlines `EXPO_PUBLIC_*` variables at build time, so each one must be read with a
 * literal `process.env.EXPO_PUBLIC_X` expression (dynamic lookups are not inlined).
 */

export type AppEnv = "development" | "staging" | "production";

export type EnvConfig = {
  engineUrl: string;
  webUrl: string;
  privacyPolicyUrl: string;
  termsOfServiceUrl: string;
  apiTimeoutMs: number;
  appEnv: AppEnv;
  clerkPublishableKey: string | null;
};

const DEFAULT_ENGINE_URL = "https://vedic-engine-eight.vercel.app/engine";
const DEFAULT_WEB_URL = "https://vedic-engine-eight.vercel.app";
export const PRIVACY_POLICY_PATH = "/privacy-policy";
export const TERMS_OF_SERVICE_PATH = "/terms-of-service";
const DEFAULT_TIMEOUT_MS = 60_000;

/** Removes trailing slashes and validates that the value is an http(s) URL. */
export function normalizeBaseUrl(value: string | undefined | null): string | null {
  const v = (value ?? "").trim().replace(/\/+$/, "");
  if (!v) return null;
  return /^https?:\/\/[^\s/]+/i.test(v) ? v : null;
}

/** Normalizes the Next.js web root URL (stripping an accidental `/engine` API mount suffix). */
export function normalizeWebUrl(value: string | undefined | null): string | null {
  const base = normalizeBaseUrl(value);
  if (!base) return null;
  return base.replace(/\/engine$/i, "") || null;
}

export function parseTimeout(value: string | undefined): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 1000 ? Math.round(n) : DEFAULT_TIMEOUT_MS;
}

export function parseAppEnv(value: string | undefined): AppEnv {
  return value === "staging" || value === "production" ? value : "development";
}

/** Builds the config from a raw variable map (exported for tests). */
function normalizePublishableKey(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith("pk_test_") && !trimmed.startsWith("pk_live_")) return null;
  return trimmed;
}

export function buildEnv(raw: Record<string, string | undefined>): EnvConfig {
  const engineUrl = normalizeBaseUrl(raw.EXPO_PUBLIC_ENGINE_URL) ?? DEFAULT_ENGINE_URL;
  const webUrl = normalizeWebUrl(raw.EXPO_PUBLIC_WEB_URL) ?? DEFAULT_WEB_URL;
  return {
    engineUrl,
    webUrl,
    privacyPolicyUrl: `${webUrl}${PRIVACY_POLICY_PATH}`,
    termsOfServiceUrl: `${webUrl}${TERMS_OF_SERVICE_PATH}`,
    apiTimeoutMs: parseTimeout(raw.EXPO_PUBLIC_API_TIMEOUT_MS),
    appEnv: parseAppEnv(raw.EXPO_PUBLIC_APP_ENV),
    clerkPublishableKey: normalizePublishableKey(raw.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY),
  };
}

export const env: EnvConfig = buildEnv({
  EXPO_PUBLIC_ENGINE_URL: process.env.EXPO_PUBLIC_ENGINE_URL,
  EXPO_PUBLIC_WEB_URL: process.env.EXPO_PUBLIC_WEB_URL,
  EXPO_PUBLIC_API_TIMEOUT_MS: process.env.EXPO_PUBLIC_API_TIMEOUT_MS,
  EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
  EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
});
