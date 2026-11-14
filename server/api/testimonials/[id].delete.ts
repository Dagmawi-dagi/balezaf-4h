import { defineEventHandler, getRouterParam, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Testimonial ID is required.' })
  }

  const existing = await prisma.testimonial.findUnique({ where: { id } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Testimonial not found.' })
  }

  await prisma.testimonial.delete({ where: { id } })

  return { success: true, message: 'Testimonial deleted successfully.' }
})
