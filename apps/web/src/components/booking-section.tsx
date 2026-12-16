"use client";

import { useState } from "react";
import { formatDateLong, todayIn } from "@/lib/calendar";
import { useViewerTimezone } from "@/lib/use-viewer-timezone";
import { Calendar } from "./calendar";

export function BookingSection() {
  const viewerTimezone = useViewerTimezone();
  const [selected, setSelected] = useState<string | null>(null);

  // Chưa biết múi giờ của người xem thì chưa biết "hôm nay": hiện khung chờ có cùng chiều cao
  if (!viewerTimezone) {
    return (
      <div
        role="status"
        aria-label="Loading calendar"
        className="h-[19rem] max-w-sm animate-pulse rounded-md bg-gray-100"
      />
    );
  }

  return (
    <div className="space-y-4">
      <Calendar today={todayIn(viewerTimezone)} selected={selected} onSelect={setSelected} />

      {selected && (
        <p aria-live="polite" className="text-sm text-gray-700">
          You picked <strong>{formatDateLong(selected)}</strong>. Available times will appear here.
        </p>
      )}
    </div>
  );
}