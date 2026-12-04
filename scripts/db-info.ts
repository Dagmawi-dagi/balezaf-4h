import { buildDatabaseUrl } from '../server/utils/database-url'

try {
  const url = new URL(buildDatabaseUrl())
  const database = decodeURIComponent(url.pathname.replace(/^\//, ''))
  const user = decodeURIComponent(url.username)

  console.log('Resolved database target:')
  console.log(`  host:     ${url.hostname}`)
  console.log(`  port:     ${url.port || '5432'}`)
  console.log(`  database: ${database}`)
  console.log(`  user:     ${user}`)
  console.log(`  schema:   ${url.searchParams.get('schema') || 'public'}`)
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
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
