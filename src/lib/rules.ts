/** Field rules. They repeat the backend's, so that errors appear before anything is sent. */
import { z } from "zod";

import { COMMON_PASSWORDS } from "./common-passwords";

const EMAIL_INSIDE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const ADDRESS =
  /(https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(com|org|net|edu|gov|io|et|info|co|me|app|dev)\b/i;
const PHONE_CANDIDATE = /(?<![\d,.])\+?\(?\d[\d\s().-]{7,}\d/g;
const GROUPED_NUMBER = /^\d{1,3}([ ,.]\d{3})+$/;
const YEARS = /^(19|20)\d{2}\D+(19|20)\d{2}$/;
const DATE = /^(19|20)\d{2}-\d{2}-\d{2}/;

function isPhone(candidate: string): boolean {
  const text = candidate.trim();
  if (GROUPED_NUMBER.test(text) || YEARS.test(text) || DATE.test(text)) return false;
  const digits = text.replace(/\D/g, "").length;
  return digits >= 9 && digits <= 15;
}

export function containsContactDetails(value: string): boolean {
  return (
    EMAIL_INSIDE.test(value) ||
    ADDRESS.test(value) ||
    [...value.matchAll(PHONE_CANDIDATE)].some((match) => isPhone(match[0]))
  );
}

export function text(minimum: number, maximum: number) {
  const range = `Enter ${minimum} to ${maximum.toLocaleString("en-US")} characters.`;
  return z
    .string()
    .trim()
    .normalize("NFC")
    .min(minimum, minimum <= 1 ? "Enter a value." : range)
    .max(maximum, `Use at most ${maximum.toLocaleString("en-US")} characters.`);
}

const NO_CONTACT =
  "Remove contact details. Email addresses, links and phone numbers are not allowed here.";

/** Text that the other party will read (FR-015). */
export const sharedText = (minimum: number, maximum: number) =>
  text(minimum, maximum).refine((value) => !containsContactDetails(value), NO_CONTACT);

export const optionalSharedText = (maximum: number) => sharedText(0, maximum);

export const reason = text(20, 500);
export const sharedReason = sharedText(20, 500);

export const email = text(1, 254).regex(
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  "Enter a valid email address, such as name@example.com.",
);

export const TOO_COMMON_PASSWORD =
  "This password is one of the most common ones. Choose something harder to guess.";
export const PASSWORD_HAS_IDENTITY = "Do not use your name or email address in the password.";

export const newPassword = z
  .string()
  .min(8, "Use 8 to 64 characters.")
  .max(64, "Use 8 to 64 characters.")
  .regex(/\p{L}/u, "Use at least one letter and one digit.")
  .regex(/\d/, "Use at least one letter and one digit.")
  .refine((value) => !COMMON_PASSWORDS.has(value.toLowerCase()), TOO_COMMON_PASSWORD);

/**
 * Whether the password contains the name or the first part (before @) of the email address. Parts
 * shorter than four characters are ignored, so a common short word does not refuse a fine password.
 * The name and email are known only in the forms that ask for them, so this is checked there.
 */
export function passwordHasIdentity(
  password: string,
  identity: { fullName: string; email: string },
): boolean {
  const lowered = password.toLowerCase();
  const local = identity.email.split("@", 1)[0]?.toLowerCase() ?? "";
  const candidates = new Set([
    local,
    ...`${identity.fullName.toLowerCase()} ${local}`.split(/[^a-z0-9]+/),
  ]);
  return [...candidates].some((token) => token.length >= 4 && lowered.includes(token));
}

/** Adds the name/email issue on the password field. Use in a form that has all three. */
export function checkPasswordIdentity(
  data: { password: string; fullName: string; email: string },
  context: z.RefinementCtx,
): void {
  if (passwordHasIdentity(data.password, data)) {
    context.addIssue({ code: "custom", message: PASSWORD_HAS_IDENTITY, path: ["password"] });
  }
}

export const wholeNumber = (minimum: number, maximum: number) =>
  z.coerce
    .number<string | number>(`Enter a whole number from ${minimum} to ${maximum}.`)
    .int(`Enter a whole number from ${minimum} to ${maximum}.`)
    .min(minimum, `Enter a whole number from ${minimum} to ${maximum}.`)
    .max(maximum, `Enter a whole number from ${minimum} to ${maximum}.`);
