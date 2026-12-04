# Balezaf Alcohol & Liquors Factory PLC

Company website and admin workspace for an Ethiopian spirits producer based in Addis Ababa. The public site presents products, the distillery story, community work, journal posts, events, and careers. The `/admin` workspace manages all of that content plus customer inquiries and job applications.

## Stack

- **Nuxt 4 / Vue 3** with SSR and Nitro server routes
- **Tailwind CSS 4** for styling
- **Vueform** for forms
- **MySQL 8** with **Prisma 6**
- **JWT + bcrypt** authentication (HttpOnly cookie `balezaf_token`)
- **WebSocket** (`/_ws`) for real-time admin notifications

This repository uses **npm** only. `package-lock.json` is the single lockfile, and `.npmrc` sets `legacy-peer-deps` for the Nuxt/Vueform dependency graph.

## Requirements

- Node.js 20+
- npm 10+
- MySQL 8 (or MariaDB 10.5+)

## Local setup

```bash
npm install
cp .env.example .env
```

Set these in `.env` (the separate format is also what Plesk/hosting panels expose):

```env
DB_HOST="127.0.0.1"
DB_PORT="3307"            # project-local dev database; use 3306 for a system/server MySQL
DB_NAME="balezaf"
DB_USER="balezaf"
DB_PASSWORD="balezaf_dev"

JWT_SECRET="a-long-random-secret"
NUXT_PUBLIC_SITE_URL="http://localhost:3000"   # public origin in production
```

A single `DATABASE_URL` is still supported as a fallback:

```env
# DATABASE_URL="mysql://balezaf:balezaf_dev@127.0.0.1:3307/balezaf"
```

Optional:

```env
UPLOAD_DIR="/var/lib/balezaf/uploads"   # defaults to ./.data/uploads
ADMIN_EMAIL="admin@balezaf.et"
ADMIN_PASSWORD="a-long-random-password"
SEED_DEMO_INQUIRIES=true                # force demo inquiries on/off
```

### Local MySQL development

No system MySQL credentials? Run a project-local, user-owned MySQL-compatible (MariaDB) instance. It uses port `3307`, keeps data in `~/tmp/balezaf-mysql`, and is created from `.env`. The same data directory can be shared by `npm run dev`; it is separate from any system MySQL on `3306`.

```bash
npm install
cp .env.example .env        # then edit DB_* as above; local dev defaults are in the generated .env

npm run db:dev:setup        # init local DB + run prisma migrate deploy + seed
npm run db:dev:start        # (re)start the local DB later
npm run db:dev:stop         # stop it
npm run db:dev:status       # check status
npm run db:info             # verify Prisma can connect
```

`npm run db:dev:setup` creates the `balezaf` database, a `balezaf` user, applies `prisma/migrations`, and seeds demo content. The seeded local admin is `admin@balezaf.et` / `BalezafDev123!` (override with `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`, then reseed or run `npm run admin:reset-password`).

Then start the app:

```bash
npm run dev
```

To use your own MySQL 8 / MariaDB server instead, point `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` at it and run `npm run prisma:migrate && npm run prisma:seed`. You can also override the local DB location with `DEV_DB_DATA_DIR`.

### Prepare the database and start the app

```bash
npm run prisma:generate
npm run prisma:migrate      # prisma migrate deploy
npm run prisma:seed         # optional demo content + admin account
npm run dev
```

The site runs at `http://127.0.0.1:3000`; the admin workspace is at `/admin`.

If `ADMIN_PASSWORD` is omitted, the seed uses a development-only default and prints a warning. Reset a password with:

```bash
npm run admin:reset-password -- admin@balezaf.et "a-new-long-password"
```

## Project structure

```text
app/
  pages/          Public routes (index, about, products, events, news, blog,
                  community, careers, contact, order, post-vacancy) and admin.vue
  components/     Shared UI, public sections, and admin editors
  composables/    Client data/auth patterns (useProducts, useEvents, useAuth, ...)
  locales/        en.json and am.json translation defaults
  data/           Bundled fallback/seed content (products, events, testimonials, community)
  assets/         Product images and global CSS
server/
  api/            REST endpoints grouped by resource
  routes/         robots.txt, sitemap.xml, and the /_ws socket
  utils/          Prisma, auth/JWT, uploads, content mapping, site settings
prisma/
  schema.prisma   Database models
  migrations/     Migration history
  seed.ts         Demo/admin seeding
public/           Favicons, fonts, static images
```

Data flows in one direction: **page → composable → API route → Prisma → MySQL**, with admin editors writing back through the same composables.

## Feature development workflow

Use this path when adding or changing a content feature.

1. **Model it in Prisma** — add fields/models to `prisma/schema.prisma`, then create a migration:

   ```bash
   npx prisma migrate dev --name <feature_name>
   npm run prisma:generate
   ```

   Use bilingual pairs (`title` / `titleAm`, etc.) for user-facing text and `sortOrder` / `isPublished` where the admin needs ordering or drafts.

2. **Add server mapping helpers** — normalize and validate request bodies in `server/utils/content.ts` or a resource-specific util (for example `community.ts`, `about-sections.ts`). Trim, clamp lengths, and default missing values here.

3. **Create the API routes** in `server/api/<resource>/`:
   - `index.get.ts` — list; return published rows publicly, all rows when `?all=true` and the caller is an admin.
   - `index.post.ts` — create; call `requireAdmin`, validate, return `{ success, data }`.
   - `[id].put.ts` / `[id].delete.ts` — update/delete.
   - `reset.post.ts` — restore bundled defaults when the feature has seed JSON.

   Guard admin-only routes with `requireAdmin(event)` from `server/utils/auth.ts`. Validate that at least one language is filled on both client and server.

4. **Add a composable** in `app/composables/use<Feature>.ts`:
   - Wrap `useAsyncData` for SSR-friendly reads.
   - Fall back to `app/data/<feature>.json` if the API is unreachable.
   - Expose `refresh`, `add*`, `update*`, `delete*`, and optionally `reset*`.
   - Include a `localize*` helper that picks Amharic with an English fallback.

5. **Build the public UI** in `app/pages/` and `app/components/`. Render through the composable so admin edits appear without a redeploy. Use `usePageSeo` for title, description, canonical URL, and Open Graph tags.

6. **Wire up the admin editor**:
   - Add the tab name to `tabs` in `app/pages/admin.vue` and render its editor with `v-else-if="activeTab === '<Tab>'"`.
   - Use the existing `Admin*Editor.vue` pattern: list rows, create/edit modal, English/አማርኛ toggle (`AdminLangToggle.vue`), and at-least-one-language validation.
   - Emit `notify` for toasts and `changed` when counts need refreshing.
   - Keep destructive actions behind `confirm()`.

7. **Seed defaults** — put initial content in `app/data/<feature>.json`, import it in `prisma/seed.ts`, and expose a reset route so admins can restore it. Some resources also seed lazily on first read.

8. **Verify** — run `npm run build`. The build covers type checking, SSR, and Nitro route compilation.

### Quick example: adding a "Partners" feature

`Partners` table in `schema.prisma` → `server/api/partners/` CRUD → `usePartners.ts` → `/partners` page → `AdminPartnersEditor.vue` + a `Partners` tab in `admin.vue` → `app/data/partners.json` + seed.

## Localization

- Translation defaults live in `app/locales/en.json` and `app/locales/am.json`.
- Admin overrides are stored in the `site_settings` table and deep-merged over the bundled defaults by `useLanguage`.
- Editors are available under **Languages (JSON)** in the admin workspace.
- Database content uses paired columns (`title` / `titleAm`) or bilingual JSON (`content.en` / `content.am`). The UI always falls back to the other language when one is empty.

## Admin workspace

The sidebar is fixed to the left and scrolls independently. Tabs:

**Products · Testimonials · Overview · Events · Blog posts · Job vacancies · Applications · Orders · Contacts · Community · About-us · Timeline · Site Settings · Languages (JSON)**

- **Community** shows the live story count in the sidebar. Story cards are managed in `AdminCommunityEditor.vue`.
- **About-us** manages the About page sections in `AdminLifecycleEditor.vue`. Sections always use the **Principles** layout (highlights + metrics); there is no layout selector.
- **Timeline** manages the About page milestone timeline in `AdminTimelineEditor.vue`. Entries support bilingual year/title/description, arrow-button reordering, drafts, and a reset to defaults.
- **Orders**, **Contacts**, and **Applications** show live unread badges and receive WebSocket notifications.

## Inquiries and real-time notifications

Public contact, home, and order submissions go to `POST /api/inquiries` and are stored in MySQL. Admin sessions connect to `/_ws`, which requires the `balezaf_token` cookie. New inquiries appear immediately with a toast, and admins can enable browser notifications and an alert tone per device.

The event bus is in-process memory, so multiple app instances would need a shared adapter such as Redis.

## Applicant uploads

Files are stored on disk at `./.data/uploads` by default (`UPLOAD_DIR` overrides this). They are not publicly served; admins download them through `GET /api/uploads/:fileId`.

Limits: 5 files per application, 10 MB per file, 25 MB total. Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG, WEBP. Serverless deployments should replace local disk storage with S3-compatible storage.

## Authentication

- `POST /api/auth/login` sets the HttpOnly `balezaf_token` cookie.
- `GET /api/auth/me` returns the current user, including `avatar`.
- `PUT /api/auth/profile` updates name, password, and profile picture.
- `POST /api/auth/register` creates admin/editor accounts and requires an admin session.
- `POST /api/auth/logout` clears the cookie.

## Production

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run build
node .output/server/index.mjs
```

The server reads `.env` from the project root at startup, but never overrides variables already injected by the platform. With separate database values, set `DB_HOST`, `DB_PORT` (default `3306`), `DB_NAME`, `DB_USER`, and `DB_PASSWORD`. `DATABASE_URL` is used only when the separate values are missing.

### Plesk

Set **Node.js → Application root** to the project directory (the one containing `package.json`). Set **Document root** to the same directory, and **Application startup file** to `.output/server/index.mjs` (or run `npm start`).

In **Node.js → Environment variables**, add:

```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=BALF
DB_USER=BALF
DB_PASSWORD=your-database-password
JWT_SECRET=a-long-random-secret
NUXT_PUBLIC_SITE_URL=https://your-domain.example
```

Run `npm install`, `npm run prisma:migrate`, and `npm run build`, then restart the Node.js app. If Plesk does not expose the variables to SSH, create a `.env` file with the same keys for the CLI commands; the running app reads Plesk's process environment and falls back to that `.env` file.

Plesk log location for the 500: **Logs** in the Node.js panel, or `~/.npm/_logs` for install failures. A `JWT_SECRET` is required in production, and the database user needs full rights on the `BALF` database (Plesk grants this when you attach the user to the database).

#### Troubleshooting the database connection

Run the diagnostic first:

```bash
npm run db:info
```

It prints the resolved host, port, database, and user, then tries the Prisma connection. On failure it retries with the `mysql` client so the raw server message is visible.

Common MySQL errors:

**`P1000: Authentication failed` or `ERROR 1045 (28000): Access denied`**

The user name or password is wrong. In **Plesk → Databases → BALF → Users**, reset the password and make sure the user is attached to `BALF`. Put the same value in `.env` and in **Node.js → Environment variables**.

**`P1001: Can't reach database server` or `ECONNREFUSED`**

MySQL is not listening on that host/port. Confirm the port (`3306` by default) and try `DB_HOST=127.0.0.1` instead of `localhost`.

**`P1003: Database does not exist`**

Create the database in **Plesk → Databases**, then set `DB_NAME` to the exact name (case-sensitive on some setups).

**`P1010` / `P1014` on MySQL**

Usually means the database name and user name are mismatched or the user has no privileges. `npm run db:info` shows both values. The database name is the container (for example `BALF`), while the user is the login (often also `BALF` in Plesk).

**Migration fails with a provider mismatch**

This project's migration history is MySQL-only. If you are reusing an old PostgreSQL database directory, remove the database (or the old `_prisma_migrations` table) and run `npm run prisma:migrate` again. The baseline migration creates all tables from scratch.

> Moving an existing PostgreSQL deployment to MySQL? Back up the PostgreSQL data first. `prisma migrate deploy` creates empty MySQL tables; copy content across with a script or re-seed with `npm run prisma:seed`.
