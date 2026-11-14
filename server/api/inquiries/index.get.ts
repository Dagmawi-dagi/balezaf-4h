import { defineEventHandler, getQuery } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'

const STATUSES = ['NEW', 'IN_PROGRESS', 'RESPONDED', 'CLOSED']

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const query = getQuery(event)
  const requestedStatus = query.status ? String(query.status).toUpperCase() : ''
  const status = STATUSES.includes(requestedStatus) ? requestedStatus : undefined

  const inquiries = await prisma.inquiry.findMany({
    where: status ? { status: status as 'NEW' | 'IN_PROGRESS' | 'RESPONDED' | 'CLOSED' } : {},
    orderBy: { createdAt: 'desc' },
  })

  return {
    success: true,
    data: inquiries,
  }
})
