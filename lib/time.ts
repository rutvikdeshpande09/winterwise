export const ampm = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "am" : "pm"}`;

/** "Now", "3pm" or "Tomorrow 2am" for an hourly point. */
export function hourName(time: string, idx: number, todayKey: string): string {
  if (idx === 0) return "Now";
  const label = ampm(Number(time.slice(11, 13)));
  return time.slice(0, 10) === todayKey ? label : `Tomorrow ${label}`;
}
