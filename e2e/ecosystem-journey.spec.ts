import { test, expect } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`dashboard, manual search and PBQ practice at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("comptia-onboarded", "1");
      localStorage.setItem("comptia_sy0701_lang", "it");
    });
    await page.goto("/#overview");
    await expect(page.locator(".eco-dashboard-card")).toHaveCount(4);
    await page.locator("#overview_card_practice").click();
    await expect(page.locator("#practice_layout")).toBeVisible();
    const search = page.getByRole("searchbox");
    await search.fill("unfindable-text");
    await expect(page.getByText("Nessuno scenario corrisponde ai filtri.")).toBeVisible();
    await page.getByRole("button", { name: "Azzera filtri" }).click();
    await page.locator("#pbq_list button").first().click();
    await expect(page.locator("#pbq_active")).toBeVisible();
    await page.getByRole("button", { name: "Abbandona e torna al catalogo" }).click();
    await expect(page.locator("#pbq_setup")).toBeVisible();
    await page.goto("/#studio");
    await expect(page.locator("#studio_layout")).toBeVisible();
    await search.fill("CVE");
    await page.locator(".eco-controls ul button").first().click();
    await expect(search).toHaveValue("");
    await expect(page.locator("#topic_hero_card")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
