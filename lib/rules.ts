import rulesJson from "@/data/rules.json";
import { SIDE_EFFECTS, type SideEffectId } from "./profile";
import { describeCode, isFreezingPrecip } from "./weather";

export type Status = "GO" | "CAUTION" | "STAY IN";
export type Severity = "info" | "caution" | "stay";

type Metric = "feelsC" | "tempC" | "windKmh" | "precipMm" | "snow" | "freezingPrecip" | "fog" | "storm" | "isDay";
interface Clause { metric: Metric; op: "<=" | ">=" | "<" | ">" | "is"; value: number | boolean }

/** A public page a tip was compared with. `sourceReviewed` is the review date, or "published ..." if the page only shows that. */
export interface SourceRef { source: string; sourceUrl?: string; sourceTitle?: string; sourceReviewed?: string }

export interface Rule {
  id: string;
  sideEffect: SideEffectId | "any";
  condition: Clause[];
  severity: Severity;
  tip: string;
  source: string;
  /** SOURCE-CHECKED: the wording was compared with the linked page. It is NOT clinician-reviewed. */
  verify: "TODO-VERIFY" | "SOURCE-CHECKED";
  sourceUrl?: string;
  sourceTitle?: string;
  sourceReviewed?: string;
  /** Extra pages, when one page does not cover the whole tip. */
  moreSources?: SourceRef[];
  note?: string;
}

export const RULES = rulesJson as Rule[];

/** The weather facts the rules need. Works for current weather and any hourly point. */
export interface Conditions {
  tempC: number;
  feelsC: number;
  windKmh: number;
  precipMm: number;
  code: number;
  isDay?: boolean;
}

function metricValue(c: Conditions, m: Metric): number | boolean {
  const d = describeCode(c.code);
  switch (m) {
    case "snow": return d.snow;
    case "fog": return d.fog;
    case "storm": return d.storm;
    case "freezingPrecip": return isFreezingPrecip(c.code);
    case "isDay": return c.isDay ?? true;
    default: return c[m];
  }
}

function clauseMatches(c: Conditions, cl: Clause): boolean {
  const v = metricValue(c, cl.metric);
  if (cl.op === "is") return v === cl.value;
  const a = Number(v), b = Number(cl.value);
  switch (cl.op) {
    case "<=": return a <= b;
    case ">=": return a >= b;
    case "<": return a < b;
    default: return a > b;
  }
}

export interface Tip {
  id: string;
  text: string;
  severity: Severity;
  source: Rule["source"];
  verify: Rule["verify"];
  sourceUrl?: string;
  sourceTitle?: string;
  sourceReviewed?: string;
  moreSources?: SourceRef[];
}
export interface Evaluation { status: Status; tips: Tip[]; reason: string }

export const sourcesOf = (t: SourceRef & { moreSources?: SourceRef[] }): SourceRef[] => (t.sourceUrl ? [t, ...(t.moreSources ?? [])] : []);

export function sourceLabel(s: SourceRef): string {
  const name = s.source === "NCI" ? "National Cancer Institute" : s.source;
  const date = s.sourceReviewed ? ` (${s.sourceReviewed.startsWith("published") ? "" : "reviewed "}${s.sourceReviewed})` : "";
  return `${name}, ${s.sourceTitle}${date}`;
}

const RANK: Record<Severity, number> = { stay: 0, caution: 1, info: 2 };
const MAX_TIPS = 5;
const MIN_TIPS = 3;

const FALLBACK_TIPS: Tip[] = [
  { id: "fallback-plan", text: "Plan your trip, and check the weather again before you leave.", severity: "info", source: "Care team", verify: "TODO-VERIFY" },
  { id: "fallback-care", text: "If anything feels wrong, stop and contact your care team.", severity: "info", source: "Care team", verify: "TODO-VERIFY" },
  { id: "fallback-warm", text: "Dress warmly and bring a warm drink.", severity: "info", source: "Care team", verify: "TODO-VERIFY" },
];

export function evaluate(sideEffects: SideEffectId[], c: Conditions): Evaluation {
  const active = new Set<string>(["any", ...sideEffects]);
  const hits = RULES.filter((r) => active.has(r.sideEffect) && r.condition.every((cl) => clauseMatches(c, cl)));

  const status: Status = hits.some((r) => r.severity === "stay")
    ? "STAY IN"
    : hits.some((r) => r.severity === "caution")
      ? "CAUTION"
      : "GO";

  // Most serious first; personalised (non-"any") rules before general ones at equal severity.
  const sorted = [...hits].sort(
    (a, b) => RANK[a.severity] - RANK[b.severity] || Number(a.sideEffect === "any") - Number(b.sideEffect === "any"),
  );
  const tips: Tip[] = sorted
    .slice(0, MAX_TIPS)
    .map((r) => ({
      id: r.id, text: r.tip, severity: r.severity, source: r.source, verify: r.verify,
      sourceUrl: r.sourceUrl, sourceTitle: r.sourceTitle, sourceReviewed: r.sourceReviewed, moreSources: r.moreSources,
    }));
  for (const f of FALLBACK_TIPS) if (tips.length < MIN_TIPS) tips.push(f);

  const reason =
    status === "GO" ? "Conditions look gentle for you right now."
    : status === "CAUTION" ? "Take it slowly and follow the steps below."
    : "Today's weather is a lot for you. Staying in is the safest choice.";
  return { status, tips, reason };
}

/** Rank a candidate hour: lower is better. */
function discomfort(c: Conditions, status: Status): number {
  const s = status === "GO" ? 0 : status === "CAUTION" ? 1000 : 2000;
  return s + Math.max(0, 15 - c.feelsC) * 3 + c.windKmh + c.precipMm * 20;
}

export interface BestHour { time: string; hour: number; status: Status; feelsC: number }

/** Best hour to go out between 8am and 6pm, from now on. Null if none remain. */
export function bestHour(
  sideEffects: SideEffectId[],
  hours: { time: string; hour: number; tempC: number; feelsC: number; windKmh: number; precipMm: number; code: number }[],
): BestHour | null {
  let best: { h: (typeof hours)[number]; score: number; status: Status } | null = null;
  const day = hours[0]?.time.slice(0, 10);
  for (const h of hours) {
    if (h.time.slice(0, 10) !== day || h.hour < 8 || h.hour > 17) continue;
    const { status } = evaluate(sideEffects, { ...h, isDay: true });
    const score = discomfort(h, status);
    if (!best || score < best.score) best = { h, score, status };
  }
  return best ? { time: best.h.time, hour: best.h.hour, status: best.status, feelsC: best.h.feelsC } : null;
}

// ---- "Why this status?" -------------------------------------------------

type UnitsArg = "F" | "C";
const tt = (c: number, u: UnitsArg) => (u === "F" ? `${Math.round((c * 9) / 5 + 32)}°F` : `${c}°C`);
const ww = (k: number, u: UnitsArg) => (u === "F" ? `${Math.round(k * 0.621371)} mph` : `${k} km/h`);
const pp = (m: number, u: UnitsArg) => (u === "F" ? `${(m / 25.4).toFixed(2)} in` : `${m} mm`);
const METRIC_TEXT: Record<Metric, (op: Clause["op"], v: number | boolean, u: UnitsArg) => string> = {
  feelsC: (op, v, u) => `Feels-like temperature is ${tt(v as number, u)} ${op === "<=" || op === "<" ? "or colder" : "or warmer"}`,
  tempC: (op, v, u) => `Air temperature is ${tt(v as number, u)} ${op === "<=" || op === "<" ? "or colder" : "or warmer"}`,
  windKmh: (op, v, u) => `Wind is ${ww(v as number, u)} ${op === ">=" || op === ">" ? "or stronger" : "or lighter"}`,
  precipMm: (op, v, u) => `Precipitation is ${pp(v as number, u)} ${op === ">=" || op === ">" ? "or more" : "or less"}`,
  snow: (_o, v) => (v ? "It is snowing" : "It is not snowing"),
  freezingPrecip: (_o, v) => (v ? "Freezing rain or drizzle is falling" : "No freezing rain"),
  fog: (_o, v) => (v ? "It is foggy" : "It is not foggy"),
  storm: (_o, v) => (v ? "There is a thunderstorm" : "No thunderstorm"),
  isDay: (_o, v) => (v ? "It is daytime" : "It is night"),
};

export function describeClause(cl: Clause, u: UnitsArg = "C"): string {
  return METRIC_TEXT[cl.metric](cl.op, cl.value, u);
}

export interface Reason {
  id: string;
  severity: Severity;
  /** e.g. "Because you chose: Numbness or neuropathy" or "For everyone" */
  who: string;
  when: string[];
  tip: string;
}

/** Which rules fired, in plain words. Used by the "Why this status?" panel. */
export function explain(sideEffects: SideEffectId[], c: Conditions, u: UnitsArg = "C"): Reason[] {
  const active = new Set<string>(["any", ...sideEffects]);
  const label = (id: string) => SIDE_EFFECTS.find((s) => s.id === id)?.label ?? id;
  return RULES.filter((r) => active.has(r.sideEffect) && r.condition.every((cl) => clauseMatches(c, cl)))
    .sort((a, b) => RANK[a.severity] - RANK[b.severity])
    .map((r) => ({
      id: r.id,
      severity: r.severity,
      who: r.sideEffect === "any" ? "For everyone" : `Because you chose: ${label(r.sideEffect)}`,
      when: r.condition.map((cl) => describeClause(cl, u)),
      tip: r.tip,
    }));
}


// ---- week ahead ---------------------------------------------------------

export interface DayOutlook {
  date: string; // "2026-12-18"
  status: Status; // the most serious daytime (8am-5pm) status that day
  goHours: number; // how many daytime hours are GO
  bestHour: number | null;
  minFeelsC: number;
  maxFeelsC: number;
}

/** One summary per day, from hourly data. Today only counts hours that are left. */
export function weekOutlook(sideEffects: SideEffectId[], hours: (Conditions & { time: string; hour: number })[], nowIso: string): DayOutlook[] {
  const byDay = new Map<string, typeof hours>();
  for (const h of hours) {
    const d = h.time.slice(0, 10);
    byDay.set(d, [...(byDay.get(d) ?? []), h]);
  }
  const order: Record<Status, number> = { GO: 0, CAUTION: 1, "STAY IN": 2 };
  const out: DayOutlook[] = [];
  for (const [date, hs] of byDay) {
    let day = hs.filter((h) => h.hour >= 8 && h.hour <= 17 && h.time >= nowIso);
    if (day.length === 0) day = hs.filter((h) => h.hour >= 8 && h.hour <= 17);
    if (day.length === 0) continue;
    let worst: Status = "GO", go = 0, best: { hour: number; score: number } | null = null;
    for (const h of day) {
      const { status } = evaluate(sideEffects, { ...h, isDay: true });
      if (order[status] > order[worst]) worst = status;
      if (status === "GO") go++;
      const score = discomfort(h, status);
      if (!best || score < best.score) best = { hour: h.hour, score };
    }
    const fl = hs.map((h) => h.feelsC);
    out.push({ date, status: worst, goHours: go, bestHour: best?.hour ?? null, minFeelsC: Math.min(...fl), maxFeelsC: Math.max(...fl) });
  }
  return out.slice(0, 7);
}
