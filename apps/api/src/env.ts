import type { SessionUser } from "./auth/session";

export interface Env {
  DB: D1Database;
  SITES: R2Bucket;
  /** The files of packages/fonts/files (static assets binding; not served to the public). */
  FONTS: Fetcher;
  SITES_URL_TEMPLATE: string;
  ADMIN_TOKEN: string;
  TURNSTILE_SECRET: string;
  APP_ORIGIN: string;
  ENABLE_TEST_ROUTES?: string;
}

export type AppEnv = { Bindings: Env; Variables: { user?: SessionUser } };
