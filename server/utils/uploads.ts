import { loadEnv } from './env'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { createError } from 'h3'

loadEnv()

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // 10 MB per file
export const MAX_TOTAL_UPLOAD_BYTES = 25 * 1024 * 1024 // 25 MB per application
export const MAX_FILES_PER_APPLICATION = 5

const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(process.cwd(), '.data/uploads')

const MIME_BY_EXTENSION: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
}

export interface PendingUpload {
  filename: string
  data: Buffer
  mimeType?: string
}

export interface SavedUpload {
  originalName: string
  storedName: string
  mimeType: string
  size: number
}

function sanitizeOriginalName(filename: string): string {
  const base = path.basename(filename).replace(/[^\w.\- ()]/g, '_').trim()
  return (base || 'upload').slice(0, 180)
}

export function getUploadDirectory(): string {
  return UPLOAD_DIR
}

export async function saveUploadedFile(upload: PendingUpload): Promise<SavedUpload> {
  const originalName = sanitizeOriginalName(upload.filename)
  const extension = path.extname(originalName).toLowerCase()
  const mimeType = MIME_BY_EXTENSION[extension]

  if (!mimeType) {
    throw createError({
      statusCode: 415,
      statusMessage: `Unsupported file type. Allowed: ${Object.keys(MIME_BY_EXTENSION).join(', ')}`,
    })
  }

  if (!upload.data || upload.data.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: `The uploaded file "${originalName}" is empty.`,
    })
  }

  if (upload.data.length > MAX_UPLOAD_BYTES) {
    throw createError({
      statusCode: 413,
      statusMessage: `The uploaded file "${originalName}" exceeds the 10 MB limit.`,
    })
  }

  const storedName = `${randomUUID()}${extension}`
  await fs.mkdir(UPLOAD_DIR, { recursive: true })
  await fs.writeFile(path.join(UPLOAD_DIR, storedName), upload.data)

  return {
    originalName,
    storedName,
    mimeType,
    size: upload.data.length,
  }
}

export function resolveStoredFile(storedName: string): string {
  if (!/^[a-f0-9-]+\.[a-z0-9]+$/i.test(storedName)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid stored file name.',
    })
  }

  return path.join(UPLOAD_DIR, storedName)
}

export async function removeStoredFile(storedName: string): Promise<void> {
  try {
    await fs.unlink(resolveStoredFile(storedName))
  } catch (error: any) {
    // A missing file should not block application deletion.
    if (error?.code !== 'ENOENT') {
      console.warn(`Could not remove uploaded file "${storedName}":`, error?.message || error)
    }
  }
}
