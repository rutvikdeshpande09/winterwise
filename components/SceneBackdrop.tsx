"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import Snow from "./Snow";
import type { SceneParams } from "./Scene3D";

const Scene3D = dynamic(() => import("./Scene3D"), { ssr: false });

/** Loads the 3D scene after first paint. Falls back to light canvas snow if WebGL is unavailable. */
export default function SceneBackdrop({ params }: { params: SceneParams }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);

  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setReady(true), { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setReady(true), 600);
    return () => window.clearTimeout(id);
  }, []);

  if (failed) return <Snow />;
  return ready ? <Scene3D params={params} onFail={fail} /> : null;
}
