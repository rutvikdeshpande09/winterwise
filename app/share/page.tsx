"use client";
import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import SceneBackdrop from "@/components/SceneBackdrop";
import Footer from "@/components/Footer";
import StatusBadge from "@/components/StatusBadge";
import { decodeShare, formatShareTime, tokenFromLocation } from "@/lib/share";

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  window.addEventListener("popstate", cb);
  return () => {
    window.removeEventListener("hashchange", cb);
    window.removeEventListener("popstate", cb);
  };
};

export default function SharePage() {
  const token = useSyncExternalStore(
    subscribe,
    () => tokenFromLocation(window.location.search, window.location.hash),
    () => "",
  );
  const data = useMemo(() => (token ? decodeShare(token) : null), [token]);

  return (
    <>
      <SceneBackdrop params={{ status: data ? data.s : "IDLE", windKmh: 8, snow: 0.45, fog: false, feelsC: -6, isDay: false }} />
      <main className="relative z-10 mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-8 px-5 py-12 sm:py-20">
        <header>
          <p className="font-display text-xl font-semibold text-ice">WinterWise · Caregiver view</p>
          <p className="mt-2 text-frost-300">Read-only. This shows today&apos;s status and checklist only.</p>
        </header>
        {data ? (
          <>
            <StatusBadge status={data.s} reason={`Shared ${formatShareTime(data.t)}`} />
            <section aria-labelledby="cl" className="glass p-6 sm:p-8">
              <h2 id="cl" className="text-2xl font-semibold">Checklist</h2>
              <ul className="mt-5 grid list-disc gap-3 pl-6">
                {data.c.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
              <p className="mt-4 text-base text-frost-300">The weather may have changed since this was shared.</p>
              <p className="mt-2 text-base text-frost-300">This text came from the link itself. Only trust links from someone you know, and call their care team for medical questions.</p>
            </section>
          </>
        ) : (
          <div className="glass p-8" role="status">
            <h2 className="text-2xl font-semibold">This link could not be read</h2>
            <p className="mt-2 text-frost-200">
              The link may have been cut off when it was copied or sent. Ask the person who shared it to send a fresh link.
            </p>
          </div>
        )}
        <Link href="/" className="btn btn-ghost self-start">Open WinterWise</Link>
        <Footer />
      </main>
    </>
  );
}
