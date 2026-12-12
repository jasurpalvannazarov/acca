-- AlterEnum
ALTER TYPE "ExamKind" ADD VALUE 'TOPIC_TEST';

-- AlterTable
ALTER TABLE "modules" ADD COLUMN     "part" INTEGER;
