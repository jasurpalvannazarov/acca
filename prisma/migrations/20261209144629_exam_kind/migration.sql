-- CreateEnum
CREATE TYPE "ExamKind" AS ENUM ('MOCK', 'SECTION_TEST');

-- AlterTable
ALTER TABLE "mock_exams" ADD COLUMN     "kind" "ExamKind" NOT NULL DEFAULT 'MOCK';
