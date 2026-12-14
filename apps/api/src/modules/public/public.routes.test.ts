import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../../app.js";
import { createBooking, createHost } from "../../test/helpers.js";

// Ngày ở tương lai xa để không slot nào bị coi là đã qua
const SUNDAY = "2030-01-06";
const MONDAY = "2030-01-07";
const TUESDAY = "2030-01-08";

const monday = (start: string, end: string) => ({ weekday: 1, start, end });
const get = (path: string) => request(app).get(path);
const starts = (res: { body: { slots: { start: string }[] } }) =>
  res.body.slots.map((s) => s.start);

describe("GET /public/:slug/slots", () => {
  it("answers 404 for a host that does not exist", async () => {
    const res = await get(`/public/nobody/slots?date=${MONDAY}`);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Host not found", code: "NOT_FOUND" });
  });

  it("returns the free slots without needing to log in", async () => {
    await createHost({ availability: [monday("09:00", "12:00")] });

    const res = await get(`/public/demo-host/slots?date=${MONDAY}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      host: { name: "Demo Host", timezone: "Asia/Ho_Chi_Minh", slotMinutes: 30 },
      date: MONDAY,
      timezone: "Asia/Ho_Chi_Minh",
    });
    expect(res.body.slots).toHaveLength(6);
    expect(res.body.slots[0]).toEqual({
      start: "2030-01-07T02:00:00.000Z",
      end: "2030-01-07T02:30:00.000Z",
    });
  });

  it("finds the host whatever the case of the slug", async () => {
    await createHost({ availability: [monday("09:00", "10:00")] });

    const res = await get(`/public/DEMO-Host/slots?date=${MONDAY}`);

    expect(res.status).toBe(200);
    expect(res.body.slots).toHaveLength(2);
  });

  it("returns an empty list for a host with no availability", async () => {
    await createHost();

    const res = await get(`/public/demo-host/slots?date=${MONDAY}`);

    expect(res.status).toBe(200);
    expect(res.body.slots).toEqual([]);
  });

  it("splits the days according to the viewer's time zone when tz is given", async () => {
    await createHost({ slotMinutes: 60, availability: [monday("09:00", "11:00")] });

    // 09:00 và 10:00 Thứ Hai ở Việt Nam là 21:00 và 22:00 Chủ Nhật ở New York
    const res = await get(`/public/demo-host/slots?date=${SUNDAY}&tz=America/New_York`);

    expect(res.status).toBe(200);
    expect(res.body.timezone).toBe("America/New_York");
    expect(starts(res)).toEqual(["2030-01-07T02:00:00.000Z", "2030-01-07T03:00:00.000Z"]);
  });

  describe("booked slots", () => {
    it("leaves out the slot of a confirmed booking", async () => {
      const host = await createHost({ availability: [monday("09:00", "12:00")] });
      await createBooking(host.id, "2030-01-07T02:30:00.000Z", "2030-01-07T03:00:00.000Z");

      const res = await get(`/public/demo-host/slots?date=${MONDAY}`);

      expect(res.body.slots).toHaveLength(5);
      expect(starts(res)).not.toContain("2030-01-07T02:30:00.000Z");
    });

    it("gives the slot back when the booking was cancelled", async () => {
      const host = await createHost({ availability: [monday("09:00", "12:00")] });
      await createBooking(
        host.id,
        "2030-01-07T02:30:00.000Z",
        "2030-01-07T03:00:00.000Z",
        "CANCELLED",
      );

      const res = await get(`/public/demo-host/slots?date=${MONDAY}`);

      expect(res.body.slots).toHaveLength(6);
    });

    it("is not affected by another host's bookings", async () => {
      await createHost({ slug: "host-a", availability: [monday("09:00", "12:00")] });
      const other = await createHost({ slug: "host-b", availability: [monday("09:00", "12:00")] });
      await createBooking(other.id, "2030-01-07T02:30:00.000Z", "2030-01-07T03:00:00.000Z");

      const res = await get(`/public/host-a/slots?date=${MONDAY}`);

      expect(res.body.slots).toHaveLength(6);
    });

    it("is blocked by a booking that started the evening before and runs past midnight", async () => {
      const host = await createHost({
        availability: [{ weekday: 2, start: "00:00", end: "01:00" }],
      });
      // Booking từ 23:45 Thứ Hai đến 00:15 Thứ Ba (giờ Việt Nam)
      await createBooking(host.id, "2030-01-07T16:45:00.000Z", "2030-01-07T17:15:00.000Z");

      const res = await get(`/public/demo-host/slots?date=${TUESDAY}`);

      // Slot 00:00-00:30 bị đè; chỉ còn slot 00:30-01:00
      expect(starts(res)).toEqual(["2030-01-07T17:30:00.000Z"]);
    });

    it("is blocked by a booking that starts after the viewer's midnight but overlaps a slot that begins before it", async () => {
      const host = await createHost({
        timezone: "UTC",
        slotMinutes: 45,
        availability: [monday("16:00", "18:00")],
      });
      // Slot: 16:00-16:45Z và 16:45-17:30Z. Booking 17:15Z-18:00Z đè lên slot thứ hai
      await createBooking(host.id, "2030-01-07T17:15:00.000Z", "2030-01-07T18:00:00.000Z");

      // Với khách ở Việt Nam, ngày Thứ Hai kết thúc lúc 17:00Z, trước khi booking bắt đầu
      const res = await get(`/public/${host.slug}/slots?date=${MONDAY}&tz=Asia/Ho_Chi_Minh`);

      expect(starts(res)).toEqual(["2030-01-07T16:00:00.000Z"]);
    });
  });

  describe("invalid queries", () => {
    it.each([
      ["a missing date", "", "date"],
      ["a malformed date", `?date=07-01-2030`, "date"],
      ["an impossible date", `?date=2030-02-30`, "date"],
      ["a repeated date", `?date=${MONDAY}&date=${TUESDAY}`, "date"],
      ["an unknown time zone", `?date=${MONDAY}&tz=Mars/Phobos`, "tz"],
      ["an empty time zone", `?date=${MONDAY}&tz=`, "tz"],
    ])("rejects %s with a validation error", async (_label, query, field) => {
      await createHost();

      const res = await get(`/public/demo-host/slots${query}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("VALIDATION_ERROR");
      expect(res.body.issues.map((i: { path: string }) => i.path)).toContain(field);
    });
  });

  describe("what the response reveals", () => {
    it("only exposes public information, never private data or booking details", async () => {
      const host = await createHost({ availability: [monday("09:00", "12:00")] });
      await createBooking(host.id, "2030-01-07T02:30:00.000Z", "2030-01-07T03:00:00.000Z");

      const res = await get(`/public/demo-host/slots?date=${MONDAY}`);
      const text = JSON.stringify(res.body);

      expect(text).not.toContain(host.email);
      expect(text).not.toContain(host.id);
      expect(text).not.toContain("guest@example.com");
      expect(text).not.toContain("Guest Name");
      expect(Object.keys(res.body).sort()).toEqual(["date", "host", "slots", "timezone"]);
      expect(Object.keys(res.body.host).sort()).toEqual(["name", "slotMinutes", "timezone"]);
    });

    it("asks caches not to store the answer", async () => {
      await createHost({ availability: [monday("09:00", "12:00")] });

      const res = await get(`/public/demo-host/slots?date=${MONDAY}`);

      expect(res.headers["cache-control"]).toBe("no-store");
    });
  });
  describe("GET /public/:slug", () => {
    it("answers 404 for a host that does not exist", async () => {
      const res = await get("/public/nobody");

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Host not found", code: "NOT_FOUND" });
    });

    it("returns only the public profile of the host", async () => {
      const host = await createHost({ name: "Quan Hieu", slotMinutes: 45 });

      const res = await get("/public/demo-host");

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        host: { name: "Quan Hieu", timezone: "Asia/Ho_Chi_Minh", slotMinutes: 45 },
      });
      expect(JSON.stringify(res.body)).not.toContain(host.email);
      expect(JSON.stringify(res.body)).not.toContain(host.id);
    });

    it("finds the host whatever the case of the slug", async () => {
      await createHost();

      const res = await get("/public/DEMO-Host");

      expect(res.status).toBe(200);
    });

    it("works for a host who has not set any availability yet", async () => {
      await createHost();

      const res = await get("/public/demo-host");

      expect(res.status).toBe(200);
    });

    it("asks caches not to store the answer", async () => {
      await createHost();

      const res = await get("/public/demo-host");

      expect(res.headers["cache-control"]).toBe("no-store");
    });
  });
});
