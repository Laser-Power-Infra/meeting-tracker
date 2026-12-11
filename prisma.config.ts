import { defineConfig } from "prisma/config";

// The Prisma CLI does not read .env by itself. In production the variables are already set.
try { process.loadEnvFile(); } catch {}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "node prisma/seed.ts" },
  datasource: { url: process.env.DATABASE_URL },
});
