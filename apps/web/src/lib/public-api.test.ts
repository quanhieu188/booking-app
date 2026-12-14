import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/server";
import { getPublicHost } from "./public-api";

const API = "http://localhost:4000";
const body = { host: { name: "Demo Host", timezone: "Asia/Ho_Chi_Minh", slotMinutes: 30 } };

describe("getPublicHost", () => {
  it("returns the host profile", async () => {
    server.use(http.get(`${API}/public/demo`, () => HttpResponse.json(body)));

    await expect(getPublicHost("demo")).resolves.toEqual(body);
  });

  it("returns null when the host does not exist", async () => {
    server.use(
      http.get(`${API}/public/nobody`, () =>
        HttpResponse.json({ error: "Host not found", code: "NOT_FOUND" }, { status: 404 }),
      ),
    );

    await expect(getPublicHost("nobody")).resolves.toBeNull();
  });

  it("throws when the API fails, so an error page is shown instead of a false 'not found'", async () => {
    server.use(http.get(`${API}/public/demo`, () => new HttpResponse("oops", { status: 500 })));

    await expect(getPublicHost("demo")).rejects.toThrow();
  });
});