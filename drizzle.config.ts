import { config as loadEnv } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Next.js convention: secrets live in .env.local (git-ignored); .env is a fallback.
loadEnv({ path: ".env.local" });
loadEnv();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    // Migrations need a direct (non-pooled) connection; the app itself uses the pooled DATABASE_URL.
    url:
      process.env.DATABASE_URL_UNPOOLED ??
      process.env.DATABASE_URL ??
      "postgresql://placeholder:placeholder@localhost:5432/placeholder",
  },
  strict: true,
  verbose: true,
});
