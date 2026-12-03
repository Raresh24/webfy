interface ConfigEnv {
  PROD: boolean;
  VITE_API_URL?: string;
  VITE_TURNSTILE_SITE_KEY?: string;
}

// In production builds the API URL and Turnstile site key must be set explicitly;
// falling back to localhost / the always-pass test key would silently misbehave.
export function assertProdConfig(env: ConfigEnv): void {
  if (!env.PROD) return;
  const missing = (["VITE_API_URL", "VITE_TURNSTILE_SITE_KEY"] as const).filter((k) => !env[k]);
  if (missing.length > 0) {
    throw new Error(
      `Missing build-time setting(s): ${missing.join(", ")}. Set them in the Pages project's environment variables and rebuild.`,
    );
  }
}
