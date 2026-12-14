import {
  generateSlots,
  getDayWindow,
  toTime,
  type PublicSlotsResponse,
  type SlotsQuery,
  type PublicHostResponse
} from "@booking/shared";
import { HttpError } from "../../lib/http-error.js";
import { prisma } from "../../lib/prisma.js";

export async function getPublicSlots(
  slug: string,
  query: SlotsQuery,
): Promise<PublicSlotsResponse> {
  const host = await prisma.user.findUnique({
    where: { slug: slug.toLowerCase() },
    select: {
      id: true,
      name: true,
      timezone: true,
      slotMinutes: true,
      availabilities: { select: { weekday: true, startMin: true, endMin: true } },
    },
  });
  if (!host) throw new HttpError(404, "Host not found");

  const viewerTimezone = query.tz ?? host.timezone;
  const window = getDayWindow(query.date, viewerTimezone);

  // Một slot bắt đầu trong ngày của người xem có thể kết thúc sau nửa đêm, nên một booking
  // bắt đầu sau nửa đêm vẫn có thể đè lên nó. Vì vậy nới cửa sổ thêm một độ dài buổi hẹn.
  const lookAheadMs = host.slotMinutes * 60_000;

  // Chỉ booking còn hiệu lực của host này mới chiếm chỗ (booking đã huỷ trả slot lại).
  // Điều kiện: startAt < cuối cửa sổ (đã nới) VÀ endAt > đầu cửa sổ, tức là "chồng lên cửa sổ".
  const bookings = await prisma.booking.findMany({
    where: {
      hostId: host.id,
      status: "CONFIRMED",
      startAt: { lt: new Date(window.end.getTime() + lookAheadMs) },
      endAt: { gt: window.start },
    },
    select: { startAt: true, endAt: true },
  });

  const slots = generateSlots({
    availability: host.availabilities.map((a) => ({
      weekday: a.weekday,
      start: toTime(a.startMin),
      end: toTime(a.endMin),
    })),
    timezone: host.timezone,
    slotMinutes: host.slotMinutes,
    date: query.date,
    viewerTimezone,
    busy: bookings.map((b) => ({ start: b.startAt, end: b.endAt })),
  });

  return {
    host: { name: host.name, timezone: host.timezone, slotMinutes: host.slotMinutes },
    date: query.date,
    timezone: viewerTimezone,
    slots,
  };
}

export async function getPublicHost(slug: string): Promise<PublicHostResponse> {
  const host = await prisma.user.findUnique({
    where: { slug: slug.toLowerCase() },
    select: { name: true, timezone: true, slotMinutes: true },
  });
  if (!host) throw new HttpError(404, "Host not found");

  return { host };
}