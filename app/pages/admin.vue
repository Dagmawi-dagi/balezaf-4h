<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import AdminCommunityEditor from '~/components/AdminCommunityEditor.vue'
import AdminLifecycleEditor from '~/components/AdminLifecycleEditor.vue'
import AdminTimelineEditor from '~/components/AdminTimelineEditor.vue'
import AdminLocaleEditor from '~/components/AdminLocaleEditor.vue'
import AmbientPattern from '~/components/AmbientPattern.vue'
import { type ProductItem, useProducts } from '~/composables/useProducts'
import { useAuth } from '~/composables/useAuth'
import { useEvents, type EventItem } from '~/composables/useEvents'
import { useSiteSettings } from '~/composables/useSiteSettings'
import { useTestimonials, type CustomerTestimonial, type EmployeeTestimonial, type TestimonialItem } from '~/composables/useTestimonials'

const {
  products,
  updateProduct,
  addProduct,
  deleteProduct,
  resetToDefaults,
  downloadJsonFile,
  importJsonString,
  availableImageKeys,
} = useProducts()

const {
  events,
  refresh: refreshEvents,
  addEvent,
  updateEvent,
  deleteEvent,
} = useEvents({ all: true })

const {
  allTestimonials,
  customerTestimonials,
  employeeTestimonials,
  addTestimonial,
  updateTestimonial,
  deleteTestimonial,
  downloadJsonFile: downloadTestimonialsJson,
  fetchServerTestimonials,
} = useTestimonials()

const { user, loading: authLoading, initialized: authInitialized, fetchUser, login, logout, updateAvatar } = useAuth()
const { contactSettings, refreshSiteSettings, saveContactSettings } = useSiteSettings()

const siteSettingsForm = reactive({
  primaryPhone: '',
  secondaryPhone: '',
  email: '',
  address: '',
  addressAm: '',
  businessHours: '',
  businessHoursAm: '',
})
const savingSiteSettings = ref(false)

function syncSiteSettingsForm() {
  Object.assign(siteSettingsForm, contactSettings.value)
}

async function handleSaveSiteSettings() {
  savingSiteSettings.value = true
  try {
    await saveContactSettings({ ...siteSettingsForm })
    notify('Saved contact phone numbers, email, and site settings!')
  } catch (err) {
    frontEndErrorFeedback().err(err)
  } finally {
    savingSiteSettings.value = false
  }
}

const loginForm = reactive({
  email: '',
  password: '',
})
const loginError = ref('')
const isLoggingIn = ref(false)

async function handleAdminLogin() {
  loginError.value = ''
  isLoggingIn.value = true
  const res = await login(loginForm.email, loginForm.password)
  isLoggingIn.value = false
  if (!res.success) {
    loginError.value = res.error || 'Invalid credentials'
  } else {
    notify('Welcome back, Admin!')
    await fetchBackendData()
    startInquirySocket()
  }
}

async function handleAdminLoginVueform(FD: any, form$: any) {
  loginError.value = ''
  isLoggingIn.value = true
  const res = await login(form$.data.email, form$.data.password)
  isLoggingIn.value = false
  if (!res.success) {
    loginError.value = res.error || 'Invalid credentials'
    frontEndErrorFeedback().err(loginError.value)
  } else {
    frontEndErrorFeedback().success('Welcome back, Admin!')
    await fetchBackendData()
    startInquirySocket()
  }
}

async function handleAdminLogout() {
  stopInquirySocket()
  await logout()
  notify('Signed out successfully.')
}

const isProfileModalOpen = ref(false)
const profileAvatar = ref('')
const profileFileInput = ref<HTMLInputElement | null>(null)
const isUploadingProfileImg = ref(false)
const isSavingProfile = ref(false)

function openProfileModal() {
  profileAvatar.value = user.value?.avatar || ''
  isProfileModalOpen.value = true
}

function closeProfileModal() {
  isProfileModalOpen.value = false
  if (profileFileInput.value) profileFileInput.value.value = ''
}

async function handleProfileImageUpload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  isUploadingProfileImg.value = true
  try {
    const dataUrl = await processImageFile(file)
    profileAvatar.value = dataUrl
    notify('Profile photo attached. Save to apply.')
  } catch (err) {
    console.error(err)
    alert('Failed to process uploaded image.')
  } finally {
    isUploadingProfileImg.value = false
    if (profileFileInput.value) profileFileInput.value.value = ''
  }
}

function removeProfileAvatar() {
  profileAvatar.value = ''
  if (profileFileInput.value) profileFileInput.value.value = ''
}

async function saveProfileAvatar() {
  isSavingProfile.value = true
  try {
    const res = await updateAvatar(profileAvatar.value || null)
    if (!res.success) throw new Error(res.error || 'Could not update profile picture.')
    notify(profileAvatar.value ? 'Profile picture updated.' : 'Profile picture removed.')
    isProfileModalOpen.value = false
  } catch (error) {
    frontEndErrorFeedback().err(error)
  } finally {
    isSavingProfile.value = false
  }
}

const activeTab = ref('Products')
const tabs = [
  'Products',
  'Testimonials',
  'Overview',
  'Events',
  'Blog posts',
  'Job vacancies',
  'Applications',
  'Orders',
  'Contacts',
  'Community',
  'About-us',
  'Timeline',
  'Site Settings',
  'Languages (JSON)',
]
const viewMode = ref<'table' | 'grid'>('table')
const searchQuery = ref('')

const toastMessage = ref('')
const showToast = ref(false)

function notify(msg: string) {
  toastMessage.value = msg
  showToast.value = true
  setTimeout(() => {
    showToast.value = false
  }, 2800)
}

type LanguagePair = { en: string; am: string; label: string }

/**
 * Bilingual forms may be submitted with only one language filled in, but at
 * least one side of each required pair must contain a value.
 */
function requireAtLeastOneLanguage(data: Record<string, any>, pairs: LanguagePair[]) {
  for (const pair of pairs) {
    const en = String(data?.[pair.en] ?? '').trim()
    const am = String(data?.[pair.am] ?? '').trim()
    if (!en && !am) {
      throw new Error(`${pair.label} is required in English or Amharic.`)
    }
  }
}

// Client-side image compression helper (max 960px width, 82% quality)
// Keeps event and testimonial photos small before they are stored in PostgreSQL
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

// Filtered products based on search
const filteredProducts = computed(() => {
  if (!searchQuery.value.trim()) return products.value
  const q = searchQuery.value.toLowerCase()
  return products.value.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.note && p.note.toLowerCase().includes(q))
  )
})

// ----------------------------------------------------
// 1. PRODUCTS MANAGEMENT
// ----------------------------------------------------
const editingProduct = ref<ProductItem | null>(null)
const isProductModalOpen = ref(false)
const productLang = ref<'en' | 'am'>("en")
const productEnCondition = () => productLang.value === 'en'
const productAmCondition = () => productLang.value === 'am'
const isNewProduct = ref(false)

const productForm = reactive<ProductItem>({
  id: '',
  name: '',
  nameAm: '',
  category: '',
  categoryAm: '',
  volume: '750ml',
  volumeAm: '',
  abv: '40% Vol.',
  abvAm: '',
  tagline: '',
  taglineAm: '',
  note: '',
  noteAm: '',
  imageKey: 'gin',
  color: '#52965b',
  glowColor: 'rgba(82, 150, 91, 0.45)',
  aroma: '',
  aromaAm: '',
  palate: '',
  palateAm: '',
  finish: '',
  finishAm: '',
  serving: '',
  servingAm: '',
  isTopFlagship: false,
})

function openProductEditModal(prod: any) {
  isNewProduct.value = false
  editingProduct.value = prod
  Object.assign(productForm, {
    id: prod.id,
    name: prod.name,
    nameAm: prod.nameAm || '',
    category: prod.category,
    categoryAm: prod.categoryAm || '',
    volume: prod.volume || '750ml',
    volumeAm: prod.volumeAm || '',
    abv: prod.abv || '40% Vol.',
    abvAm: prod.abvAm || '',
    tagline: prod.tagline || '',
    taglineAm: prod.taglineAm || '',
    note: prod.note || '',
    noteAm: prod.noteAm || '',
    imageKey: prod.imageKey || 'gin',
    color: prod.color || '#52965b',
    glowColor: prod.glowColor || 'rgba(82, 150, 91, 0.45)',
    aroma: prod.aroma || '',
    aromaAm: prod.aromaAm || '',
    palate: prod.palate || '',
    palateAm: prod.palateAm || '',
    finish: prod.finish || '',
    finishAm: prod.finishAm || '',
    serving: prod.serving || '',
    servingAm: prod.servingAm || '',
    isTopFlagship: !!prod.isTopFlagship,
  })
  isProductModalOpen.value = true
}

function openProductAddModal() {
  isNewProduct.value = true
  editingProduct.value = null
  const newId = 'prod_' + Date.now().toString(36)
  Object.assign(productForm, {
    id: newId,
    name: '',
    nameAm: '',
    category: 'Craft Spirit',
    categoryAm: '',
    volume: '750ml',
    volumeAm: '',
    abv: '40% Vol.',
    abvAm: '',
    tagline: 'Handcrafted with traditional botanicals and mountain spring water.',
    taglineAm: '',
    note: '',
    noteAm: '',
    imageKey: 'gin',
    color: '#52965b',
    glowColor: 'rgba(82, 150, 91, 0.45)',
    aroma: '',
    aromaAm: '',
    palate: '',
    palateAm: '',
    finish: '',
    finishAm: '',
    serving: 'Serve chilled over ice.',
    servingAm: '',
    isTopFlagship: false,
  })
  isProductModalOpen.value = true
}

async function saveProductChanges() {
  if (!productForm.name.trim()) return
  try {
    if (isNewProduct.value) {
      await addProduct({ ...productForm })
      notify(`Created "${productForm.name}"!`)
    } else if (editingProduct.value) {
      await updateProduct(editingProduct.value.id, { ...productForm })
      notify(`Updated "${productForm.name}"!`)
    }
    isProductModalOpen.value = false
  } catch (error) {
    frontEndErrorFeedback().err(error)
  }
}

const productFormValues = computed(() => ({
  name: productForm.name || '',
  nameAm: productForm.nameAm || '',
  category: productForm.category || '',
  categoryAm: productForm.categoryAm || '',
  abv: productForm.abv || '40% Vol.',
  abvAm: productForm.abvAm || '',
  volume: productForm.volume || '750ml',
  volumeAm: productForm.volumeAm || '',
  imageKey: productForm.imageKey || 'gin',
  tagline: productForm.tagline || '',
  taglineAm: productForm.taglineAm || '',
  note: productForm.note || '',
  noteAm: productForm.noteAm || '',
  aroma: productForm.aroma || '',
  aromaAm: productForm.aromaAm || '',
  palate: productForm.palate || '',
  palateAm: productForm.palateAm || '',
  finish: productForm.finish || '',
  finishAm: productForm.finishAm || '',
  serving: productForm.serving || 'Serve chilled over ice.',
  servingAm: productForm.servingAm || '',
  isTopFlagship: !!productForm.isTopFlagship,
}))

async function saveProductChangesVueform(FD: any, form$: any) {
  const d = form$.data
  const payload = {
    ...productForm,
    name: d.name,
    nameAm: d.nameAm || '',
    category: d.category,
    categoryAm: d.categoryAm || '',
    abv: d.abv,
    abvAm: d.abvAm || '',
    volume: d.volume,
    volumeAm: d.volumeAm || '',
    imageKey: d.imageKey,
    tagline: d.tagline || productForm.tagline || '',
    taglineAm: d.taglineAm || '',
    note: d.note,
    noteAm: d.noteAm || '',
    aroma: d.aroma,
    aromaAm: d.aromaAm || '',
    palate: d.palate,
    palateAm: d.palateAm || '',
    finish: d.finish,
    finishAm: d.finishAm || '',
    serving: d.serving,
    servingAm: d.servingAm || '',
    isTopFlagship: !!d.isTopFlagship,
  }

  try {
    requireAtLeastOneLanguage(d, [
      { en: 'name', am: 'nameAm', label: 'Product name' },
      { en: 'category', am: 'categoryAm', label: 'Category' },
      { en: 'abv', am: 'abvAm', label: 'ABV' },
      { en: 'volume', am: 'volumeAm', label: 'Volume' },
      { en: 'note', am: 'noteAm', label: 'Card note / description' },
    ])

    if (isNewProduct.value) {
      await addProduct(payload)
      frontEndErrorFeedback().success(`Created "${d.name || d.nameAm}"!`)
    } else if (editingProduct.value) {
      await updateProduct(editingProduct.value.id, payload)
      frontEndErrorFeedback().success(`Updated "${d.name || d.nameAm}"!`)
    }
    isProductModalOpen.value = false
  } catch (error) {
    frontEndErrorFeedback().err(error)
  }
}

async function removeProduct(id: string, name: string) {
  if (confirm(`Delete "${name}" from catalogue?`)) {
    try {
      await deleteProduct(id)
      notify(`Deleted "${name}".`)
    } catch (error) {
      frontEndErrorFeedback().err(error)
    }
  }
}

async function toggleFlagship(prod: any) {
  const currentFlagships = products.value.filter((p) => p.isTopFlagship)
  if (!prod.isTopFlagship && currentFlagships.length >= 3) {
    notify('Home page already features 3 flagships. Remove one first.')
    return
  }

  try {
    await updateProduct(prod.id, { isTopFlagship: !prod.isTopFlagship })
    notify(
      !prod.isTopFlagship
        ? `"${prod.name}" featured on Home Page!`
        : `Removed "${prod.name}" from Home Page top 3.`
    )
  } catch (error) {
    frontEndErrorFeedback().err(error)
  }
}

// ----------------------------------------------------
// 2. EVENTS MANAGEMENT (With Image Upload)
// ----------------------------------------------------
const isEventModalOpen = ref(false)
const eventLang = ref<'en' | 'am'>("en")
const eventEnCondition = () => eventLang.value === 'en'
const eventAmCondition = () => eventLang.value === 'am'
const isNewEvent = ref(false)
const editingEventId = ref<string | null>(null)
const eventFileInput = ref<HTMLInputElement | null>(null)
const isUploadingEventImg = ref(false)

const eventForm = reactive<EventItem>({
  id: '',
  title: '',
  titleAm: '',
  date: '',
  dateAm: '',
  place: '',
  placeAm: '',
  category: 'UPCOMING EVENT',
  categoryAm: '',
  text: '',
  textAm: '',
  image: '',
  status: 'Published',
})

function openEventCreateModal() {
  isNewEvent.value = true
  editingEventId.value = null
  Object.assign(eventForm, {
    id: 'evt_' + Date.now().toString(36),
    title: '',
    titleAm: '',
    date: '15 August 2026',
    dateAm: '',
    place: 'Balezaf House · Addis Ababa',
    placeAm: '',
    category: 'UPCOMING EVENT',
    categoryAm: '',
    text: '',
    textAm: '',
    image: '',
    status: 'Published',
  })
  isEventModalOpen.value = true
}

function openEventEditModal(evt: EventItem) {
  isNewEvent.value = false
  editingEventId.value = evt.id
  Object.assign(eventForm, {
    ...evt,
    image: evt.image || '',
  })
  isEventModalOpen.value = true
}

async function handleEventImageUpload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  isUploadingEventImg.value = true
  try {
    const dataUrl = await processImageFile(file)
    eventForm.image = dataUrl
    notify('Event photo attached!')
  } catch (err) {
    console.error(err)
    alert('Failed to process uploaded image.')
  } finally {
    isUploadingEventImg.value = false
    if (eventFileInput.value) eventFileInput.value.value = ''
  }
}

function removeEventImage() {
  eventForm.image = ''
  if (eventFileInput.value) eventFileInput.value.value = ''
}

async function saveEventChanges() {
  if (!eventForm.title.trim()) return
  try {
    if (isNewEvent.value) {
      await addEvent({ ...eventForm })
      notify(`Created event "${eventForm.title}"!`)
    } else if (editingEventId.value) {
      await updateEvent(editingEventId.value, { ...eventForm })
      notify(`Updated event "${eventForm.title}"!`)
    }
    isEventModalOpen.value = false
  } catch (error) {
    frontEndErrorFeedback().err(error)
  }
}

const eventFormValues = computed(() => ({
  title: eventForm.title || '',
  titleAm: eventForm.titleAm || '',
  date: eventForm.date || '',
  dateAm: eventForm.dateAm || '',
  status: eventForm.status || 'Published',
  category: eventForm.category || 'UPCOMING EVENT',
  categoryAm: eventForm.categoryAm || '',
  place: eventForm.place || '',
  placeAm: eventForm.placeAm || '',
  text: eventForm.text || '',
  textAm: eventForm.textAm || '',
}))

async function saveEventChangesVueform(FD: any, form$: any) {
  const d = form$.data
  const payload = {
    ...eventForm,
    title: d.title,
    titleAm: d.titleAm || '',
    date: d.date,
    dateAm: d.dateAm || '',
    status: d.status,
    category: d.category || 'UPCOMING EVENT',
    categoryAm: d.categoryAm || '',
    place: d.place,
    placeAm: d.placeAm || '',
    text: d.text,
    textAm: d.textAm || '',
  }

  try {
    requireAtLeastOneLanguage(d, [
      { en: 'title', am: 'titleAm', label: 'Event title' },
      { en: 'date', am: 'dateAm', label: 'Event date' },
      { en: 'place', am: 'placeAm', label: 'Event location' },
      { en: 'text', am: 'textAm', label: 'Event description' },
    ])

    if (isNewEvent.value) {
      await addEvent(payload)
      frontEndErrorFeedback().success(`Created event "${d.title || d.titleAm}"!`)
    } else if (editingEventId.value) {
      await updateEvent(editingEventId.value, payload)
      frontEndErrorFeedback().success(`Updated event "${d.title || d.titleAm}"!`)
    }
    isEventModalOpen.value = false
  } catch (error) {
    frontEndErrorFeedback().err(error)
  }
}

async function removeEvent(id: string, title: string) {
  if (confirm(`Delete event "${title}"?`)) {
    try {
      await deleteEvent(id)
      notify(`Deleted event "${title}".`)
    } catch (error) {
      frontEndErrorFeedback().err(error)
    }
  }
}

// ----------------------------------------------------
// TESTIMONIALS (Customer & Employee) STATE & HANDLERS
// ----------------------------------------------------
const testimonialFilter = ref<'all' | 'customer' | 'employee'>('all')
const testimonialSearch = ref('')
const isTestimonialModalOpen = ref(false)
const isNewTestimonial = ref(true)
const editingTestimonialId = ref<string | null>(null)
const testimonialType = ref<'customer' | 'employee'>('customer')
const isUploadingTestimonialImg = ref(false)
const testimonialFileInput = ref<HTMLInputElement | null>(null)

const testimonialForm = reactive({
  type: 'customer' as 'customer' | 'employee',
  // Customer fields
  author: '',
  title: '',
  titleAm: '',
  establishment: '',
  establishmentAm: '',
  rating: 5,
  badge: 'Luxury Hospitality Partner',
  // Employee fields
  name: '',
  role: '',
  tenure: '',
  specialty: '',
  highlightsText: '',
  // Shared fields
  quote: '',
  quoteAm: '',
  image: '',
})

const testimonialFormValues = computed(() => ({
  type: testimonialForm.type,
  author: testimonialForm.author || '',
  title: testimonialForm.title || '',
  titleAm: testimonialForm.titleAm || '',
  establishment: testimonialForm.establishment || '',
  establishmentAm: testimonialForm.establishmentAm || '',
  rating: Number(testimonialForm.rating) || 5,
  badge: testimonialForm.badge || 'Luxury Hospitality Partner',
  name: testimonialForm.name || '',
  role: testimonialForm.role || '',
  tenure: testimonialForm.tenure || '',
  specialty: testimonialForm.specialty || '',
  highlightsText: testimonialForm.highlightsText || '',
  quote: testimonialForm.quote || '',
  quoteAm: testimonialForm.quoteAm || '',
}))

function openTestimonialCreateModal(type: 'customer' | 'employee' = 'customer') {
  isNewTestimonial.value = true
  editingTestimonialId.value = null
  testimonialType.value = type
  testimonialForm.type = type
  testimonialForm.author = ''
  testimonialForm.title = ''
  testimonialForm.titleAm = ''
  testimonialForm.establishment = ''
  testimonialForm.establishmentAm = ''
  testimonialForm.rating = 5
  testimonialForm.badge = type === 'customer' ? 'Luxury Hospitality Partner' : 'Staff Voice'
  testimonialForm.name = ''
  testimonialForm.role = ''
  testimonialForm.tenure = ''
  testimonialForm.specialty = ''
  testimonialForm.highlightsText = ''
  testimonialForm.quote = ''
  testimonialForm.quoteAm = ''
  testimonialForm.image = ''
  isTestimonialModalOpen.value = true
}

function openTestimonialEditModal(item: TestimonialItem) {
  isNewTestimonial.value = false
  editingTestimonialId.value = item.id
  testimonialType.value = item.type
  testimonialForm.type = item.type
  testimonialForm.quote = item.quote || ''
  testimonialForm.quoteAm = item.quoteAm || ''

  if (item.type === 'customer') {
    testimonialForm.author = item.author || ''
    testimonialForm.title = item.title || ''
    testimonialForm.titleAm = item.titleAm || ''
    testimonialForm.establishment = item.establishment || ''
    testimonialForm.establishmentAm = item.establishmentAm || ''
    testimonialForm.rating = item.rating || 5
    testimonialForm.badge = item.badge || 'Luxury Hospitality Partner'
    testimonialForm.image = item.avatar || ''
    testimonialForm.name = ''
    testimonialForm.role = ''
    testimonialForm.tenure = ''
    testimonialForm.specialty = ''
    testimonialForm.highlightsText = ''
  } else {
    testimonialForm.name = item.name || ''
    testimonialForm.role = item.role || ''
    testimonialForm.tenure = item.tenure || ''
    testimonialForm.specialty = item.specialty || ''
    testimonialForm.highlightsText = Array.isArray(item.highlights) ? item.highlights.join('\n') : (item.highlights || '')
    testimonialForm.image = item.image || ''
    testimonialForm.author = ''
    testimonialForm.title = ''
    testimonialForm.titleAm = ''
    testimonialForm.establishment = ''
    testimonialForm.establishmentAm = ''
    testimonialForm.rating = 5
    testimonialForm.badge = 'Staff Voice'
  }

  isTestimonialModalOpen.value = true
}

async function handleTestimonialImageUpload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  isUploadingTestimonialImg.value = true
  try {
    const dataUrl = await processImageFile(file)
    testimonialForm.image = dataUrl
    notify('Photo attached!')
  } catch (err) {
    console.error(err)
    alert('Failed to process image.')
  } finally {
    isUploadingTestimonialImg.value = false
    if (testimonialFileInput.value) testimonialFileInput.value.value = ''
  }
}

function removeTestimonialImage() {
  testimonialForm.image = ''
  if (testimonialFileInput.value) testimonialFileInput.value.value = ''
}

async function saveTestimonialVueform(FD: any, form$: any) {
  const d = form$.data
  const type = testimonialType.value

  try {
    if (type === 'customer') {
      const itemData: Omit<CustomerTestimonial, 'id'> = {
        type: 'customer',
        author: d.author || 'Anonymous Partner',
        title: d.title || 'Client / Partner',
        titleAm: d.titleAm || '',
        establishment: d.establishment || 'Balezaf Partner Venue',
        establishmentAm: d.establishmentAm || '',
        rating: Number(d.rating) || 5,
        badge: d.badge || 'Customer Voice',
        quote: d.quote || '',
        quoteAm: d.quoteAm || '',
        avatar: testimonialForm.image || '',
        initials: (d.author || 'CP').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase(),
        featured: true,
      }

      if (isNewTestimonial.value) {
        await addTestimonial(itemData)
        frontEndErrorFeedback().success(`Added customer testimonial from "${itemData.author}"!`)
      } else if (editingTestimonialId.value) {
        await updateTestimonial(editingTestimonialId.value, itemData)
        frontEndErrorFeedback().success(`Updated customer testimonial from "${itemData.author}"!`)
      }
    } else {
      const highlights = d.highlightsText
        ? d.highlightsText.split('\n').map((l: string) => l.trim()).filter(Boolean)
        : []

      const itemData: Omit<EmployeeTestimonial, 'id'> = {
        type: 'employee',
        name: d.name || 'Team Member',
        role: d.role || 'Distillery Specialist',
        tenure: d.tenure || 'Team Balezaf',
        specialty: d.specialty || 'Craft Distillation & Quality',
        quote: d.quote || '',
        quoteAm: d.quoteAm || '',
        highlights,
        image: testimonialForm.image || '/images/staff-distiller.webp',
      }

      if (isNewTestimonial.value) {
        await addTestimonial(itemData)
        frontEndErrorFeedback().success(`Added employee testimony for "${itemData.name}"!`)
      } else if (editingTestimonialId.value) {
        await updateTestimonial(editingTestimonialId.value, itemData)
        frontEndErrorFeedback().success(`Updated employee testimony for "${itemData.name}"!`)
      }
    }

    isTestimonialModalOpen.value = false
  } catch (error) {
    frontEndErrorFeedback().err(error)
  }
}

async function removeTestimonial(id: string, name: string) {
  if (confirm(`Are you sure you want to delete the testimonial from "${name}"?`)) {
    try {
      await deleteTestimonial(id)
      notify(`Deleted testimonial from "${name}"`)
    } catch (error) {
      frontEndErrorFeedback().err(error)
    }
  }
}

const filteredTestimonialsList = computed(() => {
  let list = allTestimonials.value
  if (testimonialFilter.value === 'customer') {
    list = list.filter(t => t.type === 'customer')
  } else if (testimonialFilter.value === 'employee') {
    list = list.filter(t => t.type === 'employee')
  }
  if (testimonialSearch.value.trim()) {
    const q = testimonialSearch.value.toLowerCase()
    list = list.filter(t => {
      if (t.type === 'customer') {
        return t.author.toLowerCase().includes(q) || t.establishment.toLowerCase().includes(q) || t.quote.toLowerCase().includes(q)
      } else {
        return t.name.toLowerCase().includes(q) || t.role.toLowerCase().includes(q) || t.quote.toLowerCase().includes(q)
      }
    })
  }
  return list
})

// ----------------------------------------------------
// 3. BLOG POSTS MANAGEMENT (With Image Upload)
// ----------------------------------------------------
interface BlogPostItem {
  id: string
  title: string
  titleAm?: string
  category: string
  categoryAm?: string
  date: string
  author: string
  image: string
  text: string
  textAm?: string
  status: string
}

const blogPosts = ref<BlogPostItem[]>([
  {
    id: 'post-1',
    title: 'The botanicals that make our gin unmistakably Ethiopian',
    category: 'MAKING BALEZAF',
    date: '12 April 2026',
    author: 'Distillery Team',
    image: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/balezaf_blog_bg_green-VvU1YVwjlyPHJV2gYJlczTbYJ6iLwp.png',
    text: 'From bright highland citrus to fragrant kosoret and wild angelica, explore the local ingredients that shape our signature botanical profile.',
    status: 'Published',
  },
  {
    id: 'post-2',
    title: 'A better highball starts with patience',
    category: 'SERVE NOTES',
    date: '28 March 2026',
    author: 'Beverage Director',
    image: '',
    text: 'A simple ritual for a fresh, balanced serve that lets every aromatic note in the bottle breathe naturally.',
    status: 'Published',
  },
  {
    id: 'post-3',
    title: 'Inside the new generation of Addis hospitality',
    category: 'PEOPLE & PLACE',
    date: '04 February 2026',
    author: 'Balezaf Editorial',
    image: '',
    text: 'The bartenders, chefs, and hosts building a more generous and vibrant drinks culture in the heart of Ethiopia.',
    status: 'Published',
  },
])

const isBlogModalOpen = ref(false)
const blogLang = ref<'en' | 'am'>("en")
const blogEnCondition = () => blogLang.value === 'en'
const blogAmCondition = () => blogLang.value === 'am'
const isNewBlog = ref(false)
const editingBlogId = ref<string | null>(null)
const blogFileInput = ref<HTMLInputElement | null>(null)
const isUploadingBlogImg = ref(false)

const blogForm = reactive<BlogPostItem>({
  id: '',
  title: '',
  titleAm: '',
  category: 'MAKING BALEZAF',
  categoryAm: '',
  date: '',
  author: 'Distillery Team',
  image: '',
  text: '',
  textAm: '',
  status: 'Published',
})

function openBlogCreateModal() {
  isNewBlog.value = true
  editingBlogId.value = null
  Object.assign(blogForm, {
    id: 'post_' + Date.now().toString(36),
    title: '',
    titleAm: '',
    category: 'MAKING BALEZAF',
    categoryAm: '',
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    author: 'Distillery Team',
    image: '',
    text: '',
    textAm: '',
    status: 'Published',
  })
  isBlogModalOpen.value = true
}

function openBlogEditModal(post: BlogPostItem) {
  isNewBlog.value = false
  editingBlogId.value = post.id
  Object.assign(blogForm, {
    ...post,
    image: post.image || '',
  })
  isBlogModalOpen.value = true
}

const blogFormValues = computed(() => ({
  title: blogForm.title || '',
  titleAm: blogForm.titleAm || '',
  category: blogForm.category || 'MAKING BALEZAF',
  categoryAm: blogForm.categoryAm || '',
  author: blogForm.author || 'Distillery Team',
  date: blogForm.date || '',
  status: blogForm.status || 'Published',
  text: blogForm.text || '',
  textAm: blogForm.textAm || '',
}))

async function saveBlogChangesVueform(FD: any, form$: any) {
  const d = form$.data

  try {
    requireAtLeastOneLanguage(d, [
      { en: 'title', am: 'titleAm', label: 'Story title' },
      { en: 'text', am: 'textAm', label: 'Story content' },
    ])

    blogForm.title = d.title || ''
    blogForm.titleAm = d.titleAm || ''
    blogForm.category = d.category || 'MAKING BALEZAF'
    blogForm.categoryAm = d.categoryAm || ''
    blogForm.author = d.author || 'Distillery Team'
    blogForm.date = d.date || blogForm.date
    blogForm.status = d.status || 'Published'
    blogForm.text = d.text || ''
    blogForm.textAm = d.textAm || ''
    await saveBlogChanges()
  } catch (error) {
    frontEndErrorFeedback().err(error)
  }
}

async function handleBlogImageUpload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  isUploadingBlogImg.value = true
  try {
    const dataUrl = await processImageFile(file)
    blogForm.image = dataUrl
    notify('Story cover photo attached!')
  } catch (err) {
    console.error(err)
    alert('Failed to process uploaded image.')
  } finally {
    isUploadingBlogImg.value = false
    if (blogFileInput.value) blogFileInput.value.value = ''
  }
}

function removeBlogImage() {
  blogForm.image = ''
  if (blogFileInput.value) blogFileInput.value.value = ''
}

async function saveBlogChanges() {
  try {
    if (isNewBlog.value) {
      const res: any = await $fetch('/api/blogs', {
        method: 'POST',
        body: {
          title: blogForm.title,
          titleAm: blogForm.titleAm || '',
          category: blogForm.category,
          categoryAm: blogForm.categoryAm || '',
          content: blogForm.text,
          contentAm: blogForm.textAm || '',
          imageUrl: blogForm.image,
          isPublished: blogForm.status === 'Published',
        },
      })
      if (res && res.success) {
        notify(`Created story "${blogForm.title || blogForm.titleAm}"!`)
        await fetchBackendData()
        isBlogModalOpen.value = false
        return
      }
    } else {
      const res: any = await $fetch(`/api/blogs/${editingBlogId.value}`, {
        method: 'PUT',
        body: {
          title: blogForm.title,
          titleAm: blogForm.titleAm || '',
          category: blogForm.category,
          categoryAm: blogForm.categoryAm || '',
          content: blogForm.text,
          contentAm: blogForm.textAm || '',
          imageUrl: blogForm.image,
          isPublished: blogForm.status === 'Published',
        },
      })
      if (res && res.success) {
        notify(`Updated story "${blogForm.title || blogForm.titleAm}"!`)
        await fetchBackendData()
        isBlogModalOpen.value = false
        return
      }
    }
  } catch (err: any) {
    console.warn('API error when saving blog, falling back to local:', err)
  }

  // Fallback to local
  if (isNewBlog.value) {
    blogPosts.value.unshift({ ...blogForm })
    notify(`Created story "${blogForm.title || blogForm.titleAm}"!`)
  } else {
    const idx = blogPosts.value.findIndex((p) => p.id === editingBlogId.value)
    if (idx !== -1) {
      blogPosts.value[idx] = { ...blogForm }
      notify(`Updated story "${blogForm.title || blogForm.titleAm}"!`)
    }
  }
  saveBlogToStorage()
  isBlogModalOpen.value = false
}

async function removeBlogPost(id: string, title: string) {
  if (confirm(`Delete post "${title}"?`)) {
    try {
      await $fetch(`/api/blogs/${id}`, { method: 'DELETE' })
      notify(`Deleted post "${title}".`)
      await fetchBackendData()
      return
    } catch (err) {
      console.warn('API delete error, falling back to local:', err)
    }
    blogPosts.value = blogPosts.value.filter((p) => p.id !== id)
    saveBlogToStorage()
    notify(`Deleted post "${title}".`)
  }
}

function saveBlogToStorage() {
  if (typeof window !== 'undefined') {
    localStorage.setItem('balezaf_blog_posts', JSON.stringify(blogPosts.value))
  }
}

// ----------------------------------------------------
// 4. JOB VACANCIES MANAGEMENT
// ----------------------------------------------------
interface JobItem {
  id: string
  title: string
  company: string
  locations: string
  deadline: string
  salary: string
  team: string
  type: string
  description: string
  requirements: string
  status: string
}

const jobVacancies = ref<JobItem[]>([])

const isJobModalOpen = ref(false)
const isNewJob = ref(false)
const editingJobId = ref<string | null>(null)

const jobForm = reactive<JobItem>({
  id: '',
  title: '',
  company: 'BALEZAF ALCOHOL & LIQUORS FACTORY PLC',
  locations: 'Addis Ababa',
  deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  salary: 'based in the company scale',
  team: 'Distillery · Addis Ababa',
  type: 'Full-time',
  description: '',
  requirements: '',
  status: 'Open',
})

function openJobCreateModal() {
  isNewJob.value = true
  editingJobId.value = null
  Object.assign(jobForm, {
    id: 'job_' + Date.now().toString(36),
    title: '',
    company: 'BALEZAF ALCOHOL & LIQUORS FACTORY PLC',
    locations: 'Addis Ababa',
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    salary: 'based in the company scale',
    team: 'Operations · Addis Ababa',
    type: 'Full-time',
    description: '',
    requirements: '<p>Proven experience and dedicated work ethic.</p>',
    status: 'Open',
  })
  isJobModalOpen.value = true
}

function openJobEditModal(job: any) {
  isNewJob.value = false
  editingJobId.value = job.id
  Object.assign(jobForm, {
    ...job,
    company: job.company || 'BALEZAF ALCOHOL & LIQUORS FACTORY PLC',
    locations: Array.isArray(job.locations) ? job.locations.join(', ') : (job.locations || 'Addis Ababa'),
    deadline: job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : '',
    salary: job.salary || 'based in the company scale',
    requirements: job.requirements || '',
  })
  isJobModalOpen.value = true
}

const vacancyFormValues = computed(() => {
  if (isNewJob.value || !editingJobId.value) {
    return {
      position_name: '',
      company: 'BALEZAF ALCOHOL & LIQUORS FACTORY PLC',
      salary: 'based in the company scale',
      locations: ['Addis Ababa'],
      description: '',
      requirements: '<p>Proven experience and dedicated work ethic.</p>',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'OPEN',
    }
  }
  const job = jobVacancies.value.find((j) => j.id === editingJobId.value) || jobForm
  const locs = Array.isArray(job.locations)
    ? job.locations
    : (typeof job.locations === 'string'
        ? job.locations.split(',').map((s: string) => s.trim()).filter(Boolean)
        : ['Addis Ababa'])

  return {
    position_name: job.title || (job as any).position_name || '',
    company: job.company || 'BALEZAF ALCOHOL & LIQUORS FACTORY PLC',
    salary: job.salary || 'based in the company scale',
    locations: locs.length > 0 ? locs : ['Addis Ababa'],
    description: job.description || '',
    requirements: job.requirements || '',
    deadline: job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : '',
    status: job.status === 'Closed' ? 'CLOSED' : 'OPEN',
  }
})

const postNewVacancy = async (FormD: any, form$: any) => {
  try {
    const isEdit = !isNewJob.value && editingJobId.value
    const url = isEdit ? `/api/vacancies/${editingJobId.value}` : '/api/vacancy'
    const method = isEdit ? 'PUT' : 'POST'

    await $fetch(url, {
      method,
      body: form$.data,
      headers: {
        apiref: '/api/vacancy/POST',
      },
    })
    frontEndErrorFeedback().success(isEdit ? 'Vacancy updated successfully' : 'New vacancy posted successfully')
    await fetchBackendData()
    isJobModalOpen.value = false
  } catch (error: any) {
    frontEndErrorFeedback().err(error)
  }
}

async function saveJobChanges() {
  if (!jobForm.title.trim()) return
  const locationsArray = jobForm.locations.split(',').map((l) => l.trim()).filter(Boolean)

  try {
    if (isNewJob.value) {
      const res: any = await $fetch('/api/vacancies', {
        method: 'POST',
        body: {
          title: jobForm.title,
          company: jobForm.company,
          locations: locationsArray,
          deadline: jobForm.deadline ? new Date(jobForm.deadline).toISOString() : null,
          salary: jobForm.salary,
          team: jobForm.team,
          type: jobForm.type,
          description: jobForm.description,
          requirements: jobForm.requirements,
          status: jobForm.status === 'Open' ? 'OPEN' : 'CLOSED',
        },
      })
      if (res && res.success) {
        notify(`Created vacancy "${jobForm.title}"!`)
        await fetchBackendData()
        isJobModalOpen.value = false
        return
      }
    } else {
      const res: any = await $fetch(`/api/vacancies/${editingJobId.value}`, {
        method: 'PUT',
        body: {
          title: jobForm.title,
          company: jobForm.company,
          locations: locationsArray,
          deadline: jobForm.deadline ? new Date(jobForm.deadline).toISOString() : null,
          salary: jobForm.salary,
          team: jobForm.team,
          type: jobForm.type,
          description: jobForm.description,
          requirements: jobForm.requirements,
          status: jobForm.status === 'Open' ? 'OPEN' : 'CLOSED',
        },
      })
      if (res && res.success) {
        notify(`Updated vacancy "${jobForm.title}"!`)
        await fetchBackendData()
        isJobModalOpen.value = false
        return
      }
    }
  } catch (err) {
    console.warn('API error saving vacancy, falling back to local:', err)
  }

  // Fallback
  if (isNewJob.value) {
    jobVacancies.value.unshift({ ...jobForm })
    notify(`Created vacancy "${jobForm.title}"!`)
  } else {
    const idx = jobVacancies.value.findIndex((j) => j.id === editingJobId.value)
    if (idx !== -1) {
      jobVacancies.value[idx] = { ...jobForm }
      notify(`Updated vacancy "${jobForm.title}"!`)
    }
  }
  saveJobsToStorage()
  isJobModalOpen.value = false
}

async function removeJob(id: string, title: string) {
  if (confirm(`Delete vacancy "${title}"?`)) {
    try {
      await $fetch(`/api/vacancies/${id}`, { method: 'DELETE' })
      notify(`Deleted vacancy "${title}".`)
      await fetchBackendData()
      return
    } catch (err) {
      console.warn('API error deleting vacancy, falling back to local:', err)
    }
    jobVacancies.value = jobVacancies.value.filter((j) => j.id !== id)
    saveJobsToStorage()
    notify(`Deleted vacancy "${title}".`)
  }
}

function saveJobsToStorage() {
  if (typeof window !== 'undefined') {
    localStorage.setItem('balezaf_jobs', JSON.stringify(jobVacancies.value))
  }
}

// ----------------------------------------------------
// 5. APPLICATIONS MANAGEMENT
// ----------------------------------------------------
interface ApplicationFile {
  id: string
  originalName: string
  mimeType: string
  size: number
}

interface ApplicationItem {
  id: string
  vacancyId: string
  fullName: string
  email?: string
  phone?: string
  phoneNumber?: string
  gender?: string
  workExperience?: string
  languages?: string[]
  skills?: string[]
  workExperienceInformation?: any[]
  uploadedFiles?: string[]
  files?: ApplicationFile[]
  resumeUrl?: string
  coverLetter?: string
  status: string
  createdAt: string
  vacancy?: {
    id: string
    title: string
    team: string
    company?: string
  }
}

const applications = ref<ApplicationItem[]>([])
const selectedApp = ref<ApplicationItem | null>(null)
const appFilterStatus = ref('ALL')

function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const filteredApplications = computed(() => {
  if (appFilterStatus.value === 'ALL') return applications.value
  return applications.value.filter((a) => a.status === appFilterStatus.value)
})

async function updateApplicationStatus(id: string, newStatus: string) {
  try {
    await $fetch(`/api/applications/${id}/status`, {
      method: 'PATCH',
      body: { status: newStatus },
    })
    const app = applications.value.find((a) => a.id === id)
    if (app) app.status = newStatus
    notify(`Application status updated to ${newStatus}`)
  } catch (err: any) {
    alert(err?.data?.statusMessage || 'Failed to update status.')
  }
}

async function removeApplication(id: string, name: string) {
  if (confirm(`Remove application from "${name}"?`)) {
    try {
      await $fetch(`/api/applications/${id}`, { method: 'DELETE' })
      applications.value = applications.value.filter((a) => a.id !== id)
      if (selectedApp.value?.id === id) selectedApp.value = null
      notify(`Removed application for ${name}.`)
    } catch (err: any) {
      alert(err?.data?.statusMessage || 'Failed to delete application.')
    }
  }
}

// ----------------------------------------------------
// CONTACTS, ORDERS & REAL-TIME ALERTS (WebSocket)
// ----------------------------------------------------
interface InquiryItem {
  id: string
  name: string
  email: string
  phone?: string | null
  company?: string | null
  message: string
  source: 'HOME' | 'CONTACT' | 'ORDER'
  status: 'NEW' | 'IN_PROGRESS' | 'RESPONDED' | 'CLOSED'
  orderArea?: string | null
  product?: string | null
  quantity?: string | null
  assignedTo?: string | null
  notes?: string | null
  repliedAt?: string | null
  createdAt: string
  updatedAt: string
}

const inquiries = ref<InquiryItem[]>([])
const selectedInquiry = ref<InquiryItem | null>(null)
const contactFilterStatus = ref('ALL')
const contactFilterSource = ref('ALL')
const orderFilterStatus = ref('ALL')
const orderSearch = ref('')

// Real-time unread counters & urgent banners
const unreadOrdersCount = ref(0)
const unreadApplicationsCount = ref(0)
const unreadContactsCount = ref(0)
const communityStoryCount = ref(0)
const latestOrderAlert = ref<InquiryItem | null>(null)
const latestApplicationAlert = ref<ApplicationItem | null>(null)

watch(activeTab, (tab) => {
  if (tab === 'Orders') unreadOrdersCount.value = 0
  if (tab === 'Applications') unreadApplicationsCount.value = 0
  if (tab === 'Contacts') unreadContactsCount.value = 0
  if (tab === 'Community') refreshCommunityStoryCount()
  if (tab === 'Site Settings') syncSiteSettingsForm()
})

const inquirySocket = ref<WebSocket | null>(null)
const socketStatus = ref<'connecting' | 'connected' | 'disconnected'>('disconnected')
let socketEnabled = false
let socketReconnectTimer: ReturnType<typeof setTimeout> | null = null

// Browser alert preferences (persisted locally per admin device)
const inquiryAlertsEnabled = ref(false)
const inquirySoundEnabled = ref(true)
const notificationPermission = ref<'default' | 'granted' | 'denied' | 'unsupported'>('default')
let alertAudioContext: AudioContext | null = null

function loadAlertPreferences() {
  if (typeof window === 'undefined') return

  notificationPermission.value = 'Notification' in window ? Notification.permission : 'unsupported'
  try {
    inquiryAlertsEnabled.value =
      localStorage.getItem('balezaf_inquiry_alerts') === 'true' && notificationPermission.value === 'granted'
    inquirySoundEnabled.value = localStorage.getItem('balezaf_inquiry_sound') !== 'false'
  } catch {
    // Ignore storage errors
  }
}

function persistAlertPreferences() {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem('balezaf_inquiry_alerts', String(inquiryAlertsEnabled.value))
    localStorage.setItem('balezaf_inquiry_sound', String(inquirySoundEnabled.value))
  } catch {
    // Ignore storage errors
  }
}

async function enableInquiryAlerts() {
  if (typeof window === 'undefined') return

  if (!('Notification' in window)) {
    notificationPermission.value = 'unsupported'
    notify('This browser does not support desktop notifications.')
    return
  }

  const permission =
    Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()

  notificationPermission.value = permission
  inquiryAlertsEnabled.value = permission === 'granted'
  persistAlertPreferences()

  if (permission === 'granted') {
    ensureAlertAudio()
    notify('Desktop alerts enabled for Orders, Contacts, and Applications.')
  } else {
    notify('Notification permission was not granted.')
  }
}

function toggleInquirySound() {
  inquirySoundEnabled.value = !inquirySoundEnabled.value
  if (inquirySoundEnabled.value) ensureAlertAudio()
  persistAlertPreferences()
}

function ensureAlertAudio() {
  if (typeof window === 'undefined' || alertAudioContext) return
  try {
    const AudioContextCtor = window.AudioContext || (window as any).webkitAudioContext
    if (AudioContextCtor) alertAudioContext = new AudioContextCtor()
  } catch {
    alertAudioContext = null
  }
}

function playAlertTone(kind: 'contact' | 'order' | 'application' = 'contact') {
  if (!inquirySoundEnabled.value) return
  ensureAlertAudio()
  if (!alertAudioContext) return

  try {
    if (alertAudioContext.state === 'suspended') {
      alertAudioContext.resume().catch(() => {})
    }

    const start = alertAudioContext.currentTime
    const notes =
      kind === 'order'
        ? [783.99, 987.77, 1318.51] // G5 -> B5 -> E6 for new Orders
        : kind === 'application'
          ? [659.25, 880, 1046.5] // E5 -> A5 -> C6 for new Applications
          : [880, 1174.66] // A5 -> D6 for new Contacts

    notes.forEach((frequency, index) => {
      const oscillator = alertAudioContext!.createOscillator()
      const gain = alertAudioContext!.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0.0001, start + index * 0.13)
      gain.gain.exponentialRampToValueAtTime(0.13, start + index * 0.13 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + index * 0.13 + 0.12)
      oscillator.connect(gain)
      gain.connect(alertAudioContext!.destination)
      oscillator.start(start + index * 0.13)
      oscillator.stop(start + index * 0.13 + 0.13)
    })
  } catch {
    // Audio feedback is a progressive enhancement
  }
}

function showInquiryBrowserNotification(inquiry: InquiryItem) {
  if (!inquiryAlertsEnabled.value || notificationPermission.value !== 'granted') return
  try {
    const isOrder = inquiry.source === 'ORDER'
    const title = isOrder
      ? `New Order: ${inquiry.product || 'Wholesale Order'}`
      : `New ${inquirySourceLabel(inquiry.source).toLowerCase()} message`
    const body = isOrder
      ? `${inquiry.name}${inquiry.company ? ` (${inquiry.company})` : ''} · ${inquiry.quantity || 'Qty pending'} — ${inquiry.message.slice(0, 90)}`
      : `${inquiry.name} — ${inquiry.message.slice(0, 120)}${inquiry.message.length > 120 ? '…' : ''}`

    const notification = new Notification(title, {
      body,
      tag: inquiry.id,
      icon: '/favicon-192x192.png',
    })
    notification.onclick = () => {
      window.focus()
      activeTab.value = isOrder ? 'Orders' : 'Contacts'
      selectedInquiry.value = inquiry
      notification.close()
    }
  } catch {
    // Ignore notification failures
  }
}

function showApplicationBrowserNotification(app: ApplicationItem) {
  if (!inquiryAlertsEnabled.value || notificationPermission.value !== 'granted') return
  try {
    const role = app.vacancy?.title || 'Job Vacancy'
    const notification = new Notification(`New Application: ${role}`, {
      body: `${app.fullName} applied for ${role}${app.phoneNumber || app.phone ? ` · ${app.phoneNumber || app.phone}` : ''}`,
      tag: app.id,
      icon: '/favicon-192x192.png',
    })
    notification.onclick = () => {
      window.focus()
      activeTab.value = 'Applications'
      selectedApp.value = app
      notification.close()
    }
  } catch {
    // Ignore notification failures
  }
}

function connectInquirySocket() {
  if (typeof window === 'undefined' || !socketEnabled || inquirySocket.value) return

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const socket = new WebSocket(`${protocol}//${window.location.host}/_ws`)
  inquirySocket.value = socket
  socketStatus.value = 'connecting'

  socket.addEventListener('open', () => {
    socketStatus.value = 'connected'
  })

  socket.addEventListener('message', (event) => {
    try {
      const message = JSON.parse(event.data)

      if (message?.type === 'inquiry:new' && message.data) {
        const inquiry = message.data as InquiryItem
        if (!inquiries.value.some((item) => item.id === inquiry.id)) {
          inquiries.value = [inquiry, ...inquiries.value]
        }

        if (inquiry.source === 'ORDER') {
          latestOrderAlert.value = inquiry
          if (activeTab.value !== 'Orders') unreadOrdersCount.value += 1
          notify(`New order from ${inquiry.name} (${inquiry.product || 'Order'})`)
          playAlertTone('order')
        } else {
          if (activeTab.value !== 'Contacts') unreadContactsCount.value += 1
          notify(`New ${inquirySourceLabel(inquiry.source).toLowerCase()} message from ${inquiry.name}`)
          playAlertTone('contact')
        }
        showInquiryBrowserNotification(inquiry)
        return
      }

      if (message?.type === 'application:new' && message.data) {
        const app = message.data as ApplicationItem
        if (!applications.value.some((item) => item.id === app.id)) {
          applications.value = [app, ...applications.value]
        }
        latestApplicationAlert.value = app
        if (activeTab.value !== 'Applications') unreadApplicationsCount.value += 1
        notify(`New application from ${app.fullName} for ${app.vacancy?.title || 'vacancy'}`)
        playAlertTone('application')
        showApplicationBrowserNotification(app)
      }
    } catch (error) {
      console.warn('Could not read real-time notification:', error)
    }
  })

  socket.addEventListener('close', () => {
    inquirySocket.value = null
    socketStatus.value = 'disconnected'
    if (socketEnabled) {
      socketReconnectTimer = setTimeout(connectInquirySocket, 4000)
    }
  })

  socket.addEventListener('error', () => {
    socket.close()
  })
}

function startInquirySocket() {
  socketEnabled = true
  connectInquirySocket()
}

function stopInquirySocket() {
  socketEnabled = false
  if (socketReconnectTimer) {
    clearTimeout(socketReconnectTimer)
    socketReconnectTimer = null
  }
  inquirySocket.value?.close()
  inquirySocket.value = null
  socketStatus.value = 'disconnected'
}

// Orders (source === 'ORDER')
const orders = computed(() => inquiries.value.filter((i) => i.source === 'ORDER'))

const filteredOrders = computed(() => {
  const q = orderSearch.value.trim().toLowerCase()
  return orders.value.filter((order) => {
    const matchesStatus = orderFilterStatus.value === 'ALL' || order.status === orderFilterStatus.value
    if (!matchesStatus) return false
    if (!q) return true
    return (
      order.name.toLowerCase().includes(q) ||
      (order.company && order.company.toLowerCase().includes(q)) ||
      (order.product && order.product.toLowerCase().includes(q)) ||
      (order.orderArea && order.orderArea.toLowerCase().includes(q)) ||
      order.email.toLowerCase().includes(q)
    )
  })
})

const newOrderCount = computed(() => orders.value.filter((o) => o.status === 'NEW').length)

// Contacts (source === 'HOME' | 'CONTACT')
const contactMessages = computed(() => inquiries.value.filter((i) => i.source !== 'ORDER'))

const filteredContacts = computed(() => {
  return contactMessages.value.filter((item) => {
    const matchesStatus =
      contactFilterStatus.value === 'ALL' || item.status === contactFilterStatus.value
    const matchesSource =
      contactFilterSource.value === 'ALL' || item.source === contactFilterSource.value
    return matchesStatus && matchesSource
  })
})

const openContactCount = computed(() =>
  contactMessages.value.filter((i) => i.status === 'NEW').length
)

const unassignedContactCount = computed(() =>
  contactMessages.value.filter((i) => i.status !== 'CLOSED' && !i.assignedTo).length
)

const pendingApplicationCount = computed(() =>
  applications.value.filter((a) => a.status === 'PENDING').length
)

function inquirySourceLabel(source: string): string {
  switch (source) {
    case 'HOME':
      return 'Home page'
    case 'ORDER':
      return 'Order form'
    default:
      return 'Contact page'
  }
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function saveInquiry(
  id: string,
  payload: {
    status?: string
    assignedTo?: string | null
    notes?: string | null
    repliedAt?: string | null
  },
  message?: string
): Promise<boolean> {
  try {
    const res: any = await $fetch(`/api/inquiries/${id}`, {
      method: 'PUT',
      body: payload,
    })

    if (res?.success && res.data) {
      const index = inquiries.value.findIndex((item) => item.id === id)
      if (index !== -1) {
        inquiries.value[index] = { ...inquiries.value[index], ...res.data }
      }
      if (selectedInquiry.value?.id === id) {
        selectedInquiry.value = { ...selectedInquiry.value, ...res.data }
      }
      if (message) notify(message)
      return true
    }
    return false
  } catch (err: any) {
    alert(err?.data?.statusMessage || 'Failed to update record.')
    return false
  }
}

function updateInquiryStatus(id: string, newStatus: string) {
  return saveInquiry(id, { status: newStatus }, `Marked ${newStatus.replace('_', ' ').toLowerCase()}.`)
}

async function saveInquiryWorkflow(inquiry: InquiryItem) {
  const saved = await saveInquiry(
    inquiry.id,
    {
      assignedTo: inquiry.assignedTo || null,
      notes: inquiry.notes || null,
    },
    'Workflow saved.'
  )
  if (saved) await fetchInquiries()
}

function markInquiryReplied(inquiry: InquiryItem) {
  return saveInquiry(
    inquiry.id,
    { status: 'RESPONDED', repliedAt: inquiry.repliedAt || new Date().toISOString() },
    'Marked as responded.'
  )
}

async function removeInquiry(id: string, name: string) {
  if (confirm(`Delete the record from "${name}"?`)) {
    try {
      await $fetch(`/api/inquiries/${id}`, { method: 'DELETE' })
      inquiries.value = inquiries.value.filter((i) => i.id !== id)
      if (selectedInquiry.value?.id === id) selectedInquiry.value = null
      notify(`Deleted record from ${name}.`)
    } catch (err: any) {
      alert(err?.data?.statusMessage || 'Failed to delete record.')
    }
  }
}

function updateSelectedInquiryStatus(newStatus: string) {
  if (!selectedInquiry.value) return
  return updateInquiryStatus(selectedInquiry.value.id, newStatus)
}

function deleteSelectedInquiry() {
  if (!selectedInquiry.value) return
  return removeInquiry(selectedInquiry.value.id, selectedInquiry.value.name)
}

function csvCell(value: unknown): string {
  const raw = value === undefined || value === null ? '' : String(value)
  return `"${raw.replace(/"/g, '""')}"`
}

function downloadCsv(rows: string[][], filename: string, notifyLabel: string) {
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  notify(notifyLabel)
}

function exportContactsCsv() {
  const rows = [
    ['Received', 'Name', 'Email', 'Phone', 'Company', 'Source', 'Status', 'Assigned to', 'Replied at', 'Message', 'Notes'],
    ...filteredContacts.value.map((item) => [
      formatDateTime(item.createdAt),
      item.name,
      item.email,
      item.phone || '',
      item.company || '',
      inquirySourceLabel(item.source),
      item.status,
      item.assignedTo || '',
      item.repliedAt ? formatDateTime(item.repliedAt) : '',
      item.message,
      item.notes || '',
    ]),
  ]
  downloadCsv(
    rows,
    `balezaf-contacts-${new Date().toISOString().slice(0, 10)}.csv`,
    `Exported ${filteredContacts.value.length} contacts to CSV.`
  )
}

function exportOrdersCsv() {
  const rows = [
    ['Received', 'Customer', 'Email', 'Phone', 'Company', 'Order area', 'Product', 'Quantity', 'Status', 'Assigned to', 'Replied at', 'Order details', 'Notes'],
    ...filteredOrders.value.map((order) => [
      formatDateTime(order.createdAt),
      order.name,
      order.email,
      order.phone || '',
      order.company || '',
      order.orderArea || '',
      order.product || '',
      order.quantity || '',
      order.status,
      order.assignedTo || '',
      order.repliedAt ? formatDateTime(order.repliedAt) : '',
      order.message,
      order.notes || '',
    ]),
  ]
  downloadCsv(
    rows,
    `balezaf-orders-${new Date().toISOString().slice(0, 10)}.csv`,
    `Exported ${filteredOrders.value.length} orders to CSV.`
  )
}

async function fetchInquiries() {
  try {
    const inquiryRes: any = await $fetch('/api/inquiries')
    if (inquiryRes?.success && Array.isArray(inquiryRes.data)) {
      inquiries.value = inquiryRes.data
      if (selectedInquiry.value) {
        selectedInquiry.value =
          inquiries.value.find((item) => item.id === selectedInquiry.value?.id) || null
      }
    }
  } catch (err) {
    console.warn('Could not refresh contacts & orders:', err)
  }
}

// ----------------------------------------------------
// 6. BACKEND DATA SYNC
// ----------------------------------------------------
async function refreshCommunityStoryCount() {
  try {
    const res: any = await $fetch('/api/community?all=true')
    if (res?.success && Array.isArray(res.data)) {
      communityStoryCount.value = res.data.length
    }
  } catch (err) {
    console.warn('Could not load community story count:', err)
  }
}

async function fetchBackendData() {
  try {
    // 1. Fetch live Blog posts
    const blogRes: any = await $fetch('/api/blogs?all=true')
    if (blogRes && blogRes.success && Array.isArray(blogRes.data)) {
      blogPosts.value = blogRes.data.map((b: any) => ({
        id: b.id,
        title: b.title,
        titleAm: b.titleAm || '',
        category: b.category,
        categoryAm: b.categoryAm || '',
        date: new Date(b.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
        author: b.author?.fullName || 'Distillery Team',
        image: b.imageUrl || '',
        text: b.content || b.excerpt || '',
        textAm: b.contentAm || b.excerptAm || '',
        status: b.isPublished ? 'Published' : 'Draft',
      }))
    }

    // 2. Fetch live Vacancies
    const vacRes: any = await $fetch('/api/vacancies?all=true')
    if (vacRes && vacRes.success && Array.isArray(vacRes.data)) {
      jobVacancies.value = vacRes.data.map((v: any) => ({
        id: v.id,
        title: v.title,
        company: v.company || 'BALEZAF ALCOHOL & LIQUORS FACTORY PLC',
        locations: Array.isArray(v.locations) ? v.locations.join(', ') : (v.locations || 'Addis Ababa'),
        deadline: v.deadline ? new Date(v.deadline).toISOString().split('T')[0] : '',
        salary: v.salary || 'based in the company scale',
        team: v.team || 'Operations · Addis Ababa',
        type: v.type || 'Full-time',
        description: v.description,
        requirements: v.requirements || '',
        status: v.status === 'OPEN' ? 'Open' : 'Closed',
      }))
    }

    // 3. Fetch live Applications
    const appRes: any = await $fetch('/api/applications')
    if (appRes && appRes.success && Array.isArray(appRes.data)) {
      applications.value = appRes.data
    }

    // 4. Fetch contacts and orders
    await fetchInquiries()

    // 5. Fetch testimonials, events, and site settings
    await fetchServerTestimonials()
    await refreshEvents()
    await refreshSiteSettings()
    syncSiteSettingsForm()

    // 6. Community story count for the sidebar badge
    await refreshCommunityStoryCount()
  } catch (err) {
    console.warn('Could not sync with backend API, using cached:', err)
  }
}

// ----------------------------------------------------
// 5. JSON IMPORT / EXPORT MODAL
// ----------------------------------------------------
const showImportModal = ref(false)
const importJsonText = ref('')

async function handleImport() {
  if (!importJsonText.value.trim()) return
  const success = await importJsonString(importJsonText.value.trim())
  if (success) {
    notify('Imported product catalogue from JSON!')
    showImportModal.value = false
    importJsonText.value = ''
  } else {
    alert('Invalid JSON format. Please ensure it is a valid array of products.')
  }
}

function handleFileUpload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = async (e) => {
    const content = e.target?.result as string
    if (content) {
      const success = await importJsonString(content)
      if (success) {
        notify('Successfully imported JSON file!')
        showImportModal.value = false
      } else {
        alert('Invalid JSON file format.')
      }
    }
  }
  reader.readAsText(file)
}

async function handleResetDefaults() {
  if (confirm('Reset catalogue back to factory defaults from products.json? Any custom edits will be reverted.')) {
    try {
      await resetToDefaults()
      notify('Reset to default products catalogue.')
    } catch (error) {
      frontEndErrorFeedback().err(error)
    }
  }
}

// Hydrate and authenticate on mounted
onMounted(async () => {
  loadAlertPreferences()
  await fetchUser()
  if (user.value) {
    await fetchBackendData()
    startInquirySocket()
  }
})

onBeforeUnmount(() => {
  stopInquirySocket()
})

usePageSeo({
  title: 'Admin Workspace | Balezaf Biherawi',
  description: 'Manage products catalogue, tasting profiles, events, journal stories, and job vacancies.',
  path: '/admin',
  noIndex: true,
})
</script>

<template>
  <div class="min-h-screen bg-[#f4f7f2] text-[#173b2b] text-[13px] antialiased">
    <!-- Toast notification -->
    <div
      v-if="showToast"
      class="fixed bottom-5 right-5 z-[200] flex items-center gap-2 rounded-lg border border-[#3e744a] bg-[#173b2b] px-4 py-2.5 text-xs font-medium text-white shadow-lg transition-all"
    >
      <span class="text-[#a4d49a]">✓</span>
      <span>{{ toastMessage }}</span>
    </div>

    <!-- 1. Loading state -->
    <div v-if="!authInitialized" class="flex min-h-screen items-center justify-center">
      <div class="flex items-center gap-2 text-sm font-semibold text-[#173b2b]">
        <div class="h-4 w-4 animate-spin rounded-full border-2 border-[#35653c] border-t-transparent"></div>
        <span>Connecting to Balezaf Workspace...</span>
      </div>
    </div>

    <!-- 2. Authentication Login Screen -->
    <div v-else-if="!user" class="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#173b2b] p-4">
      <AmbientPattern />
      <div class="relative z-10 w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div class="text-center">
          <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#c6dfbc] font-serif text-xl font-bold text-[#173b2b]">
            B
          </div>
          <h1 class="mt-4 font-serif text-2xl font-bold text-[#173b2b]">Balezaf Portal</h1>
          <p class="mt-1 text-xs text-[#6e8a72]">Sign in with your administrative credentials</p>
        </div>

        <div v-if="loginError" class="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">
          {{ loginError }}
        </div>

        <div class="mt-6">
          <ClientOnly>
            <Vueform :endpoint="handleAdminLoginVueform">
              <TextElement
                name="email"
                input-type="email"
                label="Email Address"
                placeholder="admin@balezaf.et"
                :rules="['required', 'email']"
              />
              <TextElement
                name="password"
                input-type="password"
                label="Password"
                placeholder="••••••••"
                :rules="['required']"
              />
              <ButtonElement
                name="submit"
                button-label="Sign In to Workspace"
                :submits="true"
                :full="true"
              />
            </Vueform>
          </ClientOnly>

          <p class="mt-4 text-center text-[11px] text-gray-400">
            Contact the site administrator if you need access.
          </p>
        </div>
      </div>
    </div>

    <!-- 3. Authenticated Admin Workspace -->
    <div v-else class="flex min-h-screen">
      <!-- Admin Compact Sidebar -->
      <aside class="fixed inset-y-0 left-0 z-40 hidden w-56 shrink-0 flex-col justify-between overflow-y-auto overscroll-contain border-r border-[#1e4835] bg-[#173b2b] p-4 text-white md:flex">
        <AmbientPattern />
        <div class="relative">
          <!-- Brand Logo -->
          <NuxtLink to="/" class="flex items-center gap-2.5 px-2 py-1.5">
            <div class="flex h-7 w-7 items-center justify-center rounded-md bg-[#c6dfbc] font-serif font-bold text-xs text-[#173b2b]">
              B
            </div>
            <div>
              <span class="block text-xs font-bold tracking-wider uppercase">BALEZAF</span>
              <span class="block text-[10px] text-[#8ebb84]">Admin Workspace</span>
            </div>
          </NuxtLink>

          <!-- Nav Items -->
          <nav class="mt-6 space-y-1">
            <button
              v-for="tab in tabs"
              :key="tab"
              type="button"
              class="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs font-medium transition"
              :class="activeTab === tab ? 'bg-[#2b593a] text-white shadow-xs font-semibold' : 'text-[#bcd5b9] hover:bg-white/10 hover:text-white'"
              @click="activeTab = tab"
            >
              <span>{{ tab }}</span>
              <span
                v-if="tab === 'Products'"
                class="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold"
              >
                {{ products.length }}
              </span>
              <span
                v-else-if="tab === 'Events'"
                class="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold"
              >
                {{ events.length }}
              </span>
              <span
                v-else-if="tab === 'Blog posts'"
                class="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold"
              >
                {{ blogPosts.length }}
              </span>
              <span
                v-else-if="tab === 'Job vacancies'"
                class="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold"
              >
                {{ jobVacancies.length }}
              </span>
              <span
                v-else-if="tab === 'Applications'"
                class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold"
                :class="unreadApplicationsCount > 0 ? 'bg-amber-400 text-[#173b2b]' : 'bg-white/20'"
              >
                <span v-if="unreadApplicationsCount > 0" class="h-1.5 w-1.5 rounded-full bg-[#173b2b] animate-ping"></span>
                {{ unreadApplicationsCount > 0 ? `${unreadApplicationsCount} new` : applications.length }}
              </span>
              <span
                v-else-if="tab === 'Orders'"
                class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold"
                :class="unreadOrdersCount > 0 || newOrderCount > 0 ? 'bg-emerald-300 text-[#173b2b]' : 'bg-white/20'"
              >
                <span v-if="unreadOrdersCount > 0" class="h-1.5 w-1.5 rounded-full bg-[#173b2b] animate-ping"></span>
                {{ unreadOrdersCount > 0 ? `${unreadOrdersCount} new` : newOrderCount }}
              </span>
              <span
                v-else-if="tab === 'Contacts'"
                class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold"
                :class="unreadContactsCount > 0 ? 'bg-amber-400 text-[#173b2b]' : 'bg-white/20'"
              >
                {{ unreadContactsCount > 0 ? `${unreadContactsCount} new` : openContactCount }}
              </span>
              <span
                v-else-if="tab === 'Community'"
                class="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold"
              >
                {{ communityStoryCount }}
              </span>
            </button>
          </nav>
        </div>

        <div class="relative border-t border-white/10 pt-3">
          <NuxtLink
            to="/"
            class="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-[#9fc495] transition hover:bg-white/10 hover:text-white"
          >
            <span>← Back to Website</span>
          </NuxtLink>
        </div>
      </aside>

      <!-- Main Workspace -->
      <main class="flex min-w-0 flex-1 flex-col md:ml-56">
        <!-- Compact Top App Bar -->
        <header class="flex h-14 items-center justify-between border-b border-[#dce8d7] bg-white px-5 sm:px-6">
          <div class="flex items-center gap-3">
            <select
              v-model="activeTab"
              class="md:hidden rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-medium text-[#173b2b]"
            >
              <option v-for="t in tabs" :key="t" :value="t">{{ t }}</option>
            </select>

            <div class="hidden sm:block">
              <h1 class="text-sm font-bold text-[#173b2b] tracking-tight">{{ activeTab }} Management</h1>
              <p class="text-[11px] text-[#6b856f]">Balezaf Biherawi Content &amp; Catalogue Studio</p>
            </div>
          </div>

          <div class="flex items-center gap-2.5">
            <NuxtLink
              to="/"
              class="inline-flex items-center gap-1 rounded-md border border-[#cddfc9] bg-white px-3 py-1 text-xs font-medium text-[#173b2b] transition hover:bg-[#edf5e9]"
            >
              <span>Live Site</span>
              <span class="text-[10px] text-gray-500">↗</span>
            </NuxtLink>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="flex items-center gap-2 rounded-md border border-[#cddfc9] bg-white py-0.5 pl-0.5 pr-2.5 text-[11px] font-semibold text-[#173b2b] transition hover:bg-[#edf5e9]"
                title="Edit profile picture"
                @click="openProfileModal"
              >
                <img
                  v-if="user?.avatar"
                  :src="user.avatar"
                  alt="Profile picture"
                  class="h-6 w-6 rounded-full border border-[#cddfc9] object-cover"
                />
                <span
                  v-else
                  class="flex h-6 w-6 items-center justify-center rounded-full bg-[#dcebd8] text-[10px] font-bold text-[#173b2b]"
                >
                  {{ (user?.fullName || 'A').charAt(0).toUpperCase() }}
                </span>
                <span class="hidden max-w-[130px] truncate sm:inline">{{ user?.fullName || 'Admin' }}</span>
              </button>
              <button
                type="button"
                class="rounded-md border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 transition"
                @click="handleAdminLogout"
              >
                Sign Out
              </button>
            </div>
          </div>
        </header>

        <!-- Tab Content Body (Standard Padding & Scale) -->
        <div class="flex-1 p-4 sm:p-5 lg:p-6 max-w-7xl w-full mx-auto">
          <!-- Urgent Live Alert Banners (Orders & Applications) -->
          <div
            v-if="latestOrderAlert"
            class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-950 shadow-xs"
          >
            <div class="flex items-center gap-2.5">
              <span class="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white font-bold">!</span>
              <div>
                <p class="font-bold">New Order Received: {{ latestOrderAlert.product || 'Wholesale Order' }}</p>
                <p class="text-[11px] text-emerald-800">
                  From {{ latestOrderAlert.name }}<span v-if="latestOrderAlert.company"> ({{ latestOrderAlert.company }})</span>
                  <span v-if="latestOrderAlert.quantity"> · {{ latestOrderAlert.quantity }}</span>
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="rounded-md bg-[#173b2b] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#2b593a]"
                @click="activeTab = 'Orders'; selectedInquiry = latestOrderAlert; latestOrderAlert = null"
              >
                View Order →
              </button>
              <button
                type="button"
                class="rounded-md px-2 py-1 text-emerald-700 hover:bg-emerald-100"
                @click="latestOrderAlert = null"
              >
                Dismiss
              </button>
            </div>
          </div>

          <div
            v-if="latestApplicationAlert"
            class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 shadow-xs"
          >
            <div class="flex items-center gap-2.5">
              <span class="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-white font-bold">!</span>
              <div>
                <p class="font-bold">New Job Application: {{ latestApplicationAlert.fullName }}</p>
                <p class="text-[11px] text-amber-800">
                  Applied for {{ latestApplicationAlert.vacancy?.title || 'Open Vacancy' }}
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="rounded-md bg-[#173b2b] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#2b593a]"
                @click="activeTab = 'Applications'; selectedApp = latestApplicationAlert; latestApplicationAlert = null"
              >
                Review Application →
              </button>
              <button
                type="button"
                class="rounded-md px-2 py-1 text-amber-800 hover:bg-amber-100"
                @click="latestApplicationAlert = null"
              >
                Dismiss
              </button>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- 1. PRODUCTS TAB (Standard Table / Dense Grid)  -->
          <!-- ============================================== -->
          <div v-if="activeTab === 'Products'" class="space-y-3.5">
            <!-- Toolbar -->
            <div class="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
              <div class="flex items-center gap-3 flex-1 min-w-[200px]">
                <div class="relative w-full max-w-xs">
                  <input
                    v-model="searchQuery"
                    type="text"
                    placeholder="Search spirit name, category..."
                    class="admin-input !py-1 text-xs pl-8"
                  />
                  <svg class="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <span class="text-xs text-[#6e8a72] whitespace-nowrap">
                  {{ filteredProducts.length }} spirits
                </span>
              </div>

              <!-- Action Controls -->
              <div class="flex flex-wrap items-center gap-2">
                <div class="flex items-center rounded-md border border-[#cddfc9] bg-[#f8faf6] p-0.5">
                  <button
                    type="button"
                    class="rounded px-2.5 py-1 text-xs font-medium transition"
                    :class="viewMode === 'table' ? 'bg-white text-[#173b2b] shadow-2xs font-semibold' : 'text-[#6e8a72] hover:text-[#173b2b]'"
                    @click="viewMode = 'table'"
                    title="Compact Table View"
                  >
                    Table
                  </button>
                  <button
                    type="button"
                    class="rounded px-2.5 py-1 text-xs font-medium transition"
                    :class="viewMode === 'grid' ? 'bg-white text-[#173b2b] shadow-2xs font-semibold' : 'text-[#6e8a72] hover:text-[#173b2b]'"
                    @click="viewMode = 'grid'"
                    title="Grid View"
                  >
                    Grid
                  </button>
                </div>

                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-medium text-[#173b2b] transition hover:bg-[#edf5e9]"
                  title="Export products.json file"
                  @click="downloadJsonFile"
                >
                  <svg class="h-3.5 w-3.5 text-[#35653c]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Export JSON</span>
                </button>

                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-medium text-[#173b2b] transition hover:bg-[#edf5e9]"
                  title="Import JSON into catalogue"
                  @click="showImportModal = true"
                >
                  <svg class="h-3.5 w-3.5 text-[#35653c]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  <span>Import JSON</span>
                </button>

                <button
                  type="button"
                  class="rounded-md border border-gray-200 px-2 py-1 text-[11px] text-gray-500 hover:bg-gray-100"
                  title="Reset to default factory catalogue"
                  @click="handleResetDefaults"
                >
                  Reset Factory
                </button>

                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-md bg-[#173b2b] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2b593a]"
                  @click="openProductAddModal"
                >
                  <span>+ Create Product</span>
                </button>
              </div>
            </div>

            <!-- Standard Compact Table View -->
            <div v-if="viewMode === 'table'" class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
              <div class="overflow-x-auto">
                <table class="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr class="border-b border-[#e5efe2] bg-[#f8faf6] text-[11px] font-semibold uppercase tracking-wider text-[#547959]">
                      <th class="py-2.5 pl-4 pr-2 w-12 text-center">Bottle</th>
                      <th class="py-2.5 px-3">Product Name</th>
                      <th class="py-2.5 px-3">Category</th>
                      <th class="py-2.5 px-3">ABV / Vol</th>
                      <th class="py-2.5 px-3">Home Top 3</th>
                      <th class="py-2.5 px-3 pr-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#edf3eb]">
                    <tr
                      v-for="prod in filteredProducts"
                      :key="prod.id"
                      class="hover:bg-[#fbfdfa] transition-colors"
                    >
                      <td class="py-1.5 pl-4 pr-2 text-center">
                        <div class="mx-auto flex h-10 w-9 items-center justify-center rounded bg-[#f5f8f3] p-1">
                          <img
                            :src="prod.image"
                            :alt="prod.name"
                            class="max-h-8 w-auto object-contain"
                          />
                        </div>
                      </td>

                      <td class="py-2 px-3">
                        <div class="font-semibold text-[#173b2b]">{{ prod.name }}</div>
                        <div class="text-[11px] text-[#69846d] line-clamp-1 max-w-sm">
                          {{ prod.note || prod.tagline }}
                        </div>
                      </td>

                      <td class="py-2 px-3">
                        <span class="inline-block rounded px-2 py-0.5 text-[11px] font-medium" :class="prod.badge || 'bg-gray-100 text-gray-700'">
                          {{ prod.category }}
                        </span>
                      </td>

                      <td class="py-2 px-3 text-[#526f57] whitespace-nowrap">
                        {{ prod.abv }} · {{ prod.volume }}
                      </td>

                      <td class="py-2 px-3">
                        <button
                          type="button"
                          class="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition"
                          :class="prod.isTopFlagship ? 'bg-[#faeedd] text-[#844d11] font-semibold border border-[#e6c79a]' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'"
                          :title="prod.isTopFlagship ? 'Featured in Home Page top 3' : 'Click to toggle Home Page feature'"
                          @click="toggleFlagship(prod)"
                        >
                          <span>{{ prod.isTopFlagship ? '★ Featured' : '☆ Standard' }}</span>
                        </button>
                      </td>

                      <td class="py-2 px-3 pr-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#173b2b] transition hover:bg-[#edf5e9]"
                          @click="openProductEditModal(prod)"
                        >
                          Edit ✎
                        </button>
                        <button
                          type="button"
                          class="rounded-md px-2 py-1 text-[11px] text-red-600 transition hover:bg-red-50 hover:text-red-800"
                          title="Delete product"
                          @click="removeProduct(prod.id, prod.name)"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Compact Grid View -->
            <div v-else class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <div
                v-for="prod in filteredProducts"
                :key="prod.id"
                class="flex flex-col justify-between rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs hover:border-[#8ebb84] transition"
              >
                <div>
                  <div class="flex items-center justify-between">
                    <span class="rounded px-2 py-0.5 text-[10px] font-semibold" :class="prod.badge || 'bg-gray-100 text-gray-700'">
                      {{ prod.category }}
                    </span>
                    <button
                      type="button"
                      class="text-[10px] font-medium px-1.5 py-0.5 rounded transition"
                      :class="prod.isTopFlagship ? 'bg-[#faeedd] text-[#844d11] font-semibold' : 'text-gray-400 hover:text-gray-700'"
                      @click="toggleFlagship(prod)"
                    >
                      {{ prod.isTopFlagship ? '★ Top 3' : '☆ Standard' }}
                    </button>
                  </div>

                  <div class="my-2 flex h-24 items-center justify-center rounded-lg bg-[#f8faf6] p-2">
                    <img
                      :src="prod.image"
                      :alt="prod.name"
                      class="h-20 w-auto object-contain drop-shadow-sm"
                    />
                  </div>

                  <h3 class="font-semibold text-xs text-[#173b2b]">{{ prod.name }}</h3>
                  <p class="text-[11px] text-[#6b856f]">{{ prod.abv }} · {{ prod.volume }}</p>
                  <p class="mt-1 line-clamp-2 text-[11px] text-[#55715a] leading-tight">
                    {{ prod.note }}
                  </p>
                </div>

                <div class="mt-3 flex items-center justify-between border-t border-[#edf2ea] pt-2 text-[11px]">
                  <button
                    type="button"
                    class="font-semibold text-[#173b2b] hover:text-[#35653c]"
                    @click="openProductEditModal(prod)"
                  >
                    Edit ✎
                  </button>
                  <button
                    type="button"
                    class="text-red-600 hover:text-red-800"
                    @click="removeProduct(prod.id, prod.name)"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- TESTIMONIALS TAB (Customer & Employee Voices)  -->
          <!-- ============================================== -->
          <div v-else-if="activeTab === 'Testimonials'" class="space-y-3.5">
            <!-- Toolbar & Actions -->
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
              <div>
                <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Testimonials &amp; Staff Voices</h2>
                <p class="text-[11px] text-[#6e8a72]">Manage customer partner testimonials on Home and employee testimonies on About Us.</p>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#55715a] hover:bg-[#edf5e9] transition"
                  title="Download all testimonials as a JSON backup file"
                  @click="downloadTestimonialsJson"
                >
                  📥 Export JSON
                </button>
                <button
                  type="button"
                  class="rounded-md border border-[#cddfc9] bg-white px-3 py-1.5 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9] transition"
                  @click="openTestimonialCreateModal('customer')"
                >
                  + Add Customer Review
                </button>
                <button
                  type="button"
                  class="rounded-md bg-[#173b2b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2b593a] transition shadow-xs"
                  @click="openTestimonialCreateModal('employee')"
                >
                  + Add Staff Testimony
                </button>
              </div>
            </div>

            <!-- Filter Tabs & Search -->
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce8d7] bg-white p-3 shadow-2xs">
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  :class="[
                    'rounded-lg px-3 py-1 text-xs font-semibold transition',
                    testimonialFilter === 'all'
                      ? 'bg-[#173b2b] text-white'
                      : 'text-[#55715a] hover:bg-[#edf4eb]'
                  ]"
                  @click="testimonialFilter = 'all'"
                >
                  All ({{ allTestimonials.length }})
                </button>
                <button
                  type="button"
                  :class="[
                    'rounded-lg px-3 py-1 text-xs font-semibold transition',
                    testimonialFilter === 'customer'
                      ? 'bg-[#173b2b] text-white'
                      : 'text-[#55715a] hover:bg-[#edf4eb]'
                  ]"
                  @click="testimonialFilter = 'customer'"
                >
                  Customer Reviews ({{ customerTestimonials.length }})
                </button>
                <button
                  type="button"
                  :class="[
                    'rounded-lg px-3 py-1 text-xs font-semibold transition',
                    testimonialFilter === 'employee'
                      ? 'bg-[#173b2b] text-white'
                      : 'text-[#55715a] hover:bg-[#edf4eb]'
                  ]"
                  @click="testimonialFilter = 'employee'"
                >
                  Employee Testimonies ({{ employeeTestimonials.length }})
                </button>
              </div>

              <div class="w-full sm:w-64">
                <input
                  v-model="testimonialSearch"
                  type="text"
                  placeholder="Search by name, role, venue..."
                  class="w-full rounded-lg border border-[#cddfc9] bg-[#fbfdfa] px-3 py-1 text-xs text-[#173b2b] focus:border-[#35653c] focus:outline-hidden"
                />
              </div>
            </div>

            <!-- Testimonial Items List -->
            <div class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
              <div v-if="filteredTestimonialsList.length === 0" class="p-8 text-center text-xs text-[#6e8a72]">
                No testimonials match your filter. Click "+ Add Customer Review" or "+ Add Staff Testimony" above.
              </div>
              <div v-else class="divide-y divide-[#edf3eb]">
                <div
                  v-for="item in filteredTestimonialsList"
                  :key="item.id"
                  class="flex flex-col sm:flex-row sm:items-start justify-between p-4 hover:bg-[#fbfdfa] transition gap-4"
                >
                  <div class="flex items-start gap-3.5 min-w-0 flex-1">
                    <!-- Photo / Avatar Thumbnail -->
                    <div class="h-14 w-14 shrink-0 rounded-xl overflow-hidden border border-[#dce8d7] bg-[#173b2b]/5 flex items-center justify-center">
                      <img
                        v-if="item.type === 'customer' ? item.avatar : item.image"
                        :src="item.type === 'customer' ? item.avatar : item.image"
                        :alt="item.type === 'customer' ? item.author : item.name"
                        class="h-full w-full object-cover"
                      />
                      <div v-else-if="item.type === 'customer'" class="flex h-full w-full items-center justify-center bg-[#173b2b] text-xs font-bold text-[#c6dfbc]">
                        {{ item.initials || 'CP' }}
                      </div>
                      <div v-else class="text-xl">
                        👤
                      </div>
                    </div>

                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-center gap-2">
                        <!-- Type Badge -->
                        <span
                          :class="[
                            'rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider',
                            item.type === 'customer'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          ]"
                        >
                          {{ item.type === 'customer' ? 'Customer Review' : 'Employee Testimony' }}
                        </span>

                        <!-- Badge / Category -->
                        <span v-if="item.type === 'customer'" class="rounded bg-[#edf4eb] px-2 py-0.5 text-[10px] font-semibold text-[#285736]">
                          {{ item.badge }}
                        </span>
                        <span v-else class="rounded bg-[#edf4eb] px-2 py-0.5 text-[10px] font-semibold text-[#285736]">
                          {{ item.tenure }}
                        </span>

                        <!-- Rating Stars for Customers -->
                        <span v-if="item.type === 'customer'" class="text-amber-500 text-xs">
                          {{ '★'.repeat(item.rating || 5) }}
                        </span>
                      </div>

                      <h3 class="mt-1.5 font-bold text-sm text-[#173b2b]">
                        {{ item.type === 'customer' ? item.author : item.name }}
                      </h3>
                      <p class="text-xs text-[#527359]">
                        {{ item.type === 'customer' ? item.title : item.role }}
                        <span class="text-[#718e75]">· {{ item.type === 'customer' ? item.establishment : item.specialty }}</span>
                      </p>

                      <!-- Quote preview -->
                      <blockquote class="mt-2 text-xs italic text-[#355944] border-l-2 border-[#b8d7af] pl-2.5 line-clamp-2">
                        “{{ item.quote }}”
                      </blockquote>

                      <div v-if="item.type === 'employee' && item.highlights && item.highlights.length" class="mt-2 flex flex-wrap gap-1.5">
                        <span
                          v-for="h in item.highlights.slice(0, 3)"
                          :key="h"
                          class="rounded-md bg-[#f4f7f2] px-2 py-0.5 text-[10px] text-[#4a6b51]"
                        >
                          ✓ {{ h }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- Actions -->
                  <div class="flex items-center gap-2 shrink-0 sm:self-center">
                    <button
                      type="button"
                      class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9] transition"
                      @click="openTestimonialEditModal(item)"
                    >
                      Edit ✎
                    </button>
                    <button
                      type="button"
                      class="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50 transition"
                      @click="removeTestimonial(item.id, item.type === 'customer' ? item.author : item.name)"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- 2. OVERVIEW TAB (Standard Metrics Dashboard)   -->
          <!-- ============================================== -->
          <div v-else-if="activeTab === 'Overview'" class="space-y-4">
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[#6e8a72]">Spirits Catalogue</span>
                <div class="mt-1 flex items-baseline justify-between">
                  <strong class="font-serif text-2xl font-bold text-[#173b2b]">{{ products.length }}</strong>
                  <button class="text-[11px] font-semibold text-[#35653c] hover:underline" @click="activeTab = 'Products'">
                    View →
                  </button>
                </div>
              </div>

              <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[#6e8a72]">Testimonials</span>
                <div class="mt-1 flex items-baseline justify-between">
                  <strong class="font-serif text-2xl font-bold text-[#173b2b]">{{ allTestimonials.length }}</strong>
                  <button class="text-[11px] font-semibold text-[#35653c] hover:underline" @click="activeTab = 'Testimonials'">
                    View →
                  </button>
                </div>
              </div>

              <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[#6e8a72]">Published Events</span>
                <div class="mt-1 flex items-baseline justify-between">
                  <strong class="font-serif text-2xl font-bold text-[#173b2b]">{{ events.length }}</strong>
                  <button class="text-[11px] font-semibold text-[#35653c] hover:underline" @click="activeTab = 'Events'">
                    View →
                  </button>
                </div>
              </div>

              <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[#6e8a72]">Journal Stories</span>
                <div class="mt-1 flex items-baseline justify-between">
                  <strong class="font-serif text-2xl font-bold text-[#173b2b]">{{ blogPosts.length }}</strong>
                  <button class="text-[11px] font-semibold text-[#35653c] hover:underline" @click="activeTab = 'Blog posts'">
                    View →
                  </button>
                </div>
              </div>

              <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[#6e8a72]">Open Careers</span>
                <div class="mt-1 flex items-baseline justify-between">
                  <strong class="font-serif text-2xl font-bold text-[#173b2b]">{{ jobVacancies.length }}</strong>
                  <button class="text-[11px] font-semibold text-[#35653c] hover:underline" @click="activeTab = 'Job vacancies'">
                    View →
                  </button>
                </div>
              </div>

              <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[#6e8a72]">New Orders</span>
                <div class="mt-1 flex items-baseline justify-between">
                  <strong class="font-serif text-2xl font-bold text-[#173b2b]">{{ newOrderCount }}</strong>
                  <button class="text-[11px] font-semibold text-[#35653c] hover:underline" @click="activeTab = 'Orders'">
                    View →
                  </button>
                </div>
              </div>

              <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[#6e8a72]">New Contacts</span>
                <div class="mt-1 flex items-baseline justify-between">
                  <strong class="font-serif text-2xl font-bold text-[#173b2b]">{{ openContactCount }}</strong>
                  <button class="text-[11px] font-semibold text-[#35653c] hover:underline" @click="activeTab = 'Contacts'">
                    View →
                  </button>
                </div>
              </div>

              <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[#6e8a72]">Pending Applications</span>
                <div class="mt-1 flex items-baseline justify-between">
                  <strong class="font-serif text-2xl font-bold text-[#173b2b]">{{ pendingApplicationCount }}</strong>
                  <button class="text-[11px] font-semibold text-[#35653c] hover:underline" @click="activeTab = 'Applications'">
                    View →
                  </button>
                </div>
              </div>
            </div>

            <!-- Quick Creation Bar -->
            <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs">
              <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Quick Creation Modals</h2>
              <p class="mt-0.5 text-xs text-[#6e8a72]">Create items directly without leaving the dashboard:</p>

              <div class="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  class="rounded-md bg-[#173b2b] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#2b593a]"
                  @click="openProductAddModal"
                >
                  + New Product
                </button>
                <button
                  type="button"
                  class="rounded-md border border-[#cddfc9] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                  @click="openTestimonialCreateModal('customer')"
                >
                  + Customer Review
                </button>
                <button
                  type="button"
                  class="rounded-md border border-[#cddfc9] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                  @click="openTestimonialCreateModal('employee')"
                >
                  + Staff Testimony
                </button>
                <button
                  type="button"
                  class="rounded-md border border-[#cddfc9] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                  @click="openEventCreateModal"
                >
                  + New Event
                </button>
                <button
                  type="button"
                  class="rounded-md border border-[#cddfc9] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                  @click="openBlogCreateModal"
                >
                  + New Story
                </button>
                <button
                  type="button"
                  class="rounded-md border border-[#cddfc9] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                  @click="openJobCreateModal"
                >
                  + New Vacancy
                </button>
              </div>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- 3. EVENTS TAB (With Image Thumbnail & Upload)  -->
          <!-- ============================================== -->
          <div v-else-if="activeTab === 'Events'" class="space-y-3.5">
            <div class="flex items-center justify-between rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
              <div>
                <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Events &amp; Tastings</h2>
                <p class="text-[11px] text-[#6e8a72]">Manage upcoming tastings, cultural dinners, and masterclasses.</p>
              </div>
              <button
                type="button"
                class="rounded-md bg-[#173b2b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2b593a]"
                @click="openEventCreateModal"
              >
                + Create Event
              </button>
            </div>

            <div class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
              <div class="divide-y divide-[#edf3eb]">
                <div
                  v-for="evt in events"
                  :key="evt.id"
                  class="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 hover:bg-[#fbfdfa] transition gap-3"
                >
                  <div class="flex items-start gap-3 min-w-0 flex-1">
                    <!-- Thumbnail preview if image attached -->
                    <div
                      v-if="evt.image"
                      class="h-12 w-14 shrink-0 rounded-md overflow-hidden border border-[#dce8d7] bg-[#f8faf6]"
                    >
                      <img :src="evt.image" :alt="evt.title" class="h-full w-full object-cover" />
                    </div>
                    <div
                      v-else
                      class="h-12 w-14 shrink-0 rounded-md flex items-center justify-center border border-[#dce8d7] bg-[#f8faf6] text-xs text-[#6e8a72]"
                    >
                      📅
                    </div>

                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2">
                        <span class="rounded bg-[#edf4eb] px-2 py-0.5 text-[10px] font-semibold text-[#285736]">
                          {{ evt.date }}
                        </span>
                        <span class="text-[11px] text-[#6d8a71]">· {{ evt.place }}</span>
                        <span class="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                          {{ evt.status }}
                        </span>
                      </div>
                      <h3 class="mt-1 font-semibold text-xs text-[#173b2b]">{{ evt.title }}</h3>
                      <p class="mt-0.5 text-[11px] text-[#55715a] line-clamp-1">{{ evt.text }}</p>
                    </div>
                  </div>

                  <div class="flex items-center gap-2 shrink-0 sm:self-center">
                    <button
                      type="button"
                      class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                      @click="openEventEditModal(evt)"
                    >
                      Edit ✎
                    </button>
                    <button
                      type="button"
                      class="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                      @click="removeEvent(evt.id, evt.title)"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- 4. BLOG POSTS TAB (With Image Thumbnail/Upload)-->
          <!-- ============================================== -->
          <div v-else-if="activeTab === 'Blog posts'" class="space-y-3.5">
            <div class="flex items-center justify-between rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
              <div>
                <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Journal Stories</h2>
                <p class="text-[11px] text-[#6e8a72]">Distillery news, heritage stories, and serve notes.</p>
              </div>
              <button
                type="button"
                class="rounded-md bg-[#173b2b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2b593a]"
                @click="openBlogCreateModal"
              >
                + Create Story
              </button>
            </div>

            <div class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
              <div class="divide-y divide-[#edf3eb]">
                <div
                  v-for="post in blogPosts"
                  :key="post.id"
                  class="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 hover:bg-[#fbfdfa] transition gap-3"
                >
                  <div class="flex items-start gap-3 min-w-0 flex-1">
                    <!-- Thumbnail preview if image attached -->
                    <div
                      v-if="post.image"
                      class="h-12 w-14 shrink-0 rounded-md overflow-hidden border border-[#dce8d7] bg-[#f8faf6]"
                    >
                      <img :src="post.image" :alt="post.title" class="h-full w-full object-cover" />
                    </div>
                    <div
                      v-else
                      class="h-12 w-14 shrink-0 rounded-md flex items-center justify-center border border-[#dce8d7] bg-[#f8faf6] text-xs text-[#6e8a72]"
                    >
                      📰
                    </div>

                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2">
                        <span class="rounded bg-[#edf4eb] px-2 py-0.5 text-[10px] font-semibold text-[#285736]">
                          {{ post.category }}
                        </span>
                        <span class="text-[11px] text-[#6d8a71]">· {{ post.date }}</span>
                        <span class="text-[11px] text-[#6d8a71]">· {{ post.author }}</span>
                      </div>
                      <h3 class="mt-1 font-semibold text-xs text-[#173b2b]">{{ post.title }}</h3>
                      <p class="mt-0.5 text-[11px] text-[#55715a] line-clamp-1">{{ post.text }}</p>
                    </div>
                  </div>

                  <div class="flex items-center gap-2 shrink-0 sm:self-center">
                    <button
                      type="button"
                      class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                      @click="openBlogEditModal(post)"
                    >
                      Edit ✎
                    </button>
                    <button
                      type="button"
                      class="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                      @click="removeBlogPost(post.id, post.title)"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- 5. JOB VACANCIES TAB                           -->
          <!-- ============================================== -->
          <div v-else-if="activeTab === 'Job vacancies'" class="space-y-3.5">
            <div class="flex items-center justify-between rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
              <div>
                <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Careers &amp; Vacancies</h2>
                <p class="text-[11px] text-[#6e8a72]">Open positions across distillation, commercial, and administration.</p>
              </div>
              <button
                type="button"
                class="rounded-md bg-[#173b2b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2b593a]"
                @click="openJobCreateModal"
              >
                + Post Vacancy
              </button>
            </div>

            <div class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
              <div class="divide-y divide-[#edf3eb]">
                <div
                  v-for="job in jobVacancies"
                  :key="job.id"
                  class="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 hover:bg-[#fbfdfa] transition gap-2"
                >
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                      <span class="rounded bg-[#edf4eb] px-2 py-0.5 text-[10px] font-semibold text-[#285736]">
                        {{ job.type }}
                      </span>
                      <span class="text-[11px] text-[#6d8a71]">· {{ job.team }}</span>
                      <span
                        class="rounded px-1.5 py-0.5 text-[9px] font-bold"
                        :class="job.status === 'Open' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'"
                      >
                        {{ job.status }}
                      </span>
                    </div>
                    <h3 class="mt-1 font-semibold text-xs text-[#173b2b]">{{ job.title }}</h3>
                    <div class="mt-1 flex flex-wrap items-center gap-2.5 text-[10px] text-gray-500">
                      <span v-if="job.locations" class="inline-flex items-center gap-1 bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">📍 {{ job.locations }}</span>
                      <span v-if="job.deadline" class="inline-flex items-center gap-1 bg-amber-50 px-1.5 py-0.5 rounded text-amber-800">⏳ Deadline: {{ job.deadline }}</span>
                      <span v-if="job.salary" class="inline-flex items-center gap-1 bg-emerald-50 px-1.5 py-0.5 rounded text-emerald-800">💵 {{ job.salary }}</span>
                    </div>
                    <p class="mt-1.5 text-[11px] text-[#55715a] line-clamp-1">{{ job.description }}</p>
                  </div>

                  <div class="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                      @click="openJobEditModal(job)"
                    >
                      Edit ✎
                    </button>
                    <button
                      type="button"
                      class="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                      @click="removeJob(job.id, job.title)"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- 6. APPLICATIONS TAB                           -->
          <!-- ============================================== -->
          <div v-else-if="activeTab === 'Applications'" class="space-y-3.5">
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
              <div>
                <div class="flex items-center gap-2">
                  <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Candidate Applications</h2>
                  <span
                    class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                    :class="socketStatus === 'connected' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
                  >
                    <span
                      class="h-1.5 w-1.5 rounded-full"
                      :class="socketStatus === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'"
                    ></span>
                    {{ socketStatus === 'connected' ? 'Live Alerts' : socketStatus === 'connecting' ? 'Connecting' : 'Reconnecting' }}
                  </span>
                </div>
                <p class="text-[11px] text-[#6e8a72]">Review resumes and receive instant alerts when new candidates apply.</p>
              </div>

              <!-- Filter & Alert Controls -->
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-[11px] font-semibold text-[#547959]">Status:</span>
                <select v-model="appFilterStatus" class="admin-input !py-1 text-xs">
                  <option value="ALL">All Applications ({{ applications.length }})</option>
                  <option value="PENDING">Pending</option>
                  <option value="REVIEWING">Reviewing</option>
                  <option value="INTERVIEWED">Interviewed</option>
                  <option value="ACCEPTED">Accepted</option>
                  <option value="REJECTED">Rejected</option>
                </select>
                <button
                  type="button"
                  class="rounded-md border px-2.5 py-1 text-[11px] font-semibold transition"
                  :class="inquiryAlertsEnabled ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-[#cddfc9] bg-white text-[#35653c] hover:bg-[#edf5e9]'"
                  @click="enableInquiryAlerts()"
                >
                  {{ inquiryAlertsEnabled ? 'Alerts on' : 'Enable alerts' }}
                </button>
                <button
                  type="button"
                  class="rounded-md border px-2.5 py-1 text-[11px] font-semibold transition"
                  :class="inquirySoundEnabled ? 'border-[#cddfc9] bg-white text-[#35653c] hover:bg-[#edf5e9]' : 'border-gray-200 bg-gray-50 text-gray-400'"
                  @click="toggleInquirySound()"
                >
                  {{ inquirySoundEnabled ? 'Sound on' : 'Sound off' }}
                </button>
              </div>
            </div>

            <div v-if="filteredApplications.length === 0" class="rounded-xl border border-[#dce8d7] bg-white p-12 text-center text-gray-500">
              <p class="font-medium">No applications found.</p>
              <p class="mt-1 text-xs text-gray-400">Applications submitted from the Careers page will appear here.</p>
            </div>

            <div v-else class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-xs">
                  <thead class="border-b border-[#e6efe3] bg-[#f9fbf8] text-[10px] font-bold uppercase tracking-wider text-[#55775b]">
                    <tr>
                      <th class="py-3 px-4">Applicant</th>
                      <th class="py-3 px-4">Position</th>
                      <th class="py-3 px-4">Applied Date</th>
                      <th class="py-3 px-4">Stage</th>
                      <th class="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#edf3eb]">
                    <tr v-for="app in filteredApplications" :key="app.id" class="hover:bg-[#fbfcfb]">
                      <td class="py-3 px-4">
                        <div class="font-semibold text-[#173b2b]">{{ app.fullName }}</div>
                        <div class="text-[11px] text-gray-500">{{ app.email }} · {{ app.phone || 'No phone' }}</div>
                      </td>
                      <td class="py-3 px-4">
                        <span class="font-medium text-[#2d5939]">{{ app.vacancy?.title || 'General / Unknown' }}</span>
                      </td>
                      <td class="py-3 px-4 text-gray-500 text-[11px]">
                        {{ new Date(app.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) }}
                      </td>
                      <td class="py-3 px-4">
                        <select
                          :value="app.status"
                          @change="updateApplicationStatus(app.id, ($event.target as HTMLSelectElement).value)"
                          class="rounded-md border border-[#cddfc9] bg-white px-2 py-1 text-[11px] font-semibold"
                          :class="{
                            'text-amber-700 bg-amber-50': app.status === 'PENDING',
                            'text-blue-700 bg-blue-50': app.status === 'REVIEWING',
                            'text-purple-700 bg-purple-50': app.status === 'INTERVIEWED',
                            'text-emerald-700 bg-emerald-50': app.status === 'ACCEPTED',
                            'text-rose-700 bg-rose-50': app.status === 'REJECTED',
                          }"
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="REVIEWING">REVIEWING</option>
                          <option value="INTERVIEWED">INTERVIEWED</option>
                          <option value="ACCEPTED">ACCEPTED</option>
                          <option value="REJECTED">REJECTED</option>
                        </select>
                      </td>
                      <td class="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          class="rounded border border-[#cddfc9] px-2.5 py-1 text-[11px] font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                          @click="selectedApp = app"
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          class="rounded px-2 py-1 text-[11px] text-red-600 hover:bg-red-50"
                          @click="removeApplication(app.id, app.fullName)"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- 7. ORDERS TAB (Wholesale & Export Orders)      -->
          <!-- ============================================== -->
          <div v-else-if="activeTab === 'Orders'" class="space-y-3.5">
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
              <div>
                <div class="flex items-center gap-2">
                  <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Orders Management</h2>
                  <span
                    class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                    :class="socketStatus === 'connected' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
                  >
                    <span
                      class="h-1.5 w-1.5 rounded-full"
                      :class="socketStatus === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'"
                    ></span>
                    {{ socketStatus === 'connected' ? 'Live Order Alerts' : socketStatus === 'connecting' ? 'Connecting' : 'Reconnecting' }}
                  </span>
                </div>
                <p class="text-[11px] text-[#6e8a72]">Wholesale and export orders submitted from the Order page, with instant new-order alerts.</p>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <input
                  v-model="orderSearch"
                  type="text"
                  placeholder="Search customer, product, area..."
                  class="admin-input !py-1 !w-48 text-xs"
                />
                <select v-model="orderFilterStatus" class="admin-input !py-1 text-xs">
                  <option value="ALL">All Orders ({{ orders.length }})</option>
                  <option value="NEW">New ({{ newOrderCount }})</option>
                  <option value="IN_PROGRESS">In progress</option>
                  <option value="RESPONDED">Responded</option>
                  <option value="CLOSED">Closed</option>
                </select>
                <button
                  type="button"
                  class="rounded-md border px-2.5 py-1 text-[11px] font-semibold transition"
                  :class="inquiryAlertsEnabled ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-[#cddfc9] bg-white text-[#35653c] hover:bg-[#edf5e9]'"
                  @click="enableInquiryAlerts()"
                >
                  {{ inquiryAlertsEnabled ? 'Alerts on' : 'Enable alerts' }}
                </button>
                <button
                  type="button"
                  class="rounded-md border px-2.5 py-1 text-[11px] font-semibold transition"
                  :class="inquirySoundEnabled ? 'border-[#cddfc9] bg-white text-[#35653c] hover:bg-[#edf5e9]' : 'border-gray-200 bg-gray-50 text-gray-400'"
                  @click="toggleInquirySound()"
                >
                  {{ inquirySoundEnabled ? 'Sound on' : 'Sound off' }}
                </button>
                <button
                  type="button"
                  class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#173b2b] transition hover:bg-[#edf5e9]"
                  @click="exportOrdersCsv()"
                >
                  Export CSV
                </button>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-3 rounded-lg border border-[#e6efe3] bg-[#f9fbf8] px-3.5 py-2 text-[11px] text-[#55775b]">
              <span><strong class="text-[#173b2b]">{{ newOrderCount }}</strong> new orders</span>
              <span class="text-[#c8d8c3]">·</span>
              <span><strong class="text-[#173b2b]">{{ orders.length }}</strong> total orders</span>
              <span class="text-[#c8d8c3]">·</span>
              <span><strong class="text-[#173b2b]">{{ filteredOrders.length }}</strong> shown</span>
              <span class="text-[#c8d8c3]">·</span>
              <span>{{ notificationPermission === 'granted' ? 'Browser alerts ready' : 'Browser alerts need permission' }}</span>
            </div>

            <div v-if="filteredOrders.length === 0" class="rounded-xl border border-[#dce8d7] bg-white p-12 text-center text-gray-500">
              <p class="font-medium">No orders found.</p>
              <p class="mt-1 text-xs text-gray-400">New wholesale &amp; export orders placed on /order will appear here immediately.</p>
            </div>

            <div v-else class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-xs">
                  <thead class="border-b border-[#e6efe3] bg-[#f9fbf8] text-[10px] font-bold uppercase tracking-wider text-[#55775b]">
                    <tr>
                      <th class="py-3 px-4">Date</th>
                      <th class="py-3 px-4">Customer / Company</th>
                      <th class="py-3 px-4">Area</th>
                      <th class="py-3 px-4">Product &amp; Qty</th>
                      <th class="py-3 px-4">Status</th>
                      <th class="py-3 px-4">Workflow</th>
                      <th class="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#edf3eb]">
                    <tr v-for="order in filteredOrders" :key="order.id" class="hover:bg-[#fbfcfb]">
                      <td class="py-3 px-4 text-gray-500 text-[11px] whitespace-nowrap">
                        {{ new Date(order.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) }}
                      </td>
                      <td class="py-3 px-4">
                        <div class="flex items-center gap-1.5">
                          <span v-if="order.status === 'NEW'" class="h-2 w-2 rounded-full bg-emerald-500"></span>
                          <span class="font-semibold text-[#173b2b]">{{ order.name }}</span>
                        </div>
                        <div class="text-[11px] text-[#35653c]">{{ order.company || order.email }}</div>
                        <div v-if="order.phone" class="text-[11px] text-gray-500">{{ order.phone }}</div>
                      </td>
                      <td class="py-3 px-4">
                        <span class="rounded-full bg-[#f1f6ed] px-2 py-0.5 text-[10px] font-bold uppercase text-[#35653c]">
                          {{ order.orderArea || 'Local' }}
                        </span>
                      </td>
                      <td class="py-3 px-4">
                        <div class="font-semibold text-[#173b2b]">{{ order.product || 'Not specified' }}</div>
                        <div class="text-[11px] text-[#587361]">{{ order.quantity || '—' }}</div>
                      </td>
                      <td class="py-3 px-4">
                        <select
                          :value="order.status"
                          @change="updateInquiryStatus(order.id, ($event.target as HTMLSelectElement).value)"
                          class="rounded-md border border-[#cddfc9] bg-white px-2 py-1 text-[11px] font-semibold"
                          :class="{
                            'text-amber-700 bg-amber-50': order.status === 'NEW',
                            'text-blue-700 bg-blue-50': order.status === 'IN_PROGRESS',
                            'text-emerald-700 bg-emerald-50': order.status === 'RESPONDED',
                            'text-gray-600 bg-gray-50': order.status === 'CLOSED',
                          }"
                        >
                          <option value="NEW">NEW</option>
                          <option value="IN_PROGRESS">IN PROGRESS</option>
                          <option value="RESPONDED">RESPONDED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </td>
                      <td class="py-3 px-4 text-[11px] whitespace-nowrap">
                        <div
                          class="font-semibold"
                          :class="order.assignedTo ? 'text-[#35653c]' : 'text-gray-400'"
                        >
                          {{ order.assignedTo || 'Unassigned' }}
                        </div>
                        <div v-if="order.repliedAt" class="text-[10px] text-emerald-700">
                          Replied {{ new Date(order.repliedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) }}
                        </div>
                        <div v-else-if="order.notes" class="text-[10px] text-gray-500">Notes added</div>
                      </td>
                      <td class="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          class="rounded border border-[#cddfc9] px-2.5 py-1 text-[11px] font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                          @click="selectedInquiry = order"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          class="rounded px-2 py-1 text-[11px] text-red-600 hover:bg-red-50"
                          @click="removeInquiry(order.id, order.name)"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- 8. CONTACTS TAB (Renamed from Inquiries)       -->
          <!-- ============================================== -->
          <div v-else-if="activeTab === 'Contacts'" class="space-y-3.5">
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce8d7] bg-white p-3.5 shadow-2xs">
              <div>
                <div class="flex items-center gap-2">
                  <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Customer Contacts</h2>
                  <span
                    class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                    :class="socketStatus === 'connected' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
                  >
                    <span
                      class="h-1.5 w-1.5 rounded-full"
                      :class="socketStatus === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'"
                    ></span>
                    {{ socketStatus === 'connected' ? 'Live' : socketStatus === 'connecting' ? 'Connecting' : 'Reconnecting' }}
                  </span>
                </div>
                <p class="text-[11px] text-[#6e8a72]">Messages submitted from the contact and home-page forms.</p>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <span class="text-[11px] font-semibold text-[#547959]">Status:</span>
                <select v-model="contactFilterStatus" class="admin-input !py-1 text-xs">
                  <option value="ALL">All Contacts ({{ contactMessages.length }})</option>
                  <option value="NEW">New ({{ openContactCount }})</option>
                  <option value="IN_PROGRESS">In progress</option>
                  <option value="RESPONDED">Responded</option>
                  <option value="CLOSED">Closed</option>
                </select>
                <select v-model="contactFilterSource" class="admin-input !py-1 text-xs">
                  <option value="ALL">All sources</option>
                  <option value="CONTACT">Contact form</option>
                  <option value="HOME">Home page</option>
                </select>
                <button
                  type="button"
                  class="rounded-md border px-2.5 py-1 text-[11px] font-semibold transition"
                  :class="inquiryAlertsEnabled ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-[#cddfc9] bg-white text-[#35653c] hover:bg-[#edf5e9]'"
                  :title="notificationPermission === 'unsupported' ? 'Desktop notifications are not supported in this browser' : 'Enable desktop alerts for new contacts'"
                  @click="enableInquiryAlerts()"
                >
                  {{ inquiryAlertsEnabled ? 'Alerts on' : 'Enable alerts' }}
                </button>
                <button
                  type="button"
                  class="rounded-md border px-2.5 py-1 text-[11px] font-semibold transition"
                  :class="inquirySoundEnabled ? 'border-[#cddfc9] bg-white text-[#35653c] hover:bg-[#edf5e9]' : 'border-gray-200 bg-gray-50 text-gray-400'"
                  title="Toggle alert sound"
                  @click="toggleInquirySound()"
                >
                  {{ inquirySoundEnabled ? 'Sound on' : 'Sound off' }}
                </button>
                <button
                  type="button"
                  class="rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#173b2b] transition hover:bg-[#edf5e9]"
                  @click="exportContactsCsv()"
                >
                  Export CSV
                </button>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-3 rounded-lg border border-[#e6efe3] bg-[#f9fbf8] px-3.5 py-2 text-[11px] text-[#55775b]">
              <span><strong class="text-[#173b2b]">{{ openContactCount }}</strong> new</span>
              <span class="text-[#c8d8c3]">·</span>
              <span><strong class="text-[#173b2b]">{{ unassignedContactCount }}</strong> unassigned open</span>
              <span class="text-[#c8d8c3]">·</span>
              <span><strong class="text-[#173b2b]">{{ filteredContacts.length }}</strong> shown</span>
              <span class="text-[#c8d8c3]">·</span>
              <span>{{ notificationPermission === 'granted' ? 'Browser alerts ready' : 'Browser alerts need permission' }}</span>
            </div>

            <div v-if="filteredContacts.length === 0" class="rounded-xl border border-[#dce8d7] bg-white p-12 text-center text-gray-500">
              <p class="font-medium">No contacts found.</p>
              <p class="mt-1 text-xs text-gray-400">New contact and home-page form messages will appear here.</p>
            </div>

            <div v-else class="overflow-hidden rounded-xl border border-[#dce8d7] bg-white shadow-2xs">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-xs">
                  <thead class="border-b border-[#e6efe3] bg-[#f9fbf8] text-[10px] font-bold uppercase tracking-wider text-[#55775b]">
                    <tr>
                      <th class="py-3 px-4">Received</th>
                      <th class="py-3 px-4">Contact</th>
                      <th class="py-3 px-4">Source</th>
                      <th class="py-3 px-4">Message</th>
                      <th class="py-3 px-4">Status</th>
                      <th class="py-3 px-4">Workflow</th>
                      <th class="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#edf3eb]">
                    <tr v-for="contact in filteredContacts" :key="contact.id" class="hover:bg-[#fbfcfb]">
                      <td class="py-3 px-4 text-gray-500 text-[11px] whitespace-nowrap">
                        {{ new Date(contact.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) }}
                      </td>
                      <td class="py-3 px-4">
                        <div class="font-semibold text-[#173b2b]">{{ contact.name }}</div>
                        <a :href="`mailto:${contact.email}`" class="text-[11px] text-[#35653c] hover:underline">{{ contact.email }}</a>
                        <div v-if="contact.phone || contact.company" class="text-[11px] text-gray-500">
                          {{ [contact.phone, contact.company].filter(Boolean).join(' · ') }}
                        </div>
                      </td>
                      <td class="py-3 px-4">
                        <span class="rounded-full bg-[#f1f6ed] px-2 py-0.5 text-[10px] font-bold uppercase text-[#35653c]">
                          {{ inquirySourceLabel(contact.source) }}
                        </span>
                      </td>
                      <td class="py-3 px-4 text-[#587361] max-w-xs">
                        {{ contact.message.length > 90 ? `${contact.message.slice(0, 90)}…` : contact.message }}
                      </td>
                      <td class="py-3 px-4">
                        <select
                          :value="contact.status"
                          @change="updateInquiryStatus(contact.id, ($event.target as HTMLSelectElement).value)"
                          class="rounded-md border border-[#cddfc9] bg-white px-2 py-1 text-[11px] font-semibold"
                          :class="{
                            'text-amber-700 bg-amber-50': contact.status === 'NEW',
                            'text-blue-700 bg-blue-50': contact.status === 'IN_PROGRESS',
                            'text-emerald-700 bg-emerald-50': contact.status === 'RESPONDED',
                            'text-gray-600 bg-gray-50': contact.status === 'CLOSED',
                          }"
                        >
                          <option value="NEW">NEW</option>
                          <option value="IN_PROGRESS">IN PROGRESS</option>
                          <option value="RESPONDED">RESPONDED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </td>
                      <td class="py-3 px-4 text-[11px] whitespace-nowrap">
                        <div
                          class="font-semibold"
                          :class="contact.assignedTo ? 'text-[#35653c]' : 'text-gray-400'"
                        >
                          {{ contact.assignedTo || 'Unassigned' }}
                        </div>
                        <div v-if="contact.repliedAt" class="text-[10px] text-emerald-700">
                          Replied {{ new Date(contact.repliedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) }}
                        </div>
                        <div v-else-if="contact.notes" class="text-[10px] text-gray-500">Notes added</div>
                      </td>
                      <td class="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          class="rounded border border-[#cddfc9] px-2.5 py-1 text-[11px] font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                          @click="selectedInquiry = contact"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          class="rounded px-2 py-1 text-[11px] text-red-600 hover:bg-red-50"
                          @click="removeInquiry(contact.id, contact.name)"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- 9. SITE SETTINGS TAB (Phone, Email, Hours)     -->
          <!-- ============================================== -->
          <div v-else-if="activeTab === 'Site Settings'" class="space-y-3.5">
            <div class="rounded-xl border border-[#dce8d7] bg-white p-4 shadow-2xs">
              <h2 class="text-xs font-bold uppercase tracking-wider text-[#547959]">Public Contact Info &amp; Hours</h2>
              <p class="mt-0.5 text-[11px] text-[#6e8a72]">
                Updates made here immediately reflect across the Header, Footer, Home, Contact, and Order pages.
              </p>

              <form class="mt-4 grid gap-4 sm:grid-cols-2" @submit.prevent="handleSaveSiteSettings">
                <label class="block">
                  <span class="mb-1 block text-[11px] font-semibold text-[#173b2b]">Primary Phone Number *</span>
                  <input
                    v-model="siteSettingsForm.primaryPhone"
                    type="text"
                    required
                    placeholder="+251 914 300 007"
                    class="admin-input"
                  />
                </label>

                <label class="block">
                  <span class="mb-1 block text-[11px] font-semibold text-[#173b2b]">Secondary Phone Number (Optional)</span>
                  <input
                    v-model="siteSettingsForm.secondaryPhone"
                    type="text"
                    placeholder="+251 914 705 089"
                    class="admin-input"
                  />
                </label>

                <label class="block sm:col-span-2">
                  <span class="mb-1 block text-[11px] font-semibold text-[#173b2b]">Contact Email Address *</span>
                  <input
                    v-model="siteSettingsForm.email"
                    type="email"
                    required
                    placeholder="balezafalcohol@gmail.com"
                    class="admin-input"
                  />
                </label>

                <label class="block">
                  <span class="mb-1 block text-[11px] font-semibold text-[#173b2b]">Location / Address (English)</span>
                  <input
                    v-model="siteSettingsForm.address"
                    type="text"
                    placeholder="Addis Ababa, Ethiopia"
                    class="admin-input"
                  />
                </label>

                <label class="block">
                  <span class="mb-1 block text-[11px] font-semibold text-[#173b2b]">Location / Address (Amharic)</span>
                  <input
                    v-model="siteSettingsForm.addressAm"
                    type="text"
                    placeholder="አዲስ አበባ፣ ኢትዮጵያ"
                    class="admin-input"
                  />
                </label>

                <label class="block">
                  <span class="mb-1 block text-[11px] font-semibold text-[#173b2b]">Business Hours (English)</span>
                  <input
                    v-model="siteSettingsForm.businessHours"
                    type="text"
                    placeholder="Mon – Sat: 8:30 AM – 6:00 PM"
                    class="admin-input"
                  />
                </label>

                <label class="block">
                  <span class="mb-1 block text-[11px] font-semibold text-[#173b2b]">Business Hours (Amharic)</span>
                  <input
                    v-model="siteSettingsForm.businessHoursAm"
                    type="text"
                    placeholder="ሰኞ – ቅዳሜ: 2:30 – 12:00"
                    class="admin-input"
                  />
                </label>

                <div class="sm:col-span-2 flex items-center justify-end gap-2 border-t border-[#edf3eb] pt-3">
                  <button
                    type="button"
                    class="rounded-md border border-[#cddfc9] bg-white px-3 py-1.5 text-xs font-medium text-[#173b2b] hover:bg-[#edf5e9]"
                    @click="syncSiteSettingsForm"
                  >
                    Revert Changes
                  </button>
                  <button
                    type="submit"
                    :disabled="savingSiteSettings"
                    class="rounded-md bg-[#173b2b] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2b593a] disabled:opacity-60"
                  >
                    {{ savingSiteSettings ? 'Saving…' : 'Save Contact Settings' }}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <!-- ============================================== -->
          <!-- 10. LANGUAGES (LOCALES JSON) TAB               -->
          <!-- ============================================== -->
          <AdminCommunityEditor v-else-if="activeTab === 'Community'" @notify="notify" @changed="refreshCommunityStoryCount" />

          <!-- ============================================== -->
          <!-- 11. ABOUT LIFECYCLE & PRINCIPLES EDITOR        -->
          <!-- ============================================== -->
          <AdminLifecycleEditor v-else-if="activeTab === 'About-us'" @notify="notify" />

          <!-- ============================================== -->
          <!-- 12. ABOUT TIMELINE MILESTONES EDITOR           -->
          <!-- ============================================== -->
          <AdminTimelineEditor v-else-if="activeTab === 'Timeline'" @notify="notify" />

          <AdminLocaleEditor v-else-if="activeTab === 'Languages (JSON)'" @notify="notify" />
        </div>
      </main>
    </div>

    <!-- ============================================== -->
    <!-- MODAL: INQUIRY DETAILS                         -->
    <!-- ============================================== -->
    <Teleport to="body">
      <div
        v-if="selectedInquiry"
        class="fixed inset-0 z-[160] flex items-center justify-center p-4"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="selectedInquiry = null"></div>
        <div class="relative z-10 w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-xl border border-[#cddfc9] bg-white p-6 shadow-2xl text-xs">
          <div class="flex items-start justify-between border-b border-[#edf3eb] pb-3">
            <div>
              <h3 class="font-serif text-lg font-bold text-[#173b2b]">{{ selectedInquiry.name }}</h3>
              <a :href="`mailto:${selectedInquiry.email}`" class="text-xs text-[#35653c] hover:underline">
                {{ selectedInquiry.email }}
              </a>
            </div>
            <button class="text-gray-400 hover:text-gray-600 text-sm font-bold" @click="selectedInquiry = null">✕</button>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-[#edf3eb] bg-[#fcfdfb] p-3">
            <div>
              <span class="block text-[10px] font-bold uppercase text-[#547959]">Source</span>
              <p class="mt-0.5 text-xs font-semibold text-[#173b2b]">{{ inquirySourceLabel(selectedInquiry.source) }}</p>
            </div>
            <div>
              <span class="block text-[10px] font-bold uppercase text-[#547959]">Received</span>
              <p class="mt-0.5 text-xs font-semibold text-[#173b2b]">
                {{ new Date(selectedInquiry.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }}
              </p>
            </div>
            <div v-if="selectedInquiry.phone">
              <span class="block text-[10px] font-bold uppercase text-[#547959]">Phone</span>
              <a :href="`tel:${selectedInquiry.phone}`" class="mt-0.5 block text-xs font-semibold text-[#35653c] hover:underline">{{ selectedInquiry.phone }}</a>
            </div>
            <div v-if="selectedInquiry.company">
              <span class="block text-[10px] font-bold uppercase text-[#547959]">Company</span>
              <p class="mt-0.5 text-xs font-semibold text-[#173b2b]">{{ selectedInquiry.company }}</p>
            </div>
          </div>

          <div v-if="selectedInquiry.source === 'ORDER'" class="mt-3 grid grid-cols-3 gap-3 rounded-lg border border-[#edf3eb] bg-[#fcfdfb] p-3">
            <div>
              <span class="block text-[10px] font-bold uppercase text-[#547959]">Order area</span>
              <p class="mt-0.5 text-xs font-semibold text-[#173b2b]">{{ selectedInquiry.orderArea || 'Not specified' }}</p>
            </div>
            <div>
              <span class="block text-[10px] font-bold uppercase text-[#547959]">Product</span>
              <p class="mt-0.5 text-xs font-semibold text-[#173b2b]">{{ selectedInquiry.product || 'Not specified' }}</p>
            </div>
            <div>
              <span class="block text-[10px] font-bold uppercase text-[#547959]">Quantity</span>
              <p class="mt-0.5 text-xs font-semibold text-[#173b2b]">{{ selectedInquiry.quantity || 'Not specified' }}</p>
            </div>
          </div>

          <div class="mt-4">
            <span class="block text-[10px] font-bold uppercase text-[#547959]">Message</span>
            <p class="mt-1 whitespace-pre-wrap rounded-lg border border-[#edf3eb] bg-white p-3 text-xs leading-6 text-[#315a43]">{{ selectedInquiry.message }}</p>
          </div>

          <div class="mt-4 space-y-3 rounded-lg border border-[#edf3eb] bg-[#fcfdfb] p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-[10px] font-bold uppercase text-[#547959]">Workflow</span>
              <span v-if="selectedInquiry.repliedAt" class="text-[10px] font-semibold text-emerald-700">
                Replied {{ formatDateTime(selectedInquiry.repliedAt) }}
              </span>
              <span v-else class="text-[10px] text-gray-400">No reply recorded yet</span>
            </div>

            <label class="block">
              <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Assigned to</span>
              <input
                v-model="selectedInquiry.assignedTo"
                type="text"
                maxlength="120"
                placeholder="e.g. Sales team, Meseret"
                class="admin-input w-full"
              />
            </label>

            <label class="block">
              <span class="mb-1 block text-[10px] font-bold uppercase text-[#547959]">Internal notes</span>
              <textarea
                v-model="selectedInquiry.notes"
                rows="3"
                maxlength="5000"
                placeholder="Follow-up details, quoted pricing, next steps…"
                class="admin-input w-full resize-y"
              ></textarea>
            </label>

            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                class="rounded-md bg-[#173b2b] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#245240]"
                @click="saveInquiryWorkflow(selectedInquiry)"
              >
                Save workflow
              </button>
              <button
                type="button"
                class="rounded-md border border-emerald-200 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                @click="markInquiryReplied(selectedInquiry)"
              >
                Mark replied
              </button>
              <a
                :href="`mailto:${selectedInquiry.email}?subject=${encodeURIComponent(`Re: your inquiry to Balezaf`)}`"
                class="rounded-md border border-[#cddfc9] px-3 py-1.5 text-[11px] font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
              >
                Compose reply
              </a>
            </div>
          </div>

          <div class="mt-4 flex items-center justify-between border-t border-[#edf3eb] pt-3">
            <div class="flex items-center gap-2">
              <span class="text-[10px] font-bold uppercase text-[#547959]">Status</span>
              <select
                :value="selectedInquiry.status"
                @change="updateSelectedInquiryStatus(($event.target as HTMLSelectElement).value)"
                class="rounded-md border border-[#cddfc9] bg-white px-2 py-1 text-[11px] font-semibold"
              >
                <option value="NEW">NEW</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="RESPONDED">RESPONDED</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>
            <button
              type="button"
              class="rounded-md border border-red-200 px-3 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
              @click="deleteSelectedInquiry()"
            >
              Delete {{ selectedInquiry.source === 'ORDER' ? 'order' : 'contact' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ============================================== -->
    <!-- MODAL: APPLICATION DETAILS                     -->
    <!-- ============================================== -->
    <Teleport to="body">
      <div
        v-if="selectedApp"
        class="fixed inset-0 z-[160] flex items-center justify-center p-4"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="selectedApp = null"></div>
        <div class="relative z-10 w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-xl border border-[#cddfc9] bg-white p-6 shadow-2xl text-xs">
          <div class="flex items-start justify-between border-b border-[#edf3eb] pb-3">
            <div>
              <div class="flex items-center gap-2">
                <h3 class="font-serif text-lg font-bold text-[#173b2b]">{{ selectedApp.fullName }}</h3>
                <span
                  v-if="selectedApp.gender"
                  class="rounded-full bg-[#f1f6ed] px-2 py-0.5 text-[10px] font-bold uppercase text-[#35653c]"
                >
                  {{ selectedApp.gender }}
                </span>
              </div>
              <p class="text-xs text-gray-500 mt-0.5">
                {{ selectedApp.email || 'No email' }} · {{ selectedApp.phone || selectedApp.phoneNumber || 'No phone' }}
              </p>
            </div>
            <button class="text-gray-400 hover:text-gray-600 text-sm font-bold" @click="selectedApp = null">✕</button>
          </div>

          <div class="mt-4 space-y-4">
            <div class="grid grid-cols-2 gap-3 bg-[#fcfdfb] p-3 rounded-lg border border-[#edf3eb]">
              <div>
                <span class="block text-[10px] font-bold uppercase text-[#547959]">Applied Role</span>
                <p class="text-xs font-semibold text-[#173b2b] mt-0.5">{{ selectedApp.vacancy?.title }}</p>
              </div>
              <div>
                <span class="block text-[10px] font-bold uppercase text-[#547959]">Work Experience</span>
                <p class="text-xs font-semibold text-[#173b2b] mt-0.5">{{ selectedApp.workExperience || 'Not specified' }}</p>
              </div>
            </div>

            <!-- Languages -->
            <div v-if="selectedApp.languages && selectedApp.languages.length > 0">
              <span class="block text-[10px] font-bold uppercase text-[#547959] mb-1.5">Languages</span>
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="l in selectedApp.languages"
                  :key="l"
                  class="rounded-full bg-[#ebf4e8] px-2.5 py-0.5 text-[11px] font-semibold text-[#173b2b]"
                >
                  {{ l }}
                </span>
              </div>
            </div>

            <!-- Skills -->
            <div v-if="selectedApp.skills && selectedApp.skills.length > 0">
              <span class="block text-[10px] font-bold uppercase text-[#547959] mb-1.5">Skills</span>
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="s in selectedApp.skills"
                  :key="s"
                  class="rounded-full bg-blue-50 border border-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-900"
                >
                  {{ s }}
                </span>
              </div>
            </div>

            <!-- Past Work Experience History -->
            <div v-if="selectedApp.workExperienceInformation && Array.isArray(selectedApp.workExperienceInformation) && selectedApp.workExperienceInformation.length > 0">
              <span class="block text-[10px] font-bold uppercase text-[#547959] mb-2">Previous Employment History</span>
              <div class="space-y-2.5">
                <div
                  v-for="(hist, hIdx) in selectedApp.workExperienceInformation"
                  :key="hIdx"
                  class="rounded-lg border border-[#e4ede1] bg-[#fafcf9] p-3 text-xs space-y-1.5"
                >
                  <div class="flex items-baseline justify-between font-bold text-[#173b2b]">
                    <span>{{ hist.position || 'Position' }}</span>
                    <span class="text-[11px] font-medium text-[#547959]">{{ hist.employerName || hist['company/employerName'] }}</span>
                  </div>
                  <p class="text-[11px] text-[#4d6a54] leading-relaxed">
                    {{ hist.dutiesDescription }}
                  </p>
                  <p v-if="hist.employerContact || hist['company/employerContact']" class="text-[10px] text-gray-500">
                    HR/Manager contact: {{ hist.employerContact || hist['company/employerContact'] }}
                  </p>
                </div>
              </div>
            </div>

            <!-- File Attachments / Resume -->
            <div
              v-if="(selectedApp.files && selectedApp.files.length > 0) || (selectedApp.uploadedFiles && selectedApp.uploadedFiles.length > 0) || selectedApp.resumeUrl"
            >
              <span class="block text-[10px] font-bold uppercase text-[#547959] mb-1.5">File Attachments / Resume</span>
              <div class="space-y-1">
                <a
                  v-if="selectedApp.resumeUrl"
                  :href="selectedApp.resumeUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 text-blue-600 underline font-semibold text-xs hover:text-blue-800"
                >
                  <span>Open Attached Link / Resume</span>
                  <span>↗</span>
                </a>
                <a
                  v-for="file in selectedApp.files"
                  :key="file.id"
                  :href="`/api/uploads/${file.id}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex items-center gap-2 rounded border border-[#cddfc9] bg-[#f7fbf4] px-3 py-1.5 text-xs text-[#173b2b] hover:bg-[#edf5e9]"
                >
                  <span>📄</span>
                  <span class="font-medium truncate">{{ file.originalName }}</span>
                  <span class="ml-auto shrink-0 text-[10px] text-gray-500">{{ formatFileSize(file.size) }}</span>
                  <span aria-hidden="true">↗</span>
                </a>
                <div
                  v-for="(fn, fIdx) in selectedApp.uploadedFiles"
                  :key="fIdx"
                  class="flex items-center gap-2 rounded bg-gray-50 border border-gray-200 px-3 py-1.5 text-xs text-gray-800"
                >
                  <span>📄</span>
                  <span class="font-medium truncate">{{ fn }}</span>
                </div>
              </div>
            </div>

            <!-- Cover Note -->
            <div v-if="selectedApp.coverLetter">
              <span class="block text-[10px] font-bold uppercase text-[#547959]">Cover Note / Remarks</span>
              <div class="mt-1 max-h-32 overflow-y-auto rounded-lg bg-gray-50 p-2.5 text-gray-700 whitespace-pre-line leading-relaxed">
                {{ selectedApp.coverLetter }}
              </div>
            </div>

            <!-- Stage Selector -->
            <div>
              <span class="block text-[10px] font-bold uppercase text-[#547959]">Hiring Pipeline Stage</span>
              <select
                :value="selectedApp.status"
                @change="updateApplicationStatus(selectedApp.id, ($event.target as HTMLSelectElement).value)"
                class="mt-1 rounded-md border border-[#cddfc9] bg-white px-2.5 py-1 text-xs font-semibold"
              >
                <option value="PENDING">PENDING</option>
                <option value="REVIEWING">REVIEWING</option>
                <option value="INTERVIEWED">INTERVIEWED</option>
                <option value="ACCEPTED">ACCEPTED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>
          </div>

          <div class="mt-6 flex justify-end gap-2 border-t border-gray-100 pt-3">
            <button
              class="rounded-md bg-[#173b2b] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2b593a]"
              @click="selectedApp = null"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ============================================== -->
    <!-- MODAL 1: PRODUCT CREATE / EDIT                 -->
    <!-- ============================================== -->
    <Teleport to="body">
      <div
        v-if="isProductModalOpen"
        class="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="isProductModalOpen = false"></div>

        <div class="relative z-10 flex max-h-[88vh] w-full max-w-xl flex-col rounded-xl border border-[#cddfc9] bg-white text-[#173b2b] shadow-2xl overflow-hidden">
          <div class="flex items-center justify-between border-b border-[#e5efe2] bg-[#f8faf6] px-5 py-3 shrink-0">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Product Catalogue</p>
              <h2 class="text-sm font-bold text-[#173b2b]">
                {{ isNewProduct ? 'Create New Spirit' : `Edit: ${productForm.name}` }}
              </h2>
            </div>
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 text-xs"
              @click="isProductModalOpen = false"
            >
              ✕
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-4 sm:p-5 text-xs">
            <ClientOnly>
              <div class="mb-3 flex items-center justify-between gap-2">
                <p class="text-[10px] text-[#6e8a72]">Fill in English or Amharic — at least one is required.</p>
                <AdminLangToggle v-model="productLang" />
              </div>
              <Vueform :endpoint="saveProductChangesVueform" :default="productFormValues" :key="editingProduct?.id || 'new-prod'">
                <!-- English fields -->
                <TextElement
                  name="name"
                  label="Spirit Name *"
                  placeholder="e.g. Balezaf Dry Gin"
                  :columns="{ container: 6 }"
                  :conditions="[productEnCondition]"
                />
                <TextElement
                  name="category"
                  label="Category *"
                  placeholder="e.g. London Dry Gin"
                  :columns="{ container: 6 }"
                  :conditions="[productEnCondition]"
                />
                <TextElement
                  name="abv"
                  label="ABV (%) *"
                  placeholder="e.g. 40% Vol."
                  :columns="{ container: 6 }"
                  :conditions="[productEnCondition]"
                />
                <TextElement
                  name="volume"
                  label="Volume *"
                  placeholder="e.g. 750ml"
                  :columns="{ container: 6 }"
                  :conditions="[productEnCondition]"
                />
                <TextElement
                  name="tagline"
                  label="Tagline"
                  placeholder="Short hero tagline..."
                  :conditions="[productEnCondition]"
                />
                <TextareaElement
                  name="note"
                  label="Card Note / Description *"
                  placeholder="Distinctive tasting summary for catalogue cards..."
                  :rows="2"
                  :conditions="[productEnCondition]"
                />
                <StaticElement
                  name="tasting_heading"
                  tag="h4"
                  content="Tasting Specs"
                  size="sm"
                  :conditions="[productEnCondition]"
                />
                <TextElement
                  name="aroma"
                  label="Aroma (Nose)"
                  placeholder="Wild juniper, fresh lime..."
                  :columns="{ container: 6 }"
                  :conditions="[productEnCondition]"
                />
                <TextElement
                  name="palate"
                  label="Palate (Taste)"
                  placeholder="Zesty citrus, herbal pine..."
                  :columns="{ container: 6 }"
                  :conditions="[productEnCondition]"
                />
                <TextElement
                  name="finish"
                  label="Finish"
                  placeholder="Crisp, lingering dry finish..."
                  :columns="{ container: 6 }"
                  :conditions="[productEnCondition]"
                />
                <TextElement
                  name="serving"
                  label="Perfect Serve"
                  placeholder="Serve over ice with tonic..."
                  :columns="{ container: 6 }"
                  :conditions="[productEnCondition]"
                />

                <!-- Amharic fields -->
                <TextElement
                  name="nameAm"
                  label="Spirit Name (አማርኛ)"
                  placeholder="ለምሳሌ ባለዛፍ ደረቅ ጂን"
                  :columns="{ container: 6 }"
                  :conditions="[productAmCondition]"
                />
                <TextElement
                  name="categoryAm"
                  label="Category (አማርኛ)"
                  placeholder="ለምሳሌ የለንደን ደረቅ ጂን"
                  :columns="{ container: 6 }"
                  :conditions="[productAmCondition]"
                />
                <TextElement
                  name="abvAm"
                  label="ABV (አማርኛ)"
                  placeholder="ለምሳሌ 40% Vol."
                  :columns="{ container: 6 }"
                  :conditions="[productAmCondition]"
                />
                <TextElement
                  name="volumeAm"
                  label="Volume (አማርኛ)"
                  placeholder="ለምሳሌ 750ml"
                  :columns="{ container: 6 }"
                  :conditions="[productAmCondition]"
                />
                <TextElement
                  name="taglineAm"
                  label="Tagline (አማርኛ)"
                  placeholder="አጭር የመግቢያ መስመር..."
                  :conditions="[productAmCondition]"
                />
                <TextareaElement
                  name="noteAm"
                  label="Card Note / Description (አማርኛ)"
                  placeholder="ለካታሎግ ካርዶች የጣዕም ማጠቃለያ..."
                  :rows="2"
                  :conditions="[productAmCondition]"
                />
                <StaticElement
                  name="tasting_heading_am"
                  tag="h4"
                  content="Tasting Specs · አማርኛ"
                  size="sm"
                  :conditions="[productAmCondition]"
                />
                <TextElement
                  name="aromaAm"
                  label="Aroma (አማርኛ)"
                  placeholder="የዱር ጁኒፐር፣ ትኩስ ሎሚ..."
                  :columns="{ container: 6 }"
                  :conditions="[productAmCondition]"
                />
                <TextElement
                  name="palateAm"
                  label="Palate (አማርኛ)"
                  placeholder="የሲትረስ ጣዕም፣ የዕፅዋት መዓዛ..."
                  :columns="{ container: 6 }"
                  :conditions="[productAmCondition]"
                />
                <TextElement
                  name="finishAm"
                  label="Finish (አማርኛ)"
                  placeholder="ንጹህ የሚቆይ ደረቅ መጨረሻ..."
                  :columns="{ container: 6 }"
                  :conditions="[productAmCondition]"
                />
                <TextElement
                  name="servingAm"
                  label="Perfect Serve (አማርኛ)"
                  placeholder="ከበረዶ እና ቶኒክ ጋር ያቅርቡ..."
                  :columns="{ container: 6 }"
                  :conditions="[productAmCondition]"
                />

                <!-- Shared fields -->
                <SelectElement
                  name="imageKey"
                  label="Bottle Image"
                  :items="availableImageKeys.map(k => ({ value: k, label: k.toUpperCase() }))"
                  :columns="{ container: 6 }"
                />
                <CheckboxElement
                  name="isTopFlagship"
                  text="Feature as one of Top 3 Flagships on Home Page"
                />
                <ButtonElement
                  name="submit"
                  :button-label="isNewProduct ? 'Create Product' : 'Save Changes'"
                  :submits="true"
                  :full="true"
                />
              </Vueform>
            </ClientOnly>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ============================================== -->
    <!-- MODAL 2: EVENT CREATE / EDIT (IMAGE UPLOAD)    -->
    <!-- ============================================== -->
    <Teleport to="body">
      <div
        v-if="isEventModalOpen"
        class="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="isEventModalOpen = false"></div>

        <div class="relative z-10 flex max-h-[88vh] w-full max-w-md flex-col rounded-xl border border-[#cddfc9] bg-white text-[#173b2b] shadow-2xl overflow-hidden">
          <div class="flex items-center justify-between border-b border-[#e5efe2] bg-[#f8faf6] px-5 py-3 shrink-0">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Events Studio</p>
              <h2 class="text-sm font-bold text-[#173b2b]">
                {{ isNewEvent ? 'Create Event' : 'Edit Event' }}
              </h2>
            </div>
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 text-xs"
              @click="isEventModalOpen = false"
            >
              ✕
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-4 sm:p-5 text-xs space-y-3">
            <div>
              <label class="block text-[11px] font-semibold text-[#284f37] mb-1">Event Banner / Image</label>
              <div v-if="eventForm.image" class="mb-2 relative rounded-lg border border-[#cddfc9] overflow-hidden bg-[#f4f7f2]">
                <img :src="eventForm.image" alt="Event Preview" class="h-28 w-full object-cover" />
                <div class="absolute top-1.5 right-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    class="rounded bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-black/80 transition"
                    @click="eventFileInput?.click()"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    class="rounded bg-red-600/80 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-red-700 transition"
                    @click="removeEventImage"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <div v-else class="mb-2 flex items-center gap-2">
                <button
                  type="button"
                  class="rounded-lg border border-dashed border-[#cddfc9] bg-[#f8faf6] px-3 py-2 text-xs font-medium text-[#284f37] hover:bg-[#edf5e9] transition flex items-center gap-1.5"
                  @click="eventFileInput?.click()"
                >
                  📷 Upload Banner Photo
                </button>
              </div>
              <input
                ref="eventFileInput"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleEventImageUpload"
              />
            </div>

            <ClientOnly>
              <div class="mb-3 flex items-center justify-between gap-2">
                <p class="text-[10px] text-[#6e8a72]">Fill in English or Amharic — at least one is required.</p>
                <AdminLangToggle v-model="eventLang" />
              </div>
              <Vueform :endpoint="saveEventChangesVueform" :default="eventFormValues" :key="editingEventId ? `edit-evt-${editingEventId}` : 'new-evt'">
                <!-- English fields -->
                <TextElement
                  name="title"
                  label="Event Title *"
                  placeholder="e.g. Balezaf Tasting Table"
                  :conditions="[eventEnCondition]"
                />
                <TextElement
                  name="category"
                  label="Category"
                  placeholder="e.g. UPCOMING EVENT"
                  :columns="{ container: 6 }"
                  :conditions="[eventEnCondition]"
                />
                <TextElement
                  name="date"
                  label="Date *"
                  placeholder="e.g. 18 May 2026"
                  :columns="{ container: 6 }"
                  :conditions="[eventEnCondition]"
                />
                <TextElement
                  name="place"
                  label="Location / Venue *"
                  placeholder="e.g. Balezaf House · Addis Ababa"
                  :columns="{ container: 6 }"
                  :conditions="[eventEnCondition]"
                />
                <TextareaElement
                  name="text"
                  label="Event Description *"
                  placeholder="Describe the tasting, launch, or cultural gathering..."
                  :rows="3"
                  :conditions="[eventEnCondition]"
                />

                <!-- Amharic fields -->
                <TextElement
                  name="titleAm"
                  label="Event Title (አማርኛ)"
                  placeholder="ለምሳሌ የባለዛፍ የቀምሳ ጠረጴዛ"
                  :conditions="[eventAmCondition]"
                />
                <TextElement
                  name="categoryAm"
                  label="Category (አማርኛ)"
                  placeholder="ለምሳሌ የሚመጣ ዝግጅት"
                  :columns="{ container: 6 }"
                  :conditions="[eventAmCondition]"
                />
                <TextElement
                  name="dateAm"
                  label="Date (አማርኛ)"
                  placeholder="ለምሳሌ 18 ግንቦት 2026"
                  :columns="{ container: 6 }"
                  :conditions="[eventAmCondition]"
                />
                <TextElement
                  name="placeAm"
                  label="Location / Venue (አማርኛ)"
                  placeholder="ለምሳሌ ባለዛፍ ቤት · አዲስ አበባ"
                  :conditions="[eventAmCondition]"
                />
                <TextareaElement
                  name="textAm"
                  label="Event Description (አማርኛ)"
                  placeholder="ቀምሳውን፣ ማስጀመሪያውን ወይም ባህላዊ ስብሰባውን ይግለጹ..."
                  :rows="3"
                  :conditions="[eventAmCondition]"
                />

                <!-- Shared fields -->
                <SelectElement
                  name="status"
                  label="Status"
                  :items="['Published', 'Draft', 'Archived']"
                  :columns="{ container: 6 }"
                />
                <ButtonElement
                  name="submit"
                  :button-label="isNewEvent ? 'Publish Event' : 'Save Changes'"
                  :submits="true"
                  :full="true"
                />
              </Vueform>
            </ClientOnly>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ============================================== -->
    <!-- MODAL: TESTIMONIAL CREATE / EDIT (Vueform)    -->
    <!-- ============================================== -->
    <Teleport to="body">
      <div
        v-if="isTestimonialModalOpen"
        class="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="isTestimonialModalOpen = false"></div>

        <div class="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col rounded-xl border border-[#cddfc9] bg-white text-[#173b2b] shadow-2xl overflow-hidden">
          <div class="flex items-center justify-between border-b border-[#e5efe2] bg-[#f8faf6] px-5 py-3 shrink-0">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Testimonials Management</p>
              <h2 class="text-sm font-bold text-[#173b2b]">
                {{ isNewTestimonial ? (testimonialType === 'customer' ? 'Add Customer Testimonial' : 'Add Employee Testimony') : 'Edit Testimonial' }}
              </h2>
            </div>
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-md border border-[#cddfc9] text-xs text-[#55715a] hover:bg-[#edf5e9]"
              @click="isTestimonialModalOpen = false"
            >
              ✕
            </button>
          </div>

          <div class="overflow-y-auto p-5 space-y-4">
            <!-- Type Selector Tabs -->
            <div class="flex items-center gap-2 rounded-lg bg-[#edf4eb] p-1 border border-[#dce8d7]">
              <button
                type="button"
                :class="[
                  'flex-1 rounded-md py-1.5 text-xs font-semibold transition',
                  testimonialType === 'customer'
                    ? 'bg-white text-[#173b2b] shadow-xs'
                    : 'text-[#55715a] hover:text-[#173b2b]'
                ]"
                @click="testimonialType = 'customer'; testimonialForm.type = 'customer'"
              >
                Customer / Partner Review
              </button>
              <button
                type="button"
                :class="[
                  'flex-1 rounded-md py-1.5 text-xs font-semibold transition',
                  testimonialType === 'employee'
                    ? 'bg-white text-[#173b2b] shadow-xs'
                    : 'text-[#55715a] hover:text-[#173b2b]'
                ]"
                @click="testimonialType = 'employee'; testimonialForm.type = 'employee'"
              >
                Employee / Staff Testimony
              </button>
            </div>

            <!-- Photo Upload Area -->
            <div class="rounded-lg border border-dashed border-[#cddfc9] bg-[#fbfdfa] p-3 text-center">
              <div v-if="testimonialForm.image" class="relative inline-block">
                <img
                  :src="testimonialForm.image"
                  alt="Preview"
                  class="h-20 w-20 rounded-xl object-cover border border-[#cddfc9] shadow-xs mx-auto"
                />
                <button
                  type="button"
                  class="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] text-white hover:bg-red-700 shadow-xs"
                  title="Remove photo"
                  @click="removeTestimonialImage"
                >
                  ✕
                </button>
              </div>
              <div v-else class="space-y-1">
                <p class="text-xs font-medium text-[#173b2b]">
                  {{ testimonialType === 'customer' ? 'Customer / Partner Photo (Optional)' : 'Staff Photo (Recommended)' }}
                </p>
                <p class="text-[11px] text-[#6e8a72]">Upload a clean square JPG or PNG</p>
                <button
                  type="button"
                  class="mt-1 rounded-md border border-[#cddfc9] bg-white px-3 py-1 text-xs font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                  :disabled="isUploadingTestimonialImg"
                  @click="testimonialFileInput?.click()"
                >
                  📷 {{ isUploadingTestimonialImg ? 'Uploading...' : 'Upload Photo' }}
                </button>
              </div>
              <input
                ref="testimonialFileInput"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleTestimonialImageUpload"
              />
            </div>

            <!-- Customer Testimonial Form with Vueform -->
            <ClientOnly v-if="testimonialType === 'customer'">
              <Vueform
                :endpoint="saveTestimonialVueform"
                :default="testimonialFormValues"
                :key="editingTestimonialId ? `edit-cust-${editingTestimonialId}` : 'new-cust'"
              >
                <TextElement
                  name="author"
                  label="Author Full Name *"
                  placeholder="e.g. Yared Mengistu"
                  :rules="['required']"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="title"
                  label="Role / Title *"
                  placeholder="e.g. Head Beverage Director"
                  :rules="['required']"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="establishment"
                  label="Establishment / Venue / Company *"
                  placeholder="e.g. The Skylight Luxury Hotel, Addis Ababa"
                  :rules="['required']"
                  :columns="{ container: 6 }"
                />
                <SelectElement
                  name="badge"
                  label="Venue Category / Badge"
                  :items="['Luxury Hospitality Partner', 'Craft Cocktail Bar', 'National Distribution Partner', 'Retail Customer', 'VIP Partner']"
                  :columns="{ container: 6 }"
                />
                <SelectElement
                  name="rating"
                  label="Rating (Stars)"
                  :items="[
                    { value: 5, label: '★★★★★ (5 Stars)' },
                    { value: 4, label: '★★★★☆ (4 Stars)' },
                    { value: 3, label: '★★★☆☆ (3 Stars)' },
                  ]"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="titleAm"
                  label="Role in Amharic (Optional)"
                  placeholder="e.g. የመጠጥና መስተንግዶ ዳይሬክተር"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="establishmentAm"
                  label="Venue in Amharic (Optional)"
                  placeholder="e.g. ስካይላይት የቅንጦት ሆቴል፣ አዲስ አበባ"
                  :columns="{ container: 12 }"
                />
                <TextareaElement
                  name="quote"
                  label="Testimonial Quote (English) *"
                  placeholder="What did the customer or partner say about Balezaf spirits?"
                  :rows="3"
                  :rules="['required']"
                />
                <TextareaElement
                  name="quoteAm"
                  label="Testimonial Quote (Amharic - Optional)"
                  placeholder="የደንበኛው አስተያየት በአማርኛ..."
                  :rows="2"
                />
                <ButtonElement
                  name="submit"
                  :button-label="isNewTestimonial ? 'Save Customer Testimonial' : 'Update Testimonial'"
                  :submits="true"
                  :full="true"
                />
              </Vueform>
            </ClientOnly>

            <!-- Employee Testimonial Form with Vueform -->
            <ClientOnly v-else>
              <Vueform
                :endpoint="saveTestimonialVueform"
                :default="testimonialFormValues"
                :key="editingTestimonialId ? `edit-emp-${editingTestimonialId}` : 'new-emp'"
              >
                <TextElement
                  name="name"
                  label="Employee Full Name *"
                  placeholder="e.g. Dawit Tadesse"
                  :rules="['required']"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="role"
                  label="Job Position / Role *"
                  placeholder="e.g. Master Distiller & Head of Production"
                  :rules="['required']"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="tenure"
                  label="Tenure at Balezaf *"
                  placeholder="e.g. 9 Years at Balezaf"
                  :rules="['required']"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="specialty"
                  label="Area of Expertise / Specialty *"
                  placeholder="e.g. Fractional Distillation & Botanical Infusion"
                  :rules="['required']"
                  :columns="{ container: 6 }"
                />
                <TextareaElement
                  name="highlightsText"
                  label="Key Highlights (One achievement per line)"
                  placeholder="Supervised 2,400+ distillation runs&#10;Pioneered signature Balezaf recipes&#10;Trained 18 young apprentices"
                  :rows="3"
                />
                <TextareaElement
                  name="quote"
                  label="Employee Quote / Testimony (English) *"
                  placeholder="What does this employee share about their craft, values, and pride at Balezaf?"
                  :rows="3"
                  :rules="['required']"
                />
                <TextareaElement
                  name="quoteAm"
                  label="Employee Quote (Amharic - Optional)"
                  placeholder="የሰራተኛው አስተያየት በአማርኛ..."
                  :rows="2"
                />
                <ButtonElement
                  name="submit"
                  :button-label="isNewTestimonial ? 'Save Employee Testimony' : 'Update Testimony'"
                  :submits="true"
                  :full="true"
                />
              </Vueform>
            </ClientOnly>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ============================================== -->
    <!-- MODAL 3: BLOG POST CREATE / EDIT (IMAGE UPLOAD)-->
    <!-- ============================================== -->
    <Teleport to="body">
      <div
        v-if="isBlogModalOpen"
        class="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="isBlogModalOpen = false"></div>

        <div class="relative z-10 flex max-h-[88vh] w-full max-w-md flex-col rounded-xl border border-[#cddfc9] bg-white text-[#173b2b] shadow-2xl overflow-hidden">
          <div class="flex items-center justify-between border-b border-[#e5efe2] bg-[#f8faf6] px-5 py-3 shrink-0">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Journal Studio</p>
              <h2 class="text-sm font-bold text-[#173b2b]">
                {{ isNewBlog ? 'Create Story' : 'Edit Story' }}
              </h2>
            </div>
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 text-xs"
              @click="isBlogModalOpen = false"
            >
              ✕
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-4 sm:p-5 text-xs space-y-3">
            <div>
              <label class="block text-[11px] font-semibold text-[#284f37] mb-1">Story Cover Photo</label>
              <div v-if="blogForm.image" class="mb-2 relative rounded-lg border border-[#cddfc9] overflow-hidden bg-[#f4f7f2]">
                <img :src="blogForm.image" alt="Story Preview" class="h-28 w-full object-cover" />
                <div class="absolute top-1.5 right-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    class="rounded bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-black/80 transition"
                    @click="blogFileInput?.click()"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    class="rounded bg-red-600/80 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-red-700 transition"
                    @click="removeBlogImage"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <div v-else class="mb-2 flex items-center gap-2">
                <button
                  type="button"
                  class="rounded-lg border border-dashed border-[#cddfc9] bg-[#f8faf6] px-3 py-2 text-xs font-medium text-[#284f37] hover:bg-[#edf5e9] transition flex items-center gap-1.5"
                  @click="blogFileInput?.click()"
                >
                  📷 Upload Cover Photo
                </button>
              </div>
              <input
                ref="blogFileInput"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleBlogImageUpload"
              />
            </div>

            <ClientOnly>
              <div class="mb-3 flex items-center justify-between gap-2">
                <p class="text-[10px] text-[#6e8a72]">Fill in English or Amharic — at least one is required.</p>
                <AdminLangToggle v-model="blogLang" />
              </div>
              <Vueform :endpoint="saveBlogChangesVueform" :default="blogFormValues" :key="editingBlogId ? `edit-blog-${editingBlogId}` : 'new-blog'">
                <!-- English fields -->
                <TextElement
                  name="title"
                  label="Story Title *"
                  placeholder="e.g. Highland Botanicals..."
                  :conditions="[blogEnCondition]"
                />
                <SelectElement
                  name="category"
                  label="Category"
                  :items="['MAKING BALEZAF', 'SERVE NOTES', 'PEOPLE & PLACE', 'HERITAGE']"
                  :columns="{ container: 6 }"
                  :conditions="[blogEnCondition]"
                />
                <TextareaElement
                  name="text"
                  label="Story Content / Excerpt *"
                  placeholder="Write the journal story content here..."
                  :rows="4"
                  :conditions="[blogEnCondition]"
                />

                <!-- Amharic fields -->
                <TextElement
                  name="titleAm"
                  label="Story Title (አማርኛ)"
                  placeholder="ለምሳሌ የከፍተኛው ተራራ እጽዋት..."
                  :conditions="[blogAmCondition]"
                />
                <TextElement
                  name="categoryAm"
                  label="Category (አማርኛ)"
                  placeholder="ለምሳሌ ባለዛፍን ማዘጋጀት"
                  :conditions="[blogAmCondition]"
                />
                <TextareaElement
                  name="textAm"
                  label="Story Content / Excerpt (አማርኛ)"
                  placeholder="የጆርናል ታሪኩን ይጻፉ..."
                  :rows="4"
                  :conditions="[blogAmCondition]"
                />

                <!-- Shared fields -->
                <SelectElement
                  name="status"
                  label="Status"
                  :items="['Published', 'Draft']"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="author"
                  label="Author"
                  placeholder="e.g. Master Distiller"
                  :columns="{ container: 6 }"
                />
                <TextElement
                  name="date"
                  label="Publication Date *"
                  placeholder="e.g. 12 April 2026"
                  :rules="['required']"
                  :columns="{ container: 6 }"
                />
                <ButtonElement
                  name="submit"
                  :button-label="isNewBlog ? 'Publish Story' : 'Save Changes'"
                  :submits="true"
                  :full="true"
                />
              </Vueform>
            </ClientOnly>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ============================================== -->
    <!-- MODAL 4: JOB VACANCY CREATE / EDIT             -->
    <!-- ============================================== -->
    <Teleport to="body">
      <div
        v-if="isJobModalOpen"
        class="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="isJobModalOpen = false"></div>

        <div class="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-[#cddfc9] bg-white text-[#173b2b] shadow-2xl overflow-hidden">
          <div class="flex items-center justify-between border-b border-[#e5efe2] bg-[#f8faf6] px-5 py-3 shrink-0">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Careers Studio</p>
              <h2 class="text-sm font-bold text-[#173b2b]">
                {{ isNewJob ? 'Post New Vacancy' : 'Edit Vacancy' }}
              </h2>
            </div>
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 text-xs"
              @click="isJobModalOpen = false"
            >
              ✕
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-4 sm:p-6 text-xs">
            <ClientOnly>
              <Vueform :endpoint="postNewVacancy" :default="vacancyFormValues" :key="editingJobId ? `edit-job-${editingJobId}` : 'new-job'">
                <StaticElement
                  name="h3"
                  tag="h3"
                  :content="isNewJob ? 'Post New Vacancy' : 'Edit Vacancy'"
                  style="color: #1492E6;"
                  bottom="2"
                />
                <StaticElement
                  name="p"
                  tag="p"
                  content="<div>position name</div>"
                  :columns="{
                    container: 2,
                  }"
                />
                <TextElement
                  name="position_name"
                  :columns="{
                    container: 10,
                  }"
                  :rules="[
                    'required',
                  ]"
                />
                <StaticElement
                  name="p_1"
                  tag="p"
                  content="<div>company</div>"
                  :columns="{
                    container: 2,
                  }"
                />
                <TextElement
                  name="company"
                  :columns="{
                    container: 10,
                  }"
                  :rules="[
                    'required',
                  ]"
                />
                <StaticElement
                  name="p_3"
                  tag="p"
                  content="<div>salary</div>"
                  :columns="{
                    container: 2,
                  }"
                />
                <TextElement
                  name="salary"
                  :columns="{
                    container: 10,
                  }"
                  :rules="[
                    'required',
                  ]"
                />
                <StaticElement
                  name="p_2"
                  tag="p"
                  content="<div>location</div>"
                  :columns="{
                    container: 2,
                  }"
                />
                <TagsElement
                  name="locations"
                  :close-on-select="false"
                  :search="true"
                  :items="[
                    {
                      value: 'Addis Ababa',
                      label: 'Addis Ababa',
                    },
                    {
                      value: 'Hawassa',
                      label: 'Hawassa',
                    },
                    {
                      value: 'Bahir Dar',
                      label: 'Bahir Dar',
                    },
                    {
                      value: 'mekelle',
                      label: 'mekelle',
                    },
                    {
                      value: 'quiha',
                      label: 'quiha',
                    },
                    {
                      value: 'ayder',
                      label: 'ayder',
                    },
                  ]"
                  input-type="search"
                  autocomplete="off"
                  :columns="{
                    container: 10,
                  }"
                  :create="true"
                  :add-option-on="[
                    'enter',
                    ',',
                  ]"
                  :rules="[
                    'required',
                  ]"
                />
                <TextareaElement
                  name="description"
                  label="description"
                  :rules="[
                    'required',
                  ]"
                />
                <EditorElement
                  name="requirements"
                  label="requirements"
                  :rules="[
                    'required',
                  ]"
                />
                <DateElement
                  name="deadline"
                  label="deadline"
                  size="sm"
                  :rules="[
                    'required',
                  ]"
                  :columns="{
                    container: 6,
                  }"
                />
                <SelectElement
                  name="status"
                  label="status"
                  size="sm"
                  :items="[
                    { value: 'OPEN', label: 'Open' },
                    { value: 'CLOSED', label: 'Closed' },
                  ]"
                  :columns="{
                    container: 6,
                  }"
                />
                <ButtonElement
                  name="post"
                  :button-label="isNewJob ? 'Post New Vacancy' : 'Save Changes'"
                  :submits="true"
                  align="center"
                  size="sm"
                  :columns="{
                    container: 10,
                  }"
                />
              </Vueform>
            </ClientOnly>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ============================================== -->
    <!-- MODAL 5: IMPORT PRODUCTS JSON                  -->
    <!-- ============================================== -->
    <Teleport to="body">
      <div
        v-if="showImportModal"
        class="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="showImportModal = false"></div>

        <div class="relative z-10 w-full max-w-md rounded-xl border border-[#cddfc9] bg-white text-[#173b2b] shadow-2xl p-5">
          <div class="flex items-center justify-between border-b border-[#e5efe2] pb-2.5">
            <h3 class="text-sm font-bold text-[#173b2b]">Import Products JSON</h3>
            <button
              type="button"
              class="flex h-6 w-6 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 text-xs"
              @click="showImportModal = false"
            >
              ✕
            </button>
          </div>

          <div class="mt-3.5 space-y-3 text-xs">
            <div>
              <label class="block text-[11px] font-semibold text-[#284f37] mb-1">Upload products.json file:</label>
              <input
                type="file"
                accept=".json,application/json"
                class="block w-full text-xs text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#173b2b] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#2b593a]"
                @change="handleFileUpload"
              />
            </div>

            <div class="relative flex items-center py-0.5">
              <div class="flex-grow border-t border-gray-200"></div>
              <span class="mx-2 shrink text-[10px] text-gray-400 uppercase tracking-wider">or paste JSON</span>
              <div class="flex-grow border-t border-gray-200"></div>
            </div>

            <div>
              <label class="block text-[11px] font-semibold text-[#284f37] mb-1">Paste JSON Array:</label>
              <textarea
                v-model="importJsonText"
                rows="4"
                class="admin-input font-mono text-[11px]"
                placeholder='[ { "id": "gin", "name": "Balezaf Dry Gin", ... } ]'
              ></textarea>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                class="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                @click="showImportModal = false"
              >
                Cancel
              </button>
              <button
                type="button"
                class="rounded-md bg-[#173b2b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2b593a]"
                @click="handleImport"
              >
                Apply JSON
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ============================================== -->
    <!-- MODAL: MY PROFILE / PROFILE PICTURE            -->
    <!-- ============================================== -->
    <Teleport to="body">
      <div
        v-if="isProfileModalOpen"
        class="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="absolute inset-0 bg-black/50 backdrop-blur-xs" @click="closeProfileModal"></div>

        <div class="relative z-10 w-full max-w-sm overflow-hidden rounded-xl border border-[#cddfc9] bg-white text-[#173b2b] shadow-2xl">
          <div class="flex items-center justify-between border-b border-[#e5efe2] bg-[#f8faf6] px-5 py-3">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Account</p>
              <h2 class="text-sm font-bold text-[#173b2b]">My Profile</h2>
            </div>
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-md text-xs text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              @click="closeProfileModal"
            >
              ✕
            </button>
          </div>

          <div class="space-y-4 p-5 text-xs">
            <div class="flex flex-col items-center gap-3">
              <div class="relative">
                <img
                  v-if="profileAvatar"
                  :src="profileAvatar"
                  alt="Profile picture preview"
                  class="h-24 w-24 rounded-full border-4 border-[#edf4eb] object-cover"
                />
                <div
                  v-else
                  class="flex h-24 w-24 items-center justify-center rounded-full border-4 border-[#edf4eb] bg-[#dcebd8] text-2xl font-bold text-[#173b2b]"
                >
                  {{ (user?.fullName || 'A').charAt(0).toUpperCase() }}
                </div>
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="rounded-md border border-[#cddfc9] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#173b2b] hover:bg-[#edf5e9]"
                  :disabled="isUploadingProfileImg"
                  @click="profileFileInput?.click()"
                >
                  📷 {{ isUploadingProfileImg ? 'Processing…' : profileAvatar ? 'Change Photo' : 'Upload Photo' }}
                </button>
                <button
                  v-if="profileAvatar"
                  type="button"
                  class="rounded-md px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                  @click="removeProfileAvatar"
                >
                  Remove
                </button>
              </div>
              <input
                ref="profileFileInput"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleProfileImageUpload"
              />
            </div>

            <div class="space-y-2 rounded-lg border border-[#dce8d7] bg-[#fbfdfa] p-3">
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Name</p>
                <p class="mt-0.5 font-semibold text-[#173b2b]">{{ user?.fullName || '—' }}</p>
              </div>
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Email</p>
                <p class="mt-0.5 break-all text-[#355944]">{{ user?.email || '—' }}</p>
              </div>
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-[#547959]">Role</p>
                <p class="mt-0.5 text-[#355944]">{{ user?.role || '—' }}</p>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
              <button
                type="button"
                class="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                @click="closeProfileModal"
              >
                Cancel
              </button>
              <button
                type="button"
                class="rounded-md bg-[#173b2b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2b593a] disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="isSavingProfile || isUploadingProfileImg"
                @click="saveProfileAvatar"
              >
                {{ isSavingProfile ? 'Saving…' : 'Save Photo' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.admin-input {
  display: block;
  width: 100%;
  border: 1px solid #d4e2d0;
  border-radius: 0.375rem;
  background-color: #ffffff;
  padding: 0.375rem 0.625rem;
  font-size: 0.75rem;
  line-height: 1.125rem;
  color: #173b2b;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.admin-input:focus {
  border-color: #3b7447;
  box-shadow: 0 0 0 2px rgba(59, 116, 71, 0.15);
}
</style>
