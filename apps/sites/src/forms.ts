import type { Env } from "./env";
import { securityHeaders } from "./headers";

export type FormError =
  | "invalid_form"
  | "too_many_messages"
  | "inbox_full"
  | "forbidden_origin"
  | "payload_too_large"
  | "unsupported_media_type";

const GENERIC = "Your message couldn't be sent. Please try again.";
export const FORM_MESSAGES: Record<FormError, string> = {
  invalid_form: "Please fill in your name, a valid email address and a message.",
  too_many_messages: "You've sent several messages in a short time. Please try again in a few minutes.",
  inbox_full: "This site can't take more messages right now. Please try again later.",
  forbidden_origin: GENERIC,
  payload_too_large: GENERIC,
  unsupported_media_type: GENERIC,
};

const STATUS: Record<FormError, number> = {
  invalid_form: 400,
  too_many_messages: 429,
  inbox_full: 503,
  forbidden_origin: 403,
  payload_too_large: 413,
  unsupported_media_type: 415,
};

const MAX_BODY = 16384;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const PAGE_RE = /^\/(?:[a-z0-9-]+\/)?$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function respondError(code: FormError, json: boolean, back = "/"): Response {
  const status = STATUS[code];
  if (json) {
    return Response.json({ error: code }, { status, headers: securityHeaders({ "cache-control": "no-store" }) });
  }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Message not sent</title></head><body><h1>${esc(FORM_MESSAGES[code])}</h1><p><a href="${esc(back)}">Go back</a></p></body></html>`;
  return new Response(html, {
    status,
    headers: securityHeaders({ "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }),
  });
}

function respondOk(json: boolean): Response {
  if (json) return Response.json({ ok: true }, { headers: securityHeaders({ "cache-control": "no-store" }) });
  return new Response(null, {
    status: 303,
    headers: securityHeaders({ Location: "/_webfy/sent/", "cache-control": "no-store" }),
  });
}

async function readLimited(request: Request): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.byteLength;
  }
  return new TextDecoder().decode(buf);
}

async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function handleForm(
  request: Request,
  env: Env,
  site: { id: string; isDemo: boolean },
  now: number,
): Promise<Response> {
  const json = (request.headers.get("Accept") ?? "").includes("application/json");
  const fail = (code: FormError, back?: string) => respondError(code, json, back);

  const origin = request.headers.get("Origin");
  if (origin !== null && origin !== new URL(request.url).origin) return fail("forbidden_origin");

  const type = (request.headers.get("Content-Type") ?? "").split(";")[0]!.trim().toLowerCase();
  if (type !== "application/x-www-form-urlencoded") return fail("unsupported_media_type");

  const declared = request.headers.get("Content-Length");
  if (declared !== null && Number(declared) > MAX_BODY) return fail("payload_too_large");
  const text = await readLimited(request);
  if (text === null) return fail("payload_too_large");

  const params = new URLSearchParams(text);
  const rawPage = params.get("page") ?? "";
  const page = PAGE_RE.test(rawPage) ? rawPage : null;

  if ((params.get("company_website") ?? "") !== "") return respondOk(json);

  const name = (params.get("name") ?? "").trim();
  const email = (params.get("email") ?? "").trim();
  const message = (params.get("message") ?? "").trim();
  if (
    page === null ||
    name.length < 1 || name.length > 100 ||
    email.length < 3 || email.length > 254 || !EMAIL_RE.test(email) ||
    message.length < 1 || message.length > 5000
  ) {
    return fail("invalid_form", page ?? "/");
  }

  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const key = (await sha256Hex(`${ip}|${site.id}`)).slice(0, 32);
  const limited = await env.DB.prepare(
    "INSERT INTO form_log (key, at) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM form_log WHERE key = ?1 AND at > ?3) < ?4",
  )
    .bind(key, now, now - RATE_WINDOW_MS, RATE_LIMIT)
    .run();
  if (limited.meta.changes === 0) return fail("too_many_messages", page);

  const cap = site.isDemo ? 20 : 1000;
  const stored = await env.DB.prepare(
    "INSERT INTO form_submissions (id, site_id, page, name, email, message, created_at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE (SELECT COUNT(*) FROM form_submissions WHERE site_id = ?2) < ?8",
  )
    .bind(crypto.randomUUID(), site.id, page, name, email, message, now, cap)
    .run();
  if (stored.meta.changes === 0) return fail("inbox_full", page);

  return respondOk(json);
}
