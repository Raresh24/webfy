import type { SiteDocument } from "@webfy/schema";

const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:8787";

export interface ValidationIssue {
  path: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly details?: ValidationIssue[],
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
  url: string;
  publishedAt: number | null;
}

export interface Deploy {
  id: string;
  createdAt: number;
  fileCount: number;
  bytes: number;
  active: boolean;
}

async function request<T>(
  path: string,
  method: string,
  body?: unknown,
  opts?: { keepalive?: boolean },
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: "include",
    ...(opts?.keepalive ? { keepalive: true } : {}),
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    let code = "unknown";
    let details: ValidationIssue[] | undefined;
    try {
      const data = (await res.json()) as { error?: unknown; errors?: unknown };
      if (typeof data.error === "string") code = data.error;
      if (Array.isArray(data.errors)) {
        details = data.errors.filter(
          (e): e is ValidationIssue =>
            typeof e === "object" && e !== null && typeof (e as ValidationIssue).path === "string" && typeof (e as ValidationIssue).message === "string",
        );
      }
    } catch {
      // non-JSON error body; keep "unknown"
    }
    throw new ApiError(res.status, code, details);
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
  getSite: (id: string) =>
    request<{ site: SiteSummary & { document: SiteDocument } }>(`/sites/${encodeURIComponent(id)}`, "GET"),
  saveSite: (id: string, document: SiteDocument, baseUpdatedAt: number, opts?: { keepalive?: boolean }) =>
    request<{ updatedAt: number }>(`/sites/${encodeURIComponent(id)}`, "PUT", { document, baseUpdatedAt }, opts),
  // Body-less POSTs: no body and no Content-Type header (the request helper omits both).
  publish: (siteId: string) =>
    request<{ deploy: Deploy; url: string }>(`/sites/${encodeURIComponent(siteId)}/publish`, "POST"),
  listDeploys: (siteId: string) =>
    request<{ deploys: Deploy[] }>(`/sites/${encodeURIComponent(siteId)}/deploys`, "GET"),
  activateDeploy: (siteId: string, deployId: string) =>
    request<{ deploy: Deploy }>(
      `/sites/${encodeURIComponent(siteId)}/deploys/${encodeURIComponent(deployId)}/activate`,
      "POST",
    ),
};
