import { expect, test } from "@playwright/test";

test("homepage theme, mobile navigation, project filters and résumé", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Beyond the surface.",
  );
  await expect(page.getByTestId("swarm")).toBeHidden();
  await page.getByRole("button", { name: /theme system/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const resume = await request.get("/api/resume/download");
  expect(resume.ok()).toBe(true);
  expect(resume.headers()["content-disposition"]).toContain(
    "Sachin-Singh-Resume.pdf",
  );
  expect(
    Buffer.from(await resume.body())
      .subarray(0, 4)
      .toString(),
  ).toBe("%PDF");
  await page.getByRole("link", { name: "Explore my work" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.getByRole("button", { name: "Fraud detection" }).click();
  await expect(page.getByRole("heading", { name: "ScamShield" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "VulnScanner" })).toHaveCount(
    0,
  );
  await page.getByRole("link", { name: /scamshield/i }).click();
  await expect(
    page.getByRole("heading", { name: "System architecture" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 850 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "CTF Arena" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("CTF Arena");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

test("swarm runs on a fresh document, can be skipped, finishes on scroll and leaves no overlay", async ({
  page,
}) => {
  await page.emulateMedia({
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Skip animation" });
  await expect(skip).toBeVisible();
  await expect(page.locator(".swarm-cursor:visible")).toHaveCount(10);
  await skip.click();
  await expect(page.getByTestId("swarm")).toHaveCount(0);
  await page.reload();
  await expect(skip).toBeVisible();
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  await expect(page.getByTestId("swarm")).toHaveCount(0, { timeout: 15_000 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.getByTestId("swarm")).toHaveCount(0);
});

test("protected pages and APIs reject anonymous access and invalid origins", async ({
  page,
  request,
}) => {
  await page.goto("/user/who/admin/projects");
  await expect(page).toHaveURL(/\/user\/who\/admin$/);
  await expect(
    page.getByRole("heading", { name: "Administrator sign-in" }),
  ).toBeVisible();
  expect((await request.get("/api/admin/projects")).status()).toBe(401);
  expect(
    (
      await request.post("/api/contact", {
        headers: { Origin: "https://other.example.test" },
        data: {},
      })
    ).status(),
  ).toBe(403);
  expect(
    (await request.get("/sitemap.xml")).headers()["content-type"],
  ).toContain("xml");
});
