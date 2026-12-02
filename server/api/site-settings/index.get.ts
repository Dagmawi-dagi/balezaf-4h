import { defineEventHandler } from 'h3'
import { prisma } from '../../utils/prisma'
import { DEFAULT_CONTACT_SETTINGS, sanitizeContactSettings } from '../../utils/site-settings'

export default defineEventHandler(async () => {
  try {
    const record = await prisma.siteSetting.findUnique({
      where: { key: 'contact' },
    })

    return {
      success: true,
      data: record
        ? sanitizeContactSettings(record.value)
        : DEFAULT_CONTACT_SETTINGS,
    }
  } catch (err) {
    console.warn('Could not load site settings from DB, serving defaults:', err)
    return {
      success: true,
      data: DEFAULT_CONTACT_SETTINGS,
    }
  }
})
