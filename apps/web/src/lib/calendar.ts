export type Month = { year: number; month: number }; // month: 1 đến 12
export type CalendarCell = { date: string; day: number; inMonth: boolean };

// Tuần bắt đầu từ Thứ Hai, khớp với cách đánh số weekday của cả dự án
export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const pad = (n: number) => String(n).padStart(2, "0");

// Ngày trên lịch luôn là chuỗi "YYYY-MM-DD", không có múi giờ nên không bao giờ lệch ngày.
// Các phép tính bên dưới dùng Date.UTC chỉ như một máy tính lịch.

export function toDateString(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function parseDateString(date: string): { year: number; month: number; day: number } {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month, day };
}

export function monthOf(date: string): Month {
  const { year, month } = parseDateString(date);
  return { year, month };
}

// Ngày số 0 của tháng sau chính là ngày cuối của tháng này
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function addMonths({ year, month }: Month, delta: number): Month {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (((index % 12) + 12) % 12) + 1 };
}

export function compareMonths(a: Month, b: Month): number {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}

// Các tuần của tháng, mỗi tuần 7 ô, bắt đầu từ Thứ Hai.
// Ô ngoài tháng (cuối tháng trước, đầu tháng sau) có inMonth = false.
export function buildMonthGrid(year: number, month: number): CalendarCell[][] {
  const total = daysInMonth(year, month);
  // getUTCDay: Chủ Nhật = 0. Đổi sang Thứ Hai = 0.
  const leading = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const weekCount = Math.ceil((leading + total) / 7);

  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const dayOfMonth = week * 7 + weekday - leading + 1; // có thể <= 0 hoặc > total
      const d = new Date(Date.UTC(year, month - 1, dayOfMonth)); // Date tự quy về đúng tháng
      return {
        date: toDateString(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()),
        day: d.getUTCDate(),
        inMonth: dayOfMonth >= 1 && dayOfMonth <= total,
      };
    }),
  );
}

const longDate = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

const monthName = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDateLong(date: string): string {
  const { year, month, day } = parseDateString(date);
  return longDate.format(new Date(Date.UTC(year, month - 1, day)));
}

export function monthLabel({ year, month }: Month): string {
  return monthName.format(new Date(Date.UTC(year, month - 1, 1)));
}

// Hôm nay là ngày mấy theo lịch ở múi giờ đã cho. `now` truyền vào để test ổn định.
// Locale "en-CA" viết ngày dạng YYYY-MM-DD.
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}