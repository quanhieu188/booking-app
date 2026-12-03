import { describe, expect, it } from "vitest";
import { emailSchema, loginSchema, registerSchema } from "./auth.js";

const valid = { name: "Quan Hieu", email: "hieu@example.com", password: "Password123" };

describe("emailSchema", () => {
  it("trims and lowercases", () => {
    expect(emailSchema.parse("  Hieu@Example.COM ")).toBe("hieu@example.com");
  });

  it.each(["", "abc", "a@", "@b.com", "a b@c.com"])("rejects %j", (email) => {
    expect(emailSchema.safeParse(email).success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("accepts valid input", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it("enforces the password length limits (8 to 72)", () => {
    expect(registerSchema.safeParse({ ...valid, password: "a".repeat(7) }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, password: "a".repeat(8) }).success).toBe(true);
    expect(registerSchema.safeParse({ ...valid, password: "a".repeat(72) }).success).toBe(true);
    expect(registerSchema.safeParse({ ...valid, password: "a".repeat(73) }).success).toBe(false);
  });

  it("requires a name and trims it", () => {
    expect(registerSchema.safeParse({ ...valid, name: "   " }).success).toBe(false);
    expect(registerSchema.parse({ ...valid, name: "  Hieu " }).name).toBe("Hieu");
  });
});

describe("loginSchema", () => {
  it("only requires a non-empty password, so old accounts can still log in", () => {
    expect(loginSchema.safeParse({ email: valid.email, password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: valid.email, password: "" }).success).toBe(false);
  });
});
