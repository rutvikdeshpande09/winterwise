"use client";
import BestHour from "@/components/BestHour";
import Checklist from "@/components/Checklist";
import Footer from "@/components/Footer";
import HourlyStrip from "@/components/HourlyStrip";
import LocationPicker from "@/components/LocationPicker";
import Onboarding from "@/components/Onboarding";
import SceneBackdrop from "@/components/SceneBackdrop";
import type { SceneParams } from "@/components/Scene3D";
import ShareButton from "@/components/ShareButton";
import StatusBadge from "@/components/StatusBadge";
import Tilt from "@/components/Tilt";
import WeatherCard from "@/components/WeatherCard";
import { EMPTY_PROFILE, type Profile, type SideEffectId } from "@/lib/profile";
import type { Place } from "@/lib/location";
import { bestHour, evaluate } from "@/lib/rules";
import { useLocalStorage } from "@/lib/storage";
import { describeCode, fetchWeather, snowAmount, type Weather } from "@/lib/weather";
import { useEffect, useMemo, useState } from "react";

const IDLE_SCENE: SceneParams = { status: "IDLE", windKmh: 6, snow: 0.35, fog: false };

function hudLine(place: Place, w: Weather) {
  const lat = `${Math.abs(place.latitude).toFixed(2)}°${place.latitude >= 0 ? "N" : "S"}`;
  const lon = `${Math.abs(place.longitude).toFixed(2)}°${place.longitude >= 0 ? "E" : "W"}`;
  return `${lat} ${lon} · FEELS ${Math.round(w.feelsC)}°C · WIND ${Math.round(w.windKmh)} KM/H`;
}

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

  const scene = useMemo<SceneParams>(
    () =>
      weather && plan
        ? {
            status: plan.evaluation.status,
            windKmh: weather.windKmh,
            snow: snowAmount(weather),
            fog: describeCode(weather.code).fog,
          }
        : IDLE_SCENE,
    [weather, plan],
  );

  const save = (sideEffects: SideEffectId[]) => setProfile({ sideEffects, onboarded: true });
  const showDashboard = profile.onboarded && place;

  return (
    <>
      <SceneBackdrop params={scene} />
      <main className="relative z-10 mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-12 px-5 py-8 sm:py-12">
        <header>
          <p className="font-display text-xl font-semibold text-ice">WinterWise</p>
        </header>

        {!profile.onboarded ? (
          <div className="grid min-h-[70svh] items-end lg:items-center lg:justify-start">
            <Onboarding initial={profile.sideEffects} onDone={save} />
          </div>
        ) : !place ? (
          <div className="grid min-h-[70svh] items-end lg:items-center lg:justify-start">
            <LocationPicker onPick={setPlace} />
          </div>
        ) : null}

        {showDashboard && (
          <div className="grid min-w-0 grid-cols-1 gap-12">
            <section className="flex min-h-[78svh] flex-col justify-end gap-5 lg:max-w-lg lg:justify-center">
              <div className="flex items-center justify-between gap-4">
                <p className="rounded-full bg-night-950/70 px-4 py-1 text-frost-50">{place.name}</p>
                <button className="btn btn-ghost" onClick={() => { setPlace(null); setWeather(null); }}>Change place</button>
              </div>
              {wxError && (
                <div role="alert" className="glass p-6">
                  <p>We could not load the weather. Check your connection.</p>
                  <button className="btn mt-4" onClick={() => setReload((n) => n + 1)}>Try again</button>
                </div>
              )}
              {!weather && !wxError && <p role="status" className="glass p-6">Checking the sky…</p>}
              {weather && plan && (
                <>
                  <StatusBadge status={plan.evaluation.status} reason={plan.evaluation.reason} hud={hudLine(place, weather)} />
                  <p aria-hidden="true" className="nudge mx-auto rounded-full bg-night-950/70 px-4 py-1 text-frost-200 lg:mx-0 lg:self-start">Scroll for your plan ↓</p>
                </>
              )}
            </section>

            {weather && plan && (
              <>
                <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-2">
                  <div className="grid min-w-0 grid-cols-1 gap-6">
                    <Tilt><BestHour best={plan.best} /></Tilt>
                    <Tilt><WeatherCard weather={weather} placeName={place.name} /></Tilt>
                  </div>
                  <Tilt><Checklist tips={plan.evaluation.tips} dayKey={weather.localTime.slice(0, 10)} /></Tilt>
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
