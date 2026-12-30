import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

// Studio Design System contract: brand · tabs · actions · IT|EN · sun|moon · hamburger.
// The hamburger replaces the tabs whenever they do not fit next to the brand and the controls
// (the header measures its own content, there is no fixed breakpoint); it is always the
// rightmost control.
const ALWAYS_COMPACT_PX = 768;
const ALWAYS_INLINE_PX = 1280;
const always = ["lang_btn_it", "lang_btn_en"];
const tabs = ["tab_btn_overview", "tab_btn_studio", "tab_btn_practice", "tab_btn_glossary", "tab_btn_quiz"];

// Notebook widths straddle the collapse breakpoint, where the header must neither wrap,
// clip nor push a control outside its border.
for (const width of [320, 390, 768, 1023, 1024, 1280, 1366, 1440, 1536, 1920]) {
  test(`header contains every control without collisions at ${width}px in IT and EN`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    for (const language of ["it", "en"]) {
      await page.locator(`#lang_btn_${language}`).click();
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      const fit = await page
        .locator("#app_header")
        .evaluate((el) => el.getAttribute("data-fit"));
      const wide = fit === "inline";
      if (width <= ALWAYS_COMPACT_PX) expect(fit).toBe("compact");
      if (width >= ALWAYS_INLINE_PX) expect(fit).toBe("inline");
      const controls = wide ? [...tabs, ...always] : always;
      if (wide) expect(await page.getByRole("tab").evaluateAll((els) => els.map(el => el.id))).toEqual(tabs);
      const geometry = await page.evaluate(
        ({ ids, wide: isWide }) => {
          const header = document
            .getElementById("app_header")!
            .getBoundingClientRect();
          const toggle = document.querySelector<HTMLElement>(
            '[data-ds="menu-button"]',
          )!;
          const targets = [
            ...ids.map((id) => document.getElementById(id)!),
            ...Array.from(
              document.querySelectorAll<HTMLElement>(
                '[data-ds="theme-toggle"] button',
              ),
            ),
            ...(isWide ? [] : [toggle]),
          ];
          const boxes = targets.map((element, i) => {
            const r = element.getBoundingClientRect();
            return {
              id: element.id || `${element.tagName}${i}`,
              top: r.top,
              bottom: r.bottom,
              left: r.left,
              right: r.right,
              clipped: element.scrollWidth > element.clientWidth,
            };
          });
          const overlapping = boxes.flatMap((a, i) =>
            boxes
              .slice(i + 1)
              .filter(
                (b) =>
                  Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1,
              )
              .map((b) => `${a.id}/${b.id}`),
          );
          const rightmost = isWide
            ? true
            : boxes.every(
                (b) => b.right <= toggle.getBoundingClientRect().right + 0.5,
              );
          const title = document.querySelector<HTMLElement>(".ds-brand-title")!;
          return {
            outside: boxes
              .filter(
                (r) =>
                  r.top < header.top ||
                  r.bottom > header.bottom ||
                  r.left < 0 ||
                  r.right > innerWidth,
              )
              .map((r) => r.id),
            clipped: boxes.filter((r) => r.clipped).map((r) => r.id),
            overlapping,
            rightmost,
            overflow: document.documentElement.scrollWidth > innerWidth,
            titleClipped: title.scrollWidth > title.clientWidth,
            menuVisible: getComputedStyle(toggle).display !== "none",
          };
        },
        { ids: controls, wide },
      );
      expect(geometry.outside).toEqual([]);
      expect(geometry.clipped).toEqual([]);
      expect(geometry.overlapping).toEqual([]);
      expect(geometry.overflow).toBe(false);
      expect(geometry.menuVisible).toBe(!wide);
      expect(geometry.rightmost).toBe(true);
      if (width >= 768) expect(geometry.titleClipped).toBe(false);
      for (const id of controls)
        await expect(page.locator(`#${id}`)).toBeInViewport({ ratio: 1 });
    }
  });
}

test("below 1024px the tabs live in a hamburger drawer that traps focus and closes on selection", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.locator('[data-ds="menu-button"]');
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  // Header controls share one 36 px outer height with the brand mark (WCAG 2.2 AA minimum is 24 px).
  expect((await menu.boundingBox())!.width).toBeGreaterThanOrEqual(36);
  await menu.click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await expect(drawer.locator(".ds-drawer-nav .ds-drawer-link")).toHaveText(["Dashboard", "Manuale", "Pratica", "Glossario", "Verifica"]);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.click();
  await drawer.getByRole("button", { name: "Glossario" }).click();
  await expect(drawer).toBeHidden();
  await expect(page.locator("#glossary_root")).toBeVisible();
});

test("the theme selector switches Light and Dark, persists and follows the shared storage key", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  await page.getByRole("button", { name: "Modalità chiara" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => localStorage.getItem("ds-theme"))).toBe(
    "light",
  );
  await page.getByRole("button", { name: "Modalità scura" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("header navigation works by keyboard with visible selected state and accessible controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  await page.locator("#tab_btn_studio").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#tab_btn_practice")).toBeFocused();
  await expect(page.locator("#tab_btn_practice")).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.locator("#practice_layout")).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.locator("#tab_btn_quiz")).toBeFocused();
  await expect(page.locator("#quiz_layout")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator("#lang_btn_it")).toBeFocused();
  const { violations } = await new AxeBuilder({ page })
    .include("#app_header")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
});
