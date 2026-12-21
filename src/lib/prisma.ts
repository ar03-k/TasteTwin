import "server-only";

import { PrismaClient } from "@/generated/prisma/client";

import { PrismaPg } from "@prisma/adapter-pg";

const storage = globalThis as typeof globalThis & {
  tasteDb?: PrismaClient;
};

export function getDb() {
  const connectionString =
    process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("Missing DATABASE_URL");
  }

  return (
    storage.tasteDb ??= new PrismaClient({
      adapter: new PrismaPg({
        connectionString,
      }),
    })
  );
}