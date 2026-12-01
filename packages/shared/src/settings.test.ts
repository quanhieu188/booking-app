import { describe, expect, it } from "vitest";
import { slugSchema, timezoneSchema, updateSettingsSchema } from "./settings.js";

describe("slugSchema", () => {
  it.each(["abc", "quan-hieu", "hieu-2026", "a1b", "a".repeat(30)])("accepts %s", (slug) => {
    expect(slugSchema.safeParse(slug).success).toBe(true);
  });

  it("trims and lowercases", () => {
    expect(slugSchema.parse("  Quan-Hieu ")).toBe("quan-hieu");
  });

  it.each(["ab", "-abc", "abc-", "a--b", "a b", "héllo", "under_score", "a".repeat(31)])(
    "rejects %s",
    (slug) => {
      expect(slugSchema.safeParse(slug).success).toBe(false);
    },
  );

  it.each(["login", "Dashboard", "SETTINGS"])("rejects the reserved word %s", (slug) => {
    const result = slugSchema.safeParse(slug);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toMatch(/reserved/);
  });
});

describe("timezoneSchema", () => {
  it.each(["Asia/Ho_Chi_Minh", "UTC", "America/New_York", "Europe/London"])(
    "accepts %s",
    (tz) => {
      expect(timezoneSchema.safeParse(tz).success).toBe(true);
    },
  );

  it.each(["Mars/Phobos", "not a zone", ""])("rejects %j", (tz) => {
    expect(timezoneSchema.safeParse(tz).success).toBe(false);
  });
});

describe("updateSettingsSchema", () => {
  it("rejects an empty update", () => {
    expect(updateSettingsSchema.safeParse({}).success).toBe(false);
  });

  it("accepts a single field", () => {
    expect(updateSettingsSchema.safeParse({ slotMinutes: 45 }).success).toBe(true);
  });

  it.each([15, 30, 45, 60])("accepts %i minutes", (slotMinutes) => {
    expect(updateSettingsSchema.safeParse({ slotMinutes }).success).toBe(true);
  });

  it("rejects a meeting length that is not offered", () => {
    expect(updateSettingsSchema.safeParse({ slotMinutes: 20 }).success).toBe(false);
  });

  it("drops fields it does not know, so email cannot be changed through this schema", () => {
    expect(updateSettingsSchema.parse({ slug: "abc", email: "x@y.com" })).toEqual({ slug: "abc" });
  });
});