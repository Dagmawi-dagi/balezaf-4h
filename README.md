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

## Current known gaps

- Applicant uploads use local disk storage by default; serverless deployments should configure S3-compatible storage.
- There is no automated test suite or CI workflow yet.
- Real-time inquiry events are single-instance only; multi-instance deployments need Redis or another pub/sub adapter.
