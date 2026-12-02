import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { ensureCommunitySeeded, toCommunityStoryData } from '../../utils/community'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  await ensureCommunitySeeded()

  const body = await readBody(event)
  const data = toCommunityStoryData(body)

  if (!data.titleEn && !data.titleAm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Community story title is required.',
    })
  }

  const created = await prisma.communityStory.create({ data })

  return { success: true, data: created }
})
