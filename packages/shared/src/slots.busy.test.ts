import { DateTime } from "luxon";
import { describe, expect, it } from "vitest";
import type { Interval } from "./availability.js";
import { generateSlots, type Slot } from "./slots.js";

const HCMC = "Asia/Ho_Chi_Minh"; // UTC+7
const NY = "America/New_York";
const LONG_AGO = new Date("2020-01-01T00:00:00Z");

const every = (weekday: number, start: string, end: string): Interval => ({ weekday, start, end });

// Mặc định: Thứ Hai 7/12/2026, host ở Việt Nam rảnh 09:00-12:00, buổi hẹn 30 phút
function slots(overrides: Partial<Parameters<typeof generateSlots>[0]> = {}) {
  return generateSlots({
    availability: [every(1, "09:00", "12:00")],
    timezone: HCMC,
    slotMinutes: 30,
    date: "2026-12-07",
    now: LONG_AGO,
    ...overrides,
  });
}

// Đổi "giờ trong ngày 7/12 ở Việt Nam" thành chuỗi UTC cho dễ đọc
const at = (hhmm: string, date = "2026-12-07") =>
  DateTime.fromISO(`${date}T${hhmm}`, { zone: HCMC }).toUTC().toISO()!;

const busy = (from: string, to: string) => ({ start: at(from), end: at(to) });

const localStarts = (result: Slot[], zone = HCMC) =>
  result.map((s) => DateTime.fromISO(s.start, { zone }).toFormat("HH:mm"));

const ALL = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"];

describe("generateSlots: booked periods", () => {
  it("returns every slot when nothing is booked", () => {
    expect(localStarts(slots())).toEqual(ALL);
    expect(localStarts(slots({ busy: [] }))).toEqual(ALL);
  });

  it("removes the slot that is booked", () => {
    expect(localStarts(slots({ busy: [busy("09:30", "10:00")] }))).toEqual([
      "09:00",
      "10:00",
      "10:30",
      "11:00",
      "11:30",
    ]);
  });

  it("removes several booked slots and keeps the others", () => {
    const result = slots({ busy: [busy("09:00", "09:30"), busy("11:00", "11:30")] });
    expect(localStarts(result)).toEqual(["09:30", "10:00", "10:30", "11:30"]);
  });

  it("accepts Date objects as well as ISO strings", () => {
    const period = { start: new Date(at("09:30")), end: new Date(at("10:00")) };
    expect(localStarts(slots({ busy: [period] }))).toEqual(
      localStarts(slots({ busy: [busy("09:30", "10:00")] })),
    );
  });

  it("does not block a slot that only touches a booking", () => {
    // Booking 09:30-10:30: slot 09:00-09:30 kết thúc đúng lúc booking bắt đầu,
    // slot 10:30-11:00 bắt đầu đúng lúc booking kết thúc
    expect(localStarts(slots({ busy: [busy("09:30", "10:30")] }))).toEqual([
      "09:00",
      "10:30",
      "11:00",
      "11:30",
    ]);
  });

  it("blocks every slot that a booking partly overlaps", () => {
    // Booking 09:15-09:45 chạm vào cả slot 09:00-09:30 lẫn 09:30-10:00
    expect(localStarts(slots({ busy: [busy("09:15", "09:45")] }))).toEqual([
      "10:00",
      "10:30",
      "11:00",
      "11:30",
    ]);
  });

  it("blocks all the slots covered by a long booking", () => {
    expect(localStarts(slots({ busy: [busy("09:00", "11:00")] }))).toEqual(["11:00", "11:30"]);
  });

  it("returns nothing when the whole range is booked", () => {
    expect(slots({ busy: [busy("08:00", "13:00")] })).toEqual([]);
  });

  it("still blocks old bookings after the host changes the meeting length", () => {
    // Booking 30 phút lúc 09:00 được tạo từ trước. Host đổi sang buổi 60 phút.
    // Slot 09:00-10:00 đè lên booking đó nên phải bị loại; chỉ so giờ bắt đầu thì sẽ bỏ sót ca này.
    const result = slots({ slotMinutes: 60, busy: [busy("09:00", "09:30")] });
    expect(localStarts(result)).toEqual(["10:00", "11:00"]);
  });

  it("ignores bookings that are on another day", () => {
    const otherDay = { start: at("09:00", "2026-12-08"), end: at("12:00", "2026-12-08") };
    expect(localStarts(slots({ busy: [otherDay] }))).toEqual(ALL);
  });

  it("treats booked periods as absolute time, whatever time zone the viewer is in", () => {
    // Slot 09:00-10:00 và 10:00-11:00 ở Việt Nam hiện ra là 21:00 và 22:00 Chủ Nhật ở New York
    const result = slots({
      availability: [every(1, "09:00", "11:00")],
      slotMinutes: 60,
      viewerTimezone: NY,
      date: "2026-12-06",
      busy: [busy("09:00", "10:00")],
    });
    expect(localStarts(result, NY)).toEqual(["22:00"]);
  });

  it("handles duplicate and overlapping booked periods", () => {
    const result = slots({
      busy: [busy("09:00", "10:00"), busy("09:00", "10:00"), busy("09:30", "10:30")],
    });
    expect(localStarts(result)).toEqual(["10:30", "11:00", "11:30"]);
  });
});

describe("generateSlots: invalid booked periods", () => {
  it("rejects a booked period with an invalid date", () => {
    expect(() => slots({ busy: [{ start: "not a date", end: at("10:00") }] })).toThrow();
    expect(() => slots({ busy: [{ start: at("09:00"), end: new Date("nope") }] })).toThrow();
  });

  it("rejects a booked period that does not end after it starts", () => {
    expect(() => slots({ busy: [busy("10:00", "09:00")] })).toThrow(RangeError);
    expect(() => slots({ busy: [busy("10:00", "10:00")] })).toThrow(RangeError);
  });
});