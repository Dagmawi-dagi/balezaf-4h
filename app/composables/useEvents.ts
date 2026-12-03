import { computed } from 'vue'
import defaultEventsData from '~/data/events.json'

export interface EventItem {
  id: string
  title: string
  titleAm?: string
  date: string
  dateAm?: string
  place: string
  placeAm?: string
  category: string
  categoryAm?: string
  text: string
  textAm?: string
  image?: string | null
  status: string
  sortOrder?: number
}

/** Applies the selected language with a fallback to the other language. */
export function localizeEvent(event: EventItem, isAmharic: boolean): EventItem {
  const pick = (primary?: string, fallback?: string) =>
    primary && primary.trim() ? primary : (fallback || '')
  const localized = (en?: string, am?: string) =>
    isAmharic ? pick(am, en) : pick(en, am)

  return {
    ...event,
    title: localized(event.title, event.titleAm),
    date: localized(event.date, event.dateAm),
    place: localized(event.place, event.placeAm),
    category: localized(event.category, event.categoryAm),
    text: localized(event.text, event.textAm),
  }
}

const defaultEvents = defaultEventsData as EventItem[]

function cloneDefaults(): EventItem[] {
  return JSON.parse(JSON.stringify(defaultEvents))
}

async function fetchEventsFromApi(includeAll: boolean): Promise<EventItem[]> {
  try {
    const res: any = await $fetch(includeAll ? '/api/events?all=true' : '/api/events')
    if (res?.success && Array.isArray(res.data)) {
      return res.data as EventItem[]
    }
  } catch (error) {
    console.warn('Could not load events from the database:', error)
  }
  return cloneDefaults()
}

export function useEvents(options: { all?: boolean } = {}) {
  const includeAll = Boolean(options.all)
  const key = includeAll ? 'events-admin' : 'events'

  const { data, pending, error, refresh } = useAsyncData<EventItem[]>(
    key,
    () => fetchEventsFromApi(includeAll),
    {
      default: cloneDefaults,
      server: true,
    }
  )

  const events = computed(() => data.value || [])

  async function addEvent(item: EventItem): Promise<boolean> {
    const res: any = await $fetch('/api/events', {
      method: 'POST',
      body: item,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function updateEvent(id: string, updated: Partial<EventItem>): Promise<boolean> {
    const res: any = await $fetch(`/api/events/${id}`, {
      method: 'PUT',
      body: updated,
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  async function deleteEvent(id: string): Promise<boolean> {
    const res: any = await $fetch(`/api/events/${id}`, {
      method: 'DELETE',
    })
    if (res?.success) {
      await refresh()
      return true
    }
    return false
  }

  return {
    events,
    loading: pending,
    error,
    refresh,
    addEvent,
    updateEvent,
    deleteEvent,
  }
}
