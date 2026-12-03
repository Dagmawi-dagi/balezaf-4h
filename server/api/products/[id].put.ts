import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { toProductData } from '../../utils/content'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Product ID is required.' })
  }

  const existing = await prisma.product.findUnique({ where: { id } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Product not found.' })
  }

  const body = await readBody(event)
  const data = toProductData({ ...existing, ...body })

  if (!data.name && !data.nameAm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Product name is required in English or Amharic.',
    })
  }

  const product = await prisma.product.update({
    where: { id },
    data,
  })

  return { success: true, data: product }
})
