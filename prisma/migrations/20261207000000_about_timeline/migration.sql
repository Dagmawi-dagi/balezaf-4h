-- CreateTable
CREATE TABLE "about_timeline_entries" (
    "id" TEXT NOT NULL,
    "yearEn" TEXT NOT NULL DEFAULT '',
    "yearAm" TEXT NOT NULL DEFAULT '',
    "titleEn" TEXT NOT NULL DEFAULT '',
    "titleAm" TEXT NOT NULL DEFAULT '',
    "descriptionEn" TEXT NOT NULL,
    "descriptionAm" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "about_timeline_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "about_timeline_entries_sortOrder_idx" ON "about_timeline_entries"("sortOrder");
