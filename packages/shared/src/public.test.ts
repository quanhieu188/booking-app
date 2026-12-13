import { describe, expect, it } from "vitest";
import { slotsQuerySchema } from "./public.js";

describe("slotsQuerySchema", () => {
  it("accepts a date on its own", () => {
    expect(slotsQuerySchema.parse({ date: "2030-01-07" })).toEqual({ date: "2030-01-07" });
  });

  it("accepts a date with a time zone", () => {
    const parsed = slotsQuerySchema.parse({ date: "2030-01-07", tz: "America/New_York" });
    expect(parsed.tz).toBe("America/New_York");
  });

  it.each(["", "2030-1-7", "07-01-2030", "2030-02-30", "2030-13-01", "2030-01-07T10:00"])(
    "rejects the date %j",
    (date) => {
      expect(slotsQuerySchema.safeParse({ date }).success).toBe(false);
    },
  );

  it("rejects a missing date", () => {
    expect(slotsQuerySchema.safeParse({}).success).toBe(false);
  });

  it("rejects an unknown or empty time zone", () => {
    expect(slotsQuerySchema.safeParse({ date: "2030-01-07", tz: "Mars/Phobos" }).success).toBe(false);
    expect(slotsQuerySchema.safeParse({ date: "2030-01-07", tz: "" }).success).toBe(false);
  });

  it("rejects a date repeated in the query string, which arrives as an array", () => {
    expect(slotsQuerySchema.safeParse({ date: ["2030-01-07", "2030-01-08"] }).success).toBe(false);
  });
});