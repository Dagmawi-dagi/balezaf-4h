-- Bilingual content columns for products, events, and blog posts.

ALTER TABLE "products"
    ADD COLUMN "nameAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "categoryAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "volumeAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "abvAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "taglineAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "noteAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "aromaAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "palateAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "finishAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "servingAm" TEXT NOT NULL DEFAULT '';

ALTER TABLE "events"
    ADD COLUMN "titleAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "dateAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "placeAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "categoryAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "textAm" TEXT NOT NULL DEFAULT '';

ALTER TABLE "blog_posts"
    ADD COLUMN "titleAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "categoryAm" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "excerptAm" TEXT,
    ADD COLUMN "contentAm" TEXT;
