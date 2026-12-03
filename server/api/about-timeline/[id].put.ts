import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { toAboutTimelineData } from '../../utils/about-timeline'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Timeline entry ID is required.' })
  }

  const existing = await prisma.aboutTimelineEntry.findUnique({ where: { id } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Timeline entry not found.' })
  }

  const body = await readBody(event)
  const data = toAboutTimelineData({ ...existing, ...body })

  if (!data.yearEn && !data.yearAm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'A timeline year is required.',
    })
  }

  if (!data.titleEn && !data.titleAm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'A timeline title is required.',
    })
  }

  const updated = await prisma.aboutTimelineEntry.update({ where: { id }, data })

  return { success: true, data: updated }
})
