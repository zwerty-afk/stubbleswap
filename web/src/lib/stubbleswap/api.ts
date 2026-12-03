export class RequestError extends Error {
  constructor(message: string, public readonly status: number) { super(message); }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, { ...init, cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new RequestError(data?.error || "Could not complete this request. Please try again.", response.status);
  if (data === null) throw new RequestError("An unexpected response arrived. Please try again.", response.status);
  return data as T;
}

export function post<T>(path: string, body: unknown, signal?: AbortSignal) {
  return request<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
}

export type Member = { id: string; name: string; role: "farmer" | "buyer" | "logistics" | "admin" };
export const rolePath = { farmer: "/farmer", buyer: "/buyer", logistics: "/transport", admin: "/workspace" } as const;
