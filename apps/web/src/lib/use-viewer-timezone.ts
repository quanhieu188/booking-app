import { useEffect, useState } from "react";

// Múi giờ của trình duyệt. Server không biết nó, nên trả về null cho đến khi trình duyệt đã chạy
// xong (nhờ vậy HTML dựng trên server và lần dựng đầu tiên ở trình duyệt giống hệt nhau).
export function useViewerTimezone(): string | null {
  const [timeZone, setTimeZone] = useState<string | null>(null);

  useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);

  return timeZone;
}