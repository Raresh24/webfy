import { HTTPException } from "hono/http-exception";
import type { ErrorHandler, NotFoundHandler } from "hono";
import { ZodError } from "zod";
import type { AppEnv } from "./env";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly extra: Record<string, unknown> = {},
  ) {
    super(code);
    this.name = "HttpError";
  }
}

export const onError: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof HttpError) {
    return c.json({ ...err.extra, error: err.code }, err.status as 400);
  }
  if (err instanceof SyntaxError || err instanceof ZodError) {
    return c.json({ error: "invalid_request" }, 400);
  }
  if (err instanceof HTTPException) {
    return c.json({ error: `http_${err.status}` }, err.status);
  }
  console.error("unhandled error", err);
  return c.json({ error: "internal" }, 500);
};

export const onNotFound: NotFoundHandler<AppEnv> = (c) =>
  c.json({ error: "not_found" }, 404);
