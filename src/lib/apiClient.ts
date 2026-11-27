import { getSession, signOut } from "next-auth/react";
import { BACKEND_URL } from "./backend";

export class ApiError extends Error {
  constructor(message: string, public status: number, public errors?: unknown) {
    super(message);
  }
}

export interface ApiResult<T> {
  data: T;
  meta?: { page: number; limit: number; total: number; totalPages: number; counts?: Record<string, number> };
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  data?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
}

const buildUrl = (path: string, query?: RequestOptions["query"]) => {
  const params = new URLSearchParams();
  Object.entries(query ?? {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") params.set(k, String(v)); });
  const qs = params.toString();
  return `${BACKEND_URL}${path}${qs ? `?${qs}` : ""}`;
};

async function send(path: string, { method = "GET", data, query }: RequestOptions, token?: string) {
  return fetch(buildUrl(path, query), {
    method,
    // FormData (file uploads): let the browser set the multipart boundary itself.
    headers: { ...(data !== undefined && !(data instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: data === undefined ? undefined : data instanceof FormData ? data : JSON.stringify(data),
  });
}

/**
 * Calls the ServiceHub API with the signed-in admin's access token.
 * On a 401 it asks NextAuth for a fresh session (which refreshes the token) and retries once;
 * if that fails the admin is signed out.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  let session = await getSession();
  let res = await send(path, options, session?.user?.accessToken);

  if (res.status === 401) {
    session = await getSession();
    if (session?.user?.error || !session?.user?.accessToken) {
      if (typeof window !== "undefined") void signOut({ callbackUrl: "/signin" });
      throw new ApiError("Your session has expired. Please sign in again.", 401);
    }
    res = await send(path, options, session.user.accessToken);
  }

  const text = await res.text();
  let json: { success?: boolean; message?: string; data?: T; meta?: ApiResult<T>["meta"]; errors?: unknown } | null = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON (csv) */ }

  if (!res.ok || json?.success === false) throw new ApiError(json?.message || "Something went wrong", res.status, json?.errors);
  return { data: (json?.data ?? (text as unknown)) as T, meta: json?.meta };
}

/** Shorthand when you only need `data`. */
export const api = {
  get: <T>(path: string, query?: RequestOptions["query"]) => apiRequest<T>(path, { query }).then((r) => r.data),
  list: <T>(path: string, query?: RequestOptions["query"]) => apiRequest<T[]>(path, { query }),
  post: <T>(path: string, data?: unknown) => apiRequest<T>(path, { method: "POST", data: data ?? {} }).then((r) => r.data),
  /** multipart upload, e.g. `api.upload("/admin/categories/image", "image", file)` */
  upload: <T>(path: string, field: string, file: File) => { const f = new FormData(); f.append(field, file); return apiRequest<T>(path, { method: "POST", data: f }).then((r) => r.data); },
  put: <T>(path: string, data?: unknown) => apiRequest<T>(path, { method: "PUT", data: data ?? {} }).then((r) => r.data),
  patch: <T>(path: string, data?: unknown) => apiRequest<T>(path, { method: "PATCH", data: data ?? {} }).then((r) => r.data),
  delete: <T>(path: string, data?: unknown) => apiRequest<T>(path, { method: "DELETE", data }).then((r) => r.data),
  /** Raw text (CSV exports). */
  text: (path: string, query?: RequestOptions["query"]) => apiRequest<string>(path, { query }).then((r) => r.data),
};
