-- CreateTable
CREATE TABLE "about_sections" (
    "id" TEXT NOT NULL,
    "variant" TEXT NOT NULL DEFAULT 'process',
    "content" JSONB NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "about_sections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "about_sections_sortOrder_idx" ON "about_sections"("sortOrder");
