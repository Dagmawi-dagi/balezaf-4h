import { defineEventHandler, getRouterParam, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Inquiry ID is required.' })
  }

  const existing = await prisma.inquiry.findUnique({ where: { id } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Inquiry not found.' })
  }

  await prisma.inquiry.delete({ where: { id } })

  return { success: true, message: 'Inquiry deleted successfully.' }
})
