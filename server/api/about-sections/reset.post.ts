import { defineEventHandler } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { ensureAboutSectionsSeeded } from '../../utils/about-sections'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  await prisma.aboutSection.deleteMany()
  await ensureAboutSectionsSeeded()

  return { success: true, message: 'About page sections reset to defaults.' }
})
