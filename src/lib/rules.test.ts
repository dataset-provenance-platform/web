import { describe, expect, it } from "vitest";

import {
  containsContactDetails,
  email,
  newPassword,
  passwordHasIdentity,
  sharedText,
} from "./rules";

describe("contact details (FR-015)", () => {
  it.each([
    "Write to someone@example.com for the files",
    "Collected from https://example.com/archive",
    "News from www.example.com",
    "Call +251 91 123 4567 before you publish",
    "Call me on 0911 234 567",
  ])("finds them in: %s", (value) => expect(containsContactDetails(value)).toBe(true));

  it.each([
    "Holds 1,250,000 words from 2019 - 2021, exported on 2021-05-03.",
    "የአማርኛ ዜና ምድብ 1 250 000",
    "ISBN 13. Version 2.1 of the data",
  ])("allows: %s", (value) => expect(containsContactDetails(value)).toBe(false));
});

describe("field rules (UI-4)", () => {
  it("trims before it measures", () => {
    expect(sharedText(5, 200).safeParse("   ዜና   ").success).toBe(false);
    expect(sharedText(5, 200).parse("  የአማርኛ ዜና ")).toBe("የአማርኛ ዜና");
  });

  it.each(["short1", "onlyletters", "1234567890", `${"x".repeat(64)}1`, "password1", "abcd1234"])(
    "refuses the password %s",
    (value) => expect(newPassword.safeParse(value).success).toBe(false),
  );

  it("accepts letters of any script in a password", () => {
    expect(newPassword.safeParse("የይለፍቃልቁጥር12").success).toBe(true);
  });

  it("spots the name or the first part of the email in a password", () => {
    const identity = { fullName: "Hermela Andargie", email: "hermela@example.com" };
    expect(passwordHasIdentity("hermela-2026", identity)).toBe(true);
    expect(passwordHasIdentity("andargie-9x", identity)).toBe(true);
    expect(passwordHasIdentity("correct-horse-1", identity)).toBe(false);
  });

  it("checks email addresses", () => {
    expect(email.safeParse("name@example.com").success).toBe(true);
    expect(email.safeParse("name@example").success).toBe(false);
  });
});
