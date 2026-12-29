import { expect, type Page } from "@playwright/test";

const TAB_ORDER = ["overview", "studio", "practice", "quiz", "glossary"] as const;
export type TabId = (typeof TAB_ORDER)[number];

/**
 * Opens a main section. At the desktop width the tab is in the header; below the
 * design-system collapse breakpoint (1024px) the tabs live in the hamburger drawer.
 */
export async function openTab(page: Page, tab: TabId): Promise<void> {
  // The header renders with the app: wait for it so that the visibility check below
  // is not made against a page that has not been rendered yet.
  await page.locator('[data-ds="menu-button"]').waitFor({ state: "attached" });
  const inline = page.locator(`#tab_btn_${tab}`);
  if (await inline.isVisible()) {
    await inline.click();
    return;
  }
  await page.locator('[data-ds="menu-button"]').click();
  const drawer = page.getByRole("dialog");
  await drawer.locator(".ds-drawer-link").nth(TAB_ORDER.indexOf(tab)).click();
  await expect(drawer).toBeHidden();
}
