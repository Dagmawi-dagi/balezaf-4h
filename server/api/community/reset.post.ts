import { defineEventHandler } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { ensureCommunitySeeded } from '../../utils/community'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  await prisma.communityStory.deleteMany()
  await ensureCommunitySeeded()

  return { success: true, message: 'Community stories reset to defaults.' }
})
