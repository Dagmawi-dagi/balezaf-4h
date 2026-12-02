<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { getDefaultLocaleBundle, useLanguage } from '~/composables/useLanguage'

const emit = defineEmits<{
  (e: 'notify', msg: string): void
}>()

const { bundle, refreshLocales, saveLocales } = useLanguage()

const editorMode = ref<'visual' | 'raw'>('visual')
const selectedSection = ref('all')
const searchFilter = ref('')
const saving = ref(false)
const hasUnsavedChanges = ref(false)

const draftEn = ref<Record<string, any>>(JSON.parse(JSON.stringify(bundle.value.en)))
const draftAm = ref<Record<string, any>>(JSON.parse(JSON.stringify(bundle.value.am)))

const rawEnText = ref('')
const rawAmText = ref('')
const rawJsonError = ref('')

function syncDraftsFromBundle() {
  draftEn.value = JSON.parse(JSON.stringify(bundle.value.en))
  draftAm.value = JSON.parse(JSON.stringify(bundle.value.am))
  rawEnText.value = JSON.stringify(draftEn.value, null, 2)
  rawAmText.value = JSON.stringify(draftAm.value, null, 2)
  rawJsonError.value = ''
  hasUnsavedChanges.value = false
}

onMounted(async () => {
  await refreshLocales()
  syncDraftsFromBundle()
})

watch(
  bundle,
  () => {
    if (!hasUnsavedChanges.value) {
      syncDraftsFromBundle()
    }
  },
  { deep: true }
)

interface FlatEntry {
  path: Array<string | number>
  pathKey: string
  section: string
  label: string
  isLong: boolean
}

function formatSegment(seg: string | number): string {
  if (typeof seg === 'number') return `#${seg + 1}`
  return seg
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())
}

function flattenLocale(obj: any, prefix: Array<string | number> = [], out: FlatEntry[] = []): FlatEntry[] {
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      flattenLocale(item, [...prefix, idx], out)
    })
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      flattenLocale(v, [...prefix, k], out)
    }
  } else {
    const strVal = String(obj ?? '')
    const section = String(prefix[0] ?? 'general')
    const label = prefix.slice(1).map(formatSegment).join(' › ') || formatSegment(section)
    out.push({
      path: prefix,
      pathKey: prefix.join('.'),
      section,
      label,
      isLong: strVal.length > 70 || strVal.includes('\n'),
    })
  }
  return out
}

function getAtPath(obj: any, path: Array<string | number>): string {
  let curr = obj
  for (const seg of path) {
    if (curr == null) return ''
    curr = curr[seg]
  }
  return curr == null ? '' : String(curr)
}

function setAtPath(obj: any, path: Array<string | number>, value: string) {
  let curr = obj
  for (let i = 0; i < path.length - 1; i++) {
    const seg = path[i]
    const nextSeg = path[i + 1]
    if (curr[seg] == null) {
      curr[seg] = typeof nextSeg === 'number' ? [] : {}
    }
    curr = curr[seg]
  }
  curr[path[path.length - 1]] = value
}

const allEntries = computed(() => flattenLocale(draftEn.value))

const sectionNames = computed(() => {
  const seen = new Set<string>()
  for (const e of allEntries.value) seen.add(e.section)
  return Array.from(seen)
})

const filteredEntries = computed(() => {
  const q = searchFilter.value.trim().toLowerCase()
  return allEntries.value.filter((entry) => {
    if (selectedSection.value !== 'all' && entry.section !== selectedSection.value) {
      return false
    }
    if (!q) return true
    const enVal = getAtPath(draftEn.value, entry.path).toLowerCase()
    const amVal = getAtPath(draftAm.value, entry.path).toLowerCase()
    return (
      entry.pathKey.toLowerCase().includes(q) ||
      entry.label.toLowerCase().includes(q) ||
      enVal.includes(q) ||
      amVal.includes(q)
    )
  })
})

function updateEntry(lang: 'en' | 'am', path: Array<string | number>, value: string) {
  const target = lang === 'en' ? draftEn.value : draftAm.value
  setAtPath(target, path, value)
  hasUnsavedChanges.value = true
}

function switchMode(mode: 'visual' | 'raw') {
  if (mode === 'raw') {
    rawEnText.value = JSON.stringify(draftEn.value, null, 2)
    rawAmText.value = JSON.stringify(draftAm.value, null, 2)
    rawJsonError.value = ''
    editorMode.value = 'raw'
    return
  }

  // Validate raw JSON before switching back to visual mode
  try {
    const parsedEn = JSON.parse(rawEnText.value)
    const parsedAm = JSON.parse(rawAmText.value)
    draftEn.value = parsedEn
    draftAm.value = parsedAm
    rawJsonError.value = ''
    editorMode.value = 'visual'
  } catch (err: any) {
    rawJsonError.value = `Invalid JSON syntax: ${err?.message || 'Please check braces and quotes.'}`
  }
}

function formatRawJson() {
  try {
    rawEnText.value = JSON.stringify(JSON.parse(rawEnText.value), null, 2)
    rawAmText.value = JSON.stringify(JSON.parse(rawAmText.value), null, 2)
    rawJsonError.value = ''
  } catch (err: any) {
    rawJsonError.value = `Cannot format invalid JSON: ${err?.message || ''}`
  }
}

async function handleSave() {
  saving.value = true
  rawJsonError.value = ''
  try {
    let enPayload = draftEn.value
    let amPayload = draftAm.value

    if (editorMode.value === 'raw') {
      enPayload = JSON.parse(rawEnText.value)
      amPayload = JSON.parse(rawAmText.value)
      draftEn.value = enPayload
      draftAm.value = amPayload
    }

    await saveLocales({ en: enPayload, am: amPayload })
    hasUnsavedChanges.value = false
    syncDraftsFromBundle()
    emit('notify', 'Saved language translations (English & Amharic)!')
  } catch (err: any) {
    if (err instanceof SyntaxError) {
      rawJsonError.value = `Invalid JSON: ${err.message}`
    } else {
      frontEndErrorFeedback().err(err)
    }
  } finally {
    saving.value = false
  }
}

async function handleResetDefaults() {
  if (!confirm('Reset both English (en.json) and Amharic (am.json) translations back to factory defaults?')) {
    return
  }
  saving.value = true
  try {
    await saveLocales({ reset: true })
    syncDraftsFromBundle()
    emit('notify', 'Reset translations back to factory defaults.')
  } catch (err) {
    frontEndErrorFeedback().err(err)
  } finally {
    saving.value = false
  }
}

function downloadLocaleJson(lang: 'en' | 'am') {
  const data = lang === 'en' ? draftEn.value : draftAm.value
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${lang}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  emit('notify', `Downloaded ${lang}.json`)
}

function handleLocaleFileImport(lang: 'en' | 'am', event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(String(e.target?.result || '{}'))
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Root must be a JSON object.')
      }
      if (lang === 'en') {
        draftEn.value = parsed
        rawEnText.value = JSON.stringify(parsed, null, 2)
      } else {
        draftAm.value = parsed
        rawAmText.value = JSON.stringify(parsed, null, 2)
      }
      hasUnsavedChanges.value = true
      emit('notify', `Loaded ${file.name}. Click "Save Translations" to publish.`)
    } catch (err: any) {
      alert(`Invalid JSON file: ${err?.message || 'Could not parse file.'}`)
    }
  }
  reader.readAsText(file)
}

const groupedState = reactive({ activeRawTab: 'en' as 'en' | 'am' })
</script>

<template>
  <div class="space-y-3.5">
    <!-- Header & Controls -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
      <div>
        <div class="flex items-center gap-2">
          <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Languages &amp; Translations (en.json / am.json)</h2>
          <span
            v-if="hasUnsavedChanges"
            class="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800"
          >
            Unsaved changes
          </span>
        </div>
        <p class="text-[11px] text-[#6e8a72]">Edit website text in English &amp; Amharic easily in Visual mode, or switch to Raw JSON.</p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center rounded-md border border-[#cddfc9] bg-[#f8faf6] p-0.5">
          <button
            type="button"
            class="rounded px-2.5 py-1 text-xs font-medium transition"
            :class="editorMode === 'visual' ? 'bg-white font-semibold text-[#173b2b] shadow-2xs' : 'text-[#6e8a72] hover:text-[#173b2b]'"
            @click="switchMode('visual')"
          >
            Visual Editor
          </button>
          <button
            type="button"
            class="rounded px-2.5 py-1 text-xs font-medium transition"
            :class="editorMode === 'raw' ? 'bg-white font-semibold text-[#173b2b] shadow-2xs' : 'text-[#6e8a72] hover:text-[#173b2b]'"
            @click="switchMode('raw')"
          >
            Raw JSON
          </button>
        </div>

        <button
          type="button"
          class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-medium text-[#173b2b] hover:bg-[#edf5e9]"
          @click="downloadLocaleJson('en')"
        >
          Export en.json
        </button>
        <button
          type="button"
          class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-medium text-[#173b2b] hover:bg-[#edf5e9]"
          @click="downloadLocaleJson('am')"
        >
          Export am.json
        </button>
        <button
          type="button"
          class="rounded-md border border-gray-200 px-2.5 py-1 text-[11px] text-gray-500 hover:bg-gray-100"
          :disabled="saving"
          @click="handleResetDefaults"
        >
          Reset Defaults
        </button>
        <button
          type="button"
          class="rounded-md bg-[#173b2b] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2b593a] disabled:opacity-60"
          :disabled="saving"
          @click="handleSave"
        >
          {{ saving ? 'Saving…' : 'Save Translations' }}
        </button>
      </div>
    </div>

    <div v-if="rawJsonError" class="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
      {{ rawJsonError }}
    </div>

    <!-- VISUAL MODE (Non-IT friendly) -->
    <template v-if="editorMode === 'visual'">
      <div class="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#dce8d7] bg-white p-3 shadow-2xs">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-[11px] font-semibold text-[#547959]">Section:</span>
          <select
            v-model="selectedSection"
            class="rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1 text-xs text-[#173b2b] outline-none focus:border-[#3b7447]"
          >
            <option value="all">All Sections ({{ allEntries.length }} fields)</option>
            <option v-for="sec in sectionNames" :key="sec" :value="sec">
              {{ formatSegment(sec) }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-2 w-full sm:w-auto">
          <input
            v-model="searchFilter"
            type="text"
            placeholder="Search any English or Amharic text..."
            class="w-full sm:w-72 rounded-md border border-[#d4e2d0] bg-white px-3 py-1 text-xs text-[#173b2b] outline-none focus:border-[#3b7447]"
          />
          <span class="text-[11px] text-[#6e8a72] whitespace-nowrap">{{ filteredEntries.length }} shown</span>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
        <div class="hidden grid-cols-[1fr_1.4fr_1.4fr] gap-4 border-b border-[#e5efe2] bg-[#f8faf6] px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#547959] md:grid">
          <span>Section / Field</span>
          <span>English (en.json)</span>
          <span>Amharic / አማርኛ (am.json)</span>
        </div>

        <div v-if="filteredEntries.length === 0" class="p-8 text-center text-xs text-[#6e8a72]">
          No translation keys match "{{ searchFilter }}".
        </div>

        <div v-else class="divide-y divide-[#edf3eb]">
          <div
            v-for="entry in filteredEntries"
            :key="entry.pathKey"
            class="grid gap-3 px-4 py-3 hover:bg-[#fbfdfa] md:grid-cols-[1fr_1.4fr_1.4fr] md:items-start md:gap-4"
          >
            <div class="min-w-0">
              <span class="inline-block rounded bg-[#edf4eb] px-2 py-0.5 text-[10px] font-bold uppercase text-[#285736]">
                {{ formatSegment(entry.section) }}
              </span>
              <p class="mt-1 text-xs font-semibold text-[#173b2b]">{{ entry.label }}</p>
              <p class="mt-0.5 truncate font-mono text-[10px] text-[#7c9480]">{{ entry.pathKey }}</p>
            </div>

            <div>
              <label class="mb-1 block text-[10px] font-bold uppercase text-[#547959] md:hidden">English</label>
              <textarea
                v-if="entry.isLong"
                rows="3"
                :value="getAtPath(draftEn, entry.path)"
                class="w-full resize-y rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1.5 text-xs text-[#173b2b] outline-none focus:border-[#3b7447]"
                @input="updateEntry('en', entry.path, ($event.target as HTMLTextAreaElement).value)"
              ></textarea>
              <input
                v-else
                type="text"
                :value="getAtPath(draftEn, entry.path)"
                class="w-full rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1.5 text-xs text-[#173b2b] outline-none focus:border-[#3b7447]"
                @input="updateEntry('en', entry.path, ($event.target as HTMLInputElement).value)"
              />
            </div>

            <div>
              <label class="mb-1 block text-[10px] font-bold uppercase text-[#547959] md:hidden">Amharic (አማርኛ)</label>
              <textarea
                v-if="entry.isLong"
                rows="3"
                :value="getAtPath(draftAm, entry.path)"
                class="w-full resize-y rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1.5 text-xs text-[#173b2b] outline-none focus:border-[#3b7447]"
                @input="updateEntry('am', entry.path, ($event.target as HTMLTextAreaElement).value)"
              ></textarea>
              <input
                v-else
                type="text"
                :value="getAtPath(draftAm, entry.path)"
                class="w-full rounded-md border border-[#d4e2d0] bg-white px-2.5 py-1.5 text-xs text-[#173b2b] outline-none focus:border-[#3b7447]"
                @input="updateEntry('am', entry.path, ($event.target as HTMLInputElement).value)"
              />
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- RAW JSON MODE -->
    <template v-else>
      <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="rounded-md px-3 py-1 text-xs font-semibold transition"
              :class="groupedState.activeRawTab === 'en' ? 'bg-[#173b2b] text-white' : 'border border-[#cddfc9] text-[#355944] hover:bg-[#edf5e9]'"
              @click="groupedState.activeRawTab = 'en'"
            >
              en.json (English)
            </button>
            <button
              type="button"
              class="rounded-md px-3 py-1 text-xs font-semibold transition"
              :class="groupedState.activeRawTab === 'am' ? 'bg-[#173b2b] text-white' : 'border border-[#cddfc9] text-[#355944] hover:bg-[#edf5e9]'"
              @click="groupedState.activeRawTab = 'am'"
            >
              am.json (አማርኛ)
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <label class="cursor-pointer rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-medium text-[#173b2b] hover:bg-[#edf5e9]">
              Import {{ groupedState.activeRawTab }}.json
              <input
                type="file"
                accept=".json,application/json"
                class="hidden"
                @change="handleLocaleFileImport(groupedState.activeRawTab, $event)"
              />
            </label>
            <button
              type="button"
              class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-medium text-[#173b2b] hover:bg-[#edf5e9]"
              @click="formatRawJson"
            >
              Format JSON
            </button>
          </div>
        </div>

        <textarea
          v-if="groupedState.activeRawTab === 'en'"
          v-model="rawEnText"
          rows="22"
          spellcheck="false"
          class="w-full rounded-lg border border-[#d4e2d0] bg-[#fbfdfa] p-3 font-mono text-[11px] leading-relaxed text-[#173b2b] outline-none focus:border-[#3b7447]"
          @input="hasUnsavedChanges = true"
        ></textarea>
        <textarea
          v-else
          v-model="rawAmText"
          rows="22"
          spellcheck="false"
          class="w-full rounded-lg border border-[#d4e2d0] bg-[#fbfdfa] p-3 font-mono text-[11px] leading-relaxed text-[#173b2b] outline-none focus:border-[#3b7447]"
          @input="hasUnsavedChanges = true"
        ></textarea>
      </div>
    </template>
  </div>
</template>
