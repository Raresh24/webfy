export interface Env {
  DB: D1Database;
  ROOT_DOMAIN: string;
  ADMIN_TOKEN: string;
  TURNSTILE_SECRET: string;
  APP_ORIGIN: string;
}

export interface SessionUser {
  id: string;
  email: string | null;
  isDemo: boolean;
}

export type AppEnv = { Bindings: Env; Variables: { user?: SessionUser } };
