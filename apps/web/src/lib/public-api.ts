import type { PublicHostResponse } from "@booking/shared";

// Chạy trên server của Next (trong server component), nên gọi thẳng API chứ không qua /api
const API_URL = process.env.API_URL ?? "http://localhost:4000";

// Trả về null khi host không tồn tại. Lỗi khác (API sập, 500) thì ném lỗi:
// đó là sự cố, không phải "link sai", nên phải hiện trang lỗi chứ không phải trang 404.
export async function getPublicHost(slug: string): Promise<PublicHostResponse | null> {
  // encodeURIComponent để một slug lạ không thể làm đổi đường dẫn của request
  const res = await fetch(`${API_URL}/public/${encodeURIComponent(slug)}`, { cache: "no-store" });

  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to load the host (${res.status})`);

  return (await res.json()) as PublicHostResponse;
}