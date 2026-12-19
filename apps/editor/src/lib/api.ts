import type { TemplateId } from "@webfy/renderer";
import type { MediaExt, SiteDocument, SiteKind } from "@webfy/schema";
import type { PreparedImage } from "./images";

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
    /** Human-readable explanation some endpoints add next to the code (e.g. invalid_slug). */
    public readonly reason?: string,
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
  messageCount: number;
  kind: SiteKind;
}

export interface Submission {
  id: string;
  page: string;
  name: string;
  email: string;
  message: string;
  createdAt: number;
}

export interface Deploy {
  id: string;
  createdAt: number;
  fileCount: number;
  bytes: number;
  active: boolean;
}

export interface MediaItem {
  id: string;
  ext: MediaExt;
  width: number;
  height: number;
  widths: number[];
  bytes: number;
  createdAt: number;
  src: string;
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
    // FormData: no Content-Type, so the browser sets the multipart boundary.
    headers: body === undefined || body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  if (!res.ok) {
    let code = "unknown";
    let details: ValidationIssue[] | undefined;
    let reason: string | undefined;
    try {
      const data = (await res.json()) as { error?: unknown; errors?: unknown; reason?: unknown };
      if (typeof data.error === "string") code = data.error;
      if (typeof data.reason === "string") reason = data.reason;
      if (Array.isArray(data.errors)) {
        details = data.errors.filter(
          (e): e is ValidationIssue =>
            typeof e === "object" && e !== null && typeof (e as ValidationIssue).path === "string" && typeof (e as ValidationIssue).message === "string",
        );
      }
    } catch {
      // non-JSON error body; keep "unknown"
    }
    throw new ApiError(res.status, code, details, reason);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const mediaBase = (siteId: string): string => `${API_URL}/media/${siteId}`;

export async function uploadMedia(siteId: string, img: PreparedImage): Promise<MediaItem> {
  const form = new FormData();
  form.append("width", String(img.width));
  form.append("height", String(img.height));
  for (const v of img.variants) form.append(`w${v.width}`, v.blob, `w${v.width}.${img.ext}`);
  const { media } = await request<{ media: MediaItem }>(`/sites/${encodeURIComponent(siteId)}/media`, "POST", form);
  return media;
}

export async function listMedia(siteId: string): Promise<MediaItem[]> {
  const { media } = await request<{ media: MediaItem[] }>(`/sites/${encodeURIComponent(siteId)}/media`, "GET");
  return media;
}

export const deleteMedia = (siteId: string, mediaId: string): Promise<void> =>
  request<void>(`/sites/${encodeURIComponent(siteId)}/media/${encodeURIComponent(mediaId)}`, "DELETE");

export const api = {
  register: (email: string, password: string, inviteCode: string) =>
    request<{ user: User }>("/auth/register", "POST", { email, password, inviteCode }),
  login: (email: string, password: string) =>
    request<{ user: User }>("/auth/login", "POST", { email, password }),
  deleteSite: (siteId: string) => request<void>(`/sites/${encodeURIComponent(siteId)}`, "DELETE"),
  logout: () => request<void>("/auth/logout", "POST"),
  me: () => request<{ user: User }>("/auth/me", "GET"),
  startDemo: (turnstileToken: string) =>
    request<{ user: User; expiresAt: number }>("/auth/demo", "POST", { turnstileToken }),
  listSites: () => request<{ sites: SiteSummary[] }>("/sites", "GET"),
  createSite: (name: string, slug?: string, template?: TemplateId) =>
    request<{ site: SiteSummary }>("/sites", "POST", { name, ...(slug ? { slug } : {}), ...(template ? { template } : {}) }),
  changeSlug: (siteId: string, slug: string) =>
    request<{ site: SiteSummary }>(`/sites/${encodeURIComponent(siteId)}/slug`, "PATCH", { slug }),
  getSite: (id: string) =>
    request<{ site: SiteSummary & { document: SiteDocument } }>(`/sites/${encodeURIComponent(id)}`, "GET"),
  saveSite: (id: string, document: SiteDocument, baseUpdatedAt: number, opts?: { keepalive?: boolean }) =>
    request<{ updatedAt: number }>(`/sites/${encodeURIComponent(id)}`, "PUT", { document, baseUpdatedAt }, opts),
  listSubmissions: (siteId: string, cursor?: { before: number; beforeId: string }) =>
    request<{ submissions: Submission[]; nextBefore: number | null; nextBeforeId: string | null }>(
      `/sites/${encodeURIComponent(siteId)}/submissions${cursor ? `?before=${cursor.before}&beforeId=${encodeURIComponent(cursor.beforeId)}` : ""}`,
      "GET",
    ),
  deleteSubmission: (siteId: string, id: string) =>
    request<void>(`/sites/${encodeURIComponent(siteId)}/submissions/${encodeURIComponent(id)}`, "DELETE"),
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
