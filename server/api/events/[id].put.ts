import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { toEventData } from '../../utils/content'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Event ID is required.' })
  }

  const existing = await prisma.event.findUnique({ where: { id } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Event not found.' })
  }

  const body = await readBody(event)
  const data = toEventData({ ...existing, ...body })

  if ((!data.title && !data.titleAm) || (!data.date && !data.dateAm) || (!data.text && !data.textAm)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Event title, date, and description are required in English or Amharic.',
    })
  }

  const updated = await prisma.event.update({
    where: { id },
    data,
  })

  return { success: true, data: updated }
})
