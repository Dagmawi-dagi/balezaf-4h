import { computed } from 'vue'
import communityDefaults from '~/data/community.json'

export interface CommunityStoryStat {
  valueEn: string
  valueAm: string
  labelEn: string
  labelAm: string
}

export interface CommunityStory {
  id: string
  badgeEn: string
  badgeAm: string
  locationEn: string
  locationAm: string
  titleEn: string
  titleAm: string
  descriptionEn: string
  descriptionAm: string
  image?: string | null
  stats: CommunityStoryStat[]
  isPublished: boolean
  sortOrder: number
}

function cloneDefaults(): CommunityStory[] {
  return (communityDefaults as any[]).map((story, index) => ({
    id: `default-${index}`,
    ...JSON.parse(JSON.stringify(story)),
    sortOrder: index,
    isPublished: true,
  }))
}

async function fetchStories(includeAll: boolean): Promise<CommunityStory[]> {
  try {
    const res: any = await $fetch(includeAll ? '/api/community?all=true' : '/api/community')
    if (res?.success && Array.isArray(res.data)) {
      return res.data as CommunityStory[]
    }
  } catch (error) {
    console.warn('Could not load community stories from the database:', error)
  }
  return cloneDefaults()
}

export function useCommunity(options: { all?: boolean } = {}) {
  const includeAll = Boolean(options.all)
  const key = includeAll ? 'community-admin' : 'community-stories'

  const { data, pending, error, refresh } = useAsyncData<CommunityStory[]>(
    key,
    () => fetchStories(includeAll),
    {
      default: cloneDefaults,
      server: true,
    }
  )

  const stories = computed(() => data.value || [])

  async function addStory(story: Partial<CommunityStory>): Promise<boolean> {
    const res: any = await $fetch('/api/community', {
      method: 'POST',
      body: story,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function updateStory(id: string, story: Partial<CommunityStory>): Promise<boolean> {
    const res: any = await $fetch(`/api/community/${id}`, {
      method: 'PUT',
      body: story,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function deleteStory(id: string): Promise<boolean> {
    const res: any = await $fetch(`/api/community/${id}`, {
      method: 'DELETE',
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function resetStories(): Promise<boolean> {
    const res: any = await $fetch('/api/community/reset', { method: 'POST' })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  return {
    stories,
    loading: pending,
    error,
    refresh,
    addStory,
    updateStory,
    deleteStory,
    resetStories,
  }
}
