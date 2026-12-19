"use client";
import { evaluate, type Status } from "@/lib/rules";
import type { SideEffectId } from "@/lib/profile";
import { fmtTemp, fmtTempAlt, useUnits } from "@/lib/units";
import type { HourPoint } from "@/lib/weather";
import { hourName } from "@/lib/time";
import { useMemo } from "react";

const DOT: Record<Status, string> = { GO: "bg-go", CAUTION: "bg-caution", "STAY IN": "bg-stay" };

interface Props {
  hours: HourPoint[];
  sideEffects: SideEffectId[];
  selected: number;
  onSelect: (i: number) => void;
  bestIndex: number | null;
  todayKey: string;
}

export default function HourScrubber({ hours, sideEffects, selected, onSelect, bestIndex, todayKey }: Props) {
  const statuses = useMemo(() => hours.map((h) => evaluate(sideEffects, h).status), [hours, sideEffects]);
  const [u] = useUnits();
  const cur = hours[selected];
  const name = hourName(cur.time, selected, todayKey);
  return (
    <section aria-labelledby="scrub-h" className="glass p-5 sm:p-6">
      <h2 id="scrub-h" className="text-xl font-semibold">Scrub through the day</h2>
      <p className="mt-1 text-frost-200">
        <span className="font-bold">{name}</span>: {statuses[selected]}, feels like {fmtTemp(cur.feelsC, u)} / {fmtTempAlt(cur.feelsC, u)}
      </p>
      <input
        type="range"
        min={0}
        max={hours.length - 1}
        step={1}
        value={selected}
        onChange={(e) => onSelect(Number(e.target.value))}
        aria-label="Choose an hour of the next 24 hours"
        aria-valuetext={`${name}, ${statuses[selected]}`}
        className="scrub mt-4 w-full"
      />
      <div aria-hidden="true" className="mt-1 flex justify-between px-[10px]">
        {statuses.map((s, i) => (
          <span key={hours[i].time} className={`h-3 w-3 rounded-full ${DOT[s]} ${i === selected ? "ring-2 ring-white" : "opacity-70"}`} />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className="btn btn-ghost !min-h-[3rem] !px-5 !text-base" onClick={() => onSelect(0)}>Now</button>
        {bestIndex !== null && (
          <button type="button" className="btn !min-h-[3rem] !px-5 !text-base" onClick={() => onSelect(bestIndex)}>
            Jump to best hour
          </button>
        )}
      </div>
    </section>
  );
}
