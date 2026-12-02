import { defineEventHandler, getRouterParam, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Community story ID is required.' })
  }

  const existing = await prisma.communityStory.findUnique({ where: { id } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Community story not found.' })
  }

  await prisma.communityStory.delete({ where: { id } })

  return { success: true, message: 'Community story deleted successfully.' }
})
