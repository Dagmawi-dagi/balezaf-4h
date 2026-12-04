import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { PrismaClient } from '@prisma/client'
import { buildDatabaseUrl } from '../server/utils/database-url'

function findPsql(): string | undefined {
  const inPath = spawnSync('psql', ['--version'], { encoding: 'utf8' })
  if (!inPath.error) return 'psql'

  const base = '/usr/lib/postgresql'
  if (!existsSync(base)) return undefined

  const versions = readdirSync(base).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
  for (const version of versions) {
    const candidate = join(base, version, 'bin', 'psql')
    if (existsSync(candidate)) return candidate
  }

  return undefined
}

function runPsqlDiagnostic(url: URL) {
  const psql = findPsql()
  if (!psql) {
    console.log(
      '\npsql is not installed. Install the PostgreSQL client or check the PostgreSQL server log' +
        ' for the exact FATAL message.'
    )
    return
  }

  const result = spawnSync(
    psql,
    [
      '-h',
      url.hostname,
      '-p',
      url.port || '5432',
      '-U',
      decodeURIComponent(url.username),
      '-d',
      decodeURIComponent(url.pathname.replace(/^\//, '')),
      '-c',
      'select current_database() as database, current_user as "user";',
    ],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        PGPASSWORD: decodeURIComponent(url.password),
      },
    }
  )

  console.log('\npsql diagnostic:')
  if (result.stdout.trim()) console.log(result.stdout.trim())
  if (result.stderr.trim()) console.log(result.stderr.trim())
}

async function main() {
  let url: string

  try {
    url = buildDatabaseUrl()
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
    return
  }

  const parsed = new URL(url)
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ''))
  const user = decodeURIComponent(parsed.username)

  console.log('Resolved database target:')
  console.log(`  host:     ${parsed.hostname}`)
  console.log(`  port:     ${parsed.port || '5432'}`)
  console.log(`  database: ${database}`)
  console.log(`  user:     ${user}`)
  console.log(`  schema:   ${parsed.searchParams.get('schema') || 'public'}`)
  console.log(
    `  password: ${
      process.env.DB_PASSWORD || process.env.DATABASE_PASSWORD ? 'set' : 'not set'
    }`
  )

  if (database === user) {
    console.warn(
      '\nWarning: the database name and user name are identical. Check DB_NAME;' +
        ' it should be the database (for example BALF), not the user (for example BALF_user).'
    )
  }

  const prisma = new PrismaClient({ datasourceUrl: url })

  try {
    const rows = await prisma.$queryRawUnsafe<
      Array<{ current_database: string; current_user: string; version: string }>
    >(
      'select current_database() as current_database, current_user as current_user, version() as version'
    )
    const row = rows[0]

    console.log('\nConnection: OK')
    console.log(`  server database: ${row?.current_database}`)
    console.log(`  server user:     ${row?.current_user}`)
    console.log(`  version:         ${row?.version?.split(',')[0]}`)
  } catch (error) {
    console.error('\nConnection: FAILED')
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
    runPsqlDiagnostic(parsed)
  } finally {
    await prisma.$disconnect()
  }
}

main()
