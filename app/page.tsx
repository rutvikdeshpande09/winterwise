"use client";
import LocationPicker from "@/components/LocationPicker";
import Onboarding from "@/components/Onboarding";
import Snow from "@/components/Snow";
import { EMPTY_PROFILE, type Profile, type SideEffectId } from "@/lib/profile";
import type { Place } from "@/lib/location";
import { useLocalStorage } from "@/lib/storage";

export default function Home() {
  const [profile, setProfile] = useLocalStorage<Profile>("winterwise.profile", EMPTY_PROFILE);

  const [place, setPlace] = useLocalStorage<Place | null>("winterwise.place", null);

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
          <p>{place.name}</p>
        )}
      </main>
    </>
  );
}
