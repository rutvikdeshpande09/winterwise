"use client";
import BestHour from "@/components/BestHour";
import Checklist from "@/components/Checklist";
import Footer from "@/components/Footer";
import HourlyStrip from "@/components/HourlyStrip";
import LocationPicker from "@/components/LocationPicker";
import Onboarding from "@/components/Onboarding";
import Snow from "@/components/Snow";
import ShareButton from "@/components/ShareButton";
import StatusBadge from "@/components/StatusBadge";
import WeatherCard from "@/components/WeatherCard";
import { EMPTY_PROFILE, type Profile, type SideEffectId } from "@/lib/profile";
import type { Place } from "@/lib/location";
import { useLocalStorage } from "@/lib/storage";
import { fetchWeather, type Weather } from "@/lib/weather";
import { bestHour, evaluate } from "@/lib/rules";
import { useEffect, useMemo, useState } from "react";

export default function Home() {
  const [profile, setProfile] = useLocalStorage<Profile>("winterwise.profile", EMPTY_PROFILE);

  const [place, setPlace] = useLocalStorage<Place | null>("winterwise.place", null);

  const [weather, setWeather] = useState<Weather | null>(null);
  const [wxError, setWxError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!place) return;
    const ctl = new AbortController();
    fetchWeather(place, ctl.signal)
      .then((w) => { setWeather(w); setWxError(false); })
      .catch((e) => { if ((e as Error).name !== "AbortError") setWxError(true); });
    return () => ctl.abort();
  }, [place, reload]);

  const plan = useMemo(() => {
    if (!weather) return null;
    return {
      evaluation: evaluate(profile.sideEffects, weather),
      best: bestHour(profile.sideEffects, weather.hourly),
    };
  }, [weather, profile.sideEffects]);

  const save = (sideEffects: SideEffectId[]) => setProfile({ sideEffects, onboarded: true });

  return (
    <>
      <Snow />
      <main className="relative z-10 mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-12 px-5 py-12 sm:py-20">
        <header>
          <p className="font-display text-xl font-semibold text-ice">WinterWise</p>
        </header>
        {!profile.onboarded ? (
          <Onboarding initial={profile.sideEffects} onDone={save} />
        ) : !place ? (
          <LocationPicker onPick={setPlace} />
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-6">
            <div className="flex items-center justify-between gap-4">
              <p className="text-frost-200">{place.name}</p>
              <button className="btn btn-ghost" onClick={() => { setPlace(null); setWeather(null); }}>Change place</button>
            </div>
            {wxError && (
              <div role="alert" className="glass p-6">
                <p>We could not load the weather. Check your connection.</p>
                <button className="btn mt-4" onClick={() => setReload((n) => n + 1)}>Try again</button>
              </div>
            )}
            {!weather && !wxError && <p role="status">Checking the sky…</p>}
            {weather && plan && (
              <>
                <StatusBadge status={plan.evaluation.status} reason={plan.evaluation.reason} />
                <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-2">
                  <div className="grid min-w-0 grid-cols-1 gap-6">
                    <BestHour best={plan.best} />
                    <WeatherCard weather={weather} placeName={place.name} />
                  </div>
                  <Checklist tips={plan.evaluation.tips} dayKey={weather.localTime.slice(0, 10)} />
                </div>
                <HourlyStrip hours={weather.hourly} />
                <ShareButton
                  payload={{
                    s: plan.evaluation.status,
                    c: plan.evaluation.tips.map((t) => t.text),
                    t: weather.localTime,
                  }}
                />
              </>
            )}
          </div>
        )}
        <Footer />
      </main>
    </>
  );
}
