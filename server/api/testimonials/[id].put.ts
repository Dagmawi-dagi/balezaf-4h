import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { serializeTestimonial, toTestimonialData } from '../../utils/content'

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

  const body = await readBody(event)
  const data = toTestimonialData({ ...existing, ...body })

  if (!data.quote) {
    throw createError({ statusCode: 400, statusMessage: 'Testimonial quote is required.' })
  }

  const updated = await prisma.testimonial.update({
    where: { id },
    data,
  })

  return { success: true, data: serializeTestimonial(updated) }
})
