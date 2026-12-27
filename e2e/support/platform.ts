import { type APIRequestContext, expect, type Page, request } from "@playwright/test";

import { settings } from "./settings";

export type Credentials = { email: string; password: string };

export async function signIn(page: Page, { email, password }: Credentials) {
  await page.context().clearCookies();
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

/** An API client with a bearer token, for steps that another test already does in the browser. */
export class Client {
  private constructor(private readonly http: APIRequestContext) {}

  static async signIn({ email, password }: Credentials): Promise<Client> {
    const visitor = await request.newContext({ baseURL: settings.address });
    const form = { username: email, password };
    const answer = await visitor.post("/api/auth/token", { form });
    expect(answer.ok(), await answer.text()).toBe(true);
    const { access_token: token } = await answer.json();
    await visitor.dispose();
    return new Client(
      await request.newContext({
        baseURL: settings.address,
        extraHTTPHeaders: { Authorization: `Bearer ${token}` },
      }),
    );
  }

  // The answers are checked by the tests that use them.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async get(path: string): Promise<any> {
    const answer = await this.http.get(path);
    expect(answer.ok(), `${path}: ${await answer.text()}`).toBe(true);
    return answer.json();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async post(path: string, data: object = {}): Promise<any> {
    const answer = await this.http.post(path, { data });
    expect(answer.ok(), `${path}: ${await answer.text()}`).toBe(true);
    return answer.json();
  }
}

export const MARK = "E2E";

export const description =
  "Short Amharic texts for the end-to-end test. Each text is labeled with one topic.";

/** Withdraws the datasets of earlier runs, so that the catalog shows only the current one. */
export async function withdrawOldDatasets(owner: Client) {
  const { items } = await owner.get("/api/datasets");
  for (const item of items) {
    if (item.title.startsWith(MARK) && item.state === "Active") {
      await owner.post(`/api/datasets/${item.id}/withdraw`, { reason: null });
    }
  }
}

export async function registerDataset(owner: Client, handle: string, title: string) {
  const [node] = await owner.get("/api/nodes/mine");
  const [license] = await owner.get("/api/licenses");
  const { id } = await owner.post("/api/datasets", {
    nodeId: node.id,
    datasetHandle: handle,
    title,
    description,
    languages: ["Amharic"],
    subjectCode: "news-media",
    provenanceNotes: "Prepared by the setup script for demonstrations and tests.",
    declaredOwnerName: "End-to-end test",
    licenseTemplateId: license.id,
  });
  await expect
    .poll(async () => (await owner.get(`/api/datasets/${id}`)).state, { timeout: 30_000 })
    .toBe("Active");
  return id as string;
}

export const intendedUse =
  "Comparing two small text classifiers for Amharic topics as part of a course project, " +
  "with results reported as aggregate metrics only.";

export async function requestAccess(researcher: Client, datasetId: string, trainingMode: string) {
  const dataset = await researcher.get(`/api/catalog/${datasetId}`);
  const { id } = await researcher.post("/api/requests", {
    datasetId,
    intendedUse,
    category: "Undergraduate project",
    trainingMode,
    requestedDays: 30,
    acceptLicense: true,
    licenseReference: dataset.license.licenseReference,
  });
  return id as string;
}

export async function waitUntilUsable(researcher: Client, requestId: string) {
  await expect
    .poll(async () => (await researcher.get(`/api/requests/mine/${requestId}`)).canStartJob, {
      timeout: 30_000,
    })
    .toBe(true);
}
