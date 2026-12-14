import { describe, expect, it } from "vitest";
import { getInitials } from "./initials";

describe("getInitials", () => {
  it.each([
    ["Quan Hieu", "QH"],
    ["Trịnh Quân Hiếu", "TH"], // chữ cái đầu của từ đầu và từ cuối
    ["Nguyễn Văn An", "NA"],
    ["hieu", "H"],
    ["  Ada   Lovelace  ", "AL"],
  ])("turns %j into %j", (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });

  it("falls back to a question mark for an empty name", () => {
    expect(getInitials("")).toBe("?");
    expect(getInitials("   ")).toBe("?");
  });
});