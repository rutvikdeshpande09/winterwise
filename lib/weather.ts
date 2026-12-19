import type { Place } from "./location";

export interface HourPoint {
  time: string; // local ISO "2026-12-18T14:00"
  hour: number;
  tempC: number;
  feelsC: number;
  windKmh: number;
  precipMm: number;
  precipProb: number;
  code: number;
  isDay: boolean;
}

export interface Weather {
  tempC: number;
  feelsC: number;
  windKmh: number;
  precipMm: number;
  code: number;
  isDay: boolean;
  localTime: string; // current local hour "2026-12-18T14:00"
  hourly: HourPoint[]; // from the current hour through the next 24h
  week: HourPoint[]; // every hour from now through ~7 days, for the week-ahead view
}

export async function fetchWeather(p: Pick<Place, "latitude" | "longitude">, signal?: AbortSignal): Promise<Weather> {
  const params = new URLSearchParams({
    latitude: String(p.latitude),
    longitude: String(p.longitude),
    current: "temperature_2m,apparent_temperature,wind_speed_10m,precipitation,weather_code,is_day",
    hourly: "temperature_2m,apparent_temperature,wind_speed_10m,precipitation,precipitation_probability,weather_code,is_day",
    wind_speed_unit: "kmh",
    timezone: "auto",
    forecast_days: "7",
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal });
  if (!res.ok) throw new Error("Weather request failed");
  const d = await res.json();

  const h = d.hourly;
  const all: HourPoint[] = (h.time as string[]).map((time, i) => ({
    time,
    hour: Number(time.slice(11, 13)),
    tempC: h.temperature_2m[i],
    feelsC: h.apparent_temperature[i],
    windKmh: h.wind_speed_10m[i],
    precipMm: h.precipitation[i] ?? 0,
    precipProb: h.precipitation_probability[i] ?? 0,
    code: h.weather_code[i],
    isDay: h.is_day?.[i] === 1,
  }));
  const localTime = (d.current.time as string).slice(0, 13) + ":00";
  const start = Math.max(0, all.findIndex((x) => x.time >= localTime));
  return {
    tempC: d.current.temperature_2m,
    feelsC: d.current.apparent_temperature,
    windKmh: d.current.wind_speed_10m,
    precipMm: d.current.precipitation ?? 0,
    code: d.current.weather_code,
    isDay: d.current.is_day === 1,
    localTime,
    hourly: all.slice(start, start + 24),
    week: all.slice(start),
  };
}

export const cToF = (c: number) => Math.round((c * 9) / 5 + 32);

export function describeCode(code: number): { label: string; snow: boolean; rain: boolean; fog: boolean; storm: boolean } {
  const snow = [71, 73, 75, 77, 85, 86].includes(code);
  const rain = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code);
  const fog = [45, 48].includes(code);
  const storm = [95, 96, 99].includes(code);
  const labels: Record<number, string> = {
    0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Freezing fog",
    51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Freezing drizzle", 57: "Freezing drizzle",
    61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain",
    71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains", 80: "Showers", 81: "Showers",
    82: "Heavy showers", 85: "Snow showers", 86: "Heavy snow showers", 95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail",
  };
  return { label: labels[code] ?? "Unknown", snow, rain, fog, storm };
}

/** Freezing rain/drizzle makes ice underfoot. */
export const isFreezingPrecip = (code: number) => [56, 57, 66, 67].includes(code);

/** 0..1: how snowy the scene should look. */
export function snowAmount(w: { code: number; precipMm: number }): number {
  return describeCode(w.code).snow ? 1 : Math.min(0.8, w.precipMm / 2);
}
