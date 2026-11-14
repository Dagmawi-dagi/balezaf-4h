import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'

const STATUSES = ['NEW', 'IN_PROGRESS', 'RESPONDED', 'CLOSED'] as const
type InquiryStatusValue = (typeof STATUSES)[number]

function text(value: unknown): string {
  return value === undefined || value === null ? '' : String(value).trim()
}

function parseDate(value: unknown): Date | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null

  const parsed = new Date(String(value))
  if (Number.isNaN(parsed.getTime())) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid replied date.' })
  }
  return parsed
}

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Inquiry ID is required.' })
  }

  const existing = await prisma.inquiry.findUnique({ where: { id } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Inquiry not found.' })
  }

  const body = await readBody(event)
  const data: {
    status?: InquiryStatusValue
    assignedTo?: string | null
    notes?: string | null
    repliedAt?: Date | null
  } = {}

  if (body?.status !== undefined) {
    const status = text(body.status).toUpperCase()
    if (!STATUSES.includes(status as InquiryStatusValue)) {
      throw createError({ statusCode: 400, statusMessage: 'Invalid inquiry status.' })
    }
    data.status = status as InquiryStatusValue
  }

  if (body?.assignedTo !== undefined) {
    const assignedTo = text(body.assignedTo)
    if (assignedTo.length > 120) {
      throw createError({ statusCode: 400, statusMessage: 'Assignee name is too long.' })
    }
    data.assignedTo = assignedTo || null
  }

  if (body?.notes !== undefined) {
    const notes = text(body.notes)
    if (notes.length > 5000) {
      throw createError({ statusCode: 400, statusMessage: 'Notes are too long. Keep them under 5000 characters.' })
    }
    data.notes = notes || null
  }

  if (body?.repliedAt !== undefined) {
    data.repliedAt = parseDate(body.repliedAt)
  }

  if (
    data.status === 'RESPONDED' &&
    data.repliedAt === undefined &&
    !existing.repliedAt
  ) {
    data.repliedAt = new Date()
  }

  if (Object.keys(data).length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'No inquiry changes were provided.' })
  }

  const inquiry = await prisma.inquiry.update({
    where: { id },
    data,
  })

  return { success: true, data: inquiry }
})
