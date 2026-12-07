import { DateTime } from "luxon";
import type { Interval } from "./availability.js";
import { toMinutes } from "./time.js";

export type Slot = { start: string; end: string }; // ISO 8601, luôn là UTC

export type GenerateSlotsInput = {
  availability: Interval[]; // lịch rảnh theo tuần, giờ địa phương của host (đã được kiểm tra hợp lệ)
  timezone: string; // múi giờ của host (IANA)
  slotMinutes: number; // độ dài mỗi buổi hẹn
  date: string; // "YYYY-MM-DD", một ngày trên lịch theo múi giờ của host
  now?: Date; // mặc định là bây giờ; truyền vào để test cho ổn định
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function generateSlots({
  availability,
  timezone,
  slotMinutes,
  date,
  now = new Date(),
}: GenerateSlotsInput): Slot[] {
  if (!Number.isInteger(slotMinutes) || slotMinutes <= 0) {
    throw new RangeError("slotMinutes must be a positive integer");
  }
  if (!DATE_PATTERN.test(date)) {
    throw new Error(`Invalid date "${date}", expected YYYY-MM-DD`);
  }

  // 00:00 của ngày đó, tính theo múi giờ của host
  const day = DateTime.fromISO(date, { zone: timezone });
  if (!day.isValid) {
    throw new Error(`Invalid date or time zone (${date}, ${timezone}): ${day.invalidExplanation}`);
  }

  const stepMs = slotMinutes * 60_000;
  const nowMs = now.getTime();

  // Đổi "số phút trong ngày" thành thời điểm tuyệt đối, theo giờ trên đồng hồ của host.
  // Dùng set() thay vì cộng phút từ nửa đêm để vẫn đúng vào những ngày đổi giờ mùa hè.
  const wallClock = (minutes: number): number =>
    day.set({ hour: Math.floor(minutes / 60), minute: minutes % 60 }).toMillis();

  const slots: Slot[] = [];

  for (const range of availability) {
    if (range.weekday !== day.weekday) continue; // Luxon: Thứ Hai = 1 ... Chủ Nhật = 7

    const rangeEndMs = wallClock(toMinutes(range.end));

    for (
      let startMs = wallClock(toMinutes(range.start));
      startMs + stepMs <= rangeEndMs; // slot phải nằm trọn trong khoảng giờ
      startMs += stepMs
    ) {
      if (startMs < nowMs) continue; // bỏ slot đã bắt đầu

      slots.push({
        start: new Date(startMs).toISOString(),
        end: new Date(startMs + stepMs).toISOString(),
      });
    }
  }

  // Chuỗi ISO UTC cùng định dạng nên so sánh chữ chính là so sánh thời gian
  return slots.sort((a, b) => a.start.localeCompare(b.start));
}