import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { toCommunityStoryData } from '../../utils/community'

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

  const body = await readBody(event)
  const data = toCommunityStoryData({ ...existing, ...body })

  if (!data.titleEn && !data.titleAm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Community story title is required.',
    })
  }

  const updated = await prisma.communityStory.update({ where: { id }, data })

  return { success: true, data: updated }
})
