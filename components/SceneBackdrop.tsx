"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import Snow from "./Snow";
import type { SceneFailReason, SceneParams } from "./Scene3D";

const Scene3D = dynamic(() => import("./Scene3D"), { ssr: false });

/**
 * Loads the 3D snow scene after first paint. Without a real GPU it shows light 2D snow instead,
 * and says so, with a button to try 3D anyway.
 */
export default function SceneBackdrop({ params, calm = false }: { params: SceneParams; calm?: boolean }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<SceneFailReason | null>(null);
  const fail = useCallback((r: SceneFailReason) => setFailed(r), []);

  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setReady(true), { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setReady(true), 500);
    return () => window.clearTimeout(id);
  }, []);

  if (calm) return <Snow />;
  if (failed) {
    return (
      <>
        <Snow />
        {failed === "software" && (
          <button
            type="button"
            className="btn btn-ghost fixed bottom-4 right-4 z-20 !min-h-[3rem] !text-base"
            onClick={() => {
              window.localStorage.setItem("winterwise.force3d", "1");
              window.location.reload();
            }}
          >
            Light mode (no GPU found). Try 3D anyway
          </button>
        )}
      </>
    );
  }
  return ready ? <Scene3D params={params} onFail={fail} /> : null;
}
