# Balezaf Alcohol & Liquors Factory PLC

Company website and content/admin portal for Balezaf Alcohol & Liquors Factory PLC, an Ethiopian spirits producer based in Addis Ababa.

The site presents the product range, distillery story, journal, events, and careers, and includes an admin workspace for managing blog posts, job vacancies, applications, testimonials, products, events, and customer inquiries.

## Stack

- **Nuxt 4 / Vue 3** with SSR
- **Tailwind CSS 4**
- **Vueform** for forms
- **PostgreSQL** with **Prisma 6**
- **JWT + bcrypt** authentication
- **Nitro** server API routes under `server/api`

## Requirements

- Node.js 20+
- npm 10+
- PostgreSQL 14+

This repository uses **npm** exclusively. `package-lock.json` is the single lockfile; do not add a second package-manager lockfile. The committed `.npmrc` enables `legacy-peer-deps` so a clean `npm install` resolves the Nuxt/Vueform dependency graph.

## Local setup

```bash
npm install
cp .env.example .env
```

Set at least these values in `.env`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/balezaf?schema=public"
JWT_SECRET="a-long-random-secret"
NUXT_PUBLIC_SITE_URL="https://your-domain.example"
```

`NUXT_PUBLIC_SITE_URL` is optional locally but should be set in production so canonical links, Open Graph URLs, `robots.txt`, and `sitemap.xml` use the public domain.

Then prepare the database:

```bash
npx prisma generate
npx prisma migrate deploy   # fresh databases
npx prisma db push          # only for an existing schema during development
npm run prisma:seed         # optional demo content
npm run dev
```

The site runs at `http://127.0.0.1:3000`; the admin workspace is at `/admin`.

## Admin account

The seed script creates an admin from these optional environment variables:

```env
ADMIN_EMAIL="admin@balezaf.et"
ADMIN_PASSWORD="a-long-random-password"
```

If `ADMIN_PASSWORD` is omitted, the seed uses a development-only default and prints a warning. Do not use the default in production.

The seed also creates realistic demo inquiries (home, contact, and order sources across all workflow states) so the admin **Inquiries** tab is populated for demos. They are skipped automatically when `NODE_ENV=production`; force or suppress them with:

```env
SEED_DEMO_INQUIRIES=true   # include demo inquiries in production
SEED_DEMO_INQUIRIES=false  # always skip demo inquiries
```

Reset an existing password with:

```bash
npm run admin:reset-password -- admin@balezaf.et "a-new-long-password"
```

New admin/editor accounts can be created through `POST /api/auth/register` while authenticated as an admin.

## Applicant file uploads

Applicant files are stored on the server’s filesystem by default:

```text
./.data/uploads
```

Override this with `UPLOAD_DIR`. Files are **not** publicly served. Admin users download them through the authenticated route:

```text
GET /api/uploads/:fileId
```

Limits:

- 5 files per application
- 10 MB per file
- 25 MB total per application
- Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG, WEBP

For a serverless deployment (for example Vercel), replace the local storage helper with S3-compatible object storage. Local disk writes are not durable on serverless platforms.

## Database

The Prisma schema is in `prisma/schema.prisma`.

```bash
npx prisma migrate dev --name <name>   # create a migration during development
npx prisma migrate deploy              # apply migrations in production
npx prisma studio                      # inspect data
```

## Production

```bash
npm install
npm run build
```

Start the server with the required environment variables exported:

```bash
set -a
source .env
set +a
node .output/server/index.mjs
```

The built server does **not** load `.env` automatically. Make sure the deployment platform injects `DATABASE_URL`, `JWT_SECRET`, and `UPLOAD_DIR` (if used).

## Project layout

```text
app/
  pages/          Public pages and /admin
  components/     Header, footer, product and hero components
  composables/    Auth, products, events, testimonials, language, feedback
  locales/        English and Amharic translations
  data/           Seed content (products, events, testimonials)
server/
  api/            Auth, blog, vacancy, application, upload, content APIs
  routes/         Nitro routes, including the real-time `/_ws` socket
  utils/          Prisma, JWT, auth, upload storage, inquiry broadcast
prisma/
  schema.prisma   Database models
  migrations/     Database migration history
  seed.ts         Demo data
```

## Customer inquiries and real-time notifications

Contact-page, home-page, and order-form submissions are stored in PostgreSQL and shown in the admin **Inquiries** tab. Public submissions use `POST /api/inquiries`; listing, updates, and deletion require an admin session.

The admin workspace connects to a WebSocket at `/_ws` while an administrator is signed in. When a new inquiry is saved, connected admin sessions receive an immediate toast notification and the inquiry is added to the table without a page refresh. The socket requires the `balezaf_token` admin cookie and rejects unauthenticated upgrade requests.

Admins can also:

- Enable browser notifications and an alert tone for new inquiries (per device, stored in `localStorage`).
- Assign an inquiry to a person or team and keep internal follow-up notes.
- Mark an inquiry as responded, which records `repliedAt`.
- Filter by status and source, and export the filtered list to CSV.

Real-time events are held in process memory, so they work on a single server instance. Running multiple app instances requires a shared pub/sub adapter such as Redis.

## Events, SEO, and discovery

Published events are managed in the admin **Events** tab and appear on the public `/events` page, the journal, and the home page. The site also provides:

- `robots.txt` with the admin and API paths disallowed
- `sitemap.xml` covering the main public pages
- Canonical URLs and Open Graph/Twitter metadata through `usePageSeo`
- JSON-LD structured data for the events listing

Set `NUXT_PUBLIC_SITE_URL` so all generated URLs point at the production domain.

## Page content management

The public **Community** page and the **Manufacturing Lifecycle** / **Objective, Vision & Purpose** tabs on the About page are managed from the admin workspace, so edits appear on the live site without a redeploy.

### Community Page (`/admin` → Community Page)

The Community page is a database-backed list of **Initiative Story Cards**, following the same pattern as Blog posts and Events:

- **Table** (`prisma/schema.prisma`): `community_stories` — one row per story card, with bilingual title, badge, location, description, image, impact statistics, `sortOrder`, and `isPublished`.
- **API**:
  - `GET /api/community` — public list of published story cards
  - `GET /api/community?all=true` — admin view, including unpublished cards
  - `POST /api/community` — create a story card
  - `PUT|DELETE /api/community/:id` — update/delete a story card
  - `POST /api/community/reset` — restore the bundled defaults
- **Defaults**: `app/data/community.json`. The table is seeded from this file the first time the list is requested (or via `npm run prisma:seed`).

Admins can create as many story cards as needed, and edit, reorder, or remove them. Each field is edited per language with the English / አማርኛ toggle, and **Save All Changes** writes both languages to the database.

The community hero copy (eyebrow, title, description, CTA labels) is edited from **Languages (JSON)** in the admin workspace. The hero statistics are hard-coded in `app/pages/community.vue`.

### About Page Sections (`/admin` → About Lifecycle)

The tabbed sections on the About page are database-backed and fully dynamic. Each row is one **heading + tabs + content card** section:

- **Table** (`prisma/schema.prisma`): `about_sections` — bilingual `content` JSON, a `variant` (`process` or `principles`), `sortOrder`, and `isPublished`.
- **API**:
  - `GET /api/about-sections` — public list of published sections
  - `GET /api/about-sections?all=true` — admin view, including drafts
  - `POST /api/about-sections` — create a section
  - `PUT|DELETE /api/about-sections/:id` — update/delete a section
  - `POST /api/about-sections/reset` — restore the defaults
- **Defaults**: generated from the current locale bundle (`about.lifecycle` and `about.pillars`) the first time the table is populated, so existing content is preserved. `npm run prisma:seed` also seeds it.

Admins can create **as many sections as needed**, and edit, reorder, or remove them. Each section has:

- Section heading (eyebrow, title, italic title, subtitle)
- Card and navigation labels (stage/standards heading, previous/next, "of", blueprint title/description, link label + URL)
- Any number of tabs (step, tab label, category, title, summary, description, tag, bullet list, and metrics)
- A layout variant: **Process** (standards + technical metric strip) or **Principles** (highlights + per-tab metrics)

Each field is edited per language with the English / አማርኛ toggle. Tabs, ordering, and layout are shared between languages. The public `/about` page renders every published section in order.
