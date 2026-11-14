import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { toProductData } from '../../utils/content'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  const items = Array.isArray(body?.items) ? body.items : null

  if (!items || items.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'An array of products is required.' })
  }

  const data = items.map((item: any, index: number) => {
    const mapped = toProductData({ sortOrder: index, ...item })
    return {
      ...mapped,
      ...(item?.id ? { id: String(item.id).trim() } : {}),
    }
  })

  if (data.some((item) => !item.name)) {
    throw createError({ statusCode: 400, statusMessage: 'Every product must have a name.' })
  }

  const flagshipCount = data.filter((item) => item.isTopFlagship).length
  if (flagshipCount > 3) {
    throw createError({ statusCode: 400, statusMessage: 'At most 3 products can be featured as flagships.' })
  }

  await prisma.$transaction([
    prisma.product.deleteMany(),
    prisma.product.createMany({ data }),
  ])

  const products = await prisma.product.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  })

  return { success: true, data: products }
})
