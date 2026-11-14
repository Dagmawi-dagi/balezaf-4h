-- CreateEnum
CREATE TYPE "TestimonialType" AS ENUM ('CUSTOMER', 'EMPLOYEE');

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "volume" TEXT NOT NULL DEFAULT '750ml',
    "abv" TEXT NOT NULL DEFAULT '40% Vol.',
    "tagline" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "imageKey" TEXT NOT NULL DEFAULT 'gin',
    "imageUrl" TEXT,
    "color" TEXT NOT NULL DEFAULT '#52965b',
    "glowColor" TEXT NOT NULL DEFAULT 'rgba(82, 150, 91, 0.45)',
    "aroma" TEXT NOT NULL DEFAULT '',
    "palate" TEXT NOT NULL DEFAULT '',
    "finish" TEXT NOT NULL DEFAULT '',
    "serving" TEXT NOT NULL DEFAULT '',
    "isTopFlagship" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "place" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'UPCOMING EVENT',
    "text" TEXT NOT NULL,
    "image" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Published',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "testimonials" (
    "id" TEXT NOT NULL,
    "type" "TestimonialType" NOT NULL,
    "author" TEXT,
    "title" TEXT,
    "titleAm" TEXT,
    "establishment" TEXT,
    "establishmentAm" TEXT,
    "rating" INTEGER,
    "badge" TEXT,
    "initials" TEXT,
    "avatar" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "name" TEXT,
    "role" TEXT,
    "tenure" TEXT,
    "image" TEXT,
    "specialty" TEXT,
    "quote" TEXT NOT NULL,
    "quoteAm" TEXT,
    "highlights" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "testimonials_pkey" PRIMARY KEY ("id")
);

