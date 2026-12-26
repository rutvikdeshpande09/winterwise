import { describe, expect, it } from "vitest";
import { RULES, bestHour, evaluate, explain, weekOutlook, type Conditions, sourcesOf } from "../lib/rules";
import { decodeShare, encodeShare, shareUrl, tokenFromLocation } from "../lib/share";
import { fmtPrecip, fmtTemp, fmtTempAlt, fmtWind } from "../lib/units";

const mild: Conditions = { tempC: 12, feelsC: 11, windKmh: 8, precipMm: 0, code: 1, isDay: true };
const brutal: Conditions = { tempC: -18, feelsC: -26, windKmh: 38, precipMm: 1.8, code: 75, isDay: false };

describe("rules engine", () => {
  it("every rule is labelled and sourced honestly", () => {
    for (const r of RULES) {
      expect(["OncoLink", "NCI", "CDC", "National Weather Service", "Memorial Sloan Kettering", "Wilmot Cancer Institute", "Northwestern Medicine", "Roswell Park", "Care team"]).toContain(r.source);
      expect(["TODO-VERIFY", "SOURCE-CHECKED"]).toContain(r.verify);
      const sources = sourcesOf(r);
      expect(sources.length > 0).toBe(r.verify === "SOURCE-CHECKED");
      for (const s of sources) {
        expect(s.sourceUrl).toMatch(/^https:\/\/www\.(oncolink\.org|cancer\.gov|cdc\.gov|weather\.gov|mskcc\.org|urmc\.rochester\.edu|nm\.org|roswellpark\.org)\//);
        expect(s.sourceTitle).toBeTruthy();
      }
    }
  });
  it("mild weather is GO and extreme cold is STAY IN", () => {
    expect(evaluate([], mild).status).toBe("GO");
    expect(evaluate(["neuropathy"], brutal).status).toBe("STAY IN");
  });
  it("always gives 3 to 5 tips", () => {
    for (const c of [mild, brutal]) {
      const n = evaluate(["cold", "fatigue"], c).tips.length;
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(5);
    }
  });
  it("explain lists only rules that match", () => {
    const why = explain(["neuropathy"], brutal, "F");
    expect(why.length).toBeGreaterThan(0);
    expect(why.some((r) => r.when.join(" ").includes("°F"))).toBe(true);
    expect(explain([], mild).filter((r) => r.severity !== "info")).toHaveLength(0);
  });
  it("bestHour picks a daytime hour", () => {
    const hours = Array.from({ length: 24 }, (_, h) => ({
      time: `2026-12-19T${String(h).padStart(2, "0")}:00`, hour: h, precipProb: 0, isDay: h > 7 && h < 17,
      ...(h === 13 ? mild : { ...mild, feelsC: -12, tempC: -9 }),
    }));
    expect(bestHour([], hours)?.hour).toBe(13);
  });
  it("weekOutlook gives one entry per day, worst daytime status", () => {
    const hrs = [0, 1].flatMap((d) =>
      Array.from({ length: 24 }, (_, h) => ({
        time: `2026-12-${19 + d}T${String(h).padStart(2, "0")}:00`, hour: h, ...(d === 0 ? mild : brutal),
      })),
    );
    const w = weekOutlook([], hrs, "2026-12-19T00:00");
    expect(w).toHaveLength(2);
    expect(w[0].status).toBe("GO");
    expect(w[1].status).toBe("STAY IN");
  });
});

describe("share link", () => {
  const p = { s: "CAUTION" as const, c: ["Wear gloves", "Keep it short"], t: "2026-12-19T10:00" };
  it("round-trips and survives both query and legacy hash", () => {
    const tok = encodeShare(p);
    expect(decodeShare(tok)).toEqual(p);
    const url = new URL(shareUrl("https://x.test", p));
    expect(tokenFromLocation(url.search, "")).toBe(tok);
    expect(tokenFromLocation("", "#" + tok)).toBe(tok);
  });
  it("rejects garbage", () => {
    expect(decodeShare("not-a-token")).toBeNull();
    expect(decodeShare("")).toBeNull();
  });
});

describe("units", () => {
  it("converts", () => {
    expect(fmtTemp(0, "F")).toBe("32°F");
    expect(fmtTemp(-40, "F")).toBe("-40°F");
    expect(fmtTemp(20, "C")).toBe("20°C");
    expect(fmtTempAlt(0, "F")).toBe("0°C");
    expect(fmtWind(100, "F")).toBe("62 mph");
    expect(fmtPrecip(25.4, "F")).toBe("1.00 in");
  });
});
