import { describe, expect, it } from "vitest";
import { getDayWindow } from "./slots.js";

const iso = (d: Date) => d.toISOString();
const hours = (w: { start: Date; end: Date }) => (w.end.getTime() - w.start.getTime()) / 3_600_000;

describe("getDayWindow", () => {
  it("returns midnight to midnight in the given time zone, as instants", () => {
    const w = getDayWindow("2026-12-07", "Asia/Ho_Chi_Minh");

    expect(iso(w.start)).toBe("2026-12-06T17:00:00.000Z");
    expect(iso(w.end)).toBe("2026-12-07T17:00:00.000Z");
  });

  it("is 23 hours long on the day clocks jump forward", () => {
    const w = getDayWindow("2026-03-08", "America/New_York");

    expect(iso(w.start)).toBe("2026-03-08T05:00:00.000Z");
    expect(iso(w.end)).toBe("2026-03-09T04:00:00.000Z");
    expect(hours(w)).toBe(23);
  });

  it("is 25 hours long on the day clocks go back", () => {
    const w = getDayWindow("2026-11-01", "America/New_York");

    expect(iso(w.start)).toBe("2026-11-01T04:00:00.000Z");
    expect(iso(w.end)).toBe("2026-11-02T05:00:00.000Z");
    expect(hours(w)).toBe(25);
  });

  it("rejects a malformed date and an unknown time zone", () => {
    expect(() => getDayWindow("2026-12-07T10:00", "UTC")).toThrow();
    expect(() => getDayWindow("2026-02-30", "UTC")).toThrow();
    expect(() => getDayWindow("2026-12-07", "Mars/Phobos")).toThrow();
  });
});