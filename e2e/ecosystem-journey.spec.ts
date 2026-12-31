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
    await expect(page.locator("#pbq_setup .eco-stat-top .eco-stat-icon")).toHaveCount(4);
    await expect(page.locator("#pbq_list .eco-tile").first()).toHaveCSS("width", "46px");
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
    await expect(page.locator(".cs-manual-shell .eco-stat-top .eco-stat-icon")).toHaveCount(4);
    await expect(page.locator(".cs-domain-card .eco-tile").first()).toHaveCSS("width", "46px");
    await expect(page.locator(".cs-domain-card .eco-actions").first()).toHaveCSS("justify-content", "space-between");
    await expect(page.locator(".cs-domain-card .eco-actions").first()).toHaveCSS("border-top-width", "1px");
    await search.fill("CVE");
    await page.locator(".eco-controls ul button").first().click();
    await expect(search).toHaveValue("");
    const panel = page.locator("#topic_hero_card");
    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS("border-radius", "14px");
    await expect(panel).toHaveCSS("padding-top", width < 768 ? "17px" : "22px");
    await expect(page.locator(".eco-manual-index")).toHaveCSS("position", width < 1024 ? "static" : "sticky");
    await page.goto("/#glossary");
    await expect(page.locator(".eco-glossary .eco-stat-top .eco-stat-icon")).toHaveCount(4);
    await page.locator("#glossary_search_input").fill("RTO");
    const tile = page.locator("#glossary_grid .eco-card").first();
    await expect(tile).toBeVisible();
    await expect(tile).toHaveCSS("border-radius", "14px");
    await expect(tile.locator(".eco-def")).toBeVisible();
    const details = tile.locator("details");
    await details.locator("summary").click();
    await expect(details).toHaveAttribute("open", "");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
