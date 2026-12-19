import { cToF, describeCode, type Weather } from "@/lib/weather";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-base text-frost-300">{label}</dt>
      <dd className="text-2xl font-semibold">{value}</dd>
    </div>
  );
}

export default function WeatherCard({ weather, placeName }: { weather: Weather; placeName: string }) {
  const cond = describeCode(weather.code);
  return (
    <section aria-labelledby="wx" className="glass p-6 sm:p-8">
      <h2 id="wx" className="text-xl font-semibold text-frost-200">Right now in {placeName}</h2>
      <p className="mt-1 text-4xl font-semibold">
        {Math.round(weather.tempC)}°C <span className="text-2xl text-frost-300">/ {cToF(weather.tempC)}°F</span>
      </p>
      <p className="text-frost-200">{cond.label}</p>
      <dl className="mt-6 grid grid-cols-2 gap-5">
        <Stat label="Feels like" value={`${Math.round(weather.feelsC)}°C / ${cToF(weather.feelsC)}°F`} />
        <Stat label="Wind" value={`${Math.round(weather.windKmh)} km/h`} />
        <Stat label="Precipitation" value={`${weather.precipMm.toFixed(1)} mm`} />
      </dl>
    </section>
  );
}
