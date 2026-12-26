"use client";
import BestHour from "@/components/BestHour";
import Checklist from "@/components/Checklist";
import Footer from "@/components/Footer";
import HourScrubber from "@/components/HourScrubber";
import HourlyStrip from "@/components/HourlyStrip";
import LocationPicker from "@/components/LocationPicker";
import Onboarding from "@/components/Onboarding";
import PrintCard from "@/components/PrintCard";
import SceneBackdrop from "@/components/SceneBackdrop";
import type { SceneParams } from "@/components/Scene3D";
import ShareButton from "@/components/ShareButton";
import StatusBadge from "@/components/StatusBadge";
import Tilt from "@/components/Tilt";
import WeatherCard from "@/components/WeatherCard";
import WhyPanel from "@/components/WhyPanel";
import { EMPTY_PROFILE, type Profile, type SideEffectId } from "@/lib/profile";
import type { Place } from "@/lib/location";
import { bestHour, evaluate, explain, weekOutlook, type Conditions } from "@/lib/rules";
import DayParts from "@/components/DayParts";
import Landing from "@/components/Landing";
import AmbientSound from "@/components/AmbientSound";
import Timeline from "@/components/Timeline";
import WeekAhead from "@/components/WeekAhead";
import { useLocalStorage } from "@/lib/storage";
import { hourName } from "@/lib/time";
import { describeCode, fetchWeather, snowAmount, type Weather } from "@/lib/weather";
import { fmtTemp, fmtWind, useUnits } from "@/lib/units";
import UnitToggle from "@/components/UnitToggle";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

const IDLE_SCENE: SceneParams = { status: "IDLE", windKmh: 6, snow: 0.35, fog: false, feelsC: -5, isDay: false };

interface CachedWeather { lat: number; lon: number; weather: Weather }

function hudLine(place: Place, when: string, c: Conditions, u: "F" | "C") {
  const lat = `${Math.abs(place.latitude).toFixed(2)}°${place.latitude >= 0 ? "N" : "S"}`;
  const lon = `${Math.abs(place.longitude).toFixed(2)}°${place.longitude >= 0 ? "E" : "W"}`;
  return `${lat} ${lon} · ${when.toUpperCase()} · FEELS ${fmtTemp(c.feelsC, u)} · WIND ${fmtWind(c.windKmh, u).toUpperCase()}`;
}

type View = "welcome" | "location" | "plan";

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  window.addEventListener("popstate", cb);
  return () => {
    window.removeEventListener("hashchange", cb);
    window.removeEventListener("popstate", cb);
  };
}

export default function Home() {
  const [profile, setProfile] = useLocalStorage<Profile>("winterwise.profile", EMPTY_PROFILE);
  const [place, setPlace] = useLocalStorage<Place | null>("winterwise.place", null);
  const [cached, setCached] = useLocalStorage<CachedWeather | null>("winterwise.lastWeather", null);
  const [live, setLive] = useState<Weather | null>(null);
  const [wxError, setWxError] = useState(false);
  const [reload, setReload] = useState(0);
  const [hourIdx, setHourIdx] = useState(0);
  const [units] = useUnits();
  const [scene3d, setScene3d] = useLocalStorage<boolean>("winterwise.scene3d", true);
  // Which screen we are on lives in the URL hash, so the browser Back and Forward buttons work.
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const wanted = hash.startsWith("#/") ? hash.slice(2) : "";
  const defaultView: View = !profile.onboarded ? "welcome" : !place ? "location" : "plan";
  const view: View =
    wanted === "welcome" ? "welcome"
    : wanted === "location" && profile.onboarded ? "location"
    : wanted === "plan" && profile.onboarded && place ? "plan"
    : defaultView;
  const go = (v: View) => {
    // Mark the page we are leaving, so the browser Back button returns to this same screen.
    if (!window.location.hash) window.history.replaceState(window.history.state, "", `#/${view}`);
    window.location.hash = `#/${v}`;
  };

  useEffect(() => {
    // A returning visitor opens straight on their plan. Give them two earlier steps to go back to.
    if (window.location.hash) return;
    try {
      const prof = JSON.parse(window.localStorage.getItem("winterwise.profile") ?? "null");
      if (prof?.onboarded && window.localStorage.getItem("winterwise.place")) {
        window.history.replaceState(window.history.state, "", "#/welcome");
        window.location.hash = "#/location";
        window.location.hash = "#/plan";
      }
    } catch {}
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  useEffect(() => {
    if (!place) return;
    const ctl = new AbortController();
    fetchWeather(place, ctl.signal)
      .then((w) => {
        setLive(w);
        setWxError(false);
        setHourIdx(0);
        setCached({ lat: place.latitude, lon: place.longitude, weather: w });
      })
      .catch((e) => { if ((e as Error).name !== "AbortError") setWxError(true); });
    return () => ctl.abort();
    // setCached is stable for a given key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, reload]);

  const cachedMatch =
    cached && place && Math.abs(cached.lat - place.latitude) < 0.01 && Math.abs(cached.lon - place.longitude) < 0.01
      ? cached.weather
      : null;
  const weather = live ?? (wxError ? cachedMatch : null);
  const offline = !live && !!weather;

  const todayKey = weather ? weather.localTime.slice(0, 10) : "";
  const idx = weather ? Math.min(hourIdx, weather.hourly.length - 1) : 0;

  const cond = useMemo<Conditions | null>(() => {
    if (!weather) return null;
    if (idx === 0) return { tempC: weather.tempC, feelsC: weather.feelsC, windKmh: weather.windKmh, precipMm: weather.precipMm, code: weather.code, isDay: weather.isDay };
    return weather.hourly[idx];
  }, [weather, idx]);

  const plan = useMemo(() => {
    if (!weather || !cond) return null;
    const best = bestHour(profile.sideEffects, weather.hourly);
    return {
      evaluation: evaluate(profile.sideEffects, cond),
      reasons: explain(profile.sideEffects, cond, units),
      best,
      week: weekOutlook(profile.sideEffects, weather.week ?? weather.hourly, weather.localTime),
      bestIndex: best ? weather.hourly.findIndex((h) => h.time === best.time) : -1,
    };
  }, [weather, cond, profile.sideEffects, units]);

  const scene = useMemo<SceneParams>(
    () =>
      cond && plan
        ? {
            status: plan.evaluation.status,
            windKmh: cond.windKmh,
            snow: snowAmount(cond),
            fog: describeCode(cond.code).fog,
            feelsC: cond.feelsC,
            isDay: cond.isDay ?? false,
          }
        : IDLE_SCENE,
    [cond, plan],
  );

  const save = (sideEffects: SideEffectId[]) => { setProfile({ sideEffects, onboarded: true }); go(place ? "plan" : "location"); };
  const showDashboard = view === "plan" && place;
  const when = weather ? hourName(weather.hourly[idx].time, idx, todayKey) : "";

  return (
    <>
      <div className="print:hidden"><SceneBackdrop params={scene} calm={!scene3d} /></div>
      <main className="relative z-10 mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-12 px-5 py-8 sm:py-12 print:hidden">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <p className="inline-block rounded-full bg-night-950/70 px-4 py-1 font-display text-xl font-semibold text-ice">WinterWise</p>
          <div className="flex flex-wrap items-center gap-2">
            {showDashboard && (
              <button type="button" className="btn btn-ghost !min-h-[2.75rem] !px-4 !text-base" onClick={() => go("welcome")}>Edit side effects</button>
            )}
            <UnitToggle />
            <button type="button" aria-label="3D scene" aria-pressed={scene3d} onClick={() => setScene3d(!scene3d)} className="btn btn-ghost !min-h-[2.75rem] !px-4 !text-base">
              {scene3d ? "3D: on" : "3D: off"}
            </button>
            <AmbientSound windKmh={scene.windKmh} />
          </div>
        </header>

        {view === "welcome" ? (
          <div className="grid gap-16">
            <Landing />
            <div id="start" className="scroll-mt-8">
              <Onboarding
                initial={profile.sideEffects}
                onDone={save}
                onBack={profile.onboarded ? () => go(place ? "plan" : "location") : undefined}
              />
            </div>
          </div>
        ) : view === "location" ? (
          <div className="grid min-h-[70svh] items-end lg:items-center lg:justify-start">
            <LocationPicker
              onPick={(p) => { setPlace(p); setLive(null); go("plan"); }}
              onBack={() => go("welcome")}
              keepName={place?.name}
              onKeep={place ? () => go("plan") : undefined}
            />
          </div>
        ) : null}

        {showDashboard && (
          <div className="grid min-w-0 grid-cols-1 gap-12">
            <section className="flex min-h-[78svh] flex-col justify-end gap-5 lg:max-w-lg lg:justify-center">
              <div className="flex items-center justify-between gap-4">
                <p className="rounded-full bg-night-950/70 px-4 py-1 text-frost-50">{place.name}</p>
                <button className="btn btn-ghost" onClick={() => go("location")}>Change place</button>
              </div>
              {wxError && !weather && (
                <div role="alert" className="glass p-6">
                  <p>We could not load the weather, and there is no saved copy for this place yet. Check your connection.</p>
                  <button className="btn mt-4" onClick={() => setReload((n) => n + 1)}>Try again</button>
                </div>
              )}
              {offline && (
                <div role="status" className="glass p-4">
                  <p>You seem to be offline. Showing the last weather we saved. It may be out of date.</p>
                  <button className="btn btn-ghost mt-3 !min-h-[3rem] !text-base" onClick={() => { setWxError(false); setReload((n) => n + 1); }}>Try again</button>
                </div>
              )}
              {!weather && !wxError && (
                <div role="status" aria-live="polite" className="grid gap-4">
                  <p className="glass p-6">Checking the sky…</p>
                  <div aria-hidden="true" className="skeleton h-28 rounded-3xl" />
                  <div aria-hidden="true" className="skeleton h-14 rounded-2xl" />
                </div>
              )}
              {weather && plan && cond && (
                <>
                  <StatusBadge status={plan.evaluation.status} reason={plan.evaluation.reason} hud={hudLine(place, when, cond, units)} />
                  <HourScrubber
                    hours={weather.hourly}
                    sideEffects={profile.sideEffects}
                    selected={idx}
                    onSelect={setHourIdx}
                    bestIndex={plan.bestIndex >= 0 ? plan.bestIndex : null}
                    todayKey={todayKey}
                  />
                  <p aria-hidden="true" className="nudge mx-auto rounded-full bg-night-950/70 px-4 py-1 text-frost-200 lg:mx-0 lg:self-start">Scroll for your plan ↓</p>
                </>
              )}
            </section>

            {weather && plan && cond && (
              <>
                <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-2">
                  <div className="grid min-w-0 grid-cols-1 gap-6">
                    <Tilt><BestHour best={plan.best} /></Tilt>
                    <Tilt><WeatherCard weather={weather} placeName={place.name} /></Tilt>
                    <WhyPanel reasons={plan.reasons} />
                  </div>
                  <Tilt><Checklist tips={plan.evaluation.tips} dayKey={todayKey} /></Tilt>
                </div>
                <Timeline hours={weather.hourly} sideEffects={profile.sideEffects} selected={idx} onSelect={setHourIdx} todayKey={todayKey} />
                <DayParts hours={weather.hourly} sideEffects={profile.sideEffects} />
                <WeekAhead days={plan.week} />
                <HourlyStrip hours={weather.hourly} selected={idx} onSelect={setHourIdx} todayKey={todayKey} />
                <div className="grid gap-6 sm:grid-cols-2">
                  <ShareButton
                    payload={{ s: plan.evaluation.status, c: plan.evaluation.tips.map((t) => t.text), t: weather.hourly[idx].time }}
                  />
                  <section className="glass p-6 sm:p-8" aria-labelledby="pr">
                    <h2 id="pr" className="text-2xl font-semibold">Bring it to your appointment</h2>
                    <p className="mt-2 text-frost-200">Print or save a one-page summary of this plan for your care team.</p>
                    <button className="btn mt-5" onClick={() => window.print()}>Print or save as PDF</button>
                  </section>
                </div>
              </>
            )}
          </div>
        )}
        <Footer />
      </main>
      {showDashboard && weather && plan && (
        <div className="hidden p-8 print:block">
          <PrintCard
            status={plan.evaluation.status}
            tips={plan.evaluation.tips}
            sideEffects={profile.sideEffects}
            place={place.name}
            when={`${todayKey} ${when}`}
          />
        </div>
      )}
    </>
  );
}
