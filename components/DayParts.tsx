"use client";
import type { SideEffectId } from "@/lib/profile";
import { evaluate, type Status } from "@/lib/rules";
import { fmtTemp, fmtWind, useUnits } from "@/lib/units";
import type { HourPoint } from "@/lib/weather";
import { describeCode } from "@/lib/weather";
import { useMemo } from "react";

const PARTS = [
  { name: "Morning", test: (h: number) => h >= 5 && h <= 11 },
  { name: "Afternoon", test: (h: number) => h >= 12 && h <= 16 },
  { name: "Evening", test: (h: number) => h >= 17 && h <= 20 },
  { name: "Night", test: (h: number) => h >= 21 || h <= 4 },
];
const RANK: Record<Status, number> = { GO: 0, CAUTION: 1, "STAY IN": 2 };
const COLOR: Record<Status, string> = { GO: "bg-go", CAUTION: "bg-caution", "STAY IN": "bg-stay" };
const TXT: Record<Status, string> = { GO: "text-go", CAUTION: "text-caution", "STAY IN": "text-stay" };

/** The next 24 hours as a vertical Morning to Night timeline. */
export default function DayParts({ hours, sideEffects }: { hours: HourPoint[]; sideEffects: SideEffectId[] }) {
  const [u] = useUnits();
  const parts = useMemo(
    () =>
      PARTS.map((p) => {
        const hs = hours.filter((h) => p.test(h.hour));
        if (!hs.length) return null;
        let worst: Status = "GO";
        let top = "";
        for (const h of hs) {
          const e = evaluate(sideEffects, h);
          if (RANK[e.status] > RANK[worst]) { worst = e.status; top = e.tips[0]?.text ?? ""; }
        }
        if (!top) top = evaluate(sideEffects, hs[0]).tips[0]?.text ?? "";
        const f = hs.map((h) => h.feelsC);
        const windMax = Math.max(...hs.map((h) => h.windKmh));
        return { name: p.name, status: worst, min: Math.min(...f), max: Math.max(...f), wind: windMax, label: describeCode(hs[Math.floor(hs.length / 2)].code).label, top };
      }).filter(Boolean) as { name: string; status: Status; min: number; max: number; wind: number; label: string; top: string }[],
    [hours, sideEffects],
  );
  return (
    <section aria-labelledby="dp" className="glass min-w-0 p-6 sm:p-8">
      <h2 id="dp" className="text-xl font-semibold text-frost-200">Your day, morning to night</h2>
      <ol className="mt-5 grid gap-0">
        {parts.map((p, i) => (
          <li key={p.name} className="relative flex gap-4 pb-6 last:pb-0">
            {i < parts.length - 1 && <span aria-hidden="true" className="absolute left-[0.6rem] top-6 h-full w-0.5 bg-white/20" />}
            <span aria-hidden="true" className={`relative z-10 mt-1.5 h-5 w-5 shrink-0 rounded-full border-2 border-night-950 ${COLOR[p.status]}`} />
            <div className="min-w-0">
              <p className="text-lg font-semibold">
                {p.name} <span className={`ml-1 font-display font-bold ${TXT[p.status]}`}>{p.status}</span>
              </p>
              <p className="text-base text-frost-300">
                {p.label}, feels {fmtTemp(p.min, u, true)} to {fmtTemp(p.max, u)}, wind up to {fmtWind(p.wind, u)}
              </p>
              {p.status !== "GO" && p.top && <p className="mt-1 text-frost-100">{p.top}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
