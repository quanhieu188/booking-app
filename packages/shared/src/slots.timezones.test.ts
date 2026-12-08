import { DateTime } from "luxon";
import { describe, expect, it } from "vitest";
import type { Interval } from "./availability.js";
import { generateSlots, type Slot } from "./slots.js";

const UTC = "UTC";
const HCMC = "Asia/Ho_Chi_Minh"; // UTC+7, không có giờ mùa hè
const NY = "America/New_York"; // đổi giờ: 8/3/2026 (tới) và 1/11/2026 (lùi)
const LONDON = "Europe/London"; // đổi giờ: 29/3/2026 (tới) và 25/10/2026 (lùi)
const SYDNEY = "Australia/Sydney"; // bán cầu nam: đổi giờ 5/4/2026 (lùi) và 4/10/2026 (tới)
const LONG_AGO = new Date("2020-01-01T00:00:00Z");

const every = (weekday: number, start: string, end: string): Interval => ({ weekday, start, end });

// Mặc định: host ở UTC, buổi hẹn 60 phút, "bây giờ" ở rất xa
function slots(overrides: Partial<Parameters<typeof generateSlots>[0]> = {}) {
  return generateSlots({
    availability: [],
    timezone: UTC,
    slotMinutes: 60,
    date: "2026-12-07",
    now: LONG_AGO,
    ...overrides,
  });
}

const starts = (result: Slot[]) => result.map((s) => s.start);
const localStarts = (result: Slot[], zone: string) =>
  result.map((s) => DateTime.fromISO(s.start, { zone }).toFormat("HH:mm"));

describe("generateSlots: daylight saving time in the host's time zone", () => {
  it("keeps 09:00 meaning 09:00 on both sides of New York's spring-forward change", () => {
    const availability = [every(1, "09:00", "10:00")]; // Thứ Hai
    // Đổi giờ xảy ra vào Chủ Nhật 8/3/2026, giữa hai ngày Thứ Hai này
    expect(starts(slots({ availability, timezone: NY, date: "2026-03-02" }))).toEqual([
      "2026-03-02T14:00:00.000Z", // EST, UTC-5
    ]);
    expect(starts(slots({ availability, timezone: NY, date: "2026-03-09" }))).toEqual([
      "2026-03-09T13:00:00.000Z", // EDT, UTC-4
    ]);
  });

  it("keeps 09:00 meaning 09:00 on both sides of London's spring-forward change", () => {
    const availability = [every(1, "09:00", "10:00")];
    expect(starts(slots({ availability, timezone: LONDON, date: "2026-03-23" }))).toEqual([
      "2026-03-23T09:00:00.000Z", // GMT
    ]);
    expect(starts(slots({ availability, timezone: LONDON, date: "2026-03-30" }))).toEqual([
      "2026-03-30T08:00:00.000Z", // BST, UTC+1
    ]);
  });

  it("works in the southern hemisphere, where daylight saving ends in April", () => {
    const availability = [every(1, "09:00", "10:00")];
    expect(starts(slots({ availability, timezone: SYDNEY, date: "2026-03-30" }))).toEqual([
      "2026-03-29T22:00:00.000Z", // AEDT, UTC+11
    ]);
    expect(starts(slots({ availability, timezone: SYDNEY, date: "2026-04-06" }))).toEqual([
      "2026-04-05T23:00:00.000Z", // AEST, UTC+10
    ]);
  });

  it("only offers the real hours on the day clocks jump forward", () => {
    // Chủ Nhật 8/3/2026 ở New York: 02:00 nhảy thẳng thành 03:00
    const result = slots({
      availability: [every(7, "01:00", "04:00")],
      timezone: NY,
      date: "2026-03-08",
    });

    expect(starts(result)).toEqual(["2026-03-08T06:00:00.000Z", "2026-03-08T07:00:00.000Z"]);
    expect(localStarts(result, NY)).toEqual(["01:00", "03:00"]); // không có slot 02:00
  });

  it("offers every real hour on the day clocks go back", () => {
    // Chủ Nhật 1/11/2026 ở New York: 02:00 lùi về 01:00, nên giờ 01:00 xảy ra hai lần
    const result = slots({
      availability: [every(7, "00:00", "03:00")],
      timezone: NY,
      date: "2026-11-01",
    });

    expect(starts(result)).toEqual([
      "2026-11-01T04:00:00.000Z", // 00:00 EDT
      "2026-11-01T05:00:00.000Z", // 01:00 EDT
      "2026-11-01T06:00:00.000Z", // 01:00 EST (lần thứ hai)
      "2026-11-01T07:00:00.000Z", // 02:00 EST
    ]);
  });

  it("keeps a daytime slot on the day clocks go back at its normal wall-clock time", () => {
    const result = slots({
      availability: [every(7, "09:00", "10:00")],
      timezone: NY,
      date: "2026-11-01",
    });

    expect(starts(result)).toEqual(["2026-11-01T14:00:00.000Z"]); // 09:00 EST
  });
});

describe("generateSlots: viewer in a different time zone", () => {
  it("shows a Vietnamese Monday morning to a New York viewer as Sunday evening", () => {
    const availability = [every(1, "09:00", "11:00")]; // Thứ Hai theo giờ Việt Nam

    const sunday = slots({ availability, timezone: HCMC, viewerTimezone: NY, date: "2026-12-06" });
    expect(starts(sunday)).toEqual(["2026-12-07T02:00:00.000Z", "2026-12-07T03:00:00.000Z"]);
    expect(localStarts(sunday, NY)).toEqual(["21:00", "22:00"]);

    const monday = slots({ availability, timezone: HCMC, viewerTimezone: NY, date: "2026-12-07" });
    expect(monday).toEqual([]);
  });

  it("shows the same slots to a viewer ahead of the host on the same calendar day", () => {
    const availability = [every(1, "09:00", "11:00")];

    const monday = slots({ availability, timezone: HCMC, viewerTimezone: SYDNEY, date: "2026-12-07" });
    expect(localStarts(monday, SYDNEY)).toEqual(["13:00", "14:00"]); // Sydney đang UTC+11

    const sunday = slots({ availability, timezone: HCMC, viewerTimezone: SYDNEY, date: "2026-12-06" });
    expect(sunday).toEqual([]);
  });

  it("splits one range between two days for a viewer far from the host, with no overlap", () => {
    const availability = [every(1, "15:00", "19:00")]; // Thứ Hai theo UTC, 4 slot

    const monday = slots({ availability, viewerTimezone: HCMC, date: "2026-12-07" });
    const tuesday = slots({ availability, viewerTimezone: HCMC, date: "2026-12-08" });

    expect(localStarts(monday, HCMC)).toEqual(["22:00", "23:00"]);
    expect(localStarts(tuesday, HCMC)).toEqual(["00:00", "01:00"]);
    expect(new Set([...starts(monday), ...starts(tuesday)]).size).toBe(4);
  });

  it("gives a slot that starts exactly at the viewer's midnight to the new day", () => {
    const availability = [every(1, "17:00", "18:00")]; // 17:00 UTC = 00:00 Thứ Ba ở HCMC

    expect(slots({ availability, viewerTimezone: HCMC, date: "2026-12-07" })).toEqual([]);
    expect(starts(slots({ availability, viewerTimezone: HCMC, date: "2026-12-08" }))).toEqual([
      "2026-12-07T17:00:00.000Z",
    ]);
  });

  it("converts the host's 09:00 to the viewer's local time on both sides of the host's DST change", () => {
    const availability = [every(1, "09:00", "10:00")];

    const before = slots({ availability, timezone: NY, viewerTimezone: LONDON, date: "2026-03-02" });
    const after = slots({ availability, timezone: NY, viewerTimezone: LONDON, date: "2026-03-09" });

    expect(localStarts(before, LONDON)).toEqual(["14:00"]);
    expect(localStarts(after, LONDON)).toEqual(["13:00"]); // London chưa đổi giờ, New York đã đổi
  });

  it("treats the viewer's 23-hour day as one day, without losing or duplicating slots", () => {
    // 8/3/2026 ở New York chỉ có 23 giờ. Host ở UTC rảnh cả Chủ Nhật: 23 slot
    const availability = [every(7, "00:00", "23:00")];

    const saturday = slots({ availability, viewerTimezone: NY, date: "2026-03-07" });
    const sunday = slots({ availability, viewerTimezone: NY, date: "2026-03-08" });

    expect(saturday).toHaveLength(5); // 00:00Z - 04:00Z của Chủ Nhật UTC vẫn là Thứ Bảy ở New York
    expect(sunday).toHaveLength(18);
    expect(new Set([...starts(saturday), ...starts(sunday)]).size).toBe(23);
  });

  it("returns the same slots with or without a viewer time zone equal to the host's", () => {
    const availability = [every(1, "09:00", "12:00")];

    const implicit = slots({ availability, timezone: HCMC, date: "2026-12-07" });
    const explicit = slots({ availability, timezone: HCMC, viewerTimezone: HCMC, date: "2026-12-07" });

    expect(explicit).toEqual(implicit);
  });

  it("rejects an unknown viewer time zone", () => {
    expect(() => slots({ viewerTimezone: "Mars/Phobos" })).toThrow();
  });
});