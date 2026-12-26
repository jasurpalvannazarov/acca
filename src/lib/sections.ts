/**
 * Sections the developer can turn off without deleting their code.
 *
 * Students (FEAT-14): turned off by the developer on 2026-12-26 ("we add it back when I say"). While it is off the
 * menu item is gone, /admin/users… answer Not found and the admin actions refuse. Turn it back on by setting
 * `STUDENTS_SECTION=on` in the environment (the e2e suite does, to keep FEAT-14 covered).
 */
export function studentsSectionOn(source: Record<string, string | undefined> = process.env): boolean {
  return source.STUDENTS_SECTION === "on";
}
