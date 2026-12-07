import { DateTime } from "luxon";
import { describe, expect, it } from "vitest";
import type { Interval } from "./availability.js";
import { generateSlots, type Slot } from "./slots.js";

const TZ = "Asia/Ho_Chi_Minh"; // UTC+7, không có giờ mùa hè
const MONDAY = "2026-12-07";
const TUESDAY = "2026-12-08";
const LONG_AGO = new Date("2020-01-01T00:00:00Z"); // "bây giờ" ở rất xa để không slot nào bị coi là quá khứ

const mon = (start: string, end: string): Interval => ({ weekday: 1, start, end });
const tue = (start: string, end: string): Interval => ({ weekday: 2, start, end });

// Gọi hàm với giá trị mặc định hợp lý, mỗi test chỉ ghi đè cái nó quan tâm
function slots(overrides: Partial<Parameters<typeof generateSlots>[0]> = {}) {
  return generateSlots({
    availability: [mon("09:00", "12:00")],
    timezone: TZ,
    slotMinutes: 30,
    date: MONDAY,
    now: LONG_AGO,
    ...overrides,
  });
}

// Giờ bắt đầu theo giờ địa phương của host, để đọc test cho dễ
const localStarts = (result: Slot[], zone = TZ) =>
  result.map((s) => DateTime.fromISO(s.start, { zone }).toFormat("HH:mm"));

describe("generateSlots: basic", () => {
  it("splits an availability range into back-to-back slots", () => {
    expect(localStarts(slots())).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]);
  });

  it("gives every slot the requested length", () => {
    const result = slots({ slotMinutes: 45 });
    for (const slot of result) {
      expect(Date.parse(slot.end) - Date.parse(slot.start)).toBe(45 * 60_000);
    }
  });

  it("only keeps slots that fit completely inside the range", () => {
    expect(localStarts(slots({ slotMinutes: 45 }))).toEqual(["09:00", "09:45", "10:30", "11:15"]);
    expect(localStarts(slots({ availability: [mon("09:00", "10:00")], slotMinutes: 45 }))).toEqual([
      "09:00",
    ]);
  });

  it("returns nothing when the range is shorter than one slot", () => {
    expect(slots({ availability: [mon("09:00", "09:20")] })).toEqual([]);
  });

  it("returns nothing on a weekday without availability", () => {
    expect(slots({ date: TUESDAY })).toEqual([]);
  });

  it("uses only the ranges of the requested weekday", () => {
    const availability = [mon("09:00", "10:00"), tue("14:00", "15:00")];
    expect(localStarts(slots({ availability, date: TUESDAY }))).toEqual(["14:00", "14:30"]);
  });

  it("handles several ranges on the same day, such as a lunch break", () => {
    const availability = [mon("09:00", "11:00"), mon("13:00", "15:00")];
    expect(localStarts(slots({ availability, slotMinutes: 60 }))).toEqual([
      "09:00",
      "10:00",
      "13:00",
      "14:00",
    ]);
  });

  it("returns slots sorted by start time whatever the order of the availability", () => {
    const availability = [mon("13:00", "14:00"), mon("09:00", "10:00")];
    expect(localStarts(slots({ availability, slotMinutes: 60 }))).toEqual(["09:00", "13:00"]);
  });

  it("returns UTC instants", () => {
    const [first] = slots();
    // 09:00 giờ Việt Nam (UTC+7) là 02:00 UTC
    expect(first).toEqual({
      start: "2026-12-07T02:00:00.000Z",
      end: "2026-12-07T02:30:00.000Z",
    });
  });

  it("reads the availability as wall-clock time in the host's time zone", () => {
    const [first] = slots({ timezone: "UTC" });
    expect(first.start).toBe("2026-12-07T09:00:00.000Z");
  });
});

describe("generateSlots: slots in the past", () => {
  it("drops slots that start before now", () => {
    const now = new Date("2026-12-07T03:10:00Z"); // 10:10 giờ Việt Nam
    expect(localStarts(slots({ now }))).toEqual(["10:30", "11:00", "11:30"]);
  });

  it("keeps a slot that starts exactly at now", () => {
    const now = new Date("2026-12-07T02:30:00Z"); // đúng 09:30 giờ Việt Nam
    expect(localStarts(slots({ now }))[0]).toBe("09:30");
  });

  it("returns nothing for a day that is entirely in the past", () => {
    expect(slots({ now: new Date("2026-12-08T00:00:00Z") })).toEqual([]);
  });
});

describe("generateSlots: invalid input", () => {
  it.each(["2026-12-07T10:00", "07/12/2026", "2026-13-01", "2026-02-30", ""])(
    "rejects the date %j",
    (date) => {
      expect(() => slots({ date })).toThrow();
    },
  );

  it("rejects an unknown time zone", () => {
    expect(() => slots({ timezone: "Mars/Phobos" })).toThrow();
  });

  it.each([0, -30, 12.5, Number.NaN])("rejects slotMinutes %s", (slotMinutes) => {
    expect(() => slots({ slotMinutes })).toThrow(RangeError);
  });
});