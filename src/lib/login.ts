/**
 * FEAT-14: students sign in with a short login (e.g. "diyorbek937") instead of an email. Better Auth signs in by email,
 * so a login is stored as an address on the reserved `.invalid` domain (RFC 2606: it can never receive mail). The
 * admin keeps signing in with a real email. Used by the sign-in form (browser) and the admin feature (server).
 */
export const STUDENT_LOGIN_DOMAIN = "students.invalid";

/** 3–32 characters: lower-case letters, digits, ".", "_" or "-", starting with a letter or digit. */
export const LOGIN_PATTERN = /^[a-z0-9][a-z0-9._-]{2,31}$/;

/** What the sign-in field holds → the email Better Auth knows: an email stays as it is, a login gets the domain. */
export function loginToEmail(loginOrEmail: string): string {
  const value = loginOrEmail.trim().toLowerCase();
  return value.includes("@") ? value : `${value}@${STUDENT_LOGIN_DOMAIN}`;
}

/** The stored email → what a person types to sign in: the login for students, the email otherwise. */
export function displayLogin(email: string): string {
  const suffix = `@${STUDENT_LOGIN_DOMAIN}`;
  return email.endsWith(suffix) ? email.slice(0, -suffix.length) : email;
}
