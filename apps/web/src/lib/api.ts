// Browser requests stay same-origin. Server-rendered pages need an absolute
// URL because Node fetch does not accept relative URLs.
export const API = process.env.NEXT_PUBLIC_API_URL || (
  typeof window === "undefined"
    ? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
    : ""
);

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}/api/v1${path}`, { ...init, credentials: "include", headers: { "content-type": "application/json", ...(init.headers || {}) } });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message || "Terjadi kesalahan");
  return data;
}

export const idr = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
export const dateID = (value?: string | null) => value ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(value)) : "-";
