"use client";
import type { SideEffectId } from "@/lib/profile";
import { evaluate } from "@/lib/rules";
import { fmtTemp, useUnits } from "@/lib/units";
import { hourName } from "@/lib/time";
import type { HourPoint } from "@/lib/weather";
import { useMemo } from "react";

const FILL = { GO: "#7ce8b0", CAUTION: "#ffd36b", "STAY IN": "#ff9c9c" } as const;

/** 24-hour "feels like" curve with a coloured band per hour. Tap a band to jump to that hour. */
export default function Timeline({
  hours, sideEffects, selected, onSelect, todayKey,
}: { hours: HourPoint[]; sideEffects: SideEffectId[]; selected: number; onSelect: (i: number) => void; todayKey: string }) {
  const [u] = useUnits();
  const statuses = useMemo(() => hours.map((h) => evaluate(sideEffects, h).status), [hours, sideEffects]);
  const W = 720, H = 230, PL = 8, PR = 8, PT = 26, PB = 42;
  const vals = hours.map((h) => h.feelsC);
  const lo = Math.min(...vals) - 2, hi = Math.max(...vals) + 2;
  const n = hours.length;
  const bw = (W - PL - PR) / n;
  const x = (i: number) => PL + bw * (i + 0.5);
  const y = (v: number) => PT + (1 - (v - lo) / (hi - lo)) * (H - PT - PB);
  const path = hours.map((h, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(h.feelsC).toFixed(1)}`).join(" ");
  const area = `${path} L${x(n - 1).toFixed(1)} ${H - PB} L${x(0).toFixed(1)} ${H - PB} Z`;
  const freezeY = 0 >= lo && 0 <= hi ? y(0) : null;
  const sel = hours[selected];
  const lows = hours.reduce((m, h, i) => (h.feelsC < hours[m].feelsC ? i : m), 0);
  return (
    <section aria-labelledby="tl" className="glass min-w-0 p-6 sm:p-8">
      <h2 id="tl" className="text-xl font-semibold text-frost-200">Your day at a glance</h2>
      <p className="mt-1 text-frost-300">
        Coldest: {fmtTemp(hours[lows].feelsC, u)} at {hourName(hours[lows].time, lows, todayKey)}. The bands show your status each hour. Tap one.
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Feels-like temperature over the next 24 hours, with your status for each hour" className="mt-4 w-full">
        <defs>
          <linearGradient id="tlg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8fd3f4" stopOpacity="0.45" />
            <stop offset="1" stopColor="#8fd3f4" stopOpacity="0" />
          </linearGradient>
        </defs>
        {hours.map((h, i) => (
          <rect key={h.time} x={PL + bw * i} y={PT} width={bw} height={H - PT - PB} fill={FILL[statuses[i]]} opacity={i === selected ? 0.34 : 0.13} />
        ))}
        {freezeY !== null && (
          <g>
            <line x1={PL} x2={W - PR} y1={freezeY} y2={freezeY} stroke="#bfe8ff" strokeDasharray="4 5" opacity="0.7" />
            <text x={W - PR - 2} y={freezeY - 5} textAnchor="end" fontSize="12" fill="#bfe8ff">{u === "F" ? "32°F" : "0°C"} freezing</text>
          </g>
        )}
        <path d={area} fill="url(#tlg)" />
        <path d={path} fill="none" stroke="#e8f6ff" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <line x1={x(selected)} x2={x(selected)} y1={PT} y2={H - PB} stroke="#ffffff" strokeWidth="1.5" />
        <circle cx={x(selected)} cy={y(sel.feelsC)} r="6" fill="#ffffff" stroke="#08111d" strokeWidth="2" />
        <text x={Math.min(Math.max(x(selected), 40), W - 40)} y={PT - 8} textAnchor="middle" fontSize="15" fontWeight="700" fill="#ffffff">{fmtTemp(sel.feelsC, u)}</text>
        {hours.map((h, i) => (i % 3 === 0 ? (
          <text key={`l${h.time}`} x={x(i)} y={H - PB + 20} textAnchor="middle" fontSize="13" fill="#c7dcef">{hourName(h.time, i, todayKey).replace("Tomorrow ", "")}</text>
        ) : null))}
        {hours.map((h, i) => (
          <rect
            key={`t${h.time}`} x={PL + bw * i} y={0} width={bw} height={H}
            fill="transparent" style={{ cursor: "pointer" }}
            onClick={() => onSelect(i)}
          >
            <title>{`${hourName(h.time, i, todayKey)}: ${statuses[i]}, ${fmtTemp(h.feelsC, u)}`}</title>
          </rect>
        ))}
      </svg>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-base text-frost-300">
        <span><span className="mr-1 inline-block h-3 w-3 rounded-sm" style={{ background: FILL.GO }} />GO</span>
        <span><span className="mr-1 inline-block h-3 w-3 rounded-sm" style={{ background: FILL.CAUTION }} />CAUTION</span>
        <span><span className="mr-1 inline-block h-3 w-3 rounded-sm" style={{ background: FILL["STAY IN"] }} />STAY IN</span>
      </p>
    </section>
  );
}
