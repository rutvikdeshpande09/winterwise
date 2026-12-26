"use client";
import { useState } from "react";
import { SIDE_EFFECTS, type SideEffectId } from "@/lib/profile";

export default function Onboarding({
  initial,
  onDone,
  onBack,
}: {
  initial: SideEffectId[];
  onDone: (s: SideEffectId[]) => void;
  onBack?: () => void;
}) {
  const [picked, setPicked] = useState<SideEffectId[]>(initial);
  const toggle = (id: SideEffectId) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <section className="rise glass mx-auto w-full max-w-2xl p-6 sm:p-10">
      <h2 className="text-3xl font-semibold sm:text-4xl">What is winter like for you?</h2>
      <p className="mt-3 text-frost-200">
        Tick anything that applies. We use this only to shape your plan. It stays on this device.
      </p>
      <form
        className="mt-8"
        onSubmit={(e) => {
          e.preventDefault();
          onDone(picked);
        }}
      >
        <fieldset>
          <legend className="sr-only">Treatment side effects</legend>
          <ul className="grid gap-3">
            {SIDE_EFFECTS.map((s) => {
              const on = picked.includes(s.id);
              return (
                <li key={s.id}>
                  <label
                    className={`flex min-h-[3.5rem] cursor-pointer items-start gap-4 rounded-2xl border p-4 transition-colors duration-500 ${
                      on ? "border-ice bg-white/12" : "border-white/15 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggle(s.id)}
                      className="mt-1 h-6 w-6 shrink-0 accent-[#8fd3f4]"
                    />
                    <span>
                      <span className="block font-bold">{s.label}</span>
                      <span className="block text-base text-frost-300">{s.hint}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button type="submit" className="btn">Build my winter plan</button>
          {onBack && <button type="button" className="btn btn-ghost" onClick={onBack}>Back</button>}
          <span className="text-base text-frost-300">
            {picked.length === 0 ? "None ticked is fine too." : `${picked.length} selected`}
          </span>
        </div>
      </form>
    </section>
  );
}
