"use client";
import type { Tip } from "@/lib/rules";
import { useLocalStorage } from "@/lib/storage";

const EMPTY: Record<string, boolean> = {};

export default function Checklist({ tips, dayKey }: { tips: Tip[]; dayKey: string }) {
  const [done, setDone] = useLocalStorage<Record<string, boolean>>(`winterwise.checks.${dayKey}`, EMPTY);
  return (
    <section aria-labelledby="cl" className="glass p-6 sm:p-8">
      <h2 id="cl" className="text-2xl font-semibold">Your checklist</h2>
      <ul className="mt-5 grid gap-3">
        {tips.map((t) => (
          <li key={t.id}>
            <label className="flex min-h-[3.5rem] cursor-pointer items-start gap-4 rounded-2xl border border-white/15 bg-white/5 p-4">
              <input
                type="checkbox"
                className="mt-1 h-6 w-6 shrink-0 accent-[#8fd3f4]"
                checked={!!done[t.id]}
                onChange={() => setDone({ ...done, [t.id]: !done[t.id] })}
              />
              <span className={done[t.id] ? "text-frost-300 line-through" : ""}>{t.text}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-frost-300">
        Tips are general and still being reviewed (TODO-VERIFY). Always follow your care team&apos;s advice.
      </p>
    </section>
  );
}
