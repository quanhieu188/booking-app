import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BookingSection } from "./booking-section";

describe("BookingSection", () => {
  beforeEach(() => {
    // Chỉ giả lập Date, để userEvent vẫn dùng bộ đếm giờ thật
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-07T05:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the calendar once the viewer's time zone is known", async () => {
    render(<BookingSection />);

    expect(await screen.findByText("December 2026")).toBeInTheDocument();
  });

  it("shows the day the visitor picked", async () => {
    render(<BookingSection />);

    await userEvent.click(await screen.findByRole("button", { name: "Thursday, December 10, 2026" }));

    expect(screen.getByText(/You picked/)).toHaveTextContent("Thursday, December 10, 2026");
  });
});