import { createError } from 'h3'
import communityDefaults from '../../app/data/community.json'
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

function statsArray(value: unknown) {
  if (!Array.isArray(value)) return []
  return value.map((entry: any) => ({
    valueEn: text(entry?.valueEn ?? entry?.value, 120),
    valueAm: text(entry?.valueAm ?? entry?.value, 120),
    labelEn: text(entry?.labelEn ?? entry?.label, 200),
    labelAm: text(entry?.labelAm ?? entry?.label, 200),
  }))
}

export function toCommunityStoryData(input: any) {
  return {
    badgeEn: text(input?.badgeEn ?? input?.badge, 200),
    badgeAm: text(input?.badgeAm ?? input?.badge, 200),
    locationEn: text(input?.locationEn ?? input?.location, 200),
    locationAm: text(input?.locationAm ?? input?.location, 200),
    titleEn: text(input?.titleEn ?? input?.title, 300),
    titleAm: text(input?.titleAm ?? input?.title, 300),
    descriptionEn: text(input?.descriptionEn ?? input?.description, 8000),
    descriptionAm: text(input?.descriptionAm ?? input?.description, 8000),
    // Uploaded images are stored as base64 data URLs, so allow a generous limit.
    image: text(input?.image, 2_000_000) || null,
    stats: statsArray(input?.stats),
    sortOrder: number(input?.sortOrder, 0),
    isPublished: bool(input?.isPublished, true),
  }
}

export function getDefaultCommunityStories(): any[] {
  return JSON.parse(JSON.stringify(communityDefaults)) as any[]
}

/**
 * Populates the community_stories table from the bundled defaults the first
 * time the list is requested. After that the database is the source of truth.
 */
export async function ensureCommunitySeeded() {
  // A running dev server keeps the Prisma client in memory. If the schema was
  // changed after it started, the model is missing until it is regenerated and
  // the server is restarted — surface that clearly instead of a generic 500.
  if (!(prisma as any).communityStory) {
    throw createError({
      statusCode: 503,
      statusMessage:
        'Community database client is out of date. Run "npx prisma generate" and restart the server.',
    })
  }

  const count = await prisma.communityStory.count()
  if (count > 0) return

  const stories = getDefaultCommunityStories()
  if (!stories.length) return

  await prisma.$transaction(
    stories.map((story, index) =>
      prisma.communityStory.create({
        data: toCommunityStoryData({ ...story, sortOrder: index }),
      })
    )
  )
}
