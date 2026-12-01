import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const rawDatabaseUrl = process.env.DATABASE_URL?.trim();
const extractedUrl = rawDatabaseUrl?.match(/postgres(?:ql)?:\/\/[^\s"']+/)?.[0];
const cleanDatabaseUrl =
  extractedUrl ||
  rawDatabaseUrl
    ?.replace(/^DATABASE_URL\s*=\s*/i, '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(cleanDatabaseUrl ? { datasources: { db: { url: cleanDatabaseUrl } } } : {}),
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

