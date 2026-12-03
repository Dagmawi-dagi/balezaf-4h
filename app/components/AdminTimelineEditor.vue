<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import {
  emptyAboutTimelineEntry,
  useAboutTimeline,
  type AboutTimelineEntry,
} from '~/composables/useAboutTimeline'

const emit = defineEmits<{
  (e: 'notify', msg: string): void
}>()

const {
  entries,
  loading,
  addEntry,
  updateEntry,
  deleteEntry,
  resetTimeline,
  refresh,
} = useAboutTimeline({ all: true })

type Lang = 'en' | 'am'

const isModalOpen = ref(false)
const isNewEntry = ref(true)
const editingId = ref<string | null>(null)
const activeLang = ref<Lang>('en')
const saving = ref(false)
const reordering = ref(false)

const form = reactive<AboutTimelineEntry>(emptyAboutTimelineEntry())

const activeYear = computed({
  get: () => (activeLang.value === 'am' ? form.yearAm : form.yearEn),
  set: (value: string) => {
    if (activeLang.value === 'am') form.yearAm = value
    else form.yearEn = value
  },
})

const activeTitle = computed({
  get: () => (activeLang.value === 'am' ? form.titleAm : form.titleEn),
  set: (value: string) => {
    if (activeLang.value === 'am') form.titleAm = value
    else form.titleEn = value
  },
})

const activeDescription = computed({
  get: () => (activeLang.value === 'am' ? form.descriptionAm : form.descriptionEn),
  set: (value: string) => {
    if (activeLang.value === 'am') form.descriptionAm = value
    else form.descriptionEn = value
  },
})

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

function applyToForm(entry: AboutTimelineEntry) {
  const data = clone(entry)
  form.id = data.id
  form.yearEn = data.yearEn || ''
  form.yearAm = data.yearAm || ''
  form.titleEn = data.titleEn || ''
  form.titleAm = data.titleAm || ''
  form.descriptionEn = data.descriptionEn || ''
  form.descriptionAm = data.descriptionAm || ''
  form.isPublished = data.isPublished !== false
  form.sortOrder = data.sortOrder || 0
}

function openCreateModal() {
  isNewEntry.value = true
  editingId.value = null
  activeLang.value = 'en'
  applyToForm(emptyAboutTimelineEntry())
  form.sortOrder = entries.value.length
  isModalOpen.value = true
}

function openEditModal(entry: AboutTimelineEntry) {
  isNewEntry.value = false
  editingId.value = entry.id
  activeLang.value = 'en'
  applyToForm(entry)
  isModalOpen.value = true
}

async function handleSave() {
  if (!form.yearEn.trim() && !form.yearAm.trim()) {
    frontEndErrorFeedback().err(new Error('Please add a year in English or Amharic.'))
    return
  }
  if (!form.titleEn.trim() && !form.titleAm.trim()) {
    frontEndErrorFeedback().err(new Error('Please add a title in English or Amharic.'))
    return
  }

  saving.value = true
  try {
    const payload = clone(form)
    const ok = isNewEntry.value
      ? await addEntry(payload)
      : editingId.value
        ? await updateEntry(editingId.value, payload)
        : false

    if (!ok) throw new Error('Could not save the timeline entry.')

    isModalOpen.value = false
    emit(
      'notify',
      isNewEntry.value
        ? 'Created a new timeline entry!'
        : 'Updated the timeline entry!'
    )
  } catch (err) {
    frontEndErrorFeedback().err(err)
  } finally {
    saving.value = false
  }
}

async function togglePublished(entry: AboutTimelineEntry) {
  try {
    if (!(await updateEntry(entry.id, { isPublished: !entry.isPublished }))) {
      throw new Error('Could not update the timeline entry.')
    }
    emit(
      'notify',
      entry.isPublished
        ? `Moved "${entry.titleEn || entry.titleAm}" to drafts.`
        : `Published "${entry.titleEn || entry.titleAm}".`
    )
  } catch (err) {
    frontEndErrorFeedback().err(err)
  }
}

async function handleDelete(entry: AboutTimelineEntry) {
  const label = entry.titleEn || entry.titleAm || 'this entry'
  if (!confirm(`Delete the timeline entry "${label}"?`)) return
  try {
    if (!(await deleteEntry(entry.id))) throw new Error('Could not delete the entry.')
    emit('notify', `Deleted timeline entry "${label}".`)
  } catch (err) {
    frontEndErrorFeedback().err(err)
  }
}

async function moveEntry(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= entries.value.length || reordering.value) return

  reordering.value = true
  try {
    const list = [...entries.value]
    const [item] = list.splice(index, 1)
    list.splice(target, 0, item)

    for (const [order, entry] of list.entries()) {
      if (!(await updateEntry(entry.id, { sortOrder: order }))) {
        throw new Error('Could not reorder the timeline entries.')
      }
    }
    await refresh()
  } catch (err) {
    frontEndErrorFeedback().err(err)
  } finally {
    reordering.value = false
  }
}

async function handleReset() {
  if (!confirm('Reset the About timeline to the current factory defaults? This replaces all database entries.')) {
    return
  }
  try {
    if (!(await resetTimeline())) throw new Error('Could not reset the timeline.')
    emit('notify', 'About timeline reset to defaults.')
  } catch (err) {
    frontEndErrorFeedback().err(err)
  }
}
</script>

<template>
  <div class="space-y-3.5">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
      <div>
        <div class="flex items-center gap-2">
          <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">About Timeline</h2>
          <span v-if="loading" class="text-[10px] text-[#6e8a72]">Loading…</span>
          <span v-if="reordering" class="text-[10px] text-[#6e8a72]">Reordering…</span>
        </div>
        <p class="text-[11px] text-[#6e8a72]">
          Manage the milestone timeline shown on <span class="font-semibold">/about</span>.
          Each entry is stored in the <code>about_timeline_entries</code> table.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="rounded-md border border-gray-200 px-2.5 py-1 text-[11px] text-gray-500 hover:bg-gray-100"
          :disabled="saving || reordering"
          @click="handleReset"
        >
          Reset Defaults
        </button>
        <button
          type="button"
          class="rounded-md bg-[#173b2b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2b593a]"
          @click="openCreateModal"
        >
          + Add Timeline Entry
        </button>
      </div>
    </div>

    <!-- Entry list -->
    <div class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
      <div class="divide-y divide-[#edf3eb]">
        <div
          v-for="(entry, index) in entries"
          :key="entry.id"
          class="flex flex-col gap-3 p-3.5 transition hover:bg-[#fbfdfa] sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded bg-[#edf5e9] px-1.5 py-0.5 text-[10px] font-bold text-[#285736]">
                {{ entry.yearEn || entry.yearAm || '—' }}
              </span>
              <span
                class="rounded px-1.5 py-0.5 text-[9px] font-bold"
                :class="entry.isPublished === false ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'"
              >
                {{ entry.isPublished === false ? 'Draft' : 'Published' }}
              </span>
            </div>
            <h3 class="mt-1 truncate text-xs font-semibold text-[#173b2b]">
              {{ entry.titleEn || entry.titleAm || 'Untitled entry' }}
            </h3>
            <p class="mt-0.5 line-clamp-1 text-[11px] text-[#55715a]">
              {{ entry.descriptionEn || entry.descriptionAm }}
            </p>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-1.5 sm:self-center">
            <button
              type="button"
              class="rounded border border-[#cddfc9] bg-white px-2 py-1 text-[11px] text-[#173b2b] hover:bg-[#edf5e9] disabled:opacity-40"
              :disabled="index === 0 || reordering"
              @click="moveEntry(index, -1)"
            >
              ↑
            </button>
            <button
              type="button"
              class="rounded border border-[#cddfc9] bg-white px-2 py-1 text-[11px] text-[#173b2b] hover:bg-[#edf5e9] disabled:opacity-40"
              :disabled="index === entries.length - 1 || reordering"
              @click="moveEntry(index, 1)"
            >
              ↓
            </button>
            <button
              type="button"
              class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
              @click="togglePublished(entry)"
            >
              {{ entry.isPublished === false ? 'Publish' : 'Unpublish' }}
            </button>
            <button
              type="button"
              class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
              @click="openEditModal(entry)"
            >
              Edit ✎
            </button>
            <button
              type="button"
              class="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50"
              @click="handleDelete(entry)"
            >
              Delete
            </button>
          </div>
        </div>

        <div v-if="!entries.length && !loading" class="p-8 text-center text-xs text-[#6e8a72]">
          No timeline entries yet. Use <span class="font-semibold">+ Add Timeline Entry</span> to create the first one.
        </div>
      </div>
    </div>

    <!-- Create / edit modal -->
    <Teleport to="body">
      <div
        v-if="isModalOpen"
        class="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="isModalOpen = false"></div>

        <div class="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#cddfc9] bg-white text-[#173b2b] shadow-2xl">
          <div class="flex shrink-0 items-center justify-between border-b border-[#e5efe2] bg-[#f8faf6] px-5 py-3">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Timeline Studio</p>
              <h2 class="text-sm font-bold text-[#173b2b]">
                {{ isNewEntry ? 'Add Timeline Entry' : 'Edit Timeline Entry' }}
              </h2>
            </div>
            <div class="flex items-center gap-2">
              <div class="flex items-center rounded-md border border-[#cddfc9] bg-white p-0.5">
                <button
                  type="button"
                  class="rounded px-2.5 py-1 text-[11px] font-medium transition"
                  :class="activeLang === 'en' ? 'bg-[#edf4eb] font-semibold text-[#173b2b]' : 'text-[#6e8a72] hover:text-[#173b2b]'"
                  @click="activeLang = 'en'"
                >
                  English
                </button>
                <button
                  type="button"
                  class="rounded px-2.5 py-1 text-[11px] font-medium transition"
                  :class="activeLang === 'am' ? 'bg-[#edf4eb] font-semibold text-[#173b2b]' : 'text-[#6e8a72] hover:text-[#173b2b]'"
                  @click="activeLang = 'am'"
                >
                  አማርኛ
                </button>
              </div>
              <button
                type="button"
                class="flex h-7 w-7 items-center justify-center rounded-md text-xs text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                @click="isModalOpen = false"
              >
                ✕
              </button>
            </div>
          </div>

          <div class="flex-1 space-y-4 overflow-y-auto p-4 text-xs sm:p-5">
            <div
              v-if="activeLang === 'am'"
              class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800"
            >
              You are editing the Amharic copy. The year, title and description are shown when the site is in Amharic.
            </div>

            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block">
                <span class="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#547959]">
                  Year ({{ activeLang === 'am' ? 'አማርኛ' : 'English' }})
                </span>
                <input
                  v-model="activeYear"
                  type="text"
                  placeholder="2024"
                  class="w-full rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1.5 text-xs"
                />
              </label>
              <label class="block">
                <span class="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#547959]">Status</span>
                <select v-model="form.isPublished" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1.5 text-xs">
                  <option :value="true">Published</option>
                  <option :value="false">Draft</option>
                </select>
              </label>
            </div>

            <label class="block">
              <span class="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#547959]">
                Title ({{ activeLang === 'am' ? 'አማርኛ' : 'English' }})
              </span>
              <input
                v-model="activeTitle"
                type="text"
                class="w-full rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1.5 text-xs"
              />
            </label>

            <label class="block">
              <span class="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#547959]">
                Description ({{ activeLang === 'am' ? 'አማርኛ' : 'English' }})
              </span>
              <textarea
                v-model="activeDescription"
                rows="5"
                class="w-full resize-y rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1.5 text-xs"
              ></textarea>
            </label>
          </div>

          <div class="flex shrink-0 items-center justify-end gap-2 border-t border-[#e5efe2] bg-[#f8faf6] px-5 py-3">
            <button
              type="button"
              class="rounded-md border border-[#cddfc9] bg-white px-3 py-1.5 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
              @click="isModalOpen = false"
            >
              Cancel
            </button>
            <button
              type="button"
              class="rounded-md bg-[#173b2b] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2b593a] disabled:opacity-60"
              :disabled="saving"
              @click="handleSave"
            >
              {{ saving ? 'Saving…' : isNewEntry ? 'Create Entry' : 'Save Changes' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
