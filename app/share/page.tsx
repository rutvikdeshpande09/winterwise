"use client";
import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import Snow from "@/components/Snow";
import Footer from "@/components/Footer";
import StatusBadge from "@/components/StatusBadge";
import { decodeShare, formatShareTime } from "@/lib/share";

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export default function SharePage() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");
  const data = useMemo(() => (hash ? decodeShare(hash) : null), [hash]);

  return (
    <>
      <Snow />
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
              <p className="mt-4 text-sm text-frost-300">The weather may have changed since this was shared.</p>
            </section>
          </>
        ) : (
          <div className="glass p-8" role="status">
            <h2 className="text-2xl font-semibold">This link could not be read</h2>
            <p className="mt-2 text-frost-200">Ask the person who shared it to send a fresh link.</p>
          </div>
        )}
        <Link href="/" className="btn btn-ghost self-start">Open WinterWise</Link>
        <Footer />
      </main>
    </>
  );
}
