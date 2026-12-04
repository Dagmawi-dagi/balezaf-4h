import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { buildDatabaseUrl } from '../server/utils/database-url'

const prisma = new PrismaClient({ datasourceUrl: buildDatabaseUrl() })

function readJson<T>(relativePath: string): T {
  return JSON.parse(readFileSync(path.resolve(process.cwd(), relativePath), 'utf-8')) as T
}

function productSeedData(product: any, index: number) {
  return {
    name: product.name,
    nameAm: product.nameAm || '',
    category: product.category || 'Craft Spirit',
    categoryAm: product.categoryAm || '',
    volume: product.volume || '750ml',
    volumeAm: product.volumeAm || '',
    abv: product.abv || '40% Vol.',
    abvAm: product.abvAm || '',
    tagline: product.tagline || '',
    taglineAm: product.taglineAm || '',
    note: product.note || '',
    noteAm: product.noteAm || '',
    imageKey: product.imageKey || 'gin',
    imageUrl: product.imageUrl || null,
    color: product.color || '#52965b',
    glowColor: product.glowColor || 'rgba(82, 150, 91, 0.45)',
    aroma: product.aroma || '',
    aromaAm: product.aromaAm || '',
    palate: product.palate || '',
    palateAm: product.palateAm || '',
    finish: product.finish || '',
    finishAm: product.finishAm || '',
    serving: product.serving || '',
    servingAm: product.servingAm || '',
    isTopFlagship: Boolean(product.isTopFlagship),
    sortOrder: index,
  }
}

function eventSeedData(event: any, index: number) {
  return {
    title: event.title,
    titleAm: event.titleAm || '',
    date: event.date,
    dateAm: event.dateAm || '',
    place: event.place || 'Addis Ababa',
    placeAm: event.placeAm || '',
    category: event.category || 'UPCOMING EVENT',
    categoryAm: event.categoryAm || '',
    text: event.text || '',
    textAm: event.textAm || '',
    image: event.image || null,
    status: event.status || 'Published',
    sortOrder: index,
  }
}

function testimonialSeedData(testimonial: any, index: number) {
  const createdAt = testimonial.createdAt ? new Date(testimonial.createdAt) : null

  return {
    type: testimonial.type === 'employee' ? 'EMPLOYEE' as const : 'CUSTOMER' as const,
    author: testimonial.author || null,
    title: testimonial.title || null,
    titleAm: testimonial.titleAm || null,
    establishment: testimonial.establishment || null,
    establishmentAm: testimonial.establishmentAm || null,
    rating: testimonial.rating ? Number(testimonial.rating) : null,
    badge: testimonial.badge || null,
    initials: testimonial.initials || null,
    avatar: testimonial.avatar || null,
    featured: Boolean(testimonial.featured),
    name: testimonial.name || null,
    role: testimonial.role || null,
    tenure: testimonial.tenure || null,
    image: testimonial.image || null,
    specialty: testimonial.specialty || null,
    quote: testimonial.quote || '',
    quoteAm: testimonial.quoteAm || null,
    highlights: Array.isArray(testimonial.highlights) ? testimonial.highlights : [],
    sortOrder: index,
    ...(createdAt && !Number.isNaN(createdAt.getTime()) ? { createdAt } : {}),
  }
}

async function main() {
  console.log('🌱 Seeding Balezaf database...')

  if (!process.env.ADMIN_PASSWORD && process.env.NODE_ENV === 'production') {
    throw new Error('ADMIN_PASSWORD is required when seeding with NODE_ENV=production.')
  }

  // 1. Admin User
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@balezaf.et').trim().toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456'
  const usingDefaultPassword = !process.env.ADMIN_PASSWORD

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  })

  let adminUser = existingAdmin
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10)
    adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        fullName: 'Balezaf Head Administrator',
        passwordHash,
        role: 'ADMIN',
      },
    })
    console.log(`✅ Created admin user: ${adminEmail}`)
    if (usingDefaultPassword) {
      console.warn('⚠️  Using the default development password. Set ADMIN_PASSWORD before seeding a real environment.')
    }
  } else {
    console.log(`ℹ️ Admin user already exists: ${adminEmail}`)
  }

  // 2. Default Blog Posts
  const initialBlogs = [
    {
      title: 'The botanicals that make our gin unmistakably Ethiopian',
      titleAm: 'ጂናችንን በማይረሳ መልኩ የኢትዮጵያ የሚያደርጉት እጽዋት',
      slug: 'the-botanicals-that-make-our-gin-unmistakably-ethiopian',
      category: 'MAKING BALEZAF',
      categoryAm: 'ባለዛፍን ማዘጋጀት',
      excerpt: 'From bright citrus to fragrant herbs, explore the local ingredients that shape our signature profile.',
      excerptAm: 'ከደማቅ ሲትረስ እስከ መዓዛ ያላቸው እጽዋት ድረስ፣ የእኛን ልዩ ጣዕም የሚቀርጹትን የአካባቢ ግብዓቶች ያግኙ።',
      content: `At Balezaf, every drop of our signature gin is infused with hand-selected botanicals harvested from the fertile highlands of Ethiopia. We blend traditional distillation techniques with native korarima, wild juniper berries, and sun-ripened citrus peels to create a clean, aromatic profile that is distinctly ours.\n\nOur distillers carefully control every temperature threshold to extract the delicate essential oils without scorching the fragrant herbs, yielding a crisp, balanced spirit suited for neat sipping or elevated cocktails.`,
      contentAm: `በባለዛፍ እያንዳንዱ የፊርማ ጂናችን ጠብታ ከኢትዮጵያ ለምለም ከፍተኛው የተሰበሰቡ በእጅ የተመረጡ እጽዋት የተዘጋጀ ነው። ባህላዊ የማጣራት ቴክኒኮችን ከአገር በቀል ኮራሪማ፣ የዱር ጁኒፐር ፍሬዎች እና በፀሐይ ከበሰሉ የሲትረስ ቅርፊቶች ጋር በማዋሃድ ንጹህ፣ መዓዛ ያለው እና ለእኛ ልዩ የሆነ ጣዕም እንፈጥራለን።\n\nአምራቾቻችን መዓዛ ያላቸውን እጽዋት ሳያቃጥሉ ረቂቅ የሆኑትን አስፈላጊ ዘይቶች ለማውጣት እያንዳንዱን የሙቀት መጠን በጥንቃቄ ይቆጣጠራሉ፣ ይህም ለንጹህ መጠጣት ወይም ለከፍተኛ ኮክቴሎች የሚስማማ ንጹህና ሚዛናዊ መንፈስ ይሰጣል።`,
      imageUrl: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/balezaf_blog_bg_green-VvU1YVwjlyPHJV2gYJlczTbYJ6iLwp.png',
      isPublished: true,
      authorId: adminUser?.id,
    },
    {
      title: 'A better highball starts with patience',
      titleAm: 'የተሻለ ሃይቦል በትዕግስት ይጀምራል',
      slug: 'a-better-highball-starts-with-patience',
      category: 'SERVE NOTES',
      categoryAm: 'የአቀራረብ ምክሮች',
      excerpt: 'A simple ritual for a fresh, balanced serve that lets every note in the bottle breathe.',
      excerptAm: 'በጠርሙሱ ውስጥ ያለው እያንዳንዱ መዓዛ እንዲተነፍስ የሚያደርግ ትኩስና ሚዛናዊ አቀራረብ ለማዘጋጀት ቀላል ስርዓት።',
      content: `The secret of an exceptional highball is temperature balance and pure effervescence. Fill a highball glass to the brim with clear, dense ice blocks. Pour 50ml of chilled Balezaf Gin or Vodka, gently roll the liquid over the ice, and top slowly with artisanal tonic water or soda.\n\nGarnish with a fresh twist of Ethiopian lime or sprig of rosemary. Never over-stir—allow the carbonation to marry the botanicals naturally.`,
      contentAm: `የላቀ ሃይቦል ምስጢር የሙቀት ሚዛን እና ንጹህ አረፋ ነው። የሃይቦል ብርጭቆን እስከ ጫፍ ድረስ በንጹህ፣ ጥቅጥቅ ባለ የበረዶ ኩቦች ይሙሉ። 50ml የቀዘቀዘ የባለዛፍ ጂን ወይም ቮድካ ያፈሱ፣ ፈሳሹን በበረዶው ላይ በለስላሳ ያንከባክቡ፣ ከዚያም በቀስታ በእጅ የተሰራ ቶኒክ ውሃ ወይም ሶዳ ይሙሉበት።\n\nበትኩስ የኢትዮጵያ ሎሚ ቁራጭ ወይም በሮዝሜሪ ቅርንጫፍ ያስውቡ። በጭራሽ ከመጠን በላይ አይቀላቅሉ—ካርቦናው ከእጽዋቱ ጋር በተፈጥሮ እንዲቀላቀል ይፍቀዱ።`,
      imageUrl: '',
      isPublished: true,
      authorId: adminUser?.id,
    },
    {
      title: 'Inside the new generation of Addis hospitality',
      titleAm: 'በአዲስ አበባ አዲሱ የእንግዳ ተቀባይነት ትውልድ ውስጥ',
      slug: 'inside-the-new-generation-of-addis-hospitality',
      category: 'PEOPLE & PLACE',
      categoryAm: 'ሰዎች እና ቦታ',
      excerpt: 'The bartenders, chefs, and hosts building a more generous drinks culture in Ethiopia.',
      excerptAm: 'በኢትዮጵያ የበለጠ ልግስና ያለው የመጠጥ ባህል የሚገነቡ ባርቴንደሮች፣ ሼፎች እና አስተናጋጆች።',
      content: `Addis Ababa is undergoing a vibrant gastronomic renaissance. Across cocktail lounges, boutique hotels, and cultural hubs, visionary beverage directors are celebrating local ingredients and homegrown spirits.\n\nWe spent an afternoon with the creative leaders shaping modern gatherings, discovering how Balezaf spirits anchor signature drinks that respect tradition while embracing contemporary mixology.`,
      contentAm: `አዲስ አበባ ደማቅ የጋስትሮኖሚ ህዳሴ እያሳየች ናት። በኮክቴል ሳሎኖች፣ በቡቲክ ሆቴሎች እና በባህላዊ ማዕከላት ራዕይ ያላቸው የመጠጥ ዳይሬክተሮች የአካባቢ ግብዓቶችን እና የአገር ውስጥ መንፈሶችን እያከበሩ ናቸው።\n\nዘመናዊ ስብሰባዎችን ከሚቀርጹ የፈጠራ መሪዎች ጋር አንድ ከሰዓት በኋላ አሳልፈናል፣ የባለዛፍ መንፈሶች ባህልን የሚያከብሩ እና ዘመናዊ ሚክሶሎጂን የሚቀበሉ የፊርማ መጠጦችን እንዴት እንደሚያጠናክሩ አወቅን።`,
      imageUrl: '',
      isPublished: true,
      authorId: adminUser?.id,
    },
  ]

  for (const blog of initialBlogs) {
    await prisma.blogPost.upsert({
      where: { slug: blog.slug },
      update: {
        titleAm: blog.titleAm,
        categoryAm: blog.categoryAm,
        excerptAm: blog.excerptAm,
        contentAm: blog.contentAm,
      },
      create: blog,
    })
  }
  console.log(`✅ Seeded ${initialBlogs.length} initial blog posts.`)

  // 3. Default Job Vacancies
  const initialJobs = [
    {
      title: 'Brand & Partnerships Manager',
      team: 'Growth · Addis Ababa',
      type: 'Full-time',
      location: 'Addis Ababa',
      description: 'Lead brand collaborations with top hospitality venues, cultural festivals, and creative partners across Ethiopia.',
      requirements: '3+ years experience in brand activation or luxury hospitality; outstanding storytelling, presentation, and negotiation skills.',
      status: 'OPEN' as const,
    },
    {
      title: 'Production Quality Lead',
      team: 'Distillery · Addis Ababa',
      type: 'Full-time',
      location: 'Addis Ababa',
      description: 'Ensure international spirits quality standards across botanical extraction, distillation, purity testing, and bottling.',
      requirements: 'Degree in Chemical Engineering, Food Science, or related field; hands-on distillery or beverage manufacturing experience.',
      status: 'OPEN' as const,
    },
    {
      title: 'Trade Marketing Associate',
      team: 'Commercial · Addis Ababa',
      type: 'Full-time',
      location: 'Addis Ababa',
      description: 'Work alongside regional distribution partners and venues to grow visibility, product displays, and staff tastings.',
      requirements: 'Experience in FMCG or beverage distribution; energetic communicator with strong project organization skills.',
      status: 'OPEN' as const,
    },
  ]

  for (const job of initialJobs) {
    const existing = await prisma.vacancy.findFirst({
      where: { title: job.title },
    })
    if (!existing) {
      const createdJob = await prisma.vacancy.create({
        data: {
          ...job,
          locations: [job.location || 'Addis Ababa'],
        },
      })

      // Seed a sample application for the first job
      if (job.title === 'Brand & Partnerships Manager') {
        await prisma.vacancyApplication.create({
          data: {
            vacancyId: createdJob.id,
            fullName: 'Abebe Tadesse',
            email: 'abebe.tadesse@example.com',
            phone: '+251 91 123 4567',
            coverLetter: 'I have 4 years of luxury hospitality management in Bole and would love to champion Balezaf across Addis venues.',
            resumeUrl: 'https://example.com/resumes/abebe-tadesse-cv.pdf',
            status: 'REVIEWING',
            languages: ['Amharic', 'English'],
            skills: ['brand activation', 'hospitality management'],
            uploadedFiles: [],
            workExperienceInformation: [],
          },
        })
      }
    }
  }
  console.log(`✅ Seeded default job vacancies and sample application.`)

  // 4. Product catalogue
  const products = readJson<any[]>('app/data/products.json')
  for (const [index, product] of products.entries()) {
    const data = productSeedData(product, index)
    await prisma.product.upsert({
      where: { id: product.id },
      update: data,
      create: { id: product.id, ...data },
    })
  }
  console.log(`✅ Seeded ${products.length} products.`)

  // 5. Events
  const events = readJson<any[]>('app/data/events.json')
  for (const [index, event] of events.entries()) {
    const data = eventSeedData(event, index)
    await prisma.event.upsert({
      where: { id: event.id },
      update: data,
      create: { id: event.id, ...data },
    })
  }
  console.log(`✅ Seeded ${events.length} events.`)

  // 6. Testimonials
  const testimonials = readJson<any[]>('app/data/testimonials.json')
  for (const [index, testimonial] of testimonials.entries()) {
    const data = testimonialSeedData(testimonial, index)
    await prisma.testimonial.upsert({
      where: { id: testimonial.id },
      update: data,
      create: { id: testimonial.id, ...data },
    })
  }
  console.log(`✅ Seeded ${testimonials.length} testimonials.`)

  // 7. Community story cards
  const communityStories = readJson<any[]>('app/data/community.json')
  const communityCount = await prisma.communityStory.count()

  if (communityCount === 0) {
    for (const [index, story] of communityStories.entries()) {
      await prisma.communityStory.create({
        data: {
          badgeEn: story.badgeEn || '',
          badgeAm: story.badgeAm || '',
          locationEn: story.locationEn || '',
          locationAm: story.locationAm || '',
          titleEn: story.titleEn || '',
          titleAm: story.titleAm || '',
          descriptionEn: story.descriptionEn || '',
          descriptionAm: story.descriptionAm || '',
          image: story.image || null,
          stats: Array.isArray(story.stats) ? story.stats : [],
          sortOrder: index,
        },
      })
    }
    console.log(`✅ Seeded ${communityStories.length} community story cards.`)
  } else {
    console.log('ℹ️ Skipped community story cards (already present).')
  }

  // 8. About page tabbed sections (heading + tabs + content card)
  const aboutSectionCount = await prisma.aboutSection.count()
  if (aboutSectionCount === 0) {
    const { ensureAboutSectionsSeeded } = await import('../server/utils/about-sections')
    await ensureAboutSectionsSeeded()
    console.log(`✅ Seeded ${await prisma.aboutSection.count()} About page sections.`)
  } else {
    console.log('ℹ️ Skipped About page sections (already present).')
  }

  // 9. About page timeline milestones
  const timelineCount = await prisma.aboutTimelineEntry.count()
  if (timelineCount === 0) {
    const { ensureAboutTimelineSeeded } = await import('../server/utils/about-timeline')
    await ensureAboutTimelineSeeded()
    console.log(`✅ Seeded ${await prisma.aboutTimelineEntry.count()} About timeline entries.`)
  } else {
    console.log('ℹ️ Skipped About timeline entries (already present).')
  }

  // 10. Demo inquiries (skipped in production unless explicitly enabled)
  const shouldSeedInquiries =
    process.env.SEED_DEMO_INQUIRIES === 'true' ||
    (process.env.SEED_DEMO_INQUIRIES !== 'false' && process.env.NODE_ENV !== 'production')

  if (shouldSeedInquiries) {
    const now = Date.now()
    const hoursAgo = (hours: number) => new Date(now - hours * 60 * 60 * 1000)

    const demoInquiries = [
      {
        id: 'demo-inquiry-order-1',
        name: 'Selamawit Bekele',
        email: 'selamawit.bekele@example.com',
        phone: '+251 91 234 5678',
        company: 'Hyatt Regency Addis',
        message:
          'We are refreshing our lobby bar menu and would like 24 bottles of the flagship gin plus 12 of the vodka for a launch weekend.',
        source: 'ORDER' as const,
        status: 'NEW' as const,
        orderArea: 'Addis Ababa · Bole',
        product: 'Balezaf Signature Gin',
        quantity: '36 bottles',
        assignedTo: null,
        notes: null,
        repliedAt: null,
        createdAt: hoursAgo(2),
        updatedAt: hoursAgo(2),
      },
      {
        id: 'demo-inquiry-home-1',
        name: 'Daniel Mekonnen',
        email: 'daniel.mekonnen@example.com',
        phone: '+251 92 345 6789',
        company: null,
        message:
          'I tasted Balezaf at a wedding in Entoto last month. Where can I buy a bottle in Addis, and do you deliver to Kazanchis?',
        source: 'HOME' as const,
        status: 'IN_PROGRESS' as const,
        orderArea: null,
        product: null,
        quantity: null,
        assignedTo: 'Balezaf Head Administrator',
        notes: 'Shared the retailer list and asked for a delivery address. Waiting on reply.',
        repliedAt: null,
        createdAt: hoursAgo(20),
        updatedAt: hoursAgo(6),
      },
      {
        id: 'demo-inquiry-contact-1',
        name: 'Hanna Girma',
        email: 'hanna.girma@example.com',
        phone: '+251 93 456 7890',
        company: 'Sheraton Addis Events',
        message:
          'We are planning a corporate gala in December and would like a tasting station with a brand ambassador. Can you send a proposal?',
        source: 'CONTACT' as const,
        status: 'RESPONDED' as const,
        orderArea: null,
        product: null,
        quantity: null,
        assignedTo: 'Events Team',
        notes: 'Proposal sent with two activation packages. Follow up on 20 Nov.',
        repliedAt: hoursAgo(28),
        createdAt: hoursAgo(52),
        updatedAt: hoursAgo(28),
      },
      {
        id: 'demo-inquiry-order-2',
        name: 'Yonas Tesfaye',
        email: 'yonas.tesfaye@example.com',
        phone: '+251 94 567 8901',
        company: 'The Lantern Lounge',
        message:
          'Opening a new cocktail bar in Piassa. Interested in a monthly wholesale allocation and staff training on the Balezaf range.',
        source: 'ORDER' as const,
        status: 'IN_PROGRESS' as const,
        orderArea: 'Addis Ababa · Piassa',
        product: 'Balezaf Full Range',
        quantity: '60 bottles / month',
        assignedTo: 'Commercial Team',
        notes: 'Requested trade licence and projected monthly volume. Site visit scheduled.',
        repliedAt: null,
        createdAt: hoursAgo(74),
        updatedAt: hoursAgo(30),
      },
      {
        id: 'demo-inquiry-contact-2',
        name: 'Marta Alemu',
        email: 'marta.alemu@example.com',
        phone: '+251 91 678 9012',
        company: 'Ethio Telecom Staff Events',
        message: 'Do you offer branded gift boxes for end-of-year staff awards? Looking for around 40 units.',
        source: 'CONTACT' as const,
        status: 'CLOSED' as const,
        orderArea: null,
        product: null,
        quantity: null,
        assignedTo: 'Commercial Team',
        notes: 'Order confirmed and delivered. Customer very happy with the custom ribbon.',
        repliedAt: hoursAgo(120),
        createdAt: hoursAgo(168),
        updatedAt: hoursAgo(96),
      },
      {
        id: 'demo-inquiry-home-2',
        name: 'Kalkidan Desta',
        email: 'kalkidan@example.com',
        phone: '+251 92 789 0123',
        company: null,
        message: 'I would love to visit the distillery with a small group. Do you run public tours on Saturdays?',
        source: 'HOME' as const,
        status: 'RESPONDED' as const,
        orderArea: null,
        product: null,
        quantity: null,
        assignedTo: 'Events Team',
        notes: 'Sent the tour calendar and reserved 4 places for the next Saturday session.',
        repliedAt: hoursAgo(48),
        createdAt: hoursAgo(60),
        updatedAt: hoursAgo(48),
      },
    ]

    for (const inquiry of demoInquiries) {
      const { id, ...data } = inquiry
      await prisma.inquiry.upsert({
        where: { id },
        update: data,
        create: { id, ...data },
      })
    }
    console.log(`✅ Seeded ${demoInquiries.length} demo inquiries.`)
  } else {
    console.log('ℹ️ Skipped demo inquiries (SEED_DEMO_INQUIRIES=false or NODE_ENV=production).')
  }

  console.log('🎉 Seeding completed successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
