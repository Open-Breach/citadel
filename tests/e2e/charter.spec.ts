import { expect, test } from "@playwright/test";
import { sizes } from "./helpers.ts";

test.describe("the Charter page", () => {
  test("opens from Charter in the navigation with the status 200 and the charter's text", async ({ page }) => {
    const response = await page.goto("/charter");
    expect(response?.status()).toBe(200);
    await page.goto("/");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Charter" }).click();
    await expect(page).toHaveURL("/charter");
    await expect(page.getByRole("heading", { level: 1, name: "Charter" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Preamble" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /^Article 13/ })).toBeAttached();
    await expect(page.getByText("Software is at an inflection point.", { exact: false })).toBeVisible();
  });

  test("says first that it is a working draft, with the date of its last change", async ({ page }) => {
    await page.goto("/charter");
    const main = page.locator("main");
    const label = main.locator("[data-charter-status='draft']");
    await expect(label).toContainText("Working draft");
    await expect(label.locator("time")).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}$/);
    await expect(main.locator("[data-draft-note]")).toContainText("working draft");
    // Nothing of the charter's text comes before the note.
    const order = await main.evaluate((root) => {
      const note = root.querySelector("[data-draft-note]");
      const text = root.querySelector("article");
      return note && text ? note.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING : 0;
    });
    expect(order).toBeTruthy();
  });

  test("is no longer a still-to-come page and may be indexed", async ({ page }) => {
    await page.goto("/charter");
    await expect(page.getByText("is still to come.")).toHaveCount(0);
    await expect(page.locator("meta[name='robots']")).toHaveCount(0);
  });

  for (const { name, viewport } of sizes) {
    test(`at ${name} the text does not run past the page`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/charter");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
