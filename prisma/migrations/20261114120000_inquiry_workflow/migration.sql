-- AlterTable
ALTER TABLE "inquiries" ADD COLUMN     "assignedTo" TEXT,
ADD COLUMN     "notes" TEXT,
ADD COLUMN     "repliedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "inquiries_assignedTo_idx" ON "inquiries"("assignedTo");

