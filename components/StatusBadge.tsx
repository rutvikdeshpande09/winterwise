import type { Status } from "@/lib/rules";

const STYLE: Record<Status, { color: string; glow: string; icon: React.ReactNode; sub: string }> = {
  GO: {
    color: "text-go", glow: "rgba(124,232,176,0.35)", sub: "Good to head out",
    icon: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  },
  CAUTION: {
    color: "text-caution", glow: "rgba(255,211,107,0.32)", sub: "Go out with care",
    icon: <path d="M12 4l9 16H3L12 4zM12 10v4M12 17.2v.1" />,
  },
  "STAY IN": {
    color: "text-stay", glow: "rgba(255,156,156,0.32)", sub: "Better to stay inside",
    icon: <path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5" />,
  },
};

export default function StatusBadge({ status, reason }: { status: Status; reason: string }) {
  const s = STYLE[status];
  return (
    <section aria-labelledby="status-h" className="glass relative overflow-hidden px-6 py-12 text-center sm:py-16">
      <div
        aria-hidden="true"
        className="breathe absolute inset-0"
        style={{ background: `radial-gradient(closest-side at 50% 45%, ${s.glow}, transparent 75%)` }}
      />
      <div className="relative">
        <h2 id="status-h" className="text-lg font-semibold text-frost-200">Today&apos;s winter status</h2>
        <svg
          viewBox="0 0 24 24" width="72" height="72" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
          className={`mx-auto mt-6 ${s.color}`} aria-hidden="true"
        >
          {s.icon}
        </svg>
        <p
          role="status"
          aria-live="polite"
          className={`mt-4 font-display font-bold leading-none ${s.color}`}
          style={{ fontSize: "clamp(3rem, 14vw, 6.5rem)" }}
        >
          {status}
        </p>
        <p className="mt-3 text-2xl font-semibold">{s.sub}</p>
        <p className="mx-auto mt-3 max-w-md text-frost-200">{reason}</p>
      </div>
    </section>
  );
}
