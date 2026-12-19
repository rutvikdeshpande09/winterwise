import type { Reason } from "@/lib/rules";

const LABEL = { stay: "Stay in", caution: "Caution", info: "Good to know" } as const;
const COLOR = { stay: "text-stay", caution: "text-caution", info: "text-frost-200" } as const;

/** Plain-language list of the rules that fired. */
export default function WhyPanel({ reasons }: { reasons: Reason[] }) {
  const main = reasons.filter((r) => r.severity !== "info");
  return (
    <section className="glass p-6 sm:p-8">
      <details>
        <summary className="cursor-pointer text-2xl font-semibold">Why this status?</summary>
        <div className="mt-4 grid gap-4">
          {main.length === 0 && <p className="text-frost-200">None of the caution rules matched, so it is GO.</p>}
          {main.map((r) => (
            <div key={r.id} className="rounded-2xl border border-white/15 bg-white/5 p-4">
              <p className={`font-bold ${COLOR[r.severity]}`}>{LABEL[r.severity]}</p>
              <p className="mt-1">{r.tip}</p>
              <p className="mt-2 text-base text-frost-300">{r.who}. {r.when.join(" and ")}.</p>
            </div>
          ))}
          <p className="text-base text-frost-300">
            The status is the most serious rule that matches: any &ldquo;stay in&rdquo; gives STAY IN, any &ldquo;caution&rdquo;
            gives CAUTION, otherwise GO. Rules live in <code>data/rules.json</code>.
          </p>
        </div>
      </details>
    </section>
  );
}
