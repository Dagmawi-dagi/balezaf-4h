import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import {
  ensureAboutTimelineSeeded,
  toAboutTimelineData,
} from '../../utils/about-timeline'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  await ensureAboutTimelineSeeded()

  const body = await readBody(event)
  const data = toAboutTimelineData(body)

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

  const created = await prisma.aboutTimelineEntry.create({ data })

  return { success: true, data: created }
})
