import 'dotenv/config'
import { defineConfig } from 'prisma/config'
import { buildDatabaseUrl } from './server/utils/database-url'

function resolveDatabaseUrl(): string | undefined {
  try {
    return buildDatabaseUrl()
  } catch {
    // `prisma generate` can run during install/build without database access.
    // In that case fall back to the schema's normal env("DATABASE_URL").
    return undefined
  }
}

const databaseUrl = resolveDatabaseUrl()

// Prisma validates `env("DATABASE_URL")` in the schema before applying the
// config datasource override, so expose the assembled URL for the CLI too.
if (databaseUrl) {
  process.env.DATABASE_URL = databaseUrl
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  ...(databaseUrl
    ? {
        engine: 'classic' as const,
        datasource: {
          url: databaseUrl,
        },
      }
    : {}),
})
