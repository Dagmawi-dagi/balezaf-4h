import { defineEventHandler, getQuery } from 'h3'
import { prisma } from '../../utils/prisma'
import { getUserFromEvent } from '../../utils/auth'
import {
  ensureAboutSectionsSeeded,
  getAboutSectionDefaults,
} from '../../utils/about-sections'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const user = getUserFromEvent(event)
  const includeAll = query.all === 'true' && user?.role === 'ADMIN'

  try {
    await ensureAboutSectionsSeeded()

    const sections = await prisma.aboutSection.findMany({
      where: includeAll ? {} : { isPublished: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    })

    return { success: true, data: sections }
  } catch (err) {
    console.warn('Could not load about sections from DB, serving defaults:', err)
    const defaults = await getAboutSectionDefaults()
    return {
      success: true,
      data: defaults.filter((section) => includeAll || section.isPublished),
    }
  }
})
