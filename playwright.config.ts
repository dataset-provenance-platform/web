import { defineConfig } from "@playwright/test";

import { settings } from "./e2e/support/settings";

// `chromium` (default) and `firefox` come with Playwright; `chrome` and `msedge` are the installed ones.
const browser = process.env.E2E_BROWSER ?? "chromium";

/** Runs against a started platform: see "End-to-end tests" in the README. */
export default defineConfig({
  testDir: "e2e",
  // The tests share one installation and tell one story, so they run in order.
  workers: 1,
  fullyParallel: false,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: settings.address,
    ...(browser === "firefox" ? { browserName: "firefox" as const } : { channel: browser }),
    viewport: { width: 1440, height: 900 },
    actionTimeout: 15_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
});
