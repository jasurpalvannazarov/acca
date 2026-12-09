-- AlterTable
ALTER TABLE "courses" ADD COLUMN     "title_i18n" JSONB;

-- AlterTable
ALTER TABLE "mock_exams" ADD COLUMN     "title_i18n" JSONB;

-- AlterTable
ALTER TABLE "modules" ADD COLUMN     "title_i18n" JSONB;

-- CreateTable
CREATE TABLE "question_translations" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "prompt" TEXT NOT NULL,
    "explanation" TEXT,
    "model_answer" TEXT,
    "marking_guide" JSONB,
    "common_mistakes" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "question_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "option_translations" (
    "id" TEXT NOT NULL,
    "option_id" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "text" TEXT NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "option_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_translations" (
    "id" TEXT NOT NULL,
    "case_id" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "title" TEXT NOT NULL,
    "scenario" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "case_translations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "question_translations_question_id_locale_key" ON "question_translations"("question_id", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "option_translations_option_id_locale_key" ON "option_translations"("option_id", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "case_translations_case_id_locale_key" ON "case_translations"("case_id", "locale");

-- AddForeignKey
ALTER TABLE "question_translations" ADD CONSTRAINT "question_translations_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "option_translations" ADD CONSTRAINT "option_translations_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "question_options"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_translations" ADD CONSTRAINT "case_translations_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "question_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
