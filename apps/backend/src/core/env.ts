import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Loads `apps/backend/.env` regardless of whether the process runs from
 * `src` (tsx) or `dist` (compiled output).
 */
const envPath = fileURLToPath(new URL("../../.env", import.meta.url));

if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

function toNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const config = {
  port: toNumber(process.env.BACKEND_PORT ?? process.env.PORT, 3000),
  db: {
    host: process.env.DB_HOST?.trim() || "127.0.0.1",
    port: toNumber(process.env.DB_PORT, 3306),
    user: process.env.DB_USER?.trim() || "root",
    // An empty password is valid for a local MySQL install.
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME?.trim() || "sirs_website",
  },
  assetBaseUrl: process.env.ASSET_BASE_URL?.trim() || "https://sirs.edu.in/",
} as const;
