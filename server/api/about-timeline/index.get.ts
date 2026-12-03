import { defineEventHandler, getQuery } from 'h3'
import { prisma } from '../../utils/prisma'
import { getUserFromEvent } from '../../utils/auth'
import {
  ensureAboutTimelineSeeded,
  getDefaultAboutTimeline,
} from '../../utils/about-timeline'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const user = getUserFromEvent(event)
  const includeAll = query.all === 'true' && user?.role === 'ADMIN'

  try {
    await ensureAboutTimelineSeeded()

    const entries = await prisma.aboutTimelineEntry.findMany({
      where: includeAll ? {} : { isPublished: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    })

    return { success: true, data: entries }
  } catch (err) {
    console.warn('Could not load About timeline from DB, serving defaults:', err)
    return {
      success: true,
      data: getDefaultAboutTimeline().map((entry, index) => ({
        id: `default-${index}`,
        ...entry,
        sortOrder: index,
        isPublished: true,
      })),
    }
  }
})
