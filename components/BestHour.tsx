"use client";
import type { BestHour as BH } from "@/lib/rules";
import { fmtTemp, fmtTempAlt, useUnits } from "@/lib/units";

function fmt(h: number) {
  return `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 ? "am" : "pm"}`;
}

export default function BestHour({ best }: { best: BH | null }) {
  const [u] = useUnits();
  return (
    <section aria-labelledby="bh" className="glass p-6 sm:p-8">
      <h2 id="bh" className="text-xl font-semibold text-frost-200">Best hour to go outside today</h2>
      {best ? (
        <>
          <p className="mt-2 font-display text-5xl font-semibold">{fmt(best.hour)}</p>
          <p className="mt-2 text-frost-200">
            Feels like {fmtTemp(best.feelsC, u)} / {fmtTempAlt(best.feelsC, u)}. Status then: {best.status}.
          </p>
          {best.status !== "GO" && (
            <p className="mt-2 text-frost-300">This is the gentlest window left, but still take care.</p>
          )}
        </>
      ) : (
        <p className="mt-2 text-xl">No good daytime window is left today (we look at 8am to 6pm). Check again tomorrow morning.</p>
      )}
    </section>
  );
}
