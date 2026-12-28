/** The whole story in the browser, with real training on the data-owner nodes. */
import { readFile } from "node:fs/promises";

import { expect, type Page, test } from "@playwright/test";

import { addDatasetFile, removeOldDatasetFiles } from "./support/nodes";
import {
  Client,
  description,
  intendedUse,
  MARK,
  registerDataset,
  requestAccess,
  signIn,
  waitUntilUsable,
  withdrawOldDatasets,
} from "./support/platform";
import { saveResearcher, settings } from "./support/settings";

const run = Date.now().toString(36);
const title = `${MARK} የርዕስ ምደባ ${run}`;
const researcher = { email: `researcher-${run}@example.com`, password: "e2e-password-1" };
const model = `Averages with two layers ${run}`;
const purpose = "Sorts short Amharic texts by topic, to compare it with the installed models.";
const TRAINING = 180_000;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  for (const number of [1, 2, 3]) {
    await withdrawOldDatasets(await Client.signIn(settings.owner(number)));
    removeOldDatasetFiles(number);
  }
});

const state = (page: Page, name: string) => page.getByText(name, { exact: true }).first();

async function fillDatasetForm(page: Page, file: string) {
  await page.getByLabel("Dataset file").selectOption(file);
  await expect(page.getByText("business, health, politics, sports")).toBeVisible();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Description").fill(description);
  await page.getByLabel("Amharic").check();
  await page.getByLabel("Subject area").selectOption({ label: "News and media" });
  await page.getByLabel("Origin of the data").fill("Generated sentences for demonstrations.");
  await page.getByLabel("Declared owner").fill("End-to-end test");
  await page.getByRole("radio").first().check();
}

test("[FR-019] [FR-033a] [UI-4] [UI-7] an owner registers a dataset, and the same dataset is refused", async ({
  page,
}) => {
  const file = addDatasetFile(1, "generated-topics-1.csv", run);
  await signIn(page, settings.owner(1));
  await page.goto("/datasets/new");
  await page.getByRole("button", { name: "Register dataset" }).click();
  await expect(page.getByText("Choose at least one language.")).toBeVisible();

  await fillDatasetForm(page, file);
  await page.getByLabel("Description").fill(`${description} Write to me@example.com`);
  await page.getByRole("button", { name: "Register dataset" }).click();
  await expect(page.getByText("Remove contact details.")).toBeVisible();

  await page.getByLabel("Description").fill(description);
  await page.getByRole("button", { name: "Register dataset" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(state(page, "Active")).toBeVisible();
  await expect(state(page, "Confirmed")).toBeVisible();
  await expect(page.getByText(/^0x[0-9a-f]{64}$/)).toBeVisible();

  await page.goto("/datasets/new");
  await fillDatasetForm(page, file);
  await page.getByRole("button", { name: "Register dataset" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /already registered/i })).toBeVisible();
});

test("[FR-001a] [FR-037] [FR-052] a researcher finds it, accepts the license and asks for access", async ({
  page,
}) => {
  await page.goto("/create-account?role=researcher");
  await page.getByLabel("Full name").fill("Private Person");
  await page.getByLabel("Email address").fill(researcher.email);
  await page.getByLabel("Password", { exact: true }).fill(researcher.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText(/RES-[A-Z0-9]{6}/).first()).toBeVisible();
  saveResearcher(researcher);

  await signIn(page, researcher);
  await page.goto("/catalog");
  await page.getByLabel("Title or description").fill(run);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("link", { name: "Clear all filters" })).toBeVisible();
  await expect(page.getByText(/^1 dataset/)).toBeVisible();
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("link", { name: "Request access" }).click();
  await sendRequest(page);
  await expect(state(page, "Pending")).toBeVisible();
  await expect(page.getByText(/^OWN-[A-Z0-9]{6}$/)).toBeVisible();

  await page.getByRole("link", { name: "Dataset", exact: true }).click();
  await expect(page.getByRole("button", { name: "Request access" })).toBeDisabled();
});

test("[OM-01] [OM-02] [OM-04] a researcher designs a model layer by layer", async ({ page }) => {
  await signIn(page, researcher);
  await page.goto("/models");
  await page.getByRole("link", { name: "Design a model" }).first().click();
  await page.getByRole("button", { name: /^Averages/ }).click();
  const layers = page.getByRole("listitem", { name: /^Layer \d/ });
  await expect(layers).toHaveCount(5);

  await page.getByRole("button", { name: /^Remove layer 2, Pooling/ }).click();
  await expect(page.getByText(/Add a pooling layer/)).toBeVisible();
  await page.getByRole("button", { name: "Pooling", exact: true }).click();
  await expect(page.getByText(/Add a pooling layer/)).toHaveCount(0);
  await page.getByRole("button", { name: /^Move layer 5, Pooling up/ }).click();
  await page.getByRole("button", { name: "Attention", exact: true }).click();
  await expect(layers.nth(3)).toContainText("Heads");
  await page.getByLabel("Heads").fill("9");
  await expect(page.getByLabel("Heads")).toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: /^Remove layer 4, Attention/ }).click();

  await page.getByLabel("Pieces that are read").fill("300");
  await expect(page.getByRole("list", { name: /^Layers from the text/ })).toContainText("300 × 32");
  await page.getByLabel("Name of the model").fill(model);
  await page.getByLabel("What it is for").fill(purpose);
  const [code] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download PyTorch code" }).click(),
  ]);
  expect(await readFile(await code.path(), "utf8")).toContain("class Model(nn.Module)");
  await page.getByRole("button", { name: "Save model" }).click();
  await expect(page.getByRole("heading", { name: model })).toBeVisible();
  await expect(page.getByText(/^[0-9a-f]{64}$/)).toBeVisible();
});

async function sendRequest(page: Page, ownModel?: string) {
  await page.getByLabel("Intended use").fill(intendedUse);
  await page.getByLabel("Research category").selectOption("Undergraduate project");
  await page.getByRole("radio", { name: /Compute-to-Data/ }).check();
  if (ownModel) {
    await page.getByRole("radio", { name: /A model that I designed/ }).check();
    await page.getByLabel("Your model").selectOption({ label: ownModel });
  }
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Accept the license to send the request.")).toBeVisible();
  await page.getByRole("checkbox", { name: /I accept the/ }).check();
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("heading", { name: "Access request" })).toBeVisible();
}

async function openIncoming(page: Page) {
  await page.goto("/incoming?state=Pending");
  await page.getByRole("link", { name: title }).click();
  await expect(page.getByRole("heading", { name: "Access request" })).toBeVisible();
}

test("[FR-060] [FR-061] [UI-8] [OM-08] [OM-09] the owner rejects with a reason, and later approves the access and the model", async ({
  page,
}) => {
  await signIn(page, settings.owner(1));
  await openIncoming(page);
  await expect(page.getByText("Private Person")).toHaveCount(0);
  await expect(page.getByText(researcher.email)).toHaveCount(0);
  await page.getByRole("button", { name: "Reject" }).click();
  await page.getByLabel("Reason").fill("Please describe the evaluation in more detail.");
  await page.getByRole("button", { name: "Reject request" }).click();
  await expect(state(page, "Rejected")).toBeVisible();

  await signIn(page, researcher);
  await page.goto("/requests");
  await page.getByRole("link", { name: title }).click();
  await expect(page.getByText("Please describe the evaluation in more detail.")).toBeVisible();
  await page.getByRole("link", { name: "Dataset", exact: true }).click();
  await page.getByRole("link", { name: "Request access" }).click();
  await sendRequest(page, model);

  await signIn(page, settings.owner(1));
  await openIncoming(page);
  await page.getByLabel("Days of access").fill("6");
  await page.getByRole("button", { name: "Approve access" }).click();
  await expect(page.getByText("Enter a whole number from 7 to 30.")).toBeVisible();
  await expect(page.getByText("Decide about the model as well.")).toBeVisible();
  await expect(page.getByText(purpose)).toBeVisible();
  await expect(page.getByText(/embedding|dense/i)).toHaveCount(0);
  await page.getByLabel("Days of access").fill("14");
  await page.getByRole("radio", { name: "Yes, allow this model" }).check();
  await page.getByRole("button", { name: "Approve access" }).click();
  await expect(state(page, "Approved")).toBeVisible();
  await expect(page.getByText("14 days")).toBeVisible();
  await expect(state(page, "Confirmed")).toBeVisible();
});

test("[FR-087] [FR-102] [FR-104] [NFR-PERF-002] a real Compute-to-Data job delivers a model that can be checked", async ({
  page,
}) => {
  test.setTimeout(TRAINING);
  await signIn(page, researcher);
  await page.goto("/requests?state=Approved");
  await page.getByRole("link", { name: title }).click();
  // The menu has a link with the same name, but without the chosen request.
  await page.getByRole("main").getByRole("link", { name: "Create training job" }).click();
  await page.getByLabel("Epochs").fill("21");
  await page.getByRole("button", { name: "Start training" }).click();
  await expect(page.getByText("Enter a whole number from 1 to 20.")).toBeVisible();
  await page.getByLabel("Epochs").fill("6");
  await page.getByRole("button", { name: "Start training" }).click();

  await expect(page.getByRole("heading", { name: "Training job", exact: true })).toBeVisible();
  await expectRefresh(page);
  await expect(page.getByText("Epoch 6 of 6")).toBeVisible({ timeout: 120_000 });
  await page.getByRole("link", { name: "Open results" }).click();
  await expect(page.getByRole("table", { name: /Metrics of each epoch/ })).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download model" }).click(),
  ]);
  const model = await readFile(await download.path());
  const check = page.getByLabel("Check a downloaded model file");
  await check.setInputFiles({ name: "model.npz", mimeType: "application/zip", buffer: model });
  await expect(state(page, "Verified")).toBeVisible();
  const changed = Buffer.concat([model, Buffer.from("x")]);
  await check.setInputFiles({ name: "model.npz", mimeType: "application/zip", buffer: changed });
  await expect(state(page, "Mismatch")).toBeVisible();

  const [metrics] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download metrics" }).click(),
  ]);
  const content = JSON.parse(await readFile(await metrics.path(), "utf8"));
  expect(content.metrics).toHaveLength(6);
  expect(content.accuracy).toBeGreaterThan(0.5);
});

test("[OM-01] [OM-10] [OM-17] [OM-18] an own model trains on the owner's node, and its result goes on as a new model", async ({
  page,
}) => {
  test.setTimeout(TRAINING);
  await signIn(page, researcher);
  await page.goto("/requests?state=Approved");
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("main").getByRole("link", { name: "Create training job" }).click();
  await page.getByRole("radio", { name: /Own model/ }).check();
  await page.getByRole("button", { name: "Start training" }).click();
  await expect(page.getByText(/Choose a model that the owner/)).toBeVisible();
  await page.getByLabel("Your model").selectOption({ label: model });
  await page.getByLabel("Epochs").fill("8");
  await page.getByRole("button", { name: "Start training" }).click();
  await expect(page.getByText("Epoch 8 of 8")).toBeVisible({ timeout: 120_000 });
  await page.getByRole("link", { name: "Open results" }).click();

  const [code] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "PyTorch code" }).click(),
  ]);
  expect(await readFile(await code.path(), "utf8")).toContain("class Model(nn.Module)");
  const further = `${model}, second round`;
  await page.getByRole("button", { name: "Train it further" }).click();
  await page.getByLabel("Name of the new model").fill(further);
  await page.getByLabel("What it is for").fill(purpose);
  await page.getByRole("button", { name: "Save as new model" }).click();
  await expect(page.getByRole("heading", { name: further })).toBeVisible();
  await expect(page.getByText("business, health, politics, sports")).toBeVisible();

  // It has learned something since, so the owner decides again.
  await page.goto("/requests?state=Approved");
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("button", { name: "Ask to use a model" }).click();
  await page.getByLabel("Your model").selectOption({ label: further });
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(state(page, "Pending")).toBeVisible();

  await signIn(page, settings.owner(1));
  await page.goto("/incoming");
  await page.getByRole("link", { name: title }).first().click();
  await expect(page.getByText(/The result of an earlier training job/)).toBeVisible();
  await page.getByRole("button", { name: "Refuse" }).click();
  await page.getByLabel("Reason").fill("One round of training is enough for this project.");
  await page.getByRole("button", { name: "Refuse model" }).click();
  await expect(page.getByRole("heading", { name: "Decided models" })).toBeVisible();
  await expect(state(page, "Rejected")).toBeVisible();
});

/** An open monitor asks for the job's progress at least every five seconds. */
async function expectRefresh(page: Page) {
  const asked: number[] = [];
  const isProgress = (url: string) => /\/api\/jobs\/[0-9a-f-]{36}$/.test(url);
  for (let count = 0; count < 3; count += 1) {
    await page.waitForResponse((answer) => isProgress(answer.url()), { timeout: 5_000 });
    asked.push(Date.now());
  }
  expect(Math.max(asked[1]! - asked[0]!, asked[2]! - asked[1]!)).toBeLessThanOrEqual(5_000);
}

test("[FR-071] [FR-073] [OM-21] the timeline shows every step and matches the blockchain", async ({
  page,
}) => {
  await signIn(page, settings.owner(1));
  await page.goto("/datasets");
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("link", { name: "Provenance", exact: true }).click();
  for (const label of [
    /Registered|Dataset registered/,
    /Rejected/,
    /Approved/,
    /Researcher's model: Approved/,
    /Started/,
    /Completed/,
  ]) {
    await expect(page.getByRole("listitem").filter({ hasText: label }).first()).toBeVisible();
  }
  await page.getByRole("button", { name: "Verify against the blockchain" }).click();
  await expect(state(page, "Verified")).toBeVisible();
});

test("[FR-083a] [UI-8] a researcher cancels a running job", async ({ page }) => {
  test.setTimeout(TRAINING);
  const client = await Client.signIn(researcher);
  const [request] = (await client.get("/api/requests/mine?state=Approved")).items;
  const job = await client.post("/api/jobs", {
    mode: "Compute-to-Data",
    requestIds: [request.id],
    templateId: "text-cnn",
    hyperparameters: { epochs: 20, learningRate: 0.001, batchSize: 8 },
  });
  await signIn(page, researcher);
  await page.goto(`/jobs/${job.id}`);
  await expect(state(page, "Running")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Cancel job" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText(title);
  await dialog.getByRole("button", { name: "Cancel job" }).click();
  await expect(state(page, "Cancelled")).toBeVisible();
});

test("[FR-094] [FR-105] [DC-5] [NFR-PORT-001] three nodes train one model together, and it is compared with a baseline", async ({
  page,
}) => {
  test.setTimeout(2 * TRAINING);
  const client = await Client.signIn(researcher);
  for (const number of [1, 2, 3]) {
    const owner = await Client.signIn(settings.owner(number));
    const name = `${MARK} የአማርኛ ዜና ${number} ${run}`;
    const file = addDatasetFile(number, `amharic-news-${number}.csv`, run);
    const dataset = await registerDataset(owner, file, name);
    const request = await requestAccess(client, dataset, "Federated Learning");
    await owner.post(`/api/requests/incoming/${request}/decision`, { decision: "Approve" });
    await waitUntilUsable(client, request);
  }

  await signIn(page, researcher);
  await page.goto("/jobs/new");
  await page.getByRole("radio", { name: /Federated Learning/ }).check();
  const datasets = page.getByRole("checkbox");
  await expect(datasets).toHaveCount(3);
  await datasets.nth(0).check();
  await datasets.nth(1).check();
  await page.getByRole("button", { name: "Start training" }).click();
  await expect(page.getByText("Choose 3 to 5 approved requests.")).toBeVisible();
  await datasets.nth(2).check();
  await page.getByLabel("Rounds").fill("4");
  await page.getByRole("button", { name: "Start training" }).click();
  await expect(page.getByText("Round 4 of 4")).toBeVisible({ timeout: TRAINING });
  await page.getByRole("link", { name: "Open results" }).click();
  await expect(page.getByRole("table", { name: /Metrics of each round/ })).toBeVisible();
  await expect(page.getByText("Active safeguards")).toBeVisible();

  await signIn(page, settings.owner(2));
  await page.goto("/datasets/jobs");
  await expect(page.getByRole("row").filter({ hasText: run })).toContainText("Completed");

  await signIn(page, settings.admin);
  await page.goto("/admin/evaluation");
  await page.getByLabel("Federated learning job").selectOption({ index: 1 });
  await page.getByRole("button", { name: "Train baseline" }).click();
  const comparison = page.getByRole("article").first();
  await expect(comparison.getByText("Centralized baseline", { exact: true })).toBeVisible({
    timeout: TRAINING,
  });
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    comparison.getByRole("link", { name: "Export as CSV" }).click(),
  ]);
  expect(await readFile(await file.path(), "utf8")).toContain("communication_volume_bytes");
});

test("[FR-025] [FR-027a] [UI-8] an owner publishes a new version and withdraws a dataset", async ({
  page,
}) => {
  const owner = await Client.signIn(settings.owner(2));
  const name = `${MARK} አዲስ እትም ${run}`;
  const file = addDatasetFile(2, "generated-topics-2.csv", run);
  const id = await registerDataset(owner, file, name);
  await signIn(page, settings.owner(2));
  await page.goto(`/datasets/${id}/edit`);
  await page.getByLabel("Title").fill(`${name} 2`);
  await page.getByLabel("What changed").fill("A clearer title for the catalog.");
  await page.getByRole("button", { name: "Save as new version" }).click();
  await expect(page.getByRole("heading", { name: `${name} 2` })).toBeVisible();
  await expect(page.getByText("Version 1", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Withdraw" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(`${name} 2`);
  await dialog.getByRole("button", { name: "Withdraw dataset" }).click();
  await expect(page.getByText("This dataset is withdrawn")).toBeVisible();

  // A withdrawn dataset has no catalog page, so no way back may lead there.
  await page.getByRole("link", { name: "Provenance", exact: true }).click();
  await page.getByRole("link", { name: "Dataset", exact: true }).click();
  await expect(page.getByText("This dataset is withdrawn")).toBeVisible();
  await page.goto(`/catalog/${id}`);
  await expect(page.getByRole("heading", { name: /no longer available/ })).toBeVisible();
  await signIn(page, settings.admin);
  await page.goto(`/admin/records`);
  await page.locator(`main a[href="/provenance/${id}"]`).first().click();
  await expect(page.getByRole("heading", { name: "Provenance" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Blockchain records" }).click();
  await expect(page.getByRole("heading", { name: "Blockchain records" })).toBeVisible();
});

test("[FR-017a] [FR-116] an Administrator looks up a pseudonym, and the audit log keeps the reason", async ({
  page,
}) => {
  const { pseudonym } = await (await Client.signIn(researcher)).get("/api/profile");
  const reason = `Checking a report about request ${run}.`;
  await signIn(page, settings.admin);
  await page.goto("/admin/identity");
  await page.getByLabel("Pseudonym").fill(pseudonym);
  await page.getByLabel("Reason").fill(reason);
  await page.getByRole("button", { name: "Look up" }).click();
  await expect(page.getByText(researcher.email)).toBeVisible();

  await page.goto("/admin/audit");
  await page.getByLabel("Action").selectOption({ label: "Identity lookup" });
  await expect(page.getByText(reason)).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Export as CSV" }).click(),
  ]);
  expect(await readFile(await file.path(), "utf8")).toContain(reason);
});

test("[FR-117] [NFR-AVL-001] the platform's records and the blockchain agree", async ({ page }) => {
  await signIn(page, settings.admin);
  await page.goto("/admin/records");
  await page.getByRole("button", { name: "Compare with the blockchain" }).click();
  await expect(page.getByText("The platform and the blockchain agree")).toBeVisible();
  await page.goto("/admin/status");
  await expect(page.getByText("Contract address")).toBeVisible();
  await expect(page.getByText("Unreachable")).toHaveCount(0);
});

test("[FR-112a] [FR-112b] [UI-8] a suspended researcher is signed out and can return after reactivation", async ({
  browser,
}) => {
  const [admin, person] = await Promise.all([browser.newPage(), browser.newPage()]);
  await signIn(person, researcher);
  await signIn(admin, settings.admin);
  await admin.goto(`/admin/users?search=${researcher.email}`);
  await admin.getByRole("link", { name: "Private Person" }).click();
  await admin.getByRole("button", { name: "Suspend" }).click();
  await admin.getByLabel("Reason").fill("Suspended for the end-to-end test.");
  await admin.getByRole("button", { name: "Suspend account" }).click();
  await expect(state(admin, "Suspended")).toBeVisible();
  await person.goto("/requests");
  await expect(person.getByText("Your session has ended.")).toBeVisible();

  await admin.getByRole("button", { name: "Reactivate" }).click();
  await admin.getByLabel("Reason").fill("The end-to-end test is finished.");
  await admin.getByRole("button", { name: "Reactivate account" }).click();
  await expect(state(admin, "Active")).toBeVisible();
  await signIn(person, researcher);
});
