"use client";
import { useEffect, useState } from "react";
import { describePlace, searchCities, type GeoResult, type Place } from "@/lib/location";

type Geo = "idle" | "asking" | "denied";

export default function LocationPicker({
  onPick,
  onBack,
  keepName,
  onKeep,
}: {
  onPick: (p: Place) => void;
  onBack?: () => void;
  keepName?: string;
  onKeep?: () => void;
}) {
  const [geo, setGeo] = useState<Geo>("idle");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) {
      setGeo("denied");
      return;
    }
    setGeo("asking");
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        onPick({ name: "Your location", latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => setGeo("denied"),
      { timeout: 10000, maximumAge: 600000 },
    );
  };

  useEffect(() => {
    if (query.trim().length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setSearching(true);
      setError("");
      try {
        const r = await searchCities(query, ctl.signal);
        setResults(r);
        if (r.length === 0) setError("No city found. Try another spelling.");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Could not search right now. Check your connection.");
      } finally {
        if (!ctl.signal.aborted) setSearching(false);
      }
    }, 350);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [query]);

  const shown = query.trim().length < 2 ? [] : results;

  return (
    <section className="rise glass mx-auto w-full max-w-2xl p-6 sm:p-10">
      <h2 className="text-3xl font-semibold sm:text-4xl">Where are you today?</h2>
      <p className="mt-3 text-frost-200">
        We check the live weather for this spot. Your location is used only to fetch the forecast.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        {onKeep && (
          <button type="button" className="btn btn-ghost" onClick={onKeep}>Keep {keepName ?? "my place"}</button>
        )}
        <button type="button" className="btn" onClick={useMyLocation} disabled={geo === "asking"}>
          {geo === "asking" ? "Finding you…" : "Use my location"}
        </button>
      </div>
      {geo === "denied" && (
        <p role="status" className="mt-4 text-caution">
          We could not get your location. Search for your city below instead.
        </p>
      )}

      <div className="mt-10">
        <label htmlFor="city" className="block font-bold">Or search for a city</label>
        <input
          id="city"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. Minneapolis"
          className="mt-2 min-h-[3.5rem] w-full rounded-2xl border border-white/25 bg-night-950/60 px-5 text-frost-50 placeholder:text-frost-300"
        />
        <div aria-live="polite" className="mt-3 text-base text-frost-300">
          {searching ? "Searching…" : error}
        </div>
        {shown.length > 0 && (
          <ul className="mt-2 grid gap-2">
            {shown.map((r, i) => (
              <li key={`${r.latitude},${r.longitude},${i}`}>
                <button
                  type="button"
                  onClick={() => onPick({ name: r.name, latitude: r.latitude, longitude: r.longitude })}
                  className="min-h-[3.5rem] w-full rounded-2xl border border-white/15 bg-white/5 px-5 text-left transition-colors duration-500 hover:bg-white/12"
                >
                  {describePlace(r)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {onBack && <button type="button" className="btn btn-ghost mt-8" onClick={onBack}>Back to side effects</button>}
    </section>
  );
}
