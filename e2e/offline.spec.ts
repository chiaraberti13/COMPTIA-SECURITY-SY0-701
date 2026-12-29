import { expect, test, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import type { AddressInfo } from "node:net";
import { offlineFiles } from "../scripts/offline-build";
import { createApp } from "../server/app";
import { STORAGE_KEYS } from "../src/storage";
import { openTab } from "./helpers";

// Offline information is independent of the optional AI panel.
async function expectOfflineStatus(page: Page, pattern: RegExp, timeout?: number) {
  await expect(page.locator("#offline_status")).toContainText(pattern, timeout ? { timeout } : undefined);
}

// Offline readiness is detected by the real signal — an active service-worker
// controller plus a populated offline cache — not by a visible status bar: the
// reassuring "ready to study offline" message is intentionally not rendered.
async function ready(page: Page) {
  await page.waitForFunction(async () => {
    if (!navigator.serviceWorker.controller) return false;
    const keys = (await caches.keys()).filter(key => key.startsWith("comptia-sy0701-offline-v1-"));
    for (const key of keys) {
      const requests = await (await caches.open(key)).keys();
      if (requests.some(request => /dataset-(it|en)-/.test(request.url))) return true;
    }
    return false;
  }, null, { timeout: 30_000 });
}

// The concepts index is a <details> — a persistent open left column on wide desktop
// (open by default), collapsible on phones. Ensure it is open rather than blindly
// toggling it, so the desktop default-open state is not accidentally closed.
async function ensureIndexOpen(page: Page) {
  const details = page.locator(".cs-manual-index");
  if (!(await details.evaluate((el) => (el as HTMLDetailsElement).open))) {
    await page.locator(".cs-manual-index > summary").click();
  }
  await expect(page.locator("#checklist_sidebar")).toBeVisible();
}

for (const initial of ["it", "en"] as const) {
  test(`offline reload, language switch, quiz, PBQ and saved progress (${initial})`, async ({ page, context, baseURL }) => {
    test.slow();
    await page.addInitScript(lang => localStorage.setItem("comptia_sy0701_lang", lang), initial);
    await page.goto("/");
    await ready(page);
    await expect(page.locator("html")).toHaveAttribute("lang", initial);
    await openTab(page, "studio");
    await ensureIndexOpen(page);
    const checkbox = page.locator("#checklist_sidebar [role=checkbox]").first();
    await checkbox.click();
    await expect(checkbox).toHaveAttribute("aria-checked", "true");
    const checklist = await page.evaluate(() => localStorage.getItem("comptia_sy0701_checklist"));
    expect(checklist).not.toBeNull();
    // Warm health once: it must still fail without a network, never come from cache.
    expect(await page.evaluate(async () => (await fetch("/healthz")).status)).toBe(200);
    const cacheUrls = await page.evaluate(async () => {
      const keys = (await caches.keys()).filter(key => key.startsWith("comptia-sy0701-offline-v1-"));
      return (await Promise.all(keys.map(async key => (await (await caches.open(key)).keys()).map(request => request.url)))).flat();
    });
    expect(cacheUrls.some(url => /dataset-en-/.test(url))).toBe(true);
    expect(cacheUrls.some(url => /dataset-it-/.test(url))).toBe(true);
    expect(cacheUrls.some(url => /\/api(?:\/|$)|\/healthz/.test(url))).toBe(false);
    const apiRequests: string[] = [];
    page.on("request", request => { if (request.url().startsWith(`${baseURL}/api/`)) apiRequests.push(request.url()); });

    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await openTab(page, "studio");
    await ensureIndexOpen(page);
    await expect(page.locator("#domain_guide_1")).toBeVisible();
    await expectOfflineStatus(page, /Sei offline|You are offline/);
    expect(await page.evaluate(() => localStorage.getItem("comptia_sy0701_checklist"))).toBe(checklist);
    await expect(checkbox).toHaveAttribute("aria-checked", "true");
    const other = initial === "it" ? "en" : "it";
    await page.locator(`#lang_btn_${other}`).click();
    await expect(page.locator("html")).toHaveAttribute("lang", other);
    await openTab(page, "glossary");
    await page.locator("#glossary_search_input").fill("SIEM");
    await expect(page.locator("#glossary_grid")).toContainText("SIEM");

    // The MCQ quiz and PBQ practice now both live in the Simulator tab.
    await openTab(page, "quiz");
    await page.getByRole("button", { name: /Mini/ }).first().click();
    await page.locator("#start_quiz_btn").click();
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press("1");
      if (await page.locator("#quiz_confirm_btn").isDisabled()) await page.keyboard.press("2");
      await page.keyboard.press("Enter");
      await expect(page.locator("#quiz_feedback_box")).toBeVisible();
      await page.keyboard.press("Enter");
    }
    await expect(page.locator("#quiz_completed_screen")).toBeVisible();
    const progress = await page.evaluate(keys => ({ history: localStorage.getItem(keys.quizHistory), questions: localStorage.getItem(keys.questionProgress) }), STORAGE_KEYS);
    expect(JSON.parse(progress.history ?? "[]").length).toBeGreaterThan(0);
    expect(Object.keys(JSON.parse(progress.questions ?? "{}")).length).toBe(10);

    // PBQ practice, folded into the Simulator, also runs offline.
    await page.locator("#sim_mode_practice").click();
    await page.locator("#pbq_start_all").click();
    await expect(page.locator("#pbq_active")).toBeVisible();
    await expect(page.locator("#pbq_prompt")).not.toBeEmpty();

    expect(apiRequests).toEqual([]);
    expect(await page.evaluate(async () => fetch("/healthz").then(() => true).catch(() => false))).toBe(false);

    // A second tab/deep link also boots offline; no memory-only resources.
    const second = await context.newPage();
    await second.goto(`${baseURL}/#guida/2/2.4`, { waitUntil: "domcontentloaded" });
    await expect(second.locator("#domain_guide_2")).toHaveAttribute("open", "");
    expect(await second.evaluate(() => localStorage.getItem("comptia_sy0701_quiz_history"))).toBe(progress.history);
    await second.close();
    await context.setOffline(false);
    await ready(page);
  });
}

test("a completed update waits for the learner and preserves the running quiz until requested", async ({ page }) => {
  test.slow();
  const directory = mkdtempSync(join(tmpdir(), "offline-update-"));
  for (const file of [...offlineFiles("dist"), "/sw.js"]) {
    const destination = join(directory, file);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join("dist", file), destination);
  }
  const app = createApp({ isProduction: true, distPath: directory });
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  try {
    const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    await page.goto(origin);
    await ready(page);
    await expect(page.locator("#offline_update_btn")).toBeHidden();
    await openTab(page, "quiz");
    await page.getByRole("button", { name: /Mini/ }).first().click();
    await page.locator("#start_quiz_btn").click();
    const before = await page.locator("#main_quiz_question_screen").textContent();
    const script = readFileSync(join(directory, "sw.js"), "utf8").replace(/const CACHE = PREFIX \+ "[^"]+";/, 'const CACHE = PREFIX + "update-test-generation";');
    writeFileSync(join(directory, "sw.js"), script);
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update());
    await expect(page.locator("#offline_update_btn")).toBeVisible({ timeout: 30_000 });
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state)).toBe("installed");
    expect(await page.locator("#main_quiz_question_screen").textContent()).toBe(before);
    await expect(page.locator("#quiz_completed_screen")).toBeHidden();
    // Native Enter on the update button must not become a quiz confirmation.
    await page.locator("#offline_update_btn").focus();
    try {
      await Promise.all([page.waitForEvent("load", { timeout: 20_000 }), page.keyboard.press("Enter")]);
    } catch (error) {
      const diagnostic = await page.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        return { waiting: registration?.waiting?.state ?? null, active: registration?.active?.state,
          installing: registration?.installing?.state ?? null, caches: await caches.keys() };
      });
      console.log("Offline update lifecycle:", JSON.stringify(diagnostic));
      throw error;
    }
    await ready(page);
    await expect(page.locator("#offline_update_btn")).toBeHidden();
    const keys = await page.evaluate(async () => (await caches.keys()).filter(key => key.startsWith("comptia-sy0701-offline-v1-")));
    expect(keys.length).toBeLessThanOrEqual(2);
    expect(keys.some(key => key.endsWith("update-test-generation"))).toBe(true);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    rmSync(directory, { recursive: true, force: true });
  }
});
