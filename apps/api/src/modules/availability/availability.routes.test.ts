import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signUp } from "../../test/helpers.js";

const day = (weekday: number, start: string, end: string) => ({ weekday, start, end });

describe("GET /availability", () => {
  it("requires authentication", async () => {
    const res = await request(app).get("/availability");

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("UNAUTHORIZED");
  });

  it("returns an empty list for a new user", async () => {
    const { agent } = await signUp();

    const res = await agent.get("/availability");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ intervals: [] });
  });
});

describe("PUT /availability", () => {
  it("requires authentication", async () => {
    const res = await request(app).put("/availability").send({ intervals: [] });

    expect(res.status).toBe(401);
  });

  it("saves the schedule and returns it sorted by day, then start time", async () => {
    const { agent } = await signUp();

    const res = await agent.put("/availability").send({
      intervals: [day(2, "09:00", "17:00"), day(1, "13:00", "17:00"), day(1, "09:00", "12:00")],
    });

    const sorted = [day(1, "09:00", "12:00"), day(1, "13:00", "17:00"), day(2, "09:00", "17:00")];
    expect(res.status).toBe(200);
    expect(res.body.intervals).toEqual(sorted);

    const reread = await agent.get("/availability");
    expect(reread.body.intervals).toEqual(sorted);
  });

  it("stores times as minutes after midnight", async () => {
    const { agent, user } = await signUp();

    await agent.put("/availability").send({ intervals: [day(1, "09:00", "17:00")] });

    const rows = await prisma.availability.findMany({ where: { userId: user.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ weekday: 1, startMin: 540, endMin: 1020 });
  });

  it("replaces the previous schedule instead of adding to it", async () => {
    const { agent } = await signUp();
    await agent.put("/availability").send({ intervals: [day(1, "09:00", "17:00")] });

    const res = await agent.put("/availability").send({ intervals: [day(3, "10:00", "15:00")] });

    expect(res.body.intervals).toEqual([day(3, "10:00", "15:00")]);
  });

  it("clears the schedule when given an empty list", async () => {
    const { agent } = await signUp();
    await agent.put("/availability").send({ intervals: [day(1, "09:00", "17:00")] });

    const res = await agent.put("/availability").send({ intervals: [] });

    expect(res.status).toBe(200);
    expect(res.body.intervals).toEqual([]);
  });

  it("accepts ranges that only touch", async () => {
    const { agent } = await signUp();

    const res = await agent
      .put("/availability")
      .send({ intervals: [day(1, "09:00", "12:00"), day(1, "12:00", "14:00")] });

    expect(res.status).toBe(200);
  });

  it.each([
    ["an end time before the start time", [day(1, "17:00", "09:00")]],
    ["overlapping ranges", [day(1, "09:00", "12:00"), day(1, "11:00", "14:00")]],
    ["a malformed time", [day(1, "9:00", "17:00")]],
    ["a weekday out of range", [day(8, "09:00", "17:00")]],
  ])("rejects %s with a validation error", async (_label, intervals) => {
    const { agent } = await signUp();

    const res = await agent.put("/availability").send({ intervals });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.issues.length).toBeGreaterThan(0);
  });

  it("rejects a body without the intervals field", async () => {
    const { agent } = await signUp();

    const res = await agent.put("/availability").send({});

    expect(res.status).toBe(400);
  });

  it("keeps the saved schedule untouched when a request is invalid", async () => {
    const { agent } = await signUp();
    await agent.put("/availability").send({ intervals: [day(1, "09:00", "17:00")] });

    await agent.put("/availability").send({ intervals: [day(1, "17:00", "09:00")] });

    const res = await agent.get("/availability");
    expect(res.body.intervals).toEqual([day(1, "09:00", "17:00")]);
  });

  it("keeps each user's schedule private", async () => {
    const a = await signUp("a@example.com", "User A");
    const b = await signUp("b@example.com", "User B");

    await a.agent.put("/availability").send({ intervals: [day(1, "09:00", "17:00")] });

    const bBefore = await b.agent.get("/availability");
    expect(bBefore.body.intervals).toEqual([]);

    await b.agent.put("/availability").send({ intervals: [day(5, "08:00", "12:00")] });

    const aAfter = await a.agent.get("/availability");
    expect(aAfter.body.intervals).toEqual([day(1, "09:00", "17:00")]);
  });
});
