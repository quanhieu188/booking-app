import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HostHeader } from "./host-header";

const host = { name: "Quan Hieu", timezone: "Asia/Ho_Chi_Minh", slotMinutes: 30 };

describe("HostHeader", () => {
  it("shows the host's name as the page heading", () => {
    render(<HostHeader host={host} />);

    expect(screen.getByRole("heading", { level: 1, name: "Quan Hieu" })).toBeInTheDocument();
  });

  it("shows the meeting length and the host's time zone in a readable form", () => {
    render(<HostHeader host={{ ...host, timezone: "America/New_York", slotMinutes: 45 }} />);

    expect(screen.getByText("45 min meeting")).toBeInTheDocument();
    expect(screen.getByText("America/New York")).toBeInTheDocument();
  });

  it("shows the initials in a decorative avatar", () => {
    render(<HostHeader host={host} />);

    expect(screen.getByText("QH")).toHaveAttribute("aria-hidden", "true");
  });
});