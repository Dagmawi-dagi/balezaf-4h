import { defineEventHandler, getRouterParam, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'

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

  await prisma.aboutTimelineEntry.delete({ where: { id } })

  return { success: true, message: 'Timeline entry deleted successfully.' }
})
