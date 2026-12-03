import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { toProductData } from '../../utils/content'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  const data = toProductData(body)

  if (!data.name && !data.nameAm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Product name is required in English or Amharic.',
    })
  }

  const requestedId = body?.id ? String(body.id).trim() : ''
  if (requestedId) {
    const existing = await prisma.product.findUnique({ where: { id: requestedId } })
    if (existing) {
      throw createError({ statusCode: 409, statusMessage: 'A product with that ID already exists.' })
    }
  }

  const product = await prisma.product.create({
    data: requestedId ? { ...data, id: requestedId } : data,
  })

  return { success: true, data: product }
})
