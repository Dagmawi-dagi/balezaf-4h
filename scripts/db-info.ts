import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { PrismaClient } from '@prisma/client'
import { buildDatabaseUrl } from '../server/utils/database-url'

function findMysql(): string | undefined {
  const inPath = spawnSync('mysql', ['--version'], { encoding: 'utf8' })
  if (!inPath.error) return 'mysql'

  for (const candidate of ['/usr/bin/mysql', '/usr/local/mysql/bin/mysql']) {
    if (existsSync(candidate)) return candidate
  }

  return undefined
}

function runMysqlDiagnostic(url: URL) {
  const mysql = findMysql()
  if (!mysql) {
    console.log(
      '\nThe mysql client is not installed. Install it or check the MySQL server log for' +
        ' the exact error message.'
    )
    return
  }

  const result = spawnSync(
    mysql,
    [
      '--protocol=TCP',
      '-h',
      url.hostname,
      '-P',
      url.port || '3306',
      '-u',
      decodeURIComponent(url.username),
      '-D',
      decodeURIComponent(url.pathname.replace(/^\//, '')),
      '-e',
      'select database() as `database`, current_user() as `user`;',
    ],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        MYSQL_PWD: decodeURIComponent(url.password),
      },
    }
  )

  console.log('\nmysql diagnostic:')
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
  console.log(`  port:     ${parsed.port || '3306'}`)
  console.log(`  database: ${database}`)
  console.log(`  user:     ${user}`)
  console.log(
    `  password: ${
      process.env.DB_PASSWORD || process.env.DATABASE_PASSWORD ? 'set' : 'not set'
    }`
  )

  const prisma = new PrismaClient({ datasourceUrl: url })

  try {
    const rows = await prisma.$queryRawUnsafe<
      Array<{ current_database: string; current_user: string; version: string }>
    >(
      'select database() as `current_database`, current_user() as `current_user`, version() as `version`'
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
    runMysqlDiagnostic(parsed)
  } finally {
    await prisma.$disconnect()
  }
}

main()
