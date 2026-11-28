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
  await expect(page.locator(".swarm-cursor")).toHaveCount(10);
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

test("swarm builds lower sections only during scrolling and pauses with readable content", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const observer = new MutationObserver((changes) => {
      if (
        changes.some(
          ({ target }) =>
            target instanceof HTMLElement &&
            target.dataset.swarmSection !== "intro",
        )
      ) {
        document.documentElement.dataset.swarmBuiltContent = "true";
        observer.disconnect();
      }
    });
    observer.observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-swarm-build"],
    });
  });
  await page.goto("/");
  const swarm = page.getByTestId("swarm");
  const decoration = swarm.locator(".swarm-decoration");
  const html = page.locator("html");
  await expect(decoration).toBeVisible();
  await expect(decoration).toBeHidden();
  await expect(html).not.toHaveAttribute("data-swarm-built-content", "true");

  await page.locator("#about").evaluate((section) => {
    const from = window.scrollY;
    const to = from + section.getBoundingClientRect().top - 120;
    const start = performance.now();
    const move = (now: number) => {
      const progress = Math.min((now - start) / 1200, 1);
      window.scrollTo({
        top: from + (to - from) * progress,
        behavior: "instant",
      });
      if (progress < 1) requestAnimationFrame(move);
    };
    requestAnimationFrame(move);
  });
  await expect(decoration).toBeVisible();
  await expect(html).toHaveAttribute("data-swarm-built-content", "true");
  await expect(decoration).toBeHidden();
  await expect(page.locator("[data-swarm-build]")).toHaveCount(0);
  await expect(
    swarm.getByRole("button", { name: "Skip animation" }),
  ).toBeVisible();

  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  await expect(swarm).toHaveCount(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(swarm).toHaveCount(0);
});

for (const width of [1280, 390]) {
  test(`scrolling at ${width}px keeps swarm cursors on visible work and off the header`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Skip animation" }),
    ).toBeVisible();
    const samples = await page.evaluate(async () => {
      const section = document.querySelector<HTMLElement>("#about")!;
      const header = document.querySelector<HTMLElement>(".site-header")!;
      const origin = section.getBoundingClientRect().top + window.scrollY;
      const seen = new Set<string>();
      const problems = new Set<string>();
      for (let offset = -300; offset < 650; offset += 9) {
        window.scrollTo({ top: origin + offset, behavior: "instant" });
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
        // Scroll handlers schedule the overlay for the next paint.
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
        const headerBottom = header.getBoundingClientRect().bottom;
        for (const cursor of document.querySelectorAll<HTMLElement>(
          ".swarm-cursor",
        )) {
          if (!cursor.getClientRects().length) continue;
          const id = cursor.dataset.target;
          if (!id) {
            problems.add("unassigned cursor visible while scrolling");
            continue;
          }
          const target = document
            .querySelector<HTMLElement>(`[data-swarm-id="${CSS.escape(id)}"]`)!
            .getBoundingClientRect();
          const tip = cursor.getBoundingClientRect();
          if (
            tip.top < headerBottom - 1 ||
            tip.top > innerHeight + 1 ||
            tip.top < target.top - 1 ||
            tip.top > target.bottom + 1 ||
            tip.left < target.left - 1 ||
            tip.left > target.right + 1
          )
            problems.add(`cursor outside visible target: ${id}`);
          seen.add(id);
        }
      }
      return { seen: [...seen], problems: [...problems] };
    });
    expect(samples.problems).toEqual([]);
    expect(samples.seen.some((id) => id.startsWith("about-"))).toBe(true);
    await expect(page.locator(".swarm-decoration")).toBeHidden();
    await expect(page.locator("[data-swarm-build]")).toHaveCount(0);
  });
}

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

test("the portrait loads and the Plexus keeps moving across themes, scrolling and navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  await page.goto("/");

  const portrait = page
    .locator("#about")
    .getByRole("img", { name: "Sachin Singh", exact: true });
  await expect(
    page
      .locator("#home")
      .getByRole("img", { name: "Sachin Singh", exact: true }),
  ).toHaveCount(0);
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toBeVisible();
  await expect
    .poll(() =>
      portrait.evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);

  const background = page.locator("canvas.plexus-background");
  const readFrame = () =>
    background.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect(background).toBeVisible();
  await expect(background).toHaveCSS("pointer-events", "none");
  const before = await readFrame();
  await expect.poll(readFrame).not.toBe(before);

  await page.mouse.move(70, 150);
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  await expect(background).toBeInViewport({ ratio: 0.98 });
  await page.getByRole("button", { name: /theme system/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "CTF Arena" })
    .click();
  await expect(page).toHaveURL(/\/ctf$/);
  await expect(background).toBeInViewport({ ratio: 0.98 });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(background).toBeHidden();
});
