import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { toEventData } from '../../utils/content'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  const data = toEventData(body)

  if ((!data.title && !data.titleAm) || (!data.date && !data.dateAm) || (!data.text && !data.textAm)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Event title, date, and description are required in English or Amharic.',
    })
  }

  const requestedId = body?.id ? String(body.id).trim() : ''
  if (requestedId) {
    const existing = await prisma.event.findUnique({ where: { id: requestedId } })
    if (existing) {
      throw createError({ statusCode: 409, statusMessage: 'An event with that ID already exists.' })
    }
  }

  const created = await prisma.event.create({
    data: requestedId ? { ...data, id: requestedId } : data,
  })

  return { success: true, data: created }
})
