import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

/* Open-Meteo: real weather-model data for a coordinate. Only the coordinate is sent. */

const n = z.number().nullable();
const list = z.array(n);

const schema = z.object({
  timezone: z.string(),
  current: z.object({
    time: z.number(),
    temperature_2m: n,
    apparent_temperature: n,
    relative_humidity_2m: n,
    precipitation: n,
    cloud_cover: n,
    pressure_msl: n,
    wind_speed_10m: n,
    wind_direction_10m: n,
    shortwave_radiation: n,
    weather_code: n,
  }),
  hourly: z.object({
    time: z.array(z.number()),
    temperature_2m: list,
    precipitation: list,
    precipitation_probability: list,
    wind_speed_10m: list,
    shortwave_radiation: list,
    weather_code: list,
  }),
  daily: z.object({
    time: z.array(z.number()),
    weather_code: list,
    temperature_2m_max: list,
    temperature_2m_min: list,
    precipitation_sum: list,
    wind_speed_10m_max: list,
    shortwave_radiation_sum: list,
  }),
});

export type Weather = z.infer<typeof schema>;

export const weatherQuery = (lat: number, lng: number) =>
  queryOptions({
    queryKey: ["weather", lat.toFixed(3), lng.toFixed(3)],
    staleTime: 10 * 60_000,
    refetchInterval: 15 * 60_000,
    retry: 1,
    queryFn: async ({ signal }) => {
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.search = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lng),
        current: Object.keys(schema.shape.current.shape)
          .filter((key) => key !== "time")
          .join(","),
        hourly: Object.keys(schema.shape.hourly.shape)
          .filter((key) => key !== "time")
          .join(","),
        daily: Object.keys(schema.shape.daily.shape)
          .filter((key) => key !== "time")
          .join(","),
        past_days: "7",
        forecast_days: "7",
        timezone: "auto",
        timeformat: "unixtime",
      }).toString();
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`Weather service answered ${response.status}`);
      return schema.parse(await response.json());
    },
  });

export function describeWeather(code: number | null) {
  if (code === null) return "Not reported";
  if (code === 0) return "Clear sky";
  if (code <= 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code <= 48) return "Fog";
  if (code <= 57) return "Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Rain showers";
  if (code <= 86) return "Snow showers";
  return "Thunderstorm";
}

const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export const compass = (degrees: number) => POINTS[Math.round(degrees / 45) % 8] ?? "N";
