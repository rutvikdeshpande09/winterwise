import { describeCode, type HourPoint } from "@/lib/weather";

function hourLabel(h: number) {
  const suffix = h < 12 ? "am" : "pm";
  return `${h % 12 === 0 ? 12 : h % 12}${suffix}`;
}

export default function HourlyStrip({ hours }: { hours: HourPoint[] }) {
  return (
    <section aria-labelledby="hr" className="glass min-w-0 p-6 sm:p-8">
      <h2 id="hr" className="text-xl font-semibold text-frost-200">Next 24 hours</h2>
      <ol className="-mx-2 mt-4 flex gap-3 overflow-x-auto px-2 pb-3" tabIndex={0} aria-label="Hourly forecast, scrollable">
        {hours.map((h) => (
          <li key={h.time} className="min-w-[6.5rem] shrink-0 rounded-2xl border border-white/15 bg-white/5 p-3 text-center">
            <p className="text-base text-frost-300">{hourLabel(h.hour)}</p>
            <p className="text-2xl font-semibold">{Math.round(h.feelsC)}°</p>
            <p className="text-sm text-frost-300">{describeCode(h.code).label}</p>
            <p className="text-sm text-frost-300">{Math.round(h.windKmh)} km/h</p>
          </li>
        ))}
      </ol>
      <p className="text-sm text-frost-300">Temperatures shown are &ldquo;feels like&rdquo; in °C.</p>
    </section>
  );
}
