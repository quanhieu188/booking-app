import { DateTime } from "luxon";
import type { Interval } from "./availability.js";
import { toMinutes } from "./time.js";

export type Slot = { start: string; end: string }; // ISO 8601, luôn là UTC

// Một khoảng thời gian đã bị chiếm (thường là một booking còn hiệu lực)
export type BusyPeriod = { start: Date | string; end: Date | string };

export type GenerateSlotsInput = {
  availability: Interval[]; // lịch rảnh theo tuần, giờ địa phương của host (đã được kiểm tra hợp lệ)
  timezone: string; // múi giờ của host (IANA)
  slotMinutes: number; // độ dài mỗi buổi hẹn
  date: string; // "YYYY-MM-DD", ngày trên lịch theo múi giờ của NGƯỜI XEM
  viewerTimezone?: string; // múi giờ của người xem; mặc định bằng múi giờ của host
  busy?: BusyPeriod[]; // các khoảng đã bị chiếm; slot nào chồng lên chúng sẽ bị loại
  now?: Date;
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function assertZone(zone: string): void {
  if (!DateTime.fromMillis(0, { zone }).isValid) {
    throw new Error(`Invalid time zone "${zone}"`);
  }
}

// Đổi "số phút trong ngày" thành thời điểm tuyệt đối, theo giờ trên đồng hồ của ngày `day`.
// Dùng set() thay vì cộng phút từ nửa đêm để vẫn đúng vào những ngày đổi giờ mùa hè.
function wallClock(day: DateTime, minutes: number): number {
  return day.set({ hour: Math.floor(minutes / 60), minute: minutes % 60 }).toMillis();
}

export type DayWindow = { start: Date; end: Date };

// Khoảng thời gian tuyệt đối của một ngày trên lịch: [00:00 hôm nay, 00:00 ngày mai) theo múi giờ đã cho.
// "Ngày mai" tính theo lịch nên ngày đổi giờ mùa hè (23 hoặc 25 giờ) vẫn đúng.
export function getDayWindow(date: string, timezone: string): DayWindow {
  assertZone(timezone);
  if (!DATE_PATTERN.test(date)) {
    throw new Error(`Invalid date "${date}", expected YYYY-MM-DD`);
  }
  const day = DateTime.fromISO(date, { zone: timezone });
  if (!day.isValid) {
    throw new Error(`Invalid date "${date}": ${day.invalidExplanation}`);
  }
  return {
    start: day.startOf("day").toJSDate(),
    end: day.plus({ days: 1 }).startOf("day").toJSDate(),
  };
}

function toMs(value: Date | string): number {
  return typeof value === "string" ? Date.parse(value) : value.getTime();
}

// Chuẩn hoá và kiểm tra các khoảng đã bị chiếm. Dữ liệu sai thì báo lỗi to,
// vì bỏ qua im lặng sẽ làm slot đó hiện ra như còn trống và dẫn đến đặt trùng.
function normalizeBusy(busy: BusyPeriod[]): { startMs: number; endMs: number }[] {
  return busy.map((period) => {
    const startMs = toMs(period.start);
    const endMs = toMs(period.end);
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
      throw new Error("Invalid busy period: start and end must be valid dates");
    }
    if (endMs <= startMs) {
      throw new RangeError("Invalid busy period: end must be after start");
    }
    return { startMs, endMs };
  });
}

export function generateSlots({
  availability,
  timezone,
  slotMinutes,
  date,
  viewerTimezone = timezone,
  busy = [],
  now = new Date(),
}: GenerateSlotsInput): Slot[] {
  if (!Number.isInteger(slotMinutes) || slotMinutes <= 0) {
    throw new RangeError("slotMinutes must be a positive integer");
  }
  assertZone(timezone);

  // Ngày của người xem; hàm này cũng kiểm tra định dạng ngày và múi giờ của người xem
  const window = getDayWindow(date, viewerTimezone);
  const windowStartMs = window.start.getTime();
  const windowEndMs = window.end.getTime();

  const busyPeriods = normalizeBusy(busy);
  const minStartMs = Math.max(windowStartMs, now.getTime()); // slot đã bắt đầu thì bỏ

  const stepMs = slotMinutes * 60_000;
  const slots: Slot[] = [];

  // Duyệt mọi ngày của host chạm vào ngày của người xem (thường là 2, đôi khi 3)
  let hostDay = DateTime.fromMillis(windowStartMs, { zone: timezone }).startOf("day");
  while (hostDay.toMillis() < windowEndMs) {
    for (const range of availability) {
      if (range.weekday !== hostDay.weekday) continue; // Luxon: Thứ Hai = 1 ... Chủ Nhật = 7

      const rangeEndMs = wallClock(hostDay, toMinutes(range.end));

      for (
        let startMs = wallClock(hostDay, toMinutes(range.start));
        startMs + stepMs <= rangeEndMs; // slot phải nằm trọn trong khoảng giờ
        startMs += stepMs
      ) {
        // Slot thuộc ngày của người xem nếu nó BẮT ĐẦU trong ngày đó
        if (startMs < minStartMs || startMs >= windowEndMs) continue;

        // Hai khoảng chồng nhau khi mỗi bên bắt đầu trước khi bên kia kết thúc.
        // Chạm đầu nhau (kết thúc đúng lúc bên kia bắt đầu) thì không tính là chồng.
        const endMs = startMs + stepMs;
        if (busyPeriods.some((b) => startMs < b.endMs && b.startMs < endMs)) continue;

        slots.push({ start: new Date(startMs).toISOString(), end: new Date(endMs).toISOString() });
      }
    }
    hostDay = hostDay.plus({ days: 1 }).startOf("day");
  }

  // Chuỗi ISO UTC cùng định dạng nên so sánh chữ chính là so sánh thời gian
  return slots.sort((a, b) => a.start.localeCompare(b.start));
}