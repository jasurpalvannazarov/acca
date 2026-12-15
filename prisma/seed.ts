// Loads the original FA and FR question banks (prisma/data) for the admin account; students share it (FEAT-14).
// `npm run seed` — fails when no account exists; `npm run seed -- --if-account` skips quietly instead (deploys).
import "dotenv/config";
import { BankInvalidError, NoAccountError, seedQuestionBank } from "@/features/question-bank/service";
import { db } from "@/lib/db";

async function main(): Promise<number> {
  const optional = process.argv.includes("--if-account");
  try {
    const summaries = await seedQuestionBank();
    for (const s of summaries) {
      const locked = s.lockedMocks > 0 ? ` (${s.lockedMocks} with attempts kept their questions)` : "";
      console.log(
        `Seeded ${s.course}: ${s.questions} questions, ${s.cases} cases, ${s.mocks} mock exams, ${s.sectionTests} section, part and topic tests, ${s.translatedMocks} translations${locked}`,
      );
    }
    return 0;
  } catch (error) {
    if (error instanceof NoAccountError) {
      console.log(error.message);
      return optional ? 0 : 1;
    }
    if (error instanceof BankInvalidError) {
      console.error(error.message);
      return 1;
    }
    throw error;
  } finally {
    await db.$disconnect();
  }
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error("Seed failed:", error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
