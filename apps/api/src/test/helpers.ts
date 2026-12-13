import request from "supertest";
import { app } from "../app.js";
import { toMinutes } from "@booking/shared";
import { prisma } from "../lib/prisma.js";

type HostOptions = {
  slug?: string;
  name?: string;
  timezone?: string;
  slotMinutes?: number;
  availability?: { weekday: number; start: string; end: string }[];
};

// Đăng ký một tài khoản và trả về một "trình duyệt giả" đã đăng nhập (giữ cookie).
export async function signUp(email = "test@example.com", name = "Test User") {
  const agent = request.agent(app);
  const res = await agent.post("/auth/register").send({ name, email, password: "Password123" });
  if (res.status !== 201) {
    throw new Error(`signUp failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { agent, user: res.body.user as { id: string; email: string; slug: string } };
}

// Tạo một host kèm lịch rảnh, không qua API
export async function createHost(options: HostOptions = {}) {
  const {
    slug = "demo-host",
    name = "Demo Host",
    timezone = "Asia/Ho_Chi_Minh",
    slotMinutes = 30,
    availability = [],
  } = options;

  return prisma.user.create({
    data: {
      email: `${slug}@example.com`,
      passwordHash: "not-a-real-hash",
      name,
      slug,
      timezone,
      slotMinutes,
      availabilities: {
        create: availability.map((a) => ({
          weekday: a.weekday,
          startMin: toMinutes(a.start),
          endMin: toMinutes(a.end),
        })),
      },
    },
  });
}

// Tạo một booking trực tiếp trong database. start/end là chuỗi UTC.
export async function createBooking(
  hostId: string,
  start: string,
  end: string,
  status: "CONFIRMED" | "CANCELLED" = "CONFIRMED",
) {
  return prisma.booking.create({
    data: {
      hostId,
      guestName: "Guest Name",
      guestEmail: "guest@example.com",
      startAt: new Date(start),
      endAt: new Date(end),
      status,
    },
  });
}