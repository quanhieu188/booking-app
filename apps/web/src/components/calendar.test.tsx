import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Calendar, type CalendarProps } from "./calendar";

const TODAY = "2026-12-07"; // Thứ Hai

// Calendar không tự giữ ngày đang chọn, nên test dùng một bao bọc giữ state như trang thật
function Harness({ onSelect, ...props }: Partial<CalendarProps>) {
  const [selected, setSelected] = useState<string | null>(props.selected ?? null);
  return (
    <Calendar
      today={TODAY}
      {...props}
      selected={selected}
      onSelect={(date) => {
        setSelected(date);
        onSelect?.(date);
      }}
    />
  );
}

const day = (name: string) => screen.getByRole("button", { name });
const daysOf = (month: string) =>
  screen.getAllByRole("button", { name: new RegExp(`${month} \\d+, \\d{4}`) });

describe("Calendar: what it shows", () => {
  it("shows the month and one button for every day of it", () => {
    render(<Harness />);

    expect(screen.getByText("December 2026")).toBeInTheDocument();
    expect(daysOf("December")).toHaveLength(31);
  });

  it("shows the weekday headings starting on Monday", () => {
    render(<Harness />);

    const headings = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) =>
      screen.getByText(w),
    );
    headings.forEach((el) => expect(el).toBeInTheDocument());
  });

  it("gives every day a full, readable name", () => {
    render(<Harness />);

    expect(day("Monday, December 7, 2026")).toBeInTheDocument();
    expect(day("Thursday, December 31, 2026")).toBeInTheDocument();
  });

  it("marks today", () => {
    render(<Harness />);

    expect(day("Monday, December 7, 2026")).toHaveAttribute("aria-current", "date");
    expect(day("Tuesday, December 8, 2026")).not.toHaveAttribute("aria-current");
  });

  it("opens on the month of the selected date when there is one", () => {
    render(<Harness selected="2027-01-14" />);

    expect(screen.getByText("January 2027")).toBeInTheDocument();
    expect(day("Thursday, January 14, 2027")).toHaveAttribute("aria-pressed", "true");
  });
});

describe("Calendar: which days can be picked", () => {
  it("disables the days before today, but not today", () => {
    render(<Harness />);

    expect(day("Sunday, December 6, 2026")).toBeDisabled();
    expect(day("Tuesday, December 1, 2026")).toBeDisabled();
    expect(day("Monday, December 7, 2026")).toBeEnabled();
    expect(day("Tuesday, December 8, 2026")).toBeEnabled();
  });

  it("disables the days that the parent rules out", () => {
    const isWeekend = (date: string) => [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
    render(<Harness isDateDisabled={isWeekend} />);

    expect(day("Saturday, December 12, 2026")).toBeDisabled();
    expect(day("Sunday, December 13, 2026")).toBeDisabled();
    expect(day("Monday, December 14, 2026")).toBeEnabled();
  });

  it("does not report a click on a disabled day", async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);

    await userEvent.click(day("Sunday, December 6, 2026"));

    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe("Calendar: choosing a day", () => {
  it("reports the date that was clicked and shows it as selected", async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);

    await userEvent.click(day("Thursday, December 10, 2026"));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("2026-12-10");
    expect(day("Thursday, December 10, 2026")).toHaveAttribute("aria-pressed", "true");
  });

  it("moves the selection when another day is clicked", async () => {
    render(<Harness />);

    await userEvent.click(day("Thursday, December 10, 2026"));
    await userEvent.click(day("Friday, December 11, 2026"));

    expect(day("Thursday, December 10, 2026")).toHaveAttribute("aria-pressed", "false");
    expect(day("Friday, December 11, 2026")).toHaveAttribute("aria-pressed", "true");
  });

  it("can be used with the keyboard alone", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<Harness onSelect={onSelect} />);

    await user.tab(); // "Previous month" đang mờ nên bị bỏ qua: tới "Next month"
    await user.tab(); // ngày đầu tiên chọn được: hôm nay
    await user.keyboard("{Enter}");

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("2026-12-07");
  });
});

describe("Calendar: moving between months", () => {
  it("goes to the next month and back", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("January 2027")).toBeInTheDocument();
    expect(daysOf("January")).toHaveLength(31);

    await userEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByText("December 2026")).toBeInTheDocument();
  });

  it("does not allow going back before the current month", async () => {
    render(<Harness />);
    const previous = screen.getByRole("button", { name: "Previous month" });

    expect(previous).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(previous).toBeEnabled();
  });

  it("enables every day of a future month", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole("button", { name: "Next month" }));

    daysOf("January").forEach((button) => expect(button).toBeEnabled());
  });

  it("keeps the selected day while looking at other months", async () => {
    render(<Harness />);
    await userEvent.click(day("Thursday, December 10, 2026"));

    await userEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.queryByRole("button", { pressed: true })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(day("Thursday, December 10, 2026")).toHaveAttribute("aria-pressed", "true");
  });

  it("tells screen readers when the month changes", () => {
    render(<Harness />);

    expect(screen.getByText("December 2026")).toHaveAttribute("aria-live", "polite");
  });
});