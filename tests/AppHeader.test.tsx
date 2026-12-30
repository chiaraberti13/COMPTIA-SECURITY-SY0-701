// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AppHeader from "../src/components/AppHeader";
import { LanguageProvider } from "../src/i18n";

/*
 * The language switch as the learner uses it, in the header: the pressed
 * state that screen readers announce, the document language that sets their
 * pronunciation, and the choice remembered for the next visit.
 */

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("comptia_sy0701_lang", "it");
});
afterEach(cleanup);

function renderHeader(onTabChange = vi.fn()) {
  render(
    <LanguageProvider>
      <AppHeader activeTab="studio" onTabChange={onTabChange} />
    </LanguageProvider>
  );
  return { it: screen.getByRole("button", { name: /^IT · Italiano/ }), en: screen.getByRole("button", { name: /^EN · English/ }) };
}

describe("AppHeader language switch", () => {
  it("marks the active language as pressed, and switches to English and back", { timeout: 20000 }, async () => {
    const { it: itButton, en } = renderHeader();
    expect(itButton.getAttribute("aria-pressed")).toBe("true");
    expect(en.getAttribute("aria-pressed")).toBe("false");
    expect(document.documentElement.lang).toBe("it");

    fireEvent.click(en);
    // The English dataset is a separate chunk: the switch waits for it.
    // The first load of that chunk (about 2 MB of source) can take a few seconds in jsdom.
    await waitFor(() => expect(en.getAttribute("aria-pressed")).toBe("true"), { timeout: 15000 });
    expect(itButton.getAttribute("aria-pressed")).toBe("false");
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("comptia_sy0701_lang")).toBe("en");

    fireEvent.click(itButton);
    await waitFor(() => expect(itButton.getAttribute("aria-pressed")).toBe("true"));
    expect(document.documentElement.lang).toBe("it");
    expect(localStorage.getItem("comptia_sy0701_lang")).toBe("it");
  });

  it("translates the interface in place", async () => {
    const onTabChange = vi.fn();
    const { en } = renderHeader(onTabChange);
    const tabs = () => screen.getAllByRole("tab").map((b) => b.textContent?.trim() ?? "");
    const italian = tabs();
    fireEvent.click(en);
    await waitFor(() => expect(en.getAttribute("aria-pressed")).toBe("true"));
    expect(tabs()).not.toEqual(italian);
    expect(tabs()).toEqual(["Dashboard", "Manual", "Practice", "Glossary", "Assessment"]);
  });
});

describe("AppHeader navigation", () => {
  it("keeps language controls outside the study tabs and removes the persistent AI button", () => {
    renderHeader();
    const tablist = screen.getByRole("tablist");
    expect(tablist.querySelectorAll('[role="tab"]')).toHaveLength(5);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent?.trim())).toEqual(["Dashboard", "Manuale", "Pratica", "Glossario", "Verifica"]);
    expect(tablist.querySelectorAll("button:not([role='tab'])")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "AI Trainer" })).toBeNull();
    expect(screen.getByRole("group", { name: "Lingua" })).toBeTruthy();
    // renderHeader passes activeTab="studio", shown as "Manuale".
    expect(screen.getByRole("tab", { name: "Manuale" }).tabIndex).toBe(0);
    expect(screen.getByRole("tab", { name: "Dashboard" }).tabIndex).toBe(-1);
    expect(screen.getByRole("tab", { name: "Verifica" }).tabIndex).toBe(-1);
  });

  it("moves focus and activates adjacent or endpoint tabs from the keyboard", () => {
    const change = vi.fn();
    renderHeader(change);
    // Tab order: Dashboard (overview), Manuale (studio), Pratica (practice), Glossario (glossary), Verifica (quiz).
    const tabs = screen.getAllByRole("tab");
    const last = tabs.length - 1;
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
    expect(document.activeElement).toBe(tabs[last]);
    expect(change).toHaveBeenLastCalledWith("quiz");
    fireEvent.keyDown(tabs[last], { key: "ArrowRight" });
    expect(document.activeElement).toBe(tabs[0]);
    expect(change).toHaveBeenLastCalledWith("overview");
    fireEvent.keyDown(tabs[0], { key: "End" });
    expect(document.activeElement).toBe(tabs[last]);
    expect(change).toHaveBeenLastCalledWith("quiz");
    fireEvent.keyDown(tabs[last], { key: "Home" });
    expect(document.activeElement).toBe(tabs[0]);
    fireEvent.click(tabs[1]);
    expect(change).toHaveBeenLastCalledWith("studio");
  });
});
