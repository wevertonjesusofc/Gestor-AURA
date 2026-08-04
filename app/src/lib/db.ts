import path from "node:path";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

// prisma.config.ts resolves relative sqlite paths against the project root
// (where prisma.config.ts lives), not the prisma/ folder. Match that here so
// the adapter opens the same file the CLI migrates.
function resolveSqliteUrl(raw: string) {
  const filePath = raw.replace(/^file:/, "");
  const absolute = path.isAbsolute(filePath)
    ? filePath
    : path.join(/* turbopackIgnore: true */ process.cwd(), filePath);
  return `file:${absolute}`;
}

const adapter = new PrismaBetterSqlite3({
  url: resolveSqliteUrl(process.env.DATABASE_URL ?? "file:./dev.db"),
});

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
