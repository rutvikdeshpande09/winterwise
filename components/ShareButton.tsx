"use client";
import { useState } from "react";
import { encodeShare, type SharePayload } from "@/lib/share";

export default function ShareButton({ payload }: { payload: SharePayload }) {
  const [msg, setMsg] = useState("");

  const share = async () => {
    const url = `${window.location.origin}/share#${encodeShare(payload)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "WinterWise status", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMsg("Link copied.");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setMsg("Could not copy. Long-press the page address instead.");
    }
  };

  return (
    <section aria-labelledby="sh" className="glass p-6 sm:p-8">
      <h2 id="sh" className="text-2xl font-semibold">Share with a caregiver</h2>
      <p className="mt-2 text-frost-200">
        Sends a read-only link with today&apos;s status and checklist only. No health details, no location.
      </p>
      <button className="btn mt-5" onClick={share}>Share status link</button>
      <p role="status" className="mt-3 text-base text-go">{msg}</p>
    </section>
  );
}
