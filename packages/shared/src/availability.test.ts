import { describe, expect, it } from "vitest";
import { updateAvailabilitySchema } from "./availability.js";
import { toMinutes, toTime } from "./time.js";

const day = (weekday: number, start: string, end: string) => ({ weekday, start, end });

function errorMessages(intervals: unknown): string[] {
  const result = updateAvailabilitySchema.safeParse({ intervals });
  return result.success ? [] : result.error.issues.map((i) => i.message);
}

describe("updateAvailabilitySchema", () => {
  it("accepts an empty schedule", () => {
    expect(errorMessages([])).toEqual([]);
  });

  it("accepts several ranges in one day, such as a lunch break", () => {
    expect(errorMessages([day(1, "09:00", "12:00"), day(1, "13:00", "17:00")])).toEqual([]);
  });

  it("accepts ranges that only touch", () => {
    expect(errorMessages([day(1, "09:00", "12:00"), day(1, "12:00", "14:00")])).toEqual([]);
  });

  it("accepts overlapping times on different days", () => {
    expect(errorMessages([day(1, "09:00", "12:00"), day(2, "11:00", "14:00")])).toEqual([]);
  });

  it("rejects an end time that is not after the start time", () => {
    expect(errorMessages([day(1, "17:00", "09:00")])).toContain(
      "End time must be after start time",
    );
    expect(errorMessages([day(1, "09:00", "09:00")])).toContain(
      "End time must be after start time",
    );
  });

  it("rejects overlapping ranges on the same day", () => {
    expect(errorMessages([day(1, "09:00", "12:00"), day(1, "11:00", "14:00")])).toContain(
      "Time ranges on the same day must not overlap",
    );
  });

  it("detects overlap no matter the order the ranges are sent in", () => {
    expect(errorMessages([day(1, "11:00", "14:00"), day(1, "09:00", "12:00")])).toContain(
      "Time ranges on the same day must not overlap",
    );
  });

  it.each(["9:00", "24:00", "12:60", "09:00:00", "abc", ""])(
    "rejects the time format %j",
    (bad) => {
      expect(errorMessages([day(1, bad, "17:00")])).toContain("Time must be in HH:mm format");
    },
  );

  it.each([0, 8, -1, 1.5])("rejects the weekday %s", (weekday) => {
    expect(errorMessages([day(weekday, "09:00", "17:00")]).length).toBeGreaterThan(0);
  });

  it("allows at most 50 intervals", () => {
    // Mỗi khoảng nằm ở một giờ khác nhau trong ngày nên không có khoảng nào chồng nhau
    const make = (count: number) =>
      Array.from({ length: count }, (_, i) => {
        const startMin = Math.floor(i / 7) * 60;
        return day((i % 7) + 1, toTime(startMin), toTime(startMin + 30));
      });
    expect(errorMessages(make(50))).toEqual([]);
    expect(errorMessages(make(51)).length).toBeGreaterThan(0);
  });
});

describe("time helpers", () => {
  it("converts between HH:mm and minutes", () => {
    expect(toMinutes("09:30")).toBe(570);
    expect(toTime(570)).toBe("09:30");
    expect(toTime(toMinutes("23:59"))).toBe("23:59");
  });

  it("returns NaN for an empty time", () => {
    expect(toMinutes("")).toBeNaN();
  });
});
