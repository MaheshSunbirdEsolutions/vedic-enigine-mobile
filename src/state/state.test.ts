import { ApiError } from "@/api/errors";
import { env } from "@/config/env";
import { getEngineUrl, usePreferences } from "./preferences";
import { shouldRetry } from "./queryClient";

describe("preferences", () => {
  it("falls back to the env engine URL and honours an override", () => {
    expect(getEngineUrl()).toBe(env.engineUrl);
    usePreferences.getState().setEngineUrlOverride("http://10.0.2.2:8000");
    expect(getEngineUrl()).toBe("http://10.0.2.2:8000");
    usePreferences.getState().setEngineUrlOverride(null);
    expect(getEngineUrl()).toBe(env.engineUrl);
  });
  it("switches language and chart style", () => {
    usePreferences.getState().setLang("hi");
    usePreferences.getState().setChartStyle("south");
    expect(usePreferences.getState()).toMatchObject({ lang: "hi", chartStyle: "south" });
    usePreferences.getState().setChartStyle("east");
    expect(usePreferences.getState()).toMatchObject({ lang: "hi", chartStyle: "east" });
  });
  it("toggles and updates daily horoscope reminder preferences", () => {
    expect(usePreferences.getState()).toMatchObject({
      dailyHoroscopeEnabled: false,
      dailyHoroscopeHour: 8,
      dailyHoroscopeMinute: 0,
      notificationPermissionAsked: false,
    });
    usePreferences.getState().setDailyHoroscopeEnabled(true);
    usePreferences.getState().setDailyHoroscopeTime(6, 45);
    usePreferences.getState().setNotificationPermissionAsked(true);
    expect(usePreferences.getState()).toMatchObject({
      dailyHoroscopeEnabled: true,
      dailyHoroscopeHour: 6,
      dailyHoroscopeMinute: 45,
      notificationPermissionAsked: true,
    });
  });

  it("remembers the selected horoscope kundli per user", () => {
    usePreferences.getState().setHoroscopeKundli("user_1", "k2");
    expect(usePreferences.getState().horoscopeKundliByUser.user_1).toBe("k2");
    usePreferences.getState().clearHoroscopeKundli("user_1");
    expect(usePreferences.getState().horoscopeKundliByUser.user_1).toBeUndefined();
  });
});

describe("retry policy", () => {
  it("never retries client or timeout errors, retries transient network errors twice", () => {
    expect(shouldRetry(0, new ApiError({ kind: "http", status: 404, path: "/" }))).toBe(false);
    expect(shouldRetry(0, new ApiError({ kind: "network", path: "/" }))).toBe(true);
    expect(shouldRetry(0, new ApiError({ kind: "timeout", path: "/" }))).toBe(false);
    expect(shouldRetry(2, new ApiError({ kind: "timeout", path: "/" }))).toBe(false);
  });
});
