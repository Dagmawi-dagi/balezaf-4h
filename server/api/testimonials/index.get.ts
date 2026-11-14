import { defineEventHandler } from 'h3'
import { prisma } from '../../utils/prisma'
import { serializeTestimonial } from '../../utils/content'

export default defineEventHandler(async () => {
  const testimonials = await prisma.testimonial.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  })

  return {
    success: true,
    data: testimonials.map(serializeTestimonial),
  }
})
