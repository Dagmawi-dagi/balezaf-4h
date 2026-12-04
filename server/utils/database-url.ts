import { loadEnv } from './env'

function read(name: string): string {
  return (process.env[name] || '').trim()
}

function first(names: string[]): string {
  for (const name of names) {
    const value = read(name)
    if (value) return value
  }
  return ''
}

/**
 * Builds the PostgreSQL connection URL from either a complete DATABASE_URL or
 * from the separate values Plesk/hosting panels expose. Password and user are
 * URL-encoded, so special characters do not break the connection string.
 */
export function buildDatabaseUrl(): string {
  loadEnv()

  const rawHost = first(['DB_HOST', 'DATABASE_HOST'])
  const database = first(['DB_NAME', 'DATABASE_NAME'])
  const user = first(['DB_USER', 'DATABASE_USER'])
  const password = first(['DB_PASSWORD', 'DATABASE_PASSWORD'])
  const schema = first(['DB_SCHEMA', 'DATABASE_SCHEMA']) || 'public'

  if (!rawHost || !database || !user) {
    const explicit = first(['DATABASE_URL'])
    if (explicit) return explicit
    throw new Error(
      'Database connection is not configured. Set DB_HOST, DB_NAME, DB_USER and DB_PASSWORD, or set DATABASE_URL.'
    )
  }

  let host = rawHost
  let port = first(['DB_PORT', 'DATABASE_PORT']) || '5432'

  // Plesk shows the host as "localhost:5432"; accept that form too.
  const ipv6Host = rawHost.match(/^\[(.+)\](?::(\d+))?$/)
  if (ipv6Host) {
    host = `[${ipv6Host[1]}]`
    if (ipv6Host[2]) port = ipv6Host[2]
  } else if (rawHost.split(':').length === 2) {
    const [hostPart = rawHost, portPart] = rawHost.split(':')
    host = hostPart
    if (portPart && !read('DB_PORT') && !read('DATABASE_PORT')) port = portPart
  }

  const auth = password
    ? `${encodeURIComponent(user)}:${encodeURIComponent(password)}`
    : encodeURIComponent(user)

  return `postgresql://${auth}@${host}:${port}/${encodeURIComponent(database)}?schema=${encodeURIComponent(schema)}`
}
