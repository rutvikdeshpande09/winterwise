"use client";
import Onboarding from "@/components/Onboarding";
import Snow from "@/components/Snow";
import { EMPTY_PROFILE, type Profile, type SideEffectId } from "@/lib/profile";
import { useLocalStorage } from "@/lib/storage";

export default function Home() {
  const [profile, setProfile] = useLocalStorage<Profile>("winterwise.profile", EMPTY_PROFILE);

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
        ) : (
          <p>Profile saved: {profile.sideEffects.join(", ") || "none"}</p>
        )}
      </main>
    </>
  );
}
