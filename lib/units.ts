"use client";
import { useLocalStorage } from "./storage";

export type Units = "F" | "C";

/** Imperial (°F, mph, in) or metric (°C, km/h, mm). Saved on this device only. Default °F. */
export function useUnits(): [Units, (u: Units) => void] {
  return useLocalStorage<Units>("winterwise.units", "F");
}

const f = (c: number) => (c * 9) / 5 + 32;

export const fmtTemp = (c: number, u: Units, bare = false) =>
  `${Math.round(u === "F" ? f(c) : c)}°${bare ? "" : u}`;
/** The other unit, for a small secondary reading. */
export const fmtTempAlt = (c: number, u: Units) => fmtTemp(c, u === "F" ? "C" : "F");
export const fmtWind = (kmh: number, u: Units) => (u === "F" ? `${Math.round(kmh * 0.621371)} mph` : `${Math.round(kmh)} km/h`);
export const fmtPrecip = (mm: number, u: Units) => (u === "F" ? `${(mm / 25.4).toFixed(2)} in` : `${mm.toFixed(1)} mm`);
