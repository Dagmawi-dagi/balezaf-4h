import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { ensureAboutSectionsSeeded, toAboutSectionData } from '../../utils/about-sections'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  await ensureAboutSectionsSeeded()

  const body = await readBody(event)
  const data = toAboutSectionData(body)

  const hasTitle = Boolean(data.content.en.title || data.content.am.title)
  const hasTabs = data.content.en.tabs.length > 0 || data.content.am.tabs.length > 0
  if (!hasTitle && !hasTabs) {
    throw createError({
      statusCode: 400,
      statusMessage: 'About section heading or at least one tab is required.',
    })
  }

  const created = await prisma.aboutSection.create({ data })

  return { success: true, data: created }
})
