const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:8787";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

export interface User {
  id: string;
  email: string | null;
  isDemo: boolean;
}

export interface SiteSummary {
  id: string;
  slug: string;
  name: string;
  updatedAt: number;
}

async function request<T>(path: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: "include",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    let code = "unknown";
    try {
      const data = (await res.json()) as { error?: unknown };
      if (typeof data.error === "string") code = data.error;
    } catch {
      // non-JSON error body; keep "unknown"
    }
    throw new ApiError(res.status, code);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  register: (email: string, password: string, inviteCode: string) =>
    request<{ user: User }>("/auth/register", "POST", { email, password, inviteCode }),
  login: (email: string, password: string) =>
    request<{ user: User }>("/auth/login", "POST", { email, password }),
  logout: () => request<void>("/auth/logout", "POST"),
  me: () => request<{ user: User }>("/auth/me", "GET"),
  startDemo: (turnstileToken: string) =>
    request<{ user: User; expiresAt: number }>("/auth/demo", "POST", { turnstileToken }),
  listSites: () => request<{ sites: SiteSummary[] }>("/sites", "GET"),
  createSite: (name: string, slug?: string) =>
    request<{ site: SiteSummary }>("/sites", "POST", slug ? { name, slug } : { name }),
};
