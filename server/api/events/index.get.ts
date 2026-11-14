import { defineEventHandler, getQuery } from 'h3'
import { prisma } from '../../utils/prisma'
import { getUserFromEvent } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const includeAll = query.all === 'true'
  const user = getUserFromEvent(event)
  const isAdmin = user?.role === 'ADMIN'

  const where = includeAll && isAdmin ? {} : { status: 'Published' }

  const events = await prisma.event.findMany({
    where,
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  })

  return {
    success: true,
    data: events,
  }
})
