import type { SessionUser } from "./auth/session";

export interface Env {
  DB: D1Database;
  SITES: R2Bucket;
  SITES_URL_TEMPLATE: string;
  ROOT_DOMAIN: string;
  ADMIN_TOKEN: string;
  TURNSTILE_SECRET: string;
  APP_ORIGIN: string;
  ENABLE_TEST_ROUTES?: string;
}

export type AppEnv = { Bindings: Env; Variables: { user?: SessionUser } };
