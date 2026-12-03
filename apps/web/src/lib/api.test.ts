import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/server";
import { ApiError, apiFetch } from "./api";

const API = "http://localhost:3000/api";

describe("apiFetch", () => {
  it("returns the parsed JSON body", async () => {
    server.use(http.get(`${API}/ping`, () => HttpResponse.json({ ok: true })));

    await expect(apiFetch("/ping")).resolves.toEqual({ ok: true });
  });

  it("returns undefined for a 204 response", async () => {
    server.use(http.post(`${API}/logout`, () => new HttpResponse(null, { status: 204 })));

    await expect(apiFetch("/logout", { method: "POST" })).resolves.toBeUndefined();
  });

  it("throws an ApiError with the status, code and issues sent by the API", async () => {
    server.use(
      http.post(`${API}/things`, () =>
        HttpResponse.json(
          {
            error: "Validation failed",
            code: "VALIDATION_ERROR",
            issues: [{ path: "slug", message: "Too short" }],
          },
          { status: 400 },
        ),
      ),
    );

    const error = await apiFetch("/things", { method: "POST", body: "{}" }).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      issues: [{ path: "slug", message: "Too short" }],
    });
  });

  it("reports a 5xx response without a JSON body as 'Cannot reach the server'", async () => {
    server.use(http.get(`${API}/ping`, () => new HttpResponse("Bad Gateway", { status: 502 })));

    await expect(apiFetch("/ping")).rejects.toMatchObject({
      status: 502,
      message: "Cannot reach the server",
    });
  });

  it("keeps the message of a 500 that does come from the API", async () => {
    server.use(
      http.get(`${API}/ping`, () =>
        HttpResponse.json(
          { error: "Internal server error", code: "INTERNAL_ERROR" },
          { status: 500 },
        ),
      ),
    );

    await expect(apiFetch("/ping")).rejects.toMatchObject({ message: "Internal server error" });
  });

  it("sets the JSON content type only when there is a body", async () => {
    const seen: (string | null)[] = [];
    server.use(
      http.get(`${API}/ping`, ({ request }) => {
        seen.push(request.headers.get("content-type"));
        return HttpResponse.json({});
      }),
      http.post(`${API}/things`, ({ request }) => {
        seen.push(request.headers.get("content-type"));
        return HttpResponse.json({});
      }),
    );

    await apiFetch("/ping");
    await apiFetch("/things", { method: "POST", body: "{}" });

    expect(seen[0]).toBeNull();
    expect(seen[1]).toContain("application/json");
  });
});
