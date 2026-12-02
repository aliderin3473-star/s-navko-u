-- AlterTable
ALTER TABLE "public"."MockExam" ADD COLUMN     "ownerId" TEXT;

-- AlterTable
ALTER TABLE "public"."StudyTask" ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'TOPIC';

-- CreateIndex
CREATE INDEX "MockExam_examId_ownerId_idx" ON "public"."MockExam"("examId", "ownerId");

-- AddForeignKey
ALTER TABLE "public"."MockExam" ADD CONSTRAINT "MockExam_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Note" ADD CONSTRAINT "Note_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "public"."Topic"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Flashcard" ADD CONSTRAINT "Flashcard_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "public"."Topic"("id") ON DELETE SET NULL ON UPDATE CASCADE;
