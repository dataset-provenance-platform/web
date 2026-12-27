import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

/** Accounts of the local installation, as `api/deploy/setup.py` created them. */
const file = process.env.PLATFORM_ENV_FILE ?? resolve(__dirname, "../../../api/deploy/.env");

const stored = Object.fromEntries(
  readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => /^[A-Z0-9_]+=/.test(line))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
);

export const settings = {
  address: process.env.WEB_URL ?? `http://127.0.0.1:${stored.WEB_PORT}`,
  admin: { email: stored.ADMIN_EMAIL!, password: stored.ADMIN_PASSWORD! },
  owner: (number: number) => ({
    email: `owner${number}@example.com`,
    password: stored.DEMO_PASSWORD!,
  }),
};

/** The workflow test leaves its researcher here, whose requests and jobs the page test opens. */
const researcherFile = resolve(__dirname, "../.state/researcher.json");

export function saveResearcher(account: { email: string; password: string }) {
  mkdirSync(dirname(researcherFile), { recursive: true });
  writeFileSync(researcherFile, JSON.stringify(account));
}

export function savedResearcher(): { email: string; password: string } {
  if (!existsSync(researcherFile)) throw new Error("Run e2e/1-workflow.spec.ts first.");
  return JSON.parse(readFileSync(researcherFile, "utf8"));
}
