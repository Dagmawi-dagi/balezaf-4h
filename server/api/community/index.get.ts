import { defineEventHandler, getQuery } from 'h3'
import { prisma } from '../../utils/prisma'
import { getUserFromEvent } from '../../utils/auth'
import { ensureCommunitySeeded, getDefaultCommunityStories } from '../../utils/community'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const user = getUserFromEvent(event)
  const includeAll = query.all === 'true' && user?.role === 'ADMIN'

  try {
    await ensureCommunitySeeded()

    const stories = await prisma.communityStory.findMany({
      where: includeAll ? {} : { isPublished: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    })

    return { success: true, data: stories }
  } catch (err) {
    console.warn('Could not load community stories from DB, serving defaults:', err)
    return {
      success: true,
      data: getDefaultCommunityStories().map((story, index) => ({
        id: `default-${index}`,
        ...story,
        sortOrder: index,
        isPublished: true,
      })),
    }
  }
})
