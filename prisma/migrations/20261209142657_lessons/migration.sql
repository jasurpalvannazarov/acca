-- CreateTable
CREATE TABLE "module_lessons" (
    "id" TEXT NOT NULL,
    "module_id" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "module_lessons_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "module_lessons_module_id_locale_key" ON "module_lessons"("module_id", "locale");

-- AddForeignKey
ALTER TABLE "module_lessons" ADD CONSTRAINT "module_lessons_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;
