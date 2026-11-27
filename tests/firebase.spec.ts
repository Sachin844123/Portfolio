import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

const env = process.env.RUN_FIREBASE_TESTS === "1";
test.skip(!env, "Start the Firebase emulators and set RUN_FIREBASE_TESTS=1.");
const demo = "http://127.0.0.1:9000";
const suffix = ".json?ns=demo-sachin-default-rtdb";

test("Realtime Database rules allow published reads and deny private reads and all browser writes", async ({
  request,
}) => {
  expect(
    (await request.get(`${demo}/portfolio/content/public${suffix}`)).ok(),
  ).toBe(true);
  for (const path of [
    "portfolio",
    "portfolio/content/drafts",
    "portfolio/private/contacts",
    "portfolio/private/analytics",
  ]) {
    expect((await request.get(`${demo}/${path}${suffix}`)).ok()).toBe(false);
  }
  for (const path of [
    "portfolio/content/public",
    "portfolio/private/contacts",
  ]) {
    expect(
      (
        await request.post(`${demo}/${path}${suffix}`, {
          data: { title: "Rule test" },
        })
      ).ok(),
    ).toBe(false);
  }
});

test("contact, administrator session, publishing and related-record archival", async ({
  page,
  request,
  baseURL,
}) => {
  const id = randomUUID();
  const eventId = randomUUID(),
    certificateId = randomUUID(),
    secondCertificateId = randomUUID(),
    writeupId = randomUUID(),
    projectId = randomUUID();
  const suffix = id.slice(0, 8);
  const appHeaders = { Origin: new URL(baseURL!).origin };
  const subject = `Integration inquiry ${suffix}`;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#contact");
  await page.getByLabel("Full name").fill("Integration Fixture");
  await page
    .getByLabel("Email", { exact: true })
    .fill(`fixture-${suffix}@example.test`);
  await page.getByLabel("Subject", { exact: true }).fill(subject);
  await page
    .getByLabel("Message", { exact: true })
    .fill("This is a private local Firebase integration test inquiry.");
  await page.getByLabel(/I agree/).check();
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.getByText("Message sent. Thank you for reaching out."),
  ).toBeVisible();
  expect((await request.get("/api/admin/inbox")).status()).toBe(401);
  await page.goto("/user/who/admin");
  await page.getByLabel("Email").fill(process.env.SEED_ADMIN_EMAIL!);
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.SEED_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Overview", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Contact inbox" }).click();
  await page.getByRole("button", { name: subject }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "private local Firebase integration test inquiry",
  );
  const api = page.request;
  const records = async (collection: string) => {
    const result = await api.get(`/api/admin/${collection}`);
    expect(result.ok()).toBe(true);
    return (await result.json()).records as {
      id: string;
      updatedAt: number;
      publicationStatus: string;
      eventId?: string;
      subject?: string;
    }[];
  };
  const put = async (collection: string, id: string, data: object) => {
    const latest = (await records(collection)).find((item) => item.id === id);
    const result = await api.put(`/api/admin/${collection}/${id}`, {
      headers: appHeaders,
      data: { expected: latest?.updatedAt ?? null, data },
    });
    expect(result.ok(), await result.text()).toBe(true);
  };
  const del = async (collection: string, id: string, cascade?: string) => {
    const known = (await records(collection)).find((item) => item.id === id);
    if (!known) return;
    const result = await api.delete(`/api/admin/${collection}/${id}`, {
      headers: appHeaders,
      data:
        collection === "inbox"
          ? undefined
          : { expected: known.updatedAt, ...(cascade ? { cascade } : {}) },
    });
    expect(result.ok(), await result.text()).toBe(true);
  };
  const eventName = `Integration event ${suffix}`;
  const event = {
    title: eventName,
    slug: `integration-event-${suffix}`,
    organizer: "Local test fixture",
    eventDate: "2026-10-01",
    participationType: "individual",
    eventStatus: "Completed",
    categories: ["Cryptography"],
    publicationStatus: "published",
  };
  const certificate = {
    title: "Certificate viewer fixture",
    issuer: "Local test fixture",
    eventId,
    certificateType: "participation",
    imageUrl: "/images/graph.svg",
    privacyReviewed: true,
    publicationStatus: "published",
  };
  const writeup = {
    title: `Integration notes ${suffix}`,
    slug: `integration-notes-${suffix}`,
    eventId,
    challengeName: "Fixture challenge",
    category: "Cryptography",
    summary: "Local test notes",
    content: "## Notes\n\nA harmless Markdown render fixture.",
    privacyReviewed: true,
  };
  const project = {
    title: `Integration project ${suffix}`,
    slug: `integration-project-${suffix}`,
    category: "Test fixture",
    summary: "Local test data",
  };
  try {
    await put("projects", projectId, project);
    expect((await request.get(`/projects/${project.slug}`)).status()).toBe(404);
    await put("projects", projectId, {
      ...project,
      publicationStatus: "published",
    });
    expect((await request.get(`/projects/${project.slug}`)).status()).toBe(200);
    await put("events", eventId, event);
    await put("certificates", certificateId, certificate);
    await put("certificates", secondCertificateId, {
      ...certificate,
      title: "Second viewer fixture",
    });
    await put("writeups", writeupId, writeup);
    expect((await request.get(`/ctf/writeups/${writeup.slug}`)).status()).toBe(
      404,
    );
    await put("writeups", writeupId, {
      ...writeup,
      publicationStatus: "published",
    });
    await page.goto(`/ctf/events/${event.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(eventName);
    await page
      .getByRole("button", { name: "View certificate", exact: true })
      .first()
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Zoom in" }).click();
    await page.getByRole("button", { name: "Next certificate" }).click();
    await page.getByRole("button", { name: "Close certificate" }).click();
    await page.getByRole("link", { name: writeup.title }).click();
    await expect(
      page.getByRole("heading", { name: "Notes", exact: true }),
    ).toBeVisible();
    await del("events", eventId, "archive");
    const archived = (await records("certificates")).filter(
      (item) => item.id === certificateId || item.id === secondCertificateId,
    );
    expect(archived).toHaveLength(2);
    expect(
      archived.every(
        (item) =>
          item.publicationStatus === "draft" && item.eventId === undefined,
      ),
    ).toBe(true);
    expect((await request.get(`/ctf/writeups/${writeup.slug}`)).status()).toBe(
      404,
    );
  } finally {
    await del("events", eventId, "archive");
    await del("certificates", certificateId);
    await del("certificates", secondCertificateId);
    await del("writeups", writeupId);
    await del("projects", projectId);
    const contact = (await records("inbox")).find(
      (item) => item.subject === subject,
    );
    if (contact) await del("inbox", contact.id);
  }
});
