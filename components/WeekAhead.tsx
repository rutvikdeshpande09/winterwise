"use client";
import type { DayOutlook, Status } from "@/lib/rules";
import { fmtTemp, useUnits } from "@/lib/units";

const WORD: Record<Status, string> = { GO: "GO", CAUTION: "CAUTION", "STAY IN": "STAY IN" };
const COLOR: Record<Status, string> = { GO: "text-go border-go/50", CAUTION: "text-caution border-caution/50", "STAY IN": "text-stay border-stay/50" };
const ICON: Record<Status, string> = { GO: "M5 12.5l4.5 4.5L19 7.5", CAUTION: "M12 4l9 16H3L12 4zM12 10v4M12 17.2v.1", "STAY IN": "M4 11l8-7 8 7M6.5 9.5V20h11V9.5" };

function dayName(date: string, i: number) {
  if (i === 0) return "Today";
  if (i === 1) return "Tomorrow";
  return new Date(date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short" });
}
const ampm = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "am" : "pm"}`;

export default function WeekAhead({ days }: { days: DayOutlook[] }) {
  const [u] = useUnits();
  return (
    <section aria-labelledby="wk" className="glass min-w-0 p-6 sm:p-8">
      <h2 id="wk" className="text-xl font-semibold text-frost-200">Week ahead for you</h2>
      <p className="mt-1 text-frost-300">Daytime (8am to 5pm) status for each day, based on the side effects you chose.</p>
      <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {days.map((d, i) => (
          <li key={d.date} className={`rounded-2xl border bg-white/5 p-3 ${COLOR[d.status]}`}>
            <p className="text-base font-semibold text-frost-50">{dayName(d.date, i)}</p>
            <p className="mt-1 flex items-center gap-1.5 font-display text-lg font-bold">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true"><path d={ICON[d.status]} /></svg>
              {WORD[d.status]}
            </p>
            <p className="mt-1 text-base text-frost-200">{fmtTemp(d.minFeelsC, u, true)} to {fmtTemp(d.maxFeelsC, u)}</p>
            <p className="text-base text-frost-300">{d.bestHour !== null ? `Best: ${ampm(d.bestHour)}` : "No window"}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
