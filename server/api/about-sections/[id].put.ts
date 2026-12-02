import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { toAboutSectionData } from '../../utils/about-sections'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'About section ID is required.' })
  }

  const existing = await prisma.aboutSection.findUnique({ where: { id } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'About section not found.' })
  }

  const body = await readBody(event)
  const data = toAboutSectionData({ ...existing, ...body })

  const hasTitle = Boolean(data.content.en.title || data.content.am.title)
  const hasTabs = data.content.en.tabs.length > 0 || data.content.am.tabs.length > 0
  if (!hasTitle && !hasTabs) {
    throw createError({
      statusCode: 400,
      statusMessage: 'About section heading or at least one tab is required.',
    })
  }

  const updated = await prisma.aboutSection.update({ where: { id }, data })

  return { success: true, data: updated }
})
