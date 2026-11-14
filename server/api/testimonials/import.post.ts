import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { serializeTestimonial, toTestimonialData } from '../../utils/content'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  const items = Array.isArray(body?.items) ? body.items : null

  if (!items || items.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'An array of testimonials is required.' })
  }

  const data = items.map((item: any, index: number) => {
    const mapped = toTestimonialData({ sortOrder: index, ...item })
    const createdAt = item?.createdAt ? new Date(item.createdAt) : null

    return {
      ...mapped,
      ...(item?.id ? { id: String(item.id).trim() } : {}),
      ...(createdAt && !Number.isNaN(createdAt.getTime()) ? { createdAt } : {}),
    }
  })

  if (data.some((item) => !item.quote)) {
    throw createError({ statusCode: 400, statusMessage: 'Every testimonial must have a quote.' })
  }

  await prisma.$transaction([
    prisma.testimonial.deleteMany(),
    prisma.testimonial.createMany({ data }),
  ])

  const testimonials = await prisma.testimonial.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  })

  return {
    success: true,
    data: testimonials.map(serializeTestimonial),
  }
})
