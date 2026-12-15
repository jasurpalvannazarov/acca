-- AlterEnum
ALTER TYPE "QuestionType" ADD VALUE 'PROFORMA';

-- AlterTable
ALTER TABLE "exam_answers" ADD COLUMN     "row_answers" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "question_translations" ADD COLUMN     "proforma" JSONB;

-- AlterTable
ALTER TABLE "questions" ADD COLUMN     "proforma" JSONB;
