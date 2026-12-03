import { computed } from 'vue'
import timelineDefaults from '~/data/about-timeline.json'

export interface AboutTimelineEntry {
  id: string
  yearEn: string
  yearAm: string
  titleEn: string
  titleAm: string
  descriptionEn: string
  descriptionAm: string
  isPublished: boolean
  sortOrder: number
}

export interface AboutTimelineMilestone {
  year: string
  title: string
  description: string
}

function cloneDefaults(): AboutTimelineEntry[] {
  return (timelineDefaults as any[]).map((entry, index) => ({
    id: `default-${index}`,
    ...JSON.parse(JSON.stringify(entry)),
    sortOrder: index,
    isPublished: true,
  }))
}

export function emptyAboutTimelineEntry(): AboutTimelineEntry {
  return {
    id: '',
    yearEn: '',
    yearAm: '',
    titleEn: '',
    titleAm: '',
    descriptionEn: '',
    descriptionAm: '',
    isPublished: true,
    sortOrder: 0,
  }
}

async function fetchTimeline(includeAll: boolean): Promise<AboutTimelineEntry[]> {
  try {
    const res: any = await $fetch(
      includeAll ? '/api/about-timeline?all=true' : '/api/about-timeline'
    )
    if (res?.success && Array.isArray(res.data)) {
      return res.data as AboutTimelineEntry[]
    }
  } catch (error) {
    console.warn('Could not load the About timeline from the database:', error)
  }
  return cloneDefaults()
}

export function useAboutTimeline(options: { all?: boolean } = {}) {
  const includeAll = Boolean(options.all)
  const key = includeAll ? 'about-timeline-admin' : 'about-timeline'

  const { data, pending, error, refresh } = useAsyncData<AboutTimelineEntry[]>(
    key,
    () => fetchTimeline(includeAll),
    {
      default: cloneDefaults,
      server: true,
    }
  )

  const entries = computed(() => data.value || [])

  function localize(isAmharic: boolean): AboutTimelineMilestone[] {
    return entries.value.map((entry) => ({
      year: (isAmharic ? entry.yearAm : entry.yearEn) || entry.yearEn || entry.yearAm,
      title:
        (isAmharic ? entry.titleAm : entry.titleEn) || entry.titleEn || entry.titleAm,
      description:
        (isAmharic ? entry.descriptionAm : entry.descriptionEn) ||
        entry.descriptionEn ||
        entry.descriptionAm,
    }))
  }

  async function addEntry(entry: Partial<AboutTimelineEntry>): Promise<boolean> {
    const res: any = await $fetch('/api/about-timeline', {
      method: 'POST',
      body: entry,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function updateEntry(
    id: string,
    entry: Partial<AboutTimelineEntry>
  ): Promise<boolean> {
    const res: any = await $fetch(`/api/about-timeline/${id}`, {
      method: 'PUT',
      body: entry,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function deleteEntry(id: string): Promise<boolean> {
    const res: any = await $fetch(`/api/about-timeline/${id}`, {
      method: 'DELETE',
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function resetTimeline(): Promise<boolean> {
    const res: any = await $fetch('/api/about-timeline/reset', { method: 'POST' })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  return {
    entries,
    loading: pending,
    error,
    refresh,
    localize,
    addEntry,
    updateEntry,
    deleteEntry,
    resetTimeline,
  }
}
