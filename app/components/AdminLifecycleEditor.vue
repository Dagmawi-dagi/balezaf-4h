<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import {
  emptyAboutSection,
  emptyAboutSectionTab,
  useAboutSections,
  type AboutSection,
  type AboutSectionLang,
} from '~/composables/useAboutSections'

const emit = defineEmits<{
  (e: 'notify', msg: string): void
}>()

const {
  sections,
  loading,
  addSection,
  updateSection,
  deleteSection,
  resetSections,
  refresh,
} = useAboutSections({ all: true })

const isModalOpen = ref(false)
const isNewSection = ref(true)
const editingId = ref<string | null>(null)
const activeLang = ref<AboutSectionLang>('en')
const saving = ref(false)
const reordering = ref(false)

const form = reactive<AboutSection>(emptyAboutSection())
const activeContent = computed(() => form.content[activeLang.value])

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

function applyToForm(section: AboutSection) {
  const data = clone(section)
  form.id = data.id
  form.variant = data.variant
  form.sortOrder = data.sortOrder
  form.isPublished = data.isPublished
  form.content = data.content
}

function openCreateModal() {
  isNewSection.value = true
  editingId.value = null
  activeLang.value = 'en'
  applyToForm(emptyAboutSection())
  form.sortOrder = sections.value.length
  addTab()
  isModalOpen.value = true
}

function openEditModal(section: AboutSection) {
  isNewSection.value = false
  editingId.value = section.id
  activeLang.value = 'en'
  applyToForm(section)
  isModalOpen.value = true
}

function nextStep(count: number) {
  return String(count + 1).padStart(2, '0')
}

function addTab() {
  const step = nextStep(form.content.en.tabs.length)
  for (const lang of ['en', 'am'] as const) {
    form.content[lang].tabs.push({ ...emptyAboutSectionTab(), step })
  }
}

function removeTab(index: number) {
  for (const lang of ['en', 'am'] as const) {
    form.content[lang].tabs.splice(index, 1)
  }
}

function moveTab(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= form.content.en.tabs.length) return
  for (const lang of ['en', 'am'] as const) {
    const list = form.content[lang].tabs
    const [item] = list.splice(index, 1)
    list.splice(target, 0, item)
  }
}

function addMetric(tabIndex: number) {
  for (const lang of ['en', 'am'] as const) {
    form.content[lang].tabs[tabIndex]?.metrics.push({ label: '', value: '' })
  }
}

function removeMetric(tabIndex: number, metricIndex: number) {
  for (const lang of ['en', 'am'] as const) {
    form.content[lang].tabs[tabIndex]?.metrics.splice(metricIndex, 1)
  }
}

function bulletsText(tabIndex: number) {
  return (activeContent.value.tabs[tabIndex]?.bullets || []).join('\n')
}

function setBullets(tabIndex: number, event: Event) {
  const raw = (event.target as HTMLTextAreaElement).value
  const tab = activeContent.value.tabs[tabIndex]
  if (tab) {
    tab.bullets = raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
  }
}

async function handleSave() {
  saving.value = true
  try {
    const payload = clone(form)
    const ok = isNewSection.value
      ? await addSection(payload)
      : editingId.value
        ? await updateSection(editingId.value, payload)
        : false

    if (!ok) throw new Error('Could not save the about section.')

    isModalOpen.value = false
    emit(
      'notify',
      isNewSection.value
        ? 'Created a new About page section!'
        : 'Updated the About page section!'
    )
  } catch (err) {
    frontEndErrorFeedback().err(err)
  } finally {
    saving.value = false
  }
}

async function handleDelete(section: AboutSection) {
  const label = section.content.en.title || section.content.am.title || 'this section'
  if (!confirm(`Delete the About page section "${label}"?`)) return
  try {
    if (!(await deleteSection(section.id))) throw new Error('Could not delete the section.')
    emit('notify', `Deleted About page section "${label}".`)
  } catch (err) {
    frontEndErrorFeedback().err(err)
  }
}

async function moveSection(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= sections.value.length || reordering.value) return

  reordering.value = true
  try {
    const list = [...sections.value]
    const [item] = list.splice(index, 1)
    list.splice(target, 0, item)

    for (const [order, section] of list.entries()) {
      if (!(await updateSection(section.id, { sortOrder: order }))) {
        throw new Error('Could not reorder the About sections.')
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
  if (!confirm('Reset the About page sections to the current factory defaults? This replaces all database sections.')) {
    return
  }
  try {
    if (!(await resetSections())) throw new Error('Could not reset the About sections.')
    emit('notify', 'About page sections reset to defaults.')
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
          <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">About Page Sections</h2>
          <span v-if="loading" class="text-[10px] text-[#6e8a72]">Loading…</span>
          <span v-if="reordering" class="text-[10px] text-[#6e8a72]">Reordering…</span>
        </div>
        <p class="text-[11px] text-[#6e8a72]">
          Build as many <span class="font-semibold">heading + tabs + content card</span> sections as you need.
          Each section is stored in the <code>about_sections</code> table and rendered on
          <span class="font-semibold">/about</span>.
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
          + Add Section
        </button>
      </div>
    </div>

    <!-- Section list -->
    <div class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
      <div class="divide-y divide-[#edf3eb]">
        <div
          v-for="(section, index) in sections"
          :key="section.id"
          class="flex flex-col gap-3 p-3.5 transition hover:bg-[#fbfdfa] sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded bg-[#edf4eb] px-2 py-0.5 text-[10px] font-semibold text-[#285736]">
                {{ section.variant === 'principles' ? 'Principles layout' : 'Process layout' }}
              </span>
              <span class="text-[11px] text-[#6d8a71]">
                · {{ section.content.en.tabs.length }} tabs
              </span>
              <span
                class="rounded px-1.5 py-0.5 text-[9px] font-bold"
                :class="section.isPublished === false ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'"
              >
                {{ section.isPublished === false ? 'Draft' : 'Published' }}
              </span>
            </div>
            <h3 class="mt-1 truncate text-xs font-semibold text-[#173b2b]">
              {{ section.content.en.title || section.content.am.title || 'Untitled section' }}
            </h3>
            <p class="mt-0.5 line-clamp-1 text-[11px] text-[#55715a]">
              {{ section.content.en.subtitle || section.content.am.subtitle }}
            </p>
          </div>

          <div class="flex shrink-0 items-center gap-1.5 sm:self-center">
            <button
              type="button"
              class="rounded border border-[#cddfc9] bg-white px-2 py-1 text-[11px] text-[#173b2b] hover:bg-[#edf5e9] disabled:opacity-40"
              :disabled="index === 0 || reordering"
              @click="moveSection(index, -1)"
            >
              ↑
            </button>
            <button
              type="button"
              class="rounded border border-[#cddfc9] bg-white px-2 py-1 text-[11px] text-[#173b2b] hover:bg-[#edf5e9] disabled:opacity-40"
              :disabled="index === sections.length - 1 || reordering"
              @click="moveSection(index, 1)"
            >
              ↓
            </button>
            <button
              type="button"
              class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
              @click="openEditModal(section)"
            >
              Edit ✎
            </button>
            <button
              type="button"
              class="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50"
              @click="handleDelete(section)"
            >
              Delete
            </button>
          </div>
        </div>

        <div v-if="!sections.length && !loading" class="p-8 text-center text-xs text-[#6e8a72]">
          No About sections yet. Use <span class="font-semibold">+ Add Section</span> to create the first one.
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

        <div class="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#cddfc9] bg-white text-[#173b2b] shadow-2xl">
          <div class="flex shrink-0 items-center justify-between border-b border-[#e5efe2] bg-[#f8faf6] px-5 py-3">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">About Page Studio</p>
              <h2 class="text-sm font-bold text-[#173b2b]">
                {{ isNewSection ? 'Add About Section' : 'Edit About Section' }}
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
              You are editing the Amharic copy. Tabs, order, and layout are shared between languages.
            </div>

            <!-- Layout + status -->
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block">
                <span class="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#547959]">Section Layout</span>
                <select v-model="form.variant" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1.5 text-xs">
                  <option value="process">Process (specs + technical metrics)</option>
                  <option value="principles">Principles (highlights + metrics)</option>
                </select>
              </label>
              <label class="block">
                <span class="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#547959]">Status</span>
                <select v-model="form.isPublished" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1.5 text-xs">
                  <option :value="true">Published</option>
                  <option :value="false">Draft</option>
                </select>
              </label>
            </div>

            <!-- Heading -->
            <section class="rounded-lg border border-[#dce8d7] bg-[#fbfdfa] p-3">
              <h3 class="text-[11px] font-bold uppercase tracking-wider text-[#547959]">Section Heading</h3>
              <div class="mt-2 grid gap-2.5 sm:grid-cols-2">
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Eyebrow</span>
                  <input v-model="activeContent.eyebrow" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Title</span>
                  <input v-model="activeContent.title" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Italic Title</span>
                  <input v-model="activeContent.titleItalic" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Subtitle</span>
                  <input v-model="activeContent.subtitle" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
              </div>
            </section>

            <!-- Labels -->
            <section class="rounded-lg border border-[#dce8d7] bg-[#fbfdfa] p-3">
              <h3 class="text-[11px] font-bold uppercase tracking-wider text-[#547959]">Card &amp; Navigation Labels</h3>
              <div class="mt-2 grid gap-2.5 sm:grid-cols-2">
                <label v-if="form.variant === 'process'" class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Stage Label</span>
                  <input v-model="activeContent.stageLabel" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">
                    {{ form.variant === 'process' ? 'Standards Heading' : 'Highlights Heading' }}
                  </span>
                  <input
                    v-if="form.variant === 'process'"
                    v-model="activeContent.standardsHeading"
                    type="text"
                    class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs"
                  />
                  <input
                    v-else
                    v-model="activeContent.highlightsHeading"
                    type="text"
                    class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs"
                  />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Previous Button</span>
                  <input v-model="activeContent.prevLabel" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Next Button</span>
                  <input v-model="activeContent.nextLabel" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">"of" Label</span>
                  <input v-model="activeContent.ofLabel" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Link Label</span>
                  <input v-model="activeContent.linkLabel" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Link URL</span>
                  <input v-model="activeContent.linkHref" type="text" placeholder="/products" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Blueprint Title</span>
                  <input v-model="activeContent.blueprintTitle" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block sm:col-span-2">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Blueprint Description</span>
                  <textarea v-model="activeContent.blueprintDesc" rows="2" class="w-full resize-y rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs"></textarea>
                </label>
              </div>

              <div v-if="form.variant === 'process'" class="mt-3 grid gap-2.5 border-t border-[#edf3eb] pt-2 sm:grid-cols-2">
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Metric 1 Label</span>
                  <input v-model="activeContent.validationLabel" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Metric 1 Value</span>
                  <input v-model="activeContent.validationValue" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Metric 2 Label</span>
                  <input v-model="activeContent.atmosphereLabel" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Metric 2 Value</span>
                  <input v-model="activeContent.atmosphereValue" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Metric 3 Label</span>
                  <input v-model="activeContent.retentionLabel" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
                <label class="block">
                  <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Metric 3 Value</span>
                  <input v-model="activeContent.retentionValue" type="text" class="w-full rounded-md border border-[#d4e2d0] bg-white px-2 py-1 text-xs" />
                </label>
              </div>
            </section>

            <!-- Tabs -->
            <section class="rounded-lg border border-[#dce8d7] bg-[#fbfdfa] p-3">
              <div class="flex items-center justify-between">
                <div>
                  <h3 class="text-[11px] font-bold uppercase tracking-wider text-[#547959]">Tabs</h3>
                  <p class="text-[10px] text-[#6e8a72]">Add as many tabs as the section needs. Order is shared across languages.</p>
                </div>
                <button
                  type="button"
                  class="rounded px-2 py-0.5 text-[11px] font-semibold text-[#35653c] hover:bg-[#edf5e9]"
                  @click="addTab"
                >
                  + Add Tab
                </button>
              </div>

              <div class="mt-2 space-y-2.5">
                <div
                  v-for="(tab, tabIdx) in activeContent.tabs"
                  :key="tabIdx"
                  class="rounded-md border border-[#e5efe2] bg-white p-2.5"
                >
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-bold uppercase text-[#547959]">Tab {{ tabIdx + 1 }}</span>
                    <div class="flex items-center gap-1">
                      <button type="button" class="rounded border border-[#cddfc9] px-1.5 py-0.5 text-[10px] disabled:opacity-40" :disabled="tabIdx === 0" @click="moveTab(tabIdx, -1)">↑</button>
                      <button type="button" class="rounded border border-[#cddfc9] px-1.5 py-0.5 text-[10px] disabled:opacity-40" :disabled="tabIdx === activeContent.tabs.length - 1" @click="moveTab(tabIdx, 1)">↓</button>
                      <button type="button" class="rounded px-1.5 py-0.5 text-[10px] text-red-600 hover:bg-red-50" @click="removeTab(tabIdx)">Remove</button>
                    </div>
                  </div>

                  <div class="mt-1.5 grid gap-2 sm:grid-cols-3">
                    <label class="block">
                      <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Step</span>
                      <input v-model="tab.step" type="text" class="w-full rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                    </label>
                    <label class="block sm:col-span-2">
                      <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Tab Label</span>
                      <input v-model="tab.tabLabel" type="text" class="w-full rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                    </label>
                    <label class="block">
                      <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Category</span>
                      <input v-model="tab.category" type="text" class="w-full rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                    </label>
                    <label class="block sm:col-span-2">
                      <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Card Title</span>
                      <input v-model="tab.title" type="text" class="w-full rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                    </label>
                    <label class="block sm:col-span-3">
                      <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Summary</span>
                      <textarea v-model="tab.summary" rows="2" class="w-full resize-y rounded-md border border-[#d4e2d0] px-2 py-1 text-xs"></textarea>
                    </label>
                    <label class="block sm:col-span-3">
                      <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Description</span>
                      <textarea v-model="tab.description" rows="3" class="w-full resize-y rounded-md border border-[#d4e2d0] px-2 py-1 text-xs"></textarea>
                    </label>
                    <label class="block">
                      <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Tag</span>
                      <input v-model="tab.tag" type="text" class="w-full rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                    </label>
                    <label class="block sm:col-span-2">
                      <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">
                        {{ form.variant === 'process' ? 'Standards (one per line)' : 'Highlights (one per line)' }}
                      </span>
                      <textarea
                        :value="bulletsText(tabIdx)"
                        rows="3"
                        class="w-full resize-y rounded-md border border-[#d4e2d0] px-2 py-1 text-xs"
                        @input="setBullets(tabIdx, $event)"
                      ></textarea>
                    </label>
                  </div>

                  <div class="mt-2 flex items-center justify-between border-t border-[#edf3eb] pt-1.5">
                    <span class="text-[10px] font-bold uppercase text-[#547959]">Metrics</span>
                    <button type="button" class="rounded px-2 py-0.5 text-[10px] font-semibold text-[#35653c] hover:bg-[#edf5e9]" @click="addMetric(tabIdx)">+ Add Metric</button>
                  </div>
                  <div class="mt-1.5 space-y-1.5">
                    <div v-for="(metric, metricIdx) in tab.metrics" :key="metricIdx" class="flex items-end gap-2">
                      <input v-model="metric.label" type="text" placeholder="Label" class="flex-1 rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                      <input v-model="metric.value" type="text" placeholder="Value" class="flex-1 rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                      <button type="button" class="rounded px-1.5 py-1 text-[11px] text-red-600 hover:bg-red-50" @click="removeMetric(tabIdx, metricIdx)">✕</button>
                    </div>
                  </div>
                </div>
              </div>

              <p v-if="!activeContent.tabs.length" class="mt-2 text-[11px] text-[#6e8a72]">
                No tabs yet. Use <span class="font-semibold">+ Add Tab</span> to create one.
              </p>
            </section>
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
              {{ saving ? 'Saving…' : isNewSection ? 'Create Section' : 'Save Changes' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
