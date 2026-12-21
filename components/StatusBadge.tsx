import type { Status } from "@/lib/rules";
import ScrambleText from "./ScrambleText";
import Tilt from "./Tilt";

const STYLE: Record<Status, { color: string; glow: string; icon: React.ReactNode; sub: string }> = {
  GO: {
    color: "text-go", glow: "rgba(124,232,176,0.30)", sub: "Good to head out",
    icon: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  },
  CAUTION: {
    color: "text-caution", glow: "rgba(255,211,107,0.28)", sub: "Go out with care",
    icon: <path d="M12 4l9 16H3L12 4zM12 10v4M12 17.2v.1" />,
  },
  "STAY IN": {
    color: "text-stay", glow: "rgba(255,156,156,0.28)", sub: "Better to stay inside",
    icon: <path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5" />,
  },
};

export default function StatusBadge({ status, reason, hud }: { status: Status; reason: string; hud?: string }) {
  const s = STYLE[status];
  return (
    <Tilt max={5}>
      <section aria-labelledby="status-h" className="glass brackets relative overflow-hidden px-6 py-8 text-center sm:py-14">
        <div
          aria-hidden="true"
          className="breathe absolute inset-0"
          style={{ background: `radial-gradient(closest-side at 50% 45%, ${s.glow}, transparent 75%)` }}
        />
        <div className="relative">
          <h2 id="status-h" className="text-lg font-semibold text-frost-200">Today&apos;s winter status</h2>
          <svg
            viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
            className={`mx-auto mt-4 h-14 w-14 sm:mt-5 sm:h-[72px] sm:w-[72px] ${s.color}`} aria-hidden="true"
          >
            {s.icon}
          </svg>
          <p
            role="status"
            className={`mt-3 font-display font-bold leading-none ${s.color}`}
            style={{ fontSize: "clamp(3rem, 13vw, 5.75rem)" }}
          >
            <ScrambleText text={status} />
          </p>
          <p className="mt-3 text-2xl font-semibold">{s.sub}</p>
          <p className="mx-auto mt-3 max-w-md text-frost-200">{reason}</p>
          {hud && (
            <p aria-hidden="true" className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-1 font-mono text-base tracking-wider text-frost-300">
              {hud.split(" · ").map((seg) => (
                <span key={seg} className="whitespace-nowrap">{seg}</span>
              ))}
            </p>
          )}
        </div>
      </section>
    </Tilt>
  );
}
