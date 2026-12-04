import { PrismaClient } from '@prisma/client'
import { buildDatabaseUrl } from './database-url'

declare global {
  // eslint-disable-next-line no-var
  var __prismaClient: PrismaClient | undefined
}

export const prisma: PrismaClient =
  globalThis.__prismaClient ??
  new PrismaClient({
    datasourceUrl: buildDatabaseUrl(),
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prismaClient = prisma
}
