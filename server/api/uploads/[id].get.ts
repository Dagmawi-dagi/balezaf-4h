import { createReadStream, promises as fs } from 'node:fs'
import { defineEventHandler, getRouterParam, createError, setHeader, sendStream } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { resolveStoredFile } from '../../utils/uploads'

function contentDisposition(filename: string): string {
  const fallback = filename.replace(/[^\w.\- ]/g, '_')
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`
}

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'File ID is required.' })
  }

  const file = await prisma.uploadedFile.findUnique({
    where: { id },
    select: {
      originalName: true,
      storedName: true,
      mimeType: true,
    },
  })

  if (!file) {
    throw createError({ statusCode: 404, statusMessage: 'File not found.' })
  }

  const filePath = resolveStoredFile(file.storedName)

  try {
    await fs.access(filePath)
  } catch {
    throw createError({
      statusCode: 404,
      statusMessage: 'The stored file is no longer available on this server.',
    })
  }

  setHeader(event, 'Content-Type', file.mimeType || 'application/octet-stream')
  setHeader(event, 'Content-Disposition', contentDisposition(file.originalName))
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  setHeader(event, 'Cache-Control', 'private, no-store')

  return sendStream(event, createReadStream(filePath))
})
