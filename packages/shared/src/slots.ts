import { DateTime } from "luxon";
import type { Interval } from "./availability.js";
import { toMinutes } from "./time.js";

export type Slot = { start: string; end: string }; // ISO 8601, luôn là UTC

export type GenerateSlotsInput = {
  availability: Interval[]; // lịch rảnh theo tuần, giờ địa phương của host (đã được kiểm tra hợp lệ)
  timezone: string; // múi giờ của host (IANA)
  slotMinutes: number; // độ dài mỗi buổi hẹn
  date: string; // "YYYY-MM-DD", ngày trên lịch theo múi giờ của NGƯỜI XEM
  viewerTimezone?: string; // múi giờ của người xem; mặc định bằng múi giờ của host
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

export function generateSlots({
  availability,
  timezone,
  slotMinutes,
  date,
  viewerTimezone = timezone,
  now = new Date(),
}: GenerateSlotsInput): Slot[] {
  if (!Number.isInteger(slotMinutes) || slotMinutes <= 0) {
    throw new RangeError("slotMinutes must be a positive integer");
  }
  assertZone(timezone);
  assertZone(viewerTimezone);
  if (!DATE_PATTERN.test(date)) {
    throw new Error(`Invalid date "${date}", expected YYYY-MM-DD`);
  }

  const viewerDay = DateTime.fromISO(date, { zone: viewerTimezone });
  if (!viewerDay.isValid) {
    throw new Error(`Invalid date "${date}": ${viewerDay.invalidExplanation}`);
  }

  // Ngày của người xem là khoảng [00:00 hôm nay, 00:00 ngày mai).
  // "Ngày mai" tính theo lịch nên ngày đổi giờ mùa hè (23 hoặc 25 giờ) vẫn đúng.
  const windowStartMs = viewerDay.startOf("day").toMillis();
  const windowEndMs = viewerDay.plus({ days: 1 }).startOf("day").toMillis();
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

        slots.push({
          start: new Date(startMs).toISOString(),
          end: new Date(startMs + stepMs).toISOString(),
        });
      }
    }
    hostDay = hostDay.plus({ days: 1 }).startOf("day");
  }

  // Chuỗi ISO UTC cùng định dạng nên so sánh chữ chính là so sánh thời gian
  return slots.sort((a, b) => a.start.localeCompare(b.start));
}