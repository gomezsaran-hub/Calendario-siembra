import { describe, expect, it } from "vitest";
import { coordinatesSchema, getWeatherAlerts, type WeatherData } from "./weather";

const calmWeather: WeatherData = {
  timezone: "UTC",
  current: {
    time: "2026-06-01T12:00",
    temperature: 22,
    apparentTemperature: 22,
    humidity: 55,
    windSpeed: 10,
    precipitation: 0,
    precipitationProbability: 10,
    uvIndex: 4,
    code: 1,
    isDay: true,
    soilTemperature: 18,
    soilMoisture: 0.25,
  },
  forecast: Array.from({ length: 7 }, (_, index) => ({
    date: `2026-06-${String(index + 1).padStart(2, "0")}`,
    maxTemperature: 25,
    minTemperature: 15,
    precipitation: 0,
    precipitationProbability: 10,
    maxWindSpeed: 15,
    maxUvIndex: 5,
    code: 1,
  })),
};

describe("weather validation and alerts", () => {
  it("accepts valid coordinates and rejects out-of-range values", () => {
    expect(coordinatesSchema.safeParse({ lat: "41.4", lon: "-3.7" }).success).toBe(true);
    expect(coordinatesSchema.safeParse({ lat: "91", lon: "0" }).success).toBe(false);
    expect(coordinatesSchema.safeParse({ lat: "0", lon: "181" }).success).toBe(false);
  });

  it("returns a sowing suggestion only when weather and traditional moon criteria fit", () => {
    expect(getWeatherAlerts(calmWeather, "waxingCrescent")).toContain("goodSowingDay");
    expect(getWeatherAlerts(calmWeather, "fullMoon")).not.toContain("goodSowingDay");
  });

  it("reports frost, heavy rain, wind and heat risks", () => {
    const riskyWeather: WeatherData = {
      ...calmWeather,
      current: { ...calmWeather.current, windSpeed: 45, temperature: 36 },
      forecast: calmWeather.forecast.map((day, index) =>
        index === 0
          ? { ...day, minTemperature: 1, maxTemperature: 37, precipitation: 24 }
          : day,
      ),
    };

    expect(getWeatherAlerts(riskyWeather, "waxingCrescent")).toEqual(
      expect.arrayContaining(["frost", "heavyRain", "strongWind", "extremeHeat"]),
    );
  });
});
