import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { PrismaPg } from '@prisma/adapter-pg';
import path from 'path';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function makeClient() {
  const databaseUrl = process.env.DATABASE_URL || '';

  if (databaseUrl.startsWith('postgres://') || databaseUrl.startsWith('postgresql://')) {
    const adapter = new PrismaPg({ connectionString: databaseUrl });
    return new PrismaClient({ adapter });
  }

  let sqliteUrl = databaseUrl;
  if (!sqliteUrl || sqliteUrl.startsWith('file:./') || sqliteUrl === 'file:dev.db') {
    const dbPath = path.resolve(process.cwd(), 'dev.db').replace(/\\/g, '/');
    sqliteUrl = `file:${dbPath}`;
  }

  const adapter = new PrismaLibSql({
    url: sqliteUrl,
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? makeClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
export default prisma;
