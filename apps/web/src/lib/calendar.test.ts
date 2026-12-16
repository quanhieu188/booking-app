import { describe, expect, it } from "vitest";
import {
  WEEKDAY_LABELS,
  addMonths,
  buildMonthGrid,
  compareMonths,
  daysInMonth,
  formatDateLong,
  monthLabel,
  monthOf,
  parseDateString,
  toDateString,
  todayIn,
} from "./calendar";

const dates = (week: { date: string }[]) => week.map((cell) => cell.date);
const inMonthFlags = (week: { inMonth: boolean }[]) => week.map((cell) => cell.inMonth);

describe("date strings", () => {
  it("pads the month and the day", () => {
    expect(toDateString(2026, 3, 5)).toBe("2026-03-05");
  });

  it("parses a date string back into its parts", () => {
    expect(parseDateString("2026-03-05")).toEqual({ year: 2026, month: 3, day: 5 });
    expect(monthOf("2026-03-05")).toEqual({ year: 2026, month: 3 });
  });

  it("formats a date for people and screen readers", () => {
    expect(formatDateLong("2026-12-07")).toBe("Monday, December 7, 2026");
    expect(monthLabel({ year: 2026, month: 12 })).toBe("December 2026");
  });
});

describe("daysInMonth", () => {
  it.each([
    [2026, 1, 31],
    [2026, 4, 30],
    [2026, 12, 31],
    [2026, 2, 28],
    [2028, 2, 29], // năm nhuận
    [2100, 2, 28], // chia hết cho 100 nhưng không chia hết cho 400: không nhuận
    [2000, 2, 29], // chia hết cho 400: nhuận
  ])("%i-%i has %i days", (year, month, expected) => {
    expect(daysInMonth(year, month)).toBe(expected);
  });
});

describe("addMonths and compareMonths", () => {
  it.each([
    [{ year: 2026, month: 12 }, 1, { year: 2027, month: 1 }],
    [{ year: 2027, month: 1 }, -1, { year: 2026, month: 12 }],
    [{ year: 2026, month: 12 }, 13, { year: 2028, month: 1 }],
    [{ year: 2026, month: 3 }, -3, { year: 2025, month: 12 }],
    [{ year: 2026, month: 1 }, -12, { year: 2025, month: 1 }],
    [{ year: 2026, month: 6 }, 0, { year: 2026, month: 6 }],
  ])("moves %j by %i months", (start, delta, expected) => {
    expect(addMonths(start, delta)).toEqual(expected);
  });

  it("compares months across years", () => {
    expect(compareMonths({ year: 2027, month: 1 }, { year: 2026, month: 12 })).toBeGreaterThan(0);
    expect(compareMonths({ year: 2026, month: 12 }, { year: 2027, month: 1 })).toBeLessThan(0);
    expect(compareMonths({ year: 2026, month: 12 }, { year: 2026, month: 12 })).toBe(0);
  });
});

describe("buildMonthGrid", () => {
  it("starts the week on Monday", () => {
    expect(WEEKDAY_LABELS).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  });

  it("fills the days before the 1st with the end of the previous month (December 2026)", () => {
    const weeks = buildMonthGrid(2026, 12); // 1/12/2026 là Thứ Ba

    expect(weeks).toHaveLength(5);
    expect(dates(weeks[0])).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
    expect(inMonthFlags(weeks[0])).toEqual([false, true, true, true, true, true, true]);
  });

  it("fills the days after the end of the month with the start of the next (December 2026)", () => {
    const weeks = buildMonthGrid(2026, 12);

    expect(dates(weeks[4])).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
    expect(inMonthFlags(weeks[4])).toEqual([true, true, true, true, false, false, false]);
  });

  it("crosses into the previous year (January 2027)", () => {
    const weeks = buildMonthGrid(2027, 1); // 1/1/2027 là Thứ Sáu

    expect(dates(weeks[0])).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
  });

  it("needs only four weeks when the month starts on a Monday and has 28 days (February 2027)", () => {
    const weeks = buildMonthGrid(2027, 2);

    expect(weeks).toHaveLength(4);
    expect(weeks.flat().every((cell) => cell.inMonth)).toBe(true);
  });

  it("needs six weeks when the month starts late in the week (August 2026)", () => {
    const weeks = buildMonthGrid(2026, 8); // 1/8/2026 là Thứ Bảy

    expect(weeks).toHaveLength(6);
    expect(inMonthFlags(weeks[0])).toEqual([false, false, false, false, false, true, true]);
    expect(inMonthFlags(weeks[5])).toEqual([true, false, false, false, false, false, false]);
  });

  describe("holds for every month of several years, including leap years", () => {
    const months = [2026, 2027, 2028, 2100].flatMap((year) =>
      Array.from({ length: 12 }, (_, i) => [`${year}-${i + 1}`, year, i + 1] as const),
    );

    it.each(months)("%s", (_label, year, month) => {
      const weeks = buildMonthGrid(year, month);
      const all = weeks.flat();

      // 4 đến 6 tuần, mỗi tuần đủ 7 ô
      expect(weeks.length).toBeGreaterThanOrEqual(4);
      expect(weeks.length).toBeLessThanOrEqual(6);
      weeks.forEach((week) => expect(week).toHaveLength(7));

      // Mỗi tuần bắt đầu bằng Thứ Hai
      weeks.forEach((week) => {
        expect(new Date(`${week[0].date}T00:00:00Z`).getUTCDay()).toBe(1);
      });

      // Các ngày của tháng xuất hiện đúng một lần, theo thứ tự
      const inMonthDays = all.filter((cell) => cell.inMonth).map((cell) => cell.day);
      expect(inMonthDays).toEqual(Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1));

      // Hai ô liền nhau luôn cách nhau đúng một ngày
      all.slice(1).forEach((cell, i) => {
        const diff =
          Date.parse(`${cell.date}T00:00:00Z`) - Date.parse(`${all[i].date}T00:00:00Z`);
        expect(diff).toBe(86_400_000);
      });
    });
  });
});

describe("todayIn", () => {
  // Cùng một thời điểm, ở các nơi khác nhau là các ngày khác nhau trên lịch
  const now = new Date("2026-12-07T20:00:00Z");

  it.each([
    ["UTC", "2026-12-07"],
    ["America/New_York", "2026-12-07"],
    ["Pacific/Pago_Pago", "2026-12-07"], // UTC-11
    ["Asia/Ho_Chi_Minh", "2026-12-08"], // UTC+7
    ["Pacific/Kiritimati", "2026-12-08"], // UTC+14
  ])("in %s it is %s", (timeZone, expected) => {
    expect(todayIn(timeZone, now)).toBe(expected);
  });
});