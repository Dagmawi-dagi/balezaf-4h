import { defineEventHandler, getRouterParam, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'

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

  await prisma.aboutSection.delete({ where: { id } })

  return { success: true, message: 'About section deleted successfully.' }
})
