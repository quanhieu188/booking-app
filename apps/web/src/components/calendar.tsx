"use client";

import { useState } from "react";
import {
  WEEKDAY_LABELS,
  addMonths,
  buildMonthGrid,
  compareMonths,
  formatDateLong,
  monthLabel,
  monthOf,
  type Month,
} from "@/lib/calendar";

export type CalendarProps = {
  today: string; // "YYYY-MM-DD" theo lịch của người xem
  selected: string | null; // ngày đang chọn, do trang cha giữ
  onSelect: (date: string) => void;
  isDateDisabled?: (date: string) => boolean; // luật vô hiệu hoá thêm của trang cha
};

const navButton =
  "flex h-8 w-8 items-center justify-center rounded-md text-lg hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent";

const dayButton =
  "h-10 w-full rounded-md text-sm font-medium hover:bg-blue-50 " +
  "disabled:cursor-not-allowed disabled:font-normal disabled:text-gray-300 disabled:hover:bg-transparent " +
  "aria-pressed:bg-blue-600 aria-pressed:text-white aria-pressed:hover:bg-blue-600 " +
  "aria-[current=date]:ring-1 aria-[current=date]:ring-blue-400";

export function Calendar({ today, selected, onSelect, isDateDisabled }: CalendarProps) {
  // Calendar chỉ giữ tháng đang xem; ngày được chọn do trang cha giữ
  const [month, setMonth] = useState<Month>(() => monthOf(selected ?? today));

  const weeks = buildMonthGrid(month.year, month.month);
  const canGoBack = compareMonths(month, monthOf(today)) > 0; // không lùi về tháng đã qua

  return (
    <div role="group" aria-label="Calendar" className="w-full max-w-sm">
      <div className="mb-3 flex items-center justify-between">
        <div aria-live="polite" className="text-base font-semibold">
          {monthLabel(month)}
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Previous month"
            disabled={!canGoBack}
            onClick={() => setMonth(addMonths(month, -1))}
            className={navButton}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonth(addMonths(month, 1))}
            className={navButton}
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </div>

      {/* Tên thứ chỉ để nhìn; mỗi nút ngày đã có tên đầy đủ cho trình đọc màn hình */}
      <div aria-hidden="true" className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500">
        {WEEKDAY_LABELS.map((label) => (
          <div key={label}>{label}</div>
        ))}
      </div>

      <div className="mt-1 grid min-h-[15rem] grid-cols-7 content-start gap-1">
        {weeks.flat().map((cell) => {
          if (!cell.inMonth) return <div key={cell.date} aria-hidden="true" />;

          const disabled = cell.date < today || (isDateDisabled?.(cell.date) ?? false);
          return (
            <button
              key={cell.date}
              type="button"
              disabled={disabled}
              aria-label={formatDateLong(cell.date)}
              aria-pressed={cell.date === selected}
              aria-current={cell.date === today ? "date" : undefined}
              onClick={() => onSelect(cell.date)}
              className={dayButton}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}