"use client";
import { useUnits } from "@/lib/units";

export default function UnitToggle() {
  const [units, setUnits] = useUnits();
  return (
    <div role="group" aria-label="Units" className="inline-flex overflow-hidden rounded-full border border-white/25 bg-night-950/70 text-base">
      {(["F", "C"] as const).map((u) => (
        <button
          key={u}
          type="button"
          aria-pressed={units === u}
          onClick={() => setUnits(u)}
          className={`min-h-[2.75rem] min-w-[3.25rem] px-4 font-semibold transition-colors ${
            units === u ? "bg-ice text-night-950" : "text-frost-100 hover:bg-white/10"
          }`}
        >
          °{u}
        </button>
      ))}
    </div>
  );
}
