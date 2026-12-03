import path from "node:path";
import {
  cloudflareTest,
  readD1Migrations,
} from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig(async () => {
  const migrations = await readD1Migrations(path.join(__dirname, "migrations"));
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: "./wrangler.toml" },
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            ADMIN_TOKEN: "test-admin",
            TURNSTILE_SECRET: "1x0000000000000000000000000000000AA",
            ROOT_DOMAIN: "webfy.localhost",
            APP_ORIGIN: "http://localhost:5173",
            ENABLE_TEST_ROUTES: "1",
            SITES_URL_TEMPLATE: "http://{slug}.webfy.localhost:8788",
          },
          r2Buckets: ["SITES"],
        },
      }),
    ],
    test: { setupFiles: ["./test/apply-migrations.ts"] },
  };
});
