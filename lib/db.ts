import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

// One client per process; survives Next dev hot reloads.
const g = globalThis as { __prisma?: PrismaClient };

export const db = (g.__prisma ??= new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
}));
