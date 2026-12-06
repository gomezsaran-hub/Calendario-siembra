import { z } from "zod";
import type { MoonPhaseName } from "./moon";

export const coordinatesSchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lon: z.coerce.number().finite().min(-180).max(180),
});

const OpenMeteoResponseSchema = z.object({
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    relative_humidity_2m: z.number(),
    wind_speed_10m: z.number(),
    precipitation: z.number(),
    weather_code: z.number(),
    is_day: z.number(),
    uv_index: z.number().nullable(),
    soil_temperature_0cm: z.number().nullable().optional(),
    soil_moisture_0_to_1cm: z.number().nullable().optional(),
  }),
  daily: z.object({
    time: z.array(z.string()),
    temperature_2m_max: z.array(z.number()),
    temperature_2m_min: z.array(z.number()),
    precipitation_sum: z.array(z.number()),
    precipitation_probability_max: z.array(z.number().nullable()),
    wind_speed_10m_max: z.array(z.number()),
    uv_index_max: z.array(z.number()),
    weather_code: z.array(z.number()),
  }),
  timezone: z.string(),
});

const dailyWeatherSchema = z.object({
  date: z.string(),
  maxTemperature: z.number(),
  minTemperature: z.number(),
  precipitation: z.number(),
  precipitationProbability: z.number().nullable(),
  maxWindSpeed: z.number(),
  maxUvIndex: z.number(),
  code: z.number(),
});

export const weatherDataSchema = z.object({
  timezone: z.string(),
  current: z.object({
    time: z.string(),
    temperature: z.number(),
    apparentTemperature: z.number(),
    humidity: z.number(),
    windSpeed: z.number(),
    precipitation: z.number(),
    precipitationProbability: z.number().nullable(),
    uvIndex: z.number().nullable(),
    code: z.number(),
    isDay: z.boolean(),
    soilTemperature: z.number().nullable(),
    soilMoisture: z.number().nullable(),
  }),
  forecast: z.array(dailyWeatherSchema).length(7),
});

export type DailyWeather = z.infer<typeof dailyWeatherSchema>;
export type WeatherData = z.infer<typeof weatherDataSchema>;

export type WeatherAlertType =
  | "frost"
  | "heavyRain"
  | "strongWind"
  | "extremeHeat"
  | "goodSowingDay";

export async function getWeather(
  latitude: number,
  longitude: number,
  fresh = false,
): Promise<WeatherData> {
  const coordinates = coordinatesSchema.parse({ lat: latitude, lon: longitude });
  const params = new URLSearchParams({
    latitude: coordinates.lat.toFixed(2),
    longitude: coordinates.lon.toFixed(2),
    current: [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "wind_speed_10m",
      "precipitation",
      "weather_code",
      "is_day",
      "uv_index",
      "soil_temperature_0cm",
      "soil_moisture_0_to_1cm",
    ].join(","),
    daily: [
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_sum",
      "precipitation_probability_max",
      "wind_speed_10m_max",
      "uv_index_max",
      "weather_code",
    ].join(","),
    forecast_days: "7",
    timezone: "auto",
  });
  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
    fresh
      ? { cache: "no-store", signal: AbortSignal.timeout(10_000) }
      : { next: { revalidate: 600 }, signal: AbortSignal.timeout(10_000) },
  );
  if (!response.ok) {
    throw new Error(`Open-Meteo returned HTTP ${response.status}.`);
  }

  const parsed = OpenMeteoResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Open-Meteo returned an unexpected forecast shape.");
  }

  const { current, daily, timezone } = parsed.data;
  const forecast = daily.time.map((date, index): DailyWeather => ({
    date,
    maxTemperature: daily.temperature_2m_max[index],
    minTemperature: daily.temperature_2m_min[index],
    precipitation: daily.precipitation_sum[index],
    precipitationProbability: daily.precipitation_probability_max[index],
    maxWindSpeed: daily.wind_speed_10m_max[index],
    maxUvIndex: daily.uv_index_max[index],
    code: daily.weather_code[index],
  }));
  if (forecast.length !== 7 || forecast.some((day) => !Number.isFinite(day.minTemperature))) {
    throw new Error("Open-Meteo did not return a complete seven-day forecast.");
  }

  return {
    timezone,
    current: {
      time: current.time,
      temperature: current.temperature_2m,
      apparentTemperature: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      windSpeed: current.wind_speed_10m,
      precipitation: current.precipitation,
      precipitationProbability: forecast[0].precipitationProbability,
      uvIndex: current.uv_index,
      code: current.weather_code,
      isDay: current.is_day === 1,
      soilTemperature: current.soil_temperature_0cm ?? null,
      soilMoisture: current.soil_moisture_0_to_1cm ?? null,
    },
    forecast,
  };
}

export function getWeatherAlerts(
  weather: WeatherData,
  moonPhase: MoonPhaseName,
): WeatherAlertType[] {
  const nextTwoDays = weather.forecast.slice(0, 2);
  const minimumTemperature = Math.min(...nextTwoDays.map((day) => day.minTemperature));
  const maximumTemperature = Math.max(
    weather.current.temperature,
    ...nextTwoDays.map((day) => day.maxTemperature),
  );
  const maximumWind = Math.max(
    weather.current.windSpeed,
    ...nextTwoDays.map((day) => day.maxWindSpeed),
  );
  const alerts: WeatherAlertType[] = [];

  // These thresholds are practical garden cautions, not crop-specific guarantees.
  if (minimumTemperature <= 3) alerts.push("frost");
  if (nextTwoDays.some((day) => day.precipitation >= 20)) alerts.push("heavyRain");
  if (maximumWind >= 40) alerts.push("strongWind");
  if (maximumTemperature >= 35) alerts.push("extremeHeat");

  const rainfall = nextTwoDays.reduce((sum, day) => sum + day.precipitation, 0);
  const hazardousWeather = alerts.length > 0;
  const suitableSoilMoisture =
    weather.current.soilMoisture !== null &&
    weather.current.soilMoisture >= 0.15 &&
    weather.current.soilMoisture <= 0.4;
  const traditionalMoonWindow = !["newMoon", "fullMoon"].includes(moonPhase);

  if (
    !hazardousWeather &&
    rainfall < 5 &&
    maximumWind < 25 &&
    suitableSoilMoisture &&
    traditionalMoonWindow
  ) {
    alerts.push("goodSowingDay");
  }

  return alerts;
}
