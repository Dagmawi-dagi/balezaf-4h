import { createError } from 'h3'
import timelineDefaults from '../../app/data/about-timeline.json'
import { prisma } from './prisma'

function text(value: unknown, maxLength = 4000): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

function bool(value: unknown, fallback = true): boolean {
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') return !['false', '0', 'no'].includes(value.toLowerCase())
  return Boolean(value)
}

function number(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback
}

export function toAboutTimelineData(input: any) {
  return {
    yearEn: text(input?.yearEn ?? input?.year, 80),
    yearAm: text(input?.yearAm ?? input?.year, 80),
    titleEn: text(input?.titleEn ?? input?.title, 300),
    titleAm: text(input?.titleAm ?? input?.title, 300),
    descriptionEn: text(input?.descriptionEn ?? input?.description, 8000),
    descriptionAm: text(input?.descriptionAm ?? input?.description, 8000),
    sortOrder: number(input?.sortOrder, 0),
    isPublished: bool(input?.isPublished, true),
  }
}

export function getDefaultAboutTimeline(): any[] {
  return JSON.parse(JSON.stringify(timelineDefaults)) as any[]
}

/**
 * Populates about_timeline_entries from the bundled defaults the first time the
 * list is requested. After that the database is the source of truth.
 */
export async function ensureAboutTimelineSeeded() {
  // A running dev server keeps the Prisma client in memory. If the schema was
  // changed after it started, the model is missing until it is regenerated and
  // the server is restarted — surface that clearly instead of a generic 500.
  if (!(prisma as any).aboutTimelineEntry) {
    throw createError({
      statusCode: 503,
      statusMessage:
        'About timeline database client is out of date. Run "npx prisma generate" and restart the server.',
    })
  }

  const count = await prisma.aboutTimelineEntry.count()
  if (count > 0) return

  const entries = getDefaultAboutTimeline()
  if (!entries.length) return

  await prisma.$transaction(
    entries.map((entry, index) =>
      prisma.aboutTimelineEntry.create({
        data: toAboutTimelineData({ ...entry, sortOrder: index }),
      })
    )
  )
}
