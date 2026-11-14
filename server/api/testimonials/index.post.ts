import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { serializeTestimonial, toTestimonialData } from '../../utils/content'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  const data = toTestimonialData(body)

  if (!data.quote) {
    throw createError({ statusCode: 400, statusMessage: 'Testimonial quote is required.' })
  }

  const requestedId = body?.id ? String(body.id).trim() : ''
  if (requestedId) {
    const existing = await prisma.testimonial.findUnique({ where: { id: requestedId } })
    if (existing) {
      throw createError({ statusCode: 409, statusMessage: 'A testimonial with that ID already exists.' })
    }
  }

  const created = await prisma.testimonial.create({
    data: requestedId ? { ...data, id: requestedId } : data,
  })

  return { success: true, data: serializeTestimonial(created) }
})
