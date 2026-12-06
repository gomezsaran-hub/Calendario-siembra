"use client";

import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
  Wind,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { getCurrentMoonPhase } from "@/lib/moon";
import {
  getWeatherAlerts,
  weatherDataSchema,
  type WeatherAlertType,
} from "@/lib/weather";
import { useLocation } from "./location-provider";

const weatherConditionKeys: Record<number, string> = {
  0: "clear",
  1: "mainlyClear",
  2: "partlyCloudy",
  3: "overcast",
  45: "fog",
  48: "fog",
  51: "drizzle",
  53: "drizzle",
  55: "drizzle",
  56: "freezingRain",
  57: "freezingRain",
  61: "rain",
  63: "rain",
  65: "rain",
  66: "freezingRain",
  67: "freezingRain",
  71: "snow",
  73: "snow",
  75: "snow",
  77: "snow",
  80: "showers",
  81: "showers",
  82: "showers",
  85: "snow",
  86: "snow",
  95: "thunderstorm",
  96: "thunderstorm",
  99: "thunderstorm",
};

function WeatherIcon({ code, isDay }: { code: number; isDay: boolean }) {
  const Icon =
    code === 0
      ? isDay
        ? Sun
        : Moon
      : code <= 2
        ? isDay
          ? CloudSun
          : Cloud
        : code === 3
          ? Cloud
          : code === 45 || code === 48
            ? CloudFog
            : code >= 95
              ? CloudLightning
              : code >= 71
                ? CloudSnow
                : code >= 61
                  ? CloudRain
                  : CloudDrizzle;

  return <Icon className="size-12 text-primary" aria-hidden="true" />;
}

function LoadingWeather() {
  return (
    <div className="grid min-h-64 animate-pulse content-start gap-5" aria-hidden="true">
      <div className="h-5 w-36 rounded bg-muted" />
      <div className="h-12 w-28 rounded bg-muted" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="h-16 rounded-xl bg-muted" key={index} />
        ))}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-accent/60 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  );
}

export function WeatherCard({ detailed = false }: { detailed?: boolean }) {
  const t = useTranslations("weather");
  const locale = useLocale();
  const { location, weather, setWeather } = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [refreshNumber, setRefreshNumber] = useState(0);

  useEffect(() => {
    if (!location) {
      setWeather(null);
      setError(false);
      setLoading(false);
      return;
    }

    let active = true;
    const load = async (fresh: boolean) => {
      setLoading(true);
      setError(false);
      const params = new URLSearchParams({
        lat: String(location.latitude),
        lon: String(location.longitude),
      });
      if (fresh) params.set("refresh", "1");

      try {
        const response = await fetch(`/api/weather?${params}`);
        const parsed = weatherDataSchema.safeParse(await response.json());
        if (!response.ok || !parsed.success) throw new Error(t("unavailable"));
        if (active) setWeather(parsed.data);
      } catch (reason) {
        if (active) {
          setError(true);
          console.error("Could not load the weather forecast:", reason);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load(refreshNumber > 0);
    const interval = window.setInterval(() => void load(true), 10 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [location, refreshNumber, setWeather, t]);

  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const oneDecimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const conditionKey = weather ? weatherConditionKeys[weather.current.code] ?? "unknown" : "unknown";
  const alerts = weather
    ? getWeatherAlerts(weather, getCurrentMoonPhase(new Date()).name)
    : [];
  const alertText: Record<WeatherAlertType, string> = {
    frost: t("alertFrost"),
    heavyRain: t("alertHeavyRain"),
    strongWind: t("alertStrongWind"),
    extremeHeat: t("alertExtremeHeat"),
    goodSowingDay: t("alertGoodSowingDay"),
  };

  return (
    <section className="min-h-72 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-bold">{t("title")}</h2>
          {location?.city && (
            <p className="mt-1 text-sm text-muted-foreground">
              {[location.city, location.region, location.country].filter(Boolean).join(", ")}
            </p>
          )}
        </div>
        {location && (
          <button
            type="button"
            disabled={loading}
            onClick={() => setRefreshNumber((value) => value + 1)}
            className="min-h-10 rounded-full border border-border px-4 text-sm font-semibold hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
          >
            {loading ? t("updating") : t("refresh")}
          </button>
        )}
      </div>

      {!location ? (
        <div className="mt-6 grid min-h-44 place-content-center text-center">
          <CloudSun className="mx-auto size-10 text-primary" aria-hidden="true" />
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">{t("chooseLocation")}</p>
        </div>
      ) : loading && !weather ? (
        <div className="mt-6"><LoadingWeather /></div>
      ) : error && !weather ? (
        <div className="mt-6 grid min-h-44 place-content-center text-center">
          <p className="text-sm text-destructive" role="status">{t("unavailable")}</p>
          <button
            type="button"
            onClick={() => setRefreshNumber((value) => value + 1)}
            className="mt-3 rounded-full px-4 py-2 text-sm font-semibold underline underline-offset-4"
          >
            {t("retry")}
          </button>
        </div>
      ) : weather ? (
        <div className="mt-6">
          <div className="flex items-center gap-4">
            <WeatherIcon code={weather.current.code} isDay={weather.current.isDay} />
            <div>
              <p className="font-serif text-4xl font-bold">
                {number.format(Math.round(weather.current.temperature))}°C
              </p>
              <p className="text-sm text-muted-foreground">{t(`condition.${conditionKey}`)}</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric label={t("feelsLike")} value={`${number.format(Math.round(weather.current.apparentTemperature))}°C`} />
            <Metric label={t("humidity")} value={`${number.format(weather.current.humidity)}%`} />
            <Metric label={t("wind")} value={`${oneDecimal.format(weather.current.windSpeed)} km/h`} />
            <Metric
              label={t("precipitation")}
              value={`${oneDecimal.format(weather.current.precipitation)} mm · ${weather.current.precipitationProbability === null ? "—" : `${number.format(weather.current.precipitationProbability)}%`}`}
            />
            {detailed && (
              <>
                <Metric label={t("uvIndex")} value={weather.current.uvIndex === null ? "—" : oneDecimal.format(weather.current.uvIndex)} />
                <Metric label={t("soilTemperature")} value={weather.current.soilTemperature === null ? "—" : `${oneDecimal.format(weather.current.soilTemperature)}°C`} />
                <Metric label={t("soilMoisture")} value={weather.current.soilMoisture === null ? "—" : `${Math.round(weather.current.soilMoisture * 100)}%`} />
              </>
            )}
          </div>

          {alerts.length > 0 && (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2" aria-label={t("alertsTitle")}>
              {alerts.map((alert) => (
                <li
                  key={alert}
                  className={`rounded-xl px-4 py-3 text-sm font-semibold ${
                    alert === "goodSowingDay"
                      ? "bg-primary/10 text-primary"
                      : "bg-amber-500/10 text-amber-800 dark:text-amber-200"
                  }`}
                >
                  {alertText[alert]}
                </li>
              ))}
            </ul>
          )}

          {detailed && (
            <div className="mt-7">
              <h3 className="font-serif text-lg font-bold">{t("sevenDayForecast")}</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {weather.forecast.map((day) => (
                  <li key={day.date} className="rounded-xl border border-border p-3 text-sm">
                    <p className="font-semibold">
                      {new Intl.DateTimeFormat(locale, {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        timeZone: "UTC",
                      }).format(new Date(`${day.date}T12:00:00Z`))}
                    </p>
                    <p className="mt-1">
                      {number.format(Math.round(day.maxTemperature))}° /{" "}
                      {number.format(Math.round(day.minTemperature))}°C
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-muted-foreground">
                      <Wind className="size-3.5" aria-hidden="true" />
                      {oneDecimal.format(day.maxWindSpeed)} km/h
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {t("rain")}: {oneDecimal.format(day.precipitation)} mm ·{" "}
                      {day.precipitationProbability === null
                        ? "—"
                        : `${number.format(day.precipitationProbability)}%`}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-4 text-xs text-muted-foreground">{t("source")}</p>
        </div>
      ) : (
        <div className="mt-6"><LoadingWeather /></div>
      )}

      {error && weather && (
        <p className="mt-3 text-sm text-muted-foreground" role="status">{t("staleData")}</p>
      )}
    </section>
  );
}
