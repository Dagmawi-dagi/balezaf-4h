import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { config } from 'dotenv'

let loaded = false

/**
 * Plesk and other panels inject env vars into the process, but a `.env` file is
 * also common. Load it from the project root (or from .output/server when the
 * built server is started directly) without overriding platform variables.
 */
export function loadEnv(): void {
  if (loaded) return
  loaded = true

  const candidates = [
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), '../../.env'),
    resolve(process.cwd(), '../.env'),
  ]

  for (const path of candidates) {
    if (!existsSync(path)) continue
    config({ path })
    break
  }
}
