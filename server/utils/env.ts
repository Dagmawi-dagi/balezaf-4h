import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from 'dotenv'

let loaded = false

/**
 * Paths where a `.env` file may live. The module-relative paths cover both
 * development (`server/utils`) and the bundled server
 * (`.output/server/chunks/...`), while the cwd paths cover Plesk starting the
 * app from the application root or from `.output/server`.
 */
function candidatePaths(): string[] {
  const paths: string[] = []

  try {
    const here = dirname(fileURLToPath(import.meta.url))
    paths.push(
      resolve(here, '../../.env'),
      resolve(here, '../../../.env'),
      resolve(here, '../../../../.env')
    )
  } catch {
    // `import.meta.url` is unavailable in some CJS tooling.
  }

  paths.push(
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), '../.env'),
    resolve(process.cwd(), '../../.env')
  )

  return [...new Set(paths)]
}

/**
 * Plesk and other panels inject env vars into the process, but their panel
 * variables are often not visible to SSH commands like `prisma migrate`.
 * Load `.env` without overriding variables that are already set.
 */
export function loadEnv(): void {
  if (loaded) return
  loaded = true

  for (const path of candidatePaths()) {
    if (!existsSync(path)) continue
    config({ path })
    break
  }
}
