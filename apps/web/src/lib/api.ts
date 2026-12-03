function apiUrl(path: string): string {
  return new URL(`/api${path}`, window.location.origin).toString();
}

export type ApiIssue = { path: string; message: string };

export class ApiError extends Error {
  status: number;
  issues?: ApiIssue[];
  code?: string;

  constructor(status: number, message: string, issues?: ApiIssue[], code?: string) {
    super(message);
    this.status = status;
    this.issues = issues;
    this.code = code;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(apiUrl(path), {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (data === null && res.status >= 500) {
      throw new ApiError(res.status, "Cannot reach the server");
    }
    throw new ApiError(res.status, data?.error ?? "Something went wrong", data?.issues, data?.code);
  }
  return data as T;
}
