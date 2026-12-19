"use client";
import { useState } from "react";
import { shareUrl, type SharePayload } from "@/lib/share";

export default function ShareButton({ payload }: { payload: SharePayload }) {
  const [msg, setMsg] = useState("");

  const share = async () => {
    const url = shareUrl(window.location.origin, payload);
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
      <p className="mt-2 text-base text-frost-300">
        How it works: the status, the checklist wording and a time are packed into the link itself. We keep no copy on a server
        and no account is involved. Anyone who has the link can read those few things, so share it only with people you trust.
      </p>
      <button className="btn mt-5" onClick={share}>Share status link</button>
      <p role="status" className="mt-3 text-base text-go">{msg}</p>
    </section>
  );
}
