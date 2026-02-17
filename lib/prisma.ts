export const runtime = "nodejs";

import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const createAdapter = () => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  const pool = new Pool({
    connectionString: url,
    ssl:
      process.env.NODE_ENV === "production" || url.includes("supabase")
        ? { rejectUnauthorized: false }
        : undefined,
    max: 1,
    idleTimeoutMillis: 1000,
    connectionTimeoutMillis: 5000,
  });

  return new PrismaPg(pool);
};

const prismaClientSingleton = () => {
  return new PrismaClient({
    adapter: createAdapter(),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
};

declare const globalThis: {
  prismaGlobal: ReturnType<typeof prismaClientSingleton>;
} & typeof global;

function getPrisma() {
  if (globalThis.prismaGlobal) return globalThis.prismaGlobal;
  const client = prismaClientSingleton();
  if (process.env.NODE_ENV !== "production") globalThis.prismaGlobal = client;
  return client;
}

const prisma = new Proxy({} as PrismaClient, {
  get(_, prop) {
    return (getPrisma() as unknown as Record<string, unknown>)[prop as string];
  },
});

export default prisma;
export { prisma };
