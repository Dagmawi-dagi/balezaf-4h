<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useCommunity, type CommunityStory, type CommunityStoryStat } from '~/composables/useCommunity'

const emit = defineEmits<{
  (e: 'notify', msg: string): void
  (e: 'changed'): void
}>()

const {
  stories,
  loading,
  addStory,
  updateStory,
  deleteStory,
  resetStories,
  refresh,
} = useCommunity({ all: true })

const isStoryModalOpen = ref(false)
const isNewStory = ref(true)
const editingStoryId = ref<string | null>(null)
const storyFileInput = ref<HTMLInputElement | null>(null)
const isUploadingStoryImg = ref(false)

function emptyStat(): CommunityStoryStat {
  return { valueEn: '', valueAm: '', labelEn: '', labelAm: '' }
}

function emptyStory(): CommunityStory {
  return {
    id: '',
    badgeEn: '',
    badgeAm: '',
    locationEn: '',
    locationAm: '',
    titleEn: '',
    titleAm: '',
    descriptionEn: '',
    descriptionAm: '',
    image: '',
    stats: [emptyStat(), emptyStat()],
    isPublished: true,
    sortOrder: 0,
  }
}

const storyForm = reactive<CommunityStory>(emptyStory())

function resetStoryForm() {
  Object.assign(storyForm, emptyStory())
}

function openStoryCreateModal() {
  isNewStory.value = true
  editingStoryId.value = null
  resetStoryForm()
  storyForm.sortOrder = stories.value.length
  isStoryModalOpen.value = true
}

function openStoryEditModal(story: CommunityStory) {
  isNewStory.value = false
  editingStoryId.value = story.id
  Object.assign(storyForm, {
    ...story,
    image: story.image || '',
    stats: (story.stats || []).map((stat) => ({ ...stat })),
  })
  isStoryModalOpen.value = true
}

// Client-side image compression helper (max 960px width, 82% quality).
async function processImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (JPG, PNG, WebP).')
      return reject(new Error('Invalid image file type'))
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const maxWidth = 960
        const maxHeight = 720
        let width = img.width
        let height = img.height

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width)
          width = maxWidth
        }
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height)
          height = maxHeight
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height)
          resolve(canvas.toDataURL('image/jpeg', 0.82))
        } else {
          resolve(e.target?.result as string)
        }
      }
      img.onerror = () => resolve(e.target?.result as string)
      img.src = e.target?.result as string
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

async function handleStoryImageUpload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  isUploadingStoryImg.value = true
  try {
    const dataUrl = await processImageFile(file)
    storyForm.image = dataUrl
    emit('notify', 'Community story photo attached!')
  } catch (err) {
    console.error(err)
    alert('Failed to process uploaded image.')
  } finally {
    isUploadingStoryImg.value = false
    if (storyFileInput.value) storyFileInput.value.value = ''
  }
}

function removeStoryImage() {
  storyForm.image = ''
  if (storyFileInput.value) storyFileInput.value.value = ''
}

function addStat() {
  storyForm.stats.push(emptyStat())
}

function removeStat(index: number) {
  storyForm.stats.splice(index, 1)
}

const storyFormValues = computed(() => ({
  badgeEn: storyForm.badgeEn || '',
  badgeAm: storyForm.badgeAm || '',
  locationEn: storyForm.locationEn || '',
  locationAm: storyForm.locationAm || '',
  titleEn: storyForm.titleEn || '',
  titleAm: storyForm.titleAm || '',
  descriptionEn: storyForm.descriptionEn || '',
  descriptionAm: storyForm.descriptionAm || '',
  isPublished: storyForm.isPublished === false ? 'Draft' : 'Published',
}))

async function saveStoryChangesVueform(FD: any, form$: any) {
  const d = form$.data
  const isPublished = d.isPublished !== 'Draft'
  const payload: Partial<CommunityStory> = {
    ...storyForm,
    badgeEn: d.badgeEn || '',
    badgeAm: d.badgeAm || '',
    locationEn: d.locationEn || '',
    locationAm: d.locationAm || '',
    titleEn: d.titleEn || '',
    titleAm: d.titleAm || '',
    descriptionEn: d.descriptionEn || '',
    descriptionAm: d.descriptionAm || '',
    isPublished,
    stats: storyForm.stats.map((stat) => ({
      valueEn: stat.valueEn || '',
      valueAm: stat.valueAm || '',
      labelEn: stat.labelEn || '',
      labelAm: stat.labelAm || '',
    })),
  }

  try {
    if (isNewStory.value) {
      await addStory(payload)
      frontEndErrorFeedback().success(`Created community story "${d.titleEn || d.titleAm}".`)
    } else if (editingStoryId.value) {
      await updateStory(editingStoryId.value, payload)
      frontEndErrorFeedback().success(`Updated community story "${d.titleEn || d.titleAm}".`)
    }
    isStoryModalOpen.value = false
    emit('changed')
  } catch (error) {
    frontEndErrorFeedback().err(error)
  }
}

async function removeStory(story: CommunityStory) {
  const label = story.titleEn || story.titleAm || 'this story'
  if (!confirm(`Delete community story "${label}"?`)) return
  try {
    await deleteStory(story.id)
    emit('notify', `Deleted community story "${label}".`)
    emit('changed')
  } catch (error) {
    frontEndErrorFeedback().err(error)
  }
}

async function handleReset() {
  if (!confirm('Reset the community stories to the bundled defaults? This replaces all database stories.')) {
    return
  }
  try {
    await resetStories()
    await refresh()
    emit('notify', 'Community stories reset to defaults.')
    emit('changed')
  } catch (error) {
    frontEndErrorFeedback().err(error)
  }
}
</script>

<template>
  <div class="space-y-3.5">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
      <div>
        <div class="flex items-center gap-2">
          <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Community Story Cards</h2>
          <span v-if="loading" class="text-[10px] text-[#6e8a72]">Loading…</span>
        </div>
        <p class="text-[11px] text-[#6e8a72]">
          Create as many initiative story cards as you need. Each card is stored in the
          <code>community_stories</code> table and shown on <span class="font-semibold">/community</span>.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="rounded-md border border-gray-200 px-2.5 py-1 text-[11px] text-gray-500 hover:bg-gray-100"
          @click="handleReset"
        >
          Reset Defaults
        </button>
        <button
          type="button"
          class="rounded-md bg-[#173b2b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2b593a]"
          @click="openStoryCreateModal"
        >
          + Create Story
        </button>
      </div>
    </div>

    <!-- Story list -->
    <div class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
      <div class="divide-y divide-[#edf3eb]">
        <div
          v-for="story in stories"
          :key="story.id"
          class="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 hover:bg-[#fbfdfa] transition gap-3"
        >
          <div class="flex items-start gap-3 min-w-0 flex-1">
            <div
              v-if="story.image"
              class="h-12 w-14 shrink-0 rounded-md overflow-hidden border border-[#dce8d7] bg-[#f8faf6]"
            >
              <img :src="story.image" :alt="story.titleEn || story.titleAm" class="h-full w-full object-cover" />
            </div>
            <div
              v-else
              class="h-12 w-14 shrink-0 rounded-md flex items-center justify-center border border-[#dce8d7] bg-[#f8faf6] text-xs text-[#6e8a72]"
            >
              🌍
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="rounded bg-[#edf4eb] px-2 py-0.5 text-[10px] font-semibold text-[#285736]">
                  {{ story.badgeEn || story.badgeAm || 'Community' }}
                </span>
                <span class="text-[11px] text-[#6d8a71]">· {{ story.locationEn || story.locationAm }}</span>
                <span
                  class="rounded px-1.5 py-0.5 text-[9px] font-bold"
                  :class="story.isPublished === false ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'"
                >
                  {{ story.isPublished === false ? 'Draft' : 'Published' }}
                </span>
              </div>
              <h3 class="mt-1 font-semibold text-xs text-[#173b2b]">
                {{ story.titleEn || story.titleAm }}
              </h3>
              <p class="mt-0.5 text-[11px] text-[#55715a] line-clamp-1">
                {{ story.descriptionEn || story.descriptionAm }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0 sm:self-center">
            <button
              type="button"
              class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
              @click="openStoryEditModal(story)"
            >
              Edit ✎
            </button>
            <button
              type="button"
              class="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50"
              @click="removeStory(story)"
            >
              Delete
            </button>
          </div>
        </div>

        <div v-if="!stories.length && !loading" class="p-8 text-center text-xs text-[#6e8a72]">
          No community stories yet. Use <span class="font-semibold">+ Create Story</span> to add the first one.
        </div>
      </div>
    </div>

    <!-- Create / Edit modal (Vueform, same pattern as Events/Blog) -->
    <Teleport to="body">
      <div
        v-if="isStoryModalOpen"
        class="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="isStoryModalOpen = false"></div>

        <div class="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-[#cddfc9] bg-white text-[#173b2b] shadow-2xl overflow-hidden">
          <div class="flex items-center justify-between border-b border-[#e5efe2] bg-[#f8faf6] px-5 py-3 shrink-0">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Community Studio</p>
              <h2 class="text-sm font-bold text-[#173b2b]">
                {{ isNewStory ? 'Create Community Story' : 'Edit Community Story' }}
              </h2>
            </div>
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 text-xs"
              @click="isStoryModalOpen = false"
            >
              ✕
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-4 sm:p-5 text-xs space-y-3">
            <!-- Image -->
            <div>
              <label class="block text-[11px] font-semibold text-[#284f37] mb-1">Story Image</label>
              <div v-if="storyForm.image" class="mb-2 relative rounded-lg border border-[#cddfc9] overflow-hidden bg-[#f4f7f2]">
                <img :src="storyForm.image" alt="Community story preview" class="h-32 w-full object-cover" />
                <div class="absolute top-1.5 right-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    class="rounded bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-black/80 transition"
                    @click="storyFileInput?.click()"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    class="rounded bg-red-600/80 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-red-700 transition"
                    @click="removeStoryImage"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <div v-else class="mb-2 flex items-center gap-2">
                <button
                  type="button"
                  class="rounded-lg border border-dashed border-[#cddfc9] bg-[#f8faf6] px-3 py-2 text-xs font-medium text-[#284f37] hover:bg-[#edf5e9] transition flex items-center gap-1.5"
                  :disabled="isUploadingStoryImg"
                  @click="storyFileInput?.click()"
                >
                  📷 {{ isUploadingStoryImg ? 'Processing…' : 'Upload Story Photo' }}
                </button>
              </div>
              <input
                ref="storyFileInput"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleStoryImageUpload"
              />
            </div>

            <!-- Impact statistics (bilingual repeater) -->
            <div class="rounded-lg border border-[#dce8d7] bg-[#fbfdfa] p-3">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold uppercase tracking-wider text-[#547959]">Impact Statistics</span>
                <button
                  type="button"
                  class="rounded px-2 py-0.5 text-[11px] font-semibold text-[#35653c] hover:bg-[#edf5e9]"
                  @click="addStat"
                >
                  + Add Statistic
                </button>
              </div>
              <div v-if="storyForm.stats.length" class="mt-2 space-y-2">
                <div v-for="(stat, idx) in storyForm.stats" :key="idx" class="rounded-md border border-[#e5efe2] bg-white p-2">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-bold uppercase text-[#547959]">Statistic {{ idx + 1 }}</span>
                    <button type="button" class="text-[11px] text-red-600 hover:underline" @click="removeStat(idx)">Remove</button>
                  </div>
                  <div class="mt-1.5 grid gap-2 sm:grid-cols-2">
                    <input v-model="stat.valueEn" type="text" placeholder="Value (English)" class="rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                    <input v-model="stat.labelEn" type="text" placeholder="Label (English)" class="rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                    <input v-model="stat.valueAm" type="text" placeholder="Value (Amharic)" class="rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                    <input v-model="stat.labelAm" type="text" placeholder="Label (Amharic)" class="rounded-md border border-[#d4e2d0] px-2 py-1 text-xs" />
                  </div>
                </div>
              </div>
              <p v-else class="mt-2 text-[11px] text-[#6e8a72]">No statistics added.</p>
            </div>

            <ClientOnly>
              <Vueform
                :endpoint="saveStoryChangesVueform"
                :default="storyFormValues"
                :key="isNewStory ? 'new-story' : `edit-story-${editingStoryId}`"
              >
                <TextElement
                  name="titleEn"
                  label="Title (English) *"
                  placeholder="e.g. Highland Watershed Initiative"
                  :rules="['required']"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="titleAm"
                  label="Title (Amharic)"
                  placeholder="የርዕስ ስም"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="badgeEn"
                  label="Badge (English)"
                  placeholder="e.g. Green Canopy Project"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="badgeAm"
                  label="Badge (Amharic)"
                  placeholder="የባጅ ስም"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="locationEn"
                  label="Location (English)"
                  placeholder="e.g. Oromia Highlands"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="locationAm"
                  label="Location (Amharic)"
                  placeholder="የቦታ ስም"
                  :columns="{ container: 6 }"
                />
                <TextareaElement
                  name="descriptionEn"
                  label="Description (English) *"
                  placeholder="Describe the community initiative and its impact..."
                  :rows="3"
                  :rules="['required']"
                />
                <TextareaElement
                  name="descriptionAm"
                  label="Description (Amharic)"
                  placeholder="የማህበረሰብ ተነሳሽነቱን እና ተጽዕኖውን ይግለጹ..."
                  :rows="3"
                />
                <SelectElement
                  name="isPublished"
                  label="Status"
                  :items="['Published', 'Draft']"
                  :columns="{ container: 6 }"
                />
                <ButtonElement
                  name="submit"
                  :button-label="isNewStory ? 'Publish Story' : 'Save Changes'"
                  :submits="true"
                  :full="true"
                />
              </Vueform>
            </ClientOnly>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
