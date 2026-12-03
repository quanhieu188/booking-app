import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "./app.js";

describe("app error handling", () => {
  it("answers unknown routes with a JSON 404", async () => {
    const res = await request(app).get("/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Route not found", code: "NOT_FOUND" });
  });

  it("answers a malformed JSON body with 400, not 500", async () => {
    const res = await request(app)
      .post("/auth/login")
      .set("Content-Type", "application/json")
      .send("{not valid json");

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Request body is not valid JSON");
  });

  it("reports validation errors as 400 with a list of issues", async () => {
    const res = await request(app).post("/auth/register").send({});

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.issues.map((i: { path: string }) => i.path)).toEqual(
      expect.arrayContaining(["name", "email", "password"]),
    );
  });
});
