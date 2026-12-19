"use client";
import { fmtTemp, fmtWind, useUnits } from "@/lib/units";
import { describeCode, type HourPoint } from "@/lib/weather";
import { hourName } from "@/lib/time";

export default function HourlyStrip({
  hours, selected, onSelect, todayKey,
}: { hours: HourPoint[]; selected: number; onSelect: (i: number) => void; todayKey: string }) {
  const [u] = useUnits();
  return (
    <section aria-labelledby="hr" className="glass min-w-0 p-6 sm:p-8">
      <h2 id="hr" className="text-xl font-semibold text-frost-200">Next 24 hours (tap an hour)</h2>
      <ol className="-mx-2 mt-4 flex gap-3 overflow-x-auto px-2 pb-3" aria-label="Hourly forecast, scrollable">
        {hours.map((h, i) => (
          <li key={h.time} className="shrink-0">
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-pressed={i === selected}
              className={`min-w-[6.5rem] rounded-2xl border p-3 text-center transition-colors duration-500 ${
                i === selected ? "border-ice bg-white/15" : "border-white/15 bg-white/5 hover:bg-white/10"
              }`}
            >
              <span className="block text-base text-frost-300">{hourName(h.time, i, todayKey)}</span>
              <span className="block text-2xl font-semibold">{fmtTemp(h.feelsC, u, true)}°</span>
              <span className="block text-sm text-frost-300">{describeCode(h.code).label}</span>
              <span className="block text-sm text-frost-300">{fmtWind(h.windKmh, u)}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="text-sm text-frost-300">Temperatures shown are &ldquo;feels like&rdquo; in {u === "F" ? "°F" : "°C"}.</p>
    </section>
  );
}
