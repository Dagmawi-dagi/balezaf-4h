import { loadEnv } from './server/utils/env'
import { buildDatabaseUrl } from './server/utils/database-url'
import { defineConfig } from 'prisma/config'

loadEnv()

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
const command = process.argv.slice(2).join(' ')

if (!databaseUrl) {
  const isGenerate = process.argv.some((arg) => arg === 'generate')

  if (!isGenerate) {
    throw new Error(
      [
        'Database connection is not configured for the Prisma CLI.',
        'Create a .env file in the project root (next to package.json) containing:',
        '  DB_HOST=localhost',
        '  DB_PORT=3306',
        '  DB_NAME=BALF',
        '  DB_USER=BALF',
        '  DB_PASSWORD=your-database-password',
        'or set DATABASE_URL (mysql://user:password@host:3306/database).',
        'Plesk panel environment variables are not always visible to SSH/CLI',
        'commands, so keep a .env file in the application root.',
      ].join('\n')
    )
  }

  console.warn(
    `[prisma] Database connection is not configured${command ? ` for "${command}"` : ''}. ` +
      'Copy .env.example to .env in the project root for migrate/seed commands.'
  )
}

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
