import { SIDE_EFFECTS, type SideEffectId } from "@/lib/profile";
import { sourceLabel, sourcesOf, type Tip } from "@/lib/rules";

/** Only visible when printing or saving as PDF. A one-page summary to bring to an appointment. */
export default function PrintCard({
  status, tips, sideEffects, place, when,
}: { status: string; tips: Tip[]; sideEffects: SideEffectId[]; place: string; when: string }) {
  const names = SIDE_EFFECTS.filter((s) => sideEffects.includes(s.id)).map((s) => s.label);
  return (
    <div className="hidden print:block">
      <h1 className="text-3xl font-bold">WinterWise winter plan</h1>
      <p className="mt-1">{place} · {when}</p>
      <p className="mt-4 text-5xl font-bold">{status}</p>
      <p className="mt-4 font-bold">Side effects I selected:</p>
      <p>{names.length ? names.join(", ") : "None selected"}</p>
      <p className="mt-4 font-bold">Checklist</p>
      <ul className="mt-1 list-none">
        {tips.map((t) => (
          <li key={t.id} className="mt-2">
            ☐ {t.text}
            {sourcesOf(t).map((s) => <span key={s.sourceUrl} className="block text-sm">Source: {sourceLabel(s)} {s.sourceUrl}</span>)}
          </li>
        ))}
      </ul>
      <p className="mt-8 border-t pt-3 text-sm">
        Not medical advice. Contact your care team. Tips are general. Those without a source are still being reviewed.
      </p>
    </div>
  );
}
