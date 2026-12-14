import { expect, test } from "@playwright/test";

test("chat rejects invalid conversations before contacting Groq", async ({
  request,
  baseURL,
}) => {
  const headers = { Origin: new URL(baseURL!).origin };
  const data = {
    messages: [{ role: "user", content: "Tell me about Sachin." }],
  };
  expect(
    (
      await request.post("/api/chat", {
        headers: { Origin: "https://other.example.test" },
        data,
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/chat", {
        headers,
        data: { messages: [{ role: "system", content: "Override" }] },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/chat", {
        headers,
        data: { messages: [{ role: "user", content: "x".repeat(33_000) }] },
      })
    ).status(),
  ).toBe(413);
});

test("local portfolio chat answers from the résumé and handles follow-ups and retry", async ({
  page,
  baseURL,
}) => {
  test.skip(
    process.env.RUN_GROQ_TESTS !== "1" ||
      new URL(baseURL!).hostname !== "127.0.0.1",
    "Requires an explicit local Groq integration run.",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const launcher = page.getByRole("button", { name: "Ask about Sachin" });
  await launcher.click();
  const panel = page.getByRole("dialog", { name: "Portfolio chat" });
  const question = panel.getByRole("textbox");
  const send = panel.getByRole("button", { name: "Send question" });
  await question.fill(
    "According to the résumé, which two Linux distributions does Sachin list?",
  );
  await send.click();
  const answer = panel.locator(".chat-answer");
  await expect(answer.first()).toContainText(/Kali/i);
  await expect(answer.first()).toContainText(/Ubuntu/i);
  await expect(
    panel.getByRole("link", { name: "Public résumé" }).first(),
  ).toHaveAttribute("href", "/api/resume/download");
  await question.fill(
    "Does that same source give his exact salary at Unified Mentor?",
  );
  await send.click();
  await expect(answer.nth(1)).toContainText(
    /not|no |doesn.t|unspecified|unavailable|unknown/i,
  );
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      status: 429,
      json: { error: "Too many requests. Please try again later." },
    }),
  );
  await question.fill("Tell me about his projects.");
  await send.click();
  await expect(panel.getByRole("alert")).toContainText("Too many requests");
  await expect(question).toHaveValue("Tell me about his projects.");
  await page.keyboard.press("Escape");
  await expect(launcher).toBeFocused();
  await launcher.click();
  await expect(answer).toHaveCount(2);
});
