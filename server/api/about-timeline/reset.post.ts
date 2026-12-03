import { defineEventHandler } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { ensureAboutTimelineSeeded } from '../../utils/about-timeline'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  await prisma.aboutTimelineEntry.deleteMany()
  await ensureAboutTimelineSeeded()

  return { success: true, message: 'About timeline reset to defaults.' }
})
