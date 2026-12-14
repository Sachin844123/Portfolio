import { expect, test, type Page } from "@playwright/test";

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

test("swarm sizes the cursor and follows the active text edge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const samples = {
      tools: [] as string[],
      pointerWidth: 0,
      caretWidth: 0,
      edgeError: Infinity,
      firstLineBleed: null as boolean | null,
    };
    Object.assign(window, { swarmSamples: samples });
    new MutationObserver(() => {
      const cursor = document.querySelector<HTMLElement>(
        '.swarm-cursor[data-target="hero-title"]:not([hidden])',
      );
      const heading = document.getElementById("hero-title");
      if (!cursor || !heading) return;
      const tool = cursor.dataset.tool!;
      if (!samples.tools.includes(tool)) samples.tools.push(tool);
      if (tool !== "text") return;
      samples.pointerWidth = cursor
        .querySelector(".swarm-icon-pointer")!
        .getBoundingClientRect().width;
      const mask = heading.style.getPropertyValue("--swarm-text-mask");
      const edge = mask.match(
        /100% [\d.]+px, ([\d.]+)px [\d.]+px, [\d.]+px ([\d.]+)px/,
      );
      const icon = cursor.querySelector(".swarm-icon-text");
      if (!edge || !icon) return;
      samples.caretWidth = icon.getBoundingClientRect().width;
      const headingBounds = heading.getBoundingClientRect();
      samples.edgeError = Math.abs(
        cursor.getBoundingClientRect().left -
          (headingBounds.left + Number(edge[1])),
      );
      const secondLine = heading.querySelector("span");
      if (secondLine && samples.firstLineBleed === null) {
        samples.firstLineBleed =
          headingBounds.top + Number(edge[2]) >
          secondLine.getBoundingClientRect().top + 1;
      }
    }).observe(document, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-tool", "style"],
    });
  });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Skip animation" }),
  ).toBeVisible();
  await expect(page.locator(".swarm-decoration")).toBeHidden();
  const samples = await page.evaluate(
    () =>
      Reflect.get(window, "swarmSamples") as {
        tools: string[];
        pointerWidth: number;
        caretWidth: number;
        edgeError: number;
        firstLineBleed: boolean | null;
      },
  );
  expect(samples.tools).toEqual(["pointer", "crosshair", "text"]);
  expect(samples.pointerWidth).toBeGreaterThanOrEqual(24);
  expect(samples.caretWidth).toBe(15);
  expect(samples.edgeError).toBeLessThan(1);
  expect(samples.firstLineBleed).toBe(false);
});

test("swarm keeps typing a visible headline when the visitor starts scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    let progressAtScroll: number | undefined;
    const observer = new MutationObserver(() => {
      const heading = document.getElementById("hero-title");
      const cursor = document.querySelector(
        '.swarm-cursor[data-target="hero-title"][data-phase="type"]:not([hidden])',
      );
      if (!heading || !cursor) return;
      const progress = parseFloat(heading.style.getPropertyValue("--build"));
      if (progressAtScroll === undefined) {
        progressAtScroll = progress;
        window.scrollTo({ top: 145, behavior: "instant" });
      } else if (window.scrollY >= 140 && progress > progressAtScroll) {
        document.documentElement.dataset.headlineContinued = "true";
        observer.disconnect();
      }
    });
    observer.observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ["style"],
    });
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute(
    "data-headline-continued",
    "true",
    { timeout: 7000 },
  );
});

function maskedContentInViewport() {
  return [...document.querySelectorAll("[data-swarm-build]")].some((node) => {
    const rect = node.getBoundingClientRect();
    return rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight;
  });
}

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
            target.dataset.swarmSection !== "intro" &&
            target.dataset.swarmBuild !== undefined &&
            target.dataset.swarmBuild !== "waiting",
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
  expect(await page.evaluate(maskedContentInViewport)).toBe(false);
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

test("swarm resumes an unfinished stroke after a short wheel gesture", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Skip animation" }),
  ).toBeVisible();
  const strokes = await page.evaluate(async () => {
    const about = document.querySelector<HTMLElement>("#about")!;
    const decoration =
      document.querySelector<HTMLElement>(".swarm-decoration")!;
    let typedOnFirstScroll = false;
    async function scrollAndSample(top: number) {
      const positions: number[] = [];
      window.scrollTo({ top, behavior: "instant" });
      const start = performance.now();
      do {
        await new Promise(requestAnimationFrame);
        const cursor = decoration.querySelector<HTMLElement>(
          '.swarm-cursor[data-target="about"][data-phase="draw"]',
        );
        if (!decoration.hidden && cursor && !cursor.hidden)
          positions.push(cursor.getBoundingClientRect().left);
        const pointer = decoration.querySelector(
          '.swarm-cursor[data-phase="type"][data-target^="about-"]:not([hidden]) .swarm-icon-pointer',
        );
        if (pointer?.getClientRects().length) typedOnFirstScroll = true;
      } while (performance.now() - start < 450);
      return positions;
    }
    const top = window.scrollY + about.getBoundingClientRect().top - 180;
    const first = await scrollAndSample(top);
    const sawPointer = typedOnFirstScroll;
    const paused = decoration.hidden;
    const second = await scrollAndSample(top + 12);
    return { first, second, paused, sawPointer };
  });
  expect(strokes.paused).toBe(true);
  expect(strokes.sawPointer).toBe(true);
  expect(await page.evaluate(maskedContentInViewport)).toBe(false);
  expect(strokes.first.length).toBeGreaterThan(0);
  expect(Math.max(...strokes.second)).toBeGreaterThan(
    Math.max(...strokes.first),
  );
});

test("swarm paints the final footer stroke and 100% before removing the overlay", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const layer = page.getByTestId("swarm");
  await expect(layer).toBeVisible();
  const finish = await page.evaluate(async () => {
    const footer = document.querySelector<HTMLElement>(".footer-bottom")!;
    let reachedEdge = false;
    let sawComplete = false;
    // A short wheel gesture lands with the last footer row in view.
    window.scrollTo({
      top: document.documentElement.scrollHeight - innerHeight - 12,
      behavior: "instant",
    });
    const deadline = performance.now() + 2500;
    while (
      document.querySelector(".swarm-layer") &&
      performance.now() < deadline
    ) {
      await new Promise(requestAnimationFrame);
      const cursor = document.querySelector<HTMLElement>(
        '.swarm-cursor[data-target="footer"]:not([hidden])',
      );
      if (cursor?.getClientRects().length) {
        const tip = cursor.getBoundingClientRect();
        const line = footer.getBoundingClientRect();
        reachedEdge ||=
          Math.abs(tip.left - line.right) < 1 &&
          Math.abs(tip.top - line.top) < 1;
      }
      sawComplete ||=
        document.querySelector(".swarm-control span")?.textContent === "100%";
    }
    return { reachedEdge, sawComplete };
  });
  expect(finish).toEqual({ reachedEdge: true, sawComplete: true });
  await expect(layer).toHaveCount(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(layer).toHaveCount(0);
});

for (const width of [1280, 390]) {
  test(`record text waits for its swarm caret at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Skip animation" }),
    ).toBeVisible();
    for (const section of [
      "experience",
      "credentials",
      "research",
      "education",
    ]) {
      const title = page.locator(`#${section} h3`).first();
      expect(
        await title.evaluate((node) => {
          const target = node.closest<HTMLElement>("[data-swarm-build]");
          return (
            target?.dataset.swarmBuild === "waiting" &&
            getComputedStyle(target).clipPath !== "none"
          );
        }),
        section,
      ).toBe(true);
    }

    const result = await page
      .locator("#experience h3")
      .first()
      .evaluate(async (title) => {
        const body = title.closest<HTMLElement>("[data-swarm-id]")!;
        const cursor = () =>
          document.querySelector<HTMLElement>(
            `.swarm-cursor[data-target="${CSS.escape(body.dataset.swarmId!)}"]:not([hidden])`,
          );
        const start = window.scrollY + title.getBoundingClientRect().top - 340;
        let typedAtEdge = false;
        let visibleBeforeTyping = false;
        const deadline = performance.now() + 3000;
        window.scrollTo({ top: start, behavior: "instant" });
        while (
          performance.now() < deadline &&
          body.hasAttribute("data-swarm-build")
        ) {
          await new Promise(requestAnimationFrame);
          const pen = cursor();
          const mask = getComputedStyle(body).clipPath;
          if (pen?.dataset.phase === "type") {
            const edge = mask.match(/100% [\d.]+px, ([\d.]+)px/);
            typedAtEdge ||=
              !!edge &&
              Math.abs(
                pen.getBoundingClientRect().left -
                  body.getBoundingClientRect().left -
                  Number(edge[1]),
              ) < 1;
            if (typedAtEdge) break;
          } else if (
            !typedAtEdge &&
            (mask === "none" ||
              parseFloat(body.style.getPropertyValue("--build")) > 0)
          ) {
            visibleBeforeTyping = true;
          }
          window.scrollBy({ top: 1, behavior: "instant" });
        }
        await new Promise((resolve) => setTimeout(resolve, 350));
        const readableAtRest = getComputedStyle(body).clipPath === "none";
        window.scrollBy({ top: 16, behavior: "instant" });
        let replayed = false;
        const resumed = performance.now();
        do {
          await new Promise(requestAnimationFrame);
          replayed ||= !!cursor();
        } while (performance.now() - resumed < 220);
        return { typedAtEdge, visibleBeforeTyping, readableAtRest, replayed };
      });
    expect(result).toEqual({
      typedAtEdge: true,
      visibleBeforeTyping: false,
      readableAtRest: true,
      replayed: false,
    });
    await expect(page.locator("#experience h3").first()).toBeVisible();
  });
}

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
    expect(await page.evaluate(maskedContentInViewport)).toBe(false);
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

async function simulateAutofillBeforeHydration(page: Page) {
  const warnings: string[] = [];
  page.on("pageerror", (error) => warnings.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat/i.test(message.text())) {
      warnings.push(message.text());
    }
  });
  await page.addInitScript(() => {
    const markControls = () => {
      document
        .querySelectorAll("button, input, select, textarea")
        .forEach((control) => {
          control.setAttribute("fdprocessedid", "browser-autofill");
        });
    };
    const observer = new MutationObserver(markControls);
    observer.observe(document, { childList: true, subtree: true });
    window.addEventListener(
      "DOMContentLoaded",
      () => {
        markControls();
        observer.disconnect();
      },
      { once: true },
    );
  });
  return warnings;
}

test("homepage hydrates with browser-added control attributes", async ({
  page,
}) => {
  const warnings = await simulateAutofillBeforeHydration(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const theme = page.getByRole("button", { name: /theme system/i });
  await expect(theme).toHaveAttribute("fdprocessedid", "browser-autofill");
  await theme.click();
  await expect(
    page.getByRole("button", { name: /theme light/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("button", { name: "Close navigation" }).click();
  await page
    .getByRole("button", { name: /^View credential for / })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByLabel("Full name").fill("Local test");
  const category = page.getByLabel("Inquiry category");
  await expect(category).toHaveAttribute("fdprocessedid", "browser-autofill");
  await category.selectOption("Technical collaboration");
  await expect(category).toHaveValue("Technical collaboration");
  expect(warnings).toEqual([]);
});

test("administrator login hydrates with browser-added control attributes", async ({
  page,
}) => {
  const warnings = await simulateAutofillBeforeHydration(page);
  await page.goto("/user/who/admin");
  await expect(page.getByLabel("Email")).toHaveAttribute(
    "fdprocessedid",
    "browser-autofill",
  );
  await page.getByRole("button", { name: /theme system/i }).click();
  await expect(
    page.getByRole("button", { name: /theme light/i }),
  ).toBeVisible();
  const password = page.getByLabel("Password", { exact: true });
  await expect(password).toHaveAttribute("type", "password");
  await password.fill("example-test-password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("example-test-password");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await expect(
    page.getByRole("heading", { name: "Reset password" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Return to sign-in" }).click();
  await expect(password).toHaveAttribute("type", "password");
  expect(warnings).toEqual([]);
});

test("editorial homepage shows project previews and opens case studies, experience, and certificates", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(11, 11, 13)",
  );
  for (const name of ["GitHub", "LinkedIn"]) {
    await expect(
      page
        .getByRole("navigation", { name: "Professional profiles" })
        .getByRole("link", { name, exact: true })
        .locator("svg"),
    ).toBeAttached();
  }

  const projects = page.locator("#projects");
  for (const title of ["Attack Chain Autopsy Engine", "ScamShield"]) {
    const preview = projects.getByRole("img", {
      name: `${title} interface preview`,
    });
    await preview.scrollIntoViewIfNeeded();
    await expect
      .poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
  await projects.getByText("Case study", { exact: true }).first().click();
  await expect(
    projects.getByText("Architecture", { exact: true }).first(),
  ).toBeVisible();

  const experience = page.locator("#experience");
  await experience
    .getByText("Responsibilities", { exact: true })
    .first()
    .click();
  await expect(
    experience.getByText(/Developed application features/),
  ).toBeVisible();

  const certificate = page.getByRole("button", {
    name: /^View credential for Certified Cybersecurity Foundations/,
  });
  const homepageCertificateImages = page.locator(
    'main img[src*="/certificates/"]',
  );
  await expect(homepageCertificateImages).toHaveCount(0);
  await expect(certificate.locator("..")).toHaveClass("record-actions");
  await certificate.click();
  await expect(page.getByRole("dialog")).toHaveClass(/dialog-full/);
  await expect(page.getByRole("dialog").getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(certificate).toBeFocused();
  await expect(homepageCertificateImages).toHaveCount(0);

  await page.getByRole("button", { name: /theme system/i }).click();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(243, 239, 231)",
  );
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

test("recruiter proof is easy to find and the phone hero stays readable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const headline = page.getByText(
    "B.Sc. IT student focused on web application security and offensive security.",
  );
  const resume = page
    .locator(".hero-actions")
    .getByRole("link", { name: "Download résumé" });
  await expect(headline).toBeInViewport();
  await expect(resume).toBeInViewport();
  await expect(page.locator(".hero-figure .sculpture-still img")).toBeVisible();
  await expect(page.locator(".hero-figure canvas")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  const sections = await page
    .locator(".home-section")
    .evaluateAll((items) => items.map((item) => item.id));
  expect(sections[0]).toBe("projects");
  expect(sections.indexOf("projects")).toBeLessThan(
    sections.indexOf("expertise"),
  );

  await page.goto("/projects/attack-chain-autopsy-engine");
  await expect(
    page.getByRole("heading", { name: "What the reconstruction shows" }),
  ).toBeVisible();
  await expect(page.getByText("My contribution:")).toBeVisible();
  await expect(page.getByText(/not original incident telemetry/)).toBeVisible();

  await page.goto("/ctf");
  await expect(
    page.getByRole("heading", { name: "Selected solves" }),
  ).toBeVisible();
  await expect(page.getByText(/Solved Forbidden Six/)).toBeVisible();
  await expect(
    page.locator(".arena-stats").getByText("Platforms", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.locator(".arena-stats").getByText("811", { exact: true }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Event details", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Solve highlight" }),
  ).toBeVisible();
});
