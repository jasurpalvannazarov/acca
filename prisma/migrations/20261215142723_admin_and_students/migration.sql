-- CreateEnum
CREATE TYPE "Role" AS ENUM ('admin', 'student');

-- AlterTable
ALTER TABLE "courses" ADD COLUMN     "shared" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'student';

-- FEAT-14: the existing (first) account becomes the admin.
UPDATE "user" SET "role" = 'admin'
WHERE "id" = (SELECT "id" FROM "user" ORDER BY "createdAt" ASC LIMIT 1);

-- FEAT-14: the seeded bank courses (they carry seeded titles) are shared; the seed keeps this up to date.
UPDATE "courses" SET "shared" = true WHERE "title_i18n" IS NOT NULL;
