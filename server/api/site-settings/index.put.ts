import { defineEventHandler, readBody, createError } from 'h3'
import { prisma } from '../../utils/prisma'
import { requireAdmin } from '../../utils/auth'
import { sanitizeContactSettings } from '../../utils/site-settings'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  const settings = sanitizeContactSettings(body)

  if (!settings.primaryPhone) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Primary phone number is required.',
    })
  }

  if (!EMAIL_PATTERN.test(settings.email)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Please enter a valid contact email address.',
    })
  }

  await prisma.siteSetting.upsert({
    where: { key: 'contact' },
    update: { value: settings as any },
    create: { key: 'contact', value: settings as any },
  })

  return {
    success: true,
    data: settings,
  }
})
