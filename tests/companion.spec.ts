import { expect, test } from "@playwright/test";

test("Eve only plays short greetings on request and stops on close", async ({
  page,
}) => {
  const played: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/audio/eve/")) played.push(path);
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const voice = page.locator(".hero-figure .eve-greeting");
  await expect(voice).toBeVisible();
  expect(played).toHaveLength(0);
  await voice.click();
  await expect(voice).toHaveText("Hello! I’m Eve.");
  await voice.click();
  await expect(voice).toHaveText("Say hi to Eve");
  await page.getByRole("button", { name: "Ask about Sachin" }).click();
  const dialog = page.getByRole("dialog", { name: "Portfolio chat" });
  await expect(dialog.getByRole("heading", { name: "Ask Eve" })).toBeVisible();
  await dialog.getByRole("button", { name: "Play Eve’s greeting" }).click();
  await expect(dialog.getByRole("status")).toHaveText("Hi there!");
  await page.keyboard.press("Escape");
  await expect(voice).toHaveText("Say hi to Eve");
  await voice.click();
  await expect(voice).toHaveText("Hey! Welcome.");
  await expect(voice).toHaveText("Say hi to Eve");
  expect([...new Set(played)]).toEqual([
    "/audio/eve/hello.wav",
    "/audio/eve/hi.wav",
    "/audio/eve/welcome.wav",
  ]);
});
import {
  createMotion,
  type Controls,
} from "../src/components/three/companion-motion";

test("companion follows the pointer, thinks, reacts and returns to idle", () => {
  const tick = createMotion();
  const input: Controls = {
    chat: "idle",
    clicks: 0,
    x: 0.65,
    y: 0.45,
    scroll: 0,
  };
  const advance = (frames: number) => {
    for (let i = 0; i < frames; i++) tick(input, 1 / 60);
    return tick(input, 1 / 60);
  };
  expect(advance(1).light).toBeLessThan(1);
  expect(advance(150).gaze.x).toBeGreaterThan(5);
  input.chat = "open";
  expect(advance(40).x).toBeLessThan(-0.8);
  input.chat = "thinking";
  expect(advance(40).eye.y).toBeLessThan(0.85);
  input.chat = "reply";
  expect(advance(40).eye.w).toBeGreaterThan(1);
  input.chat = "error";
  expect(advance(40).tilt).toBeGreaterThan(0.28);
  input.chat = "idle";
  input.scroll = 0.6;
  const pose = advance(60);
  expect(pose.x).toBeCloseTo(0.65, 1);
  expect(pose.scroll).toBeCloseTo(0.6, 1);
  expect(pose.tilt).toBeLessThan(0.01);
});
test("interactive companion, chat, mobile and reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.emulateMedia({
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  await page.route("**/api/chat", (route) =>
    route.fulfill({ json: { answer: "Local test reply", sources: [] } }),
  );
  await page.goto("/");
  const canvas = page.locator(".hero-figure canvas[data-companion-ready]");
  await expect(canvas).toBeVisible({ timeout: 45000 });
  const skip = page.getByRole("button", { name: "Skip animation" });
  if (await skip.isVisible()) await skip.click();
  const action = page.getByRole("button", {
    name: "Play a companion animation",
  });
  await action.click();
  await action.press("Enter");
  await page.getByRole("button", { name: "Ask about Sachin" }).click();
  await page.getByRole("button", { name: "What has Sachin built?" }).click();
  await expect(page.getByText("Local test reply")).toBeVisible();
  await expect(page.locator(".portfolio-chat")).toHaveAttribute(
    "data-state",
    "answered",
  );
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(action).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(canvas).toHaveCount(0);
  const image = page.locator(".hero-figure .sculpture-still img");
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(500);
});
test("companion fallback survives loss of WebGL", async ({ page }) => {
  await page.goto("/");
  const canvas = page.locator(".hero-figure canvas[data-companion-ready]");
  await expect(canvas).toBeAttached({ timeout: 45000 });
  await canvas.dispatchEvent("webglcontextlost");
  await expect(canvas).toHaveCount(0);
  await expect(page.locator(".sculpture-still img")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Play a companion animation" }),
  ).toHaveCount(0);
});
test("no WebGL keeps the still without creating the renderer", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        if (type === "webgl2") {
          document.documentElement.dataset.probed = "yes";
          return null;
        }
        return Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-probed", "yes");
  await expect(page.locator(".hero-figure canvas")).toHaveCount(0);
  await expect(page.locator(".hero-figure .sculpture-still img")).toBeVisible();
  expect(errors).toEqual([]);
});
