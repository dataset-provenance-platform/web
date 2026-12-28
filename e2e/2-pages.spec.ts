/** Every page of every role: no accessibility errors, and no sideways scrolling. */
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { type Credentials, signIn } from "./support/platform";
import { savedResearcher, settings } from "./support/settings";

const shared = ["/dashboard", "/catalog", "/notifications", "/profile"];
type RolePages = {
  role: string;
  user?: () => Credentials;
  paths: string[];
  /** Also visits the first link to each of these. */
  open?: RegExp[];
};
const pages: RolePages[] = [
  { role: "visitor", paths: ["/", "/sign-in", "/create-account"] },
  {
    role: "owner",
    user: () => settings.owner(1),
    paths: [...shared, "/datasets", "/datasets/new", "/datasets/jobs", "/incoming"],
    open: [
      /^\/datasets\/[0-9a-f-]{36}$/,
      /^\/incoming\/[0-9a-f-]{36}$/,
      /^\/catalog\/[0-9a-f-]{36}$/,
    ],
  },
  {
    role: "researcher",
    user: savedResearcher,
    paths: [
      ...shared,
      ...["/requests", "/jobs", "/jobs/new", "/jobs?state=Completed", "/models", "/models/new"],
    ],
    open: [
      /^\/catalog\/[0-9a-f-]{36}$/,
      /^\/requests\/[0-9a-f-]{36}$/,
      /^\/jobs\/[0-9a-f-]{36}$/,
      /^\/models\/[0-9a-f-]{36}$/,
    ],
  },
  {
    role: "Administrator",
    user: () => settings.admin,
    paths: [
      ...shared,
      ...["users", "identity", "licenses", "nodes", "records", "audit"].map((p) => `/admin/${p}`),
      ...["evaluation", "status", "settings"].map((p) => `/admin/${p}`),
    ],
    open: [/^\/admin\/users\/[0-9a-f-]{36}$/, /^\/provenance\/[0-9a-f-]{36}$/],
  },
];

async function settle(page: Page) {
  await expect(page.getByText("Loading…")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function check(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const found = violations.map((item) => `${item.id}: ${item.nodes[0]?.html}`);
  expect.soft(found, page.url()).toEqual([]);
  for (const width of [768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await expect.soft
      .poll(overflow, { message: `${page.url()} at ${width}` })
      .toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
}

for (const { role, user, paths, open = [] } of pages) {
  test(`[UI-2] [UI-9] pages of the ${role}`, async ({ page }) => {
    if (user) await signIn(page, user());
    const visited = new Set(paths);
    const links = new Set<string>();
    for (const path of paths) {
      await page.goto(path);
      await settle(page);
      await check(page);
      const found = await page
        .locator("main a[href^='/']")
        .evaluateAll((all) =>
          all.map((link) => new URL((link as HTMLAnchorElement).href).pathname),
        );
      found.forEach((link) => links.add(link));
    }
    for (const pattern of open) {
      const link = [...links].find((item) => pattern.test(item) && !visited.has(item));
      expect.soft(link, `a link that matches ${pattern}`).toBeTruthy();
      if (!link) continue;
      await page.goto(link);
      await settle(page);
      await check(page);
    }
  });
}

test("[UI-9] the keyboard reaches the content and shows where it is", async ({ page }) => {
  await signIn(page, settings.owner(1));
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to the content" });
  await expect(skip).toBeFocused();
  const outline = await skip.evaluate((element) => getComputedStyle(element).outlineStyle);
  expect(outline).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("[UI-1] pages of other roles are not shown", async ({ page }) => {
  await signIn(page, settings.owner(1));
  for (const path of ["/admin/users", "/jobs", "/requests"]) {
    await page.goto(path);
    await expect(page.getByText("This page is not part of your role")).toBeVisible();
  }
  await expect(page.getByRole("navigation").getByRole("link", { name: "Users" })).toHaveCount(0);
});
