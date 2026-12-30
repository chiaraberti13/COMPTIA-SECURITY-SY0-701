// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GlossarySection } from "../src/components/GlossarySection";
import { LanguageProvider } from "../src/i18n";
import { STORAGE_KEYS } from "../src/storage";

/**
 * Glossary search must be accent-insensitive. Many core Italian terms carry a
 * diacritic ("Integrità", "Disponibilità", "Autenticità"); a learner who types
 * them without the accent — a common habit — used to get zero results, which
 * read as a broken search. This pins the fix (src/components/GlossarySection.tsx,
 * foldText) so it cannot regress.
 */

const countCards = () => document.querySelectorAll('[id^="glossary_card_"]').length;

beforeEach(() => {
  // Force the Italian dataset: it is the source of truth and holds the accents.
  localStorage.setItem(STORAGE_KEYS.lang, "it");
});

afterEach(cleanup);

async function renderGlossary() {
  render(
    <LanguageProvider>
      <GlossarySection />
    </LanguageProvider>
  );
  await waitFor(() => expect(document.getElementById("glossary_search_input")).not.toBeNull());
  return document.getElementById("glossary_search_input") as HTMLInputElement;
}

const search = (input: HTMLInputElement, value: string) =>
  fireEvent.change(input, { target: { value } });

describe("glossary search", () => {
  it("renders a canonical glossary tile and keeps details and bookmark controls usable", async () => {
    const input = await renderGlossary();
    search(input, "RTO");
    const card = document.querySelector<HTMLElement>('[id^="glossary_card_"]');
    expect(card?.matches("article.eco-card")).toBe(true);
    expect(card?.querySelector(".eco-cardhead .eco-tag--area")).not.toBeNull();
    expect(card?.querySelector(".eco-def")?.textContent?.trim().length).toBeGreaterThan(0);
    expect(card?.querySelector(".eco-actions button")).not.toBeNull();
    const details = card!.querySelector("details")!;
    expect(details.open).toBe(false);
    fireEvent.click(details.querySelector("summary")!);
    expect(details.open).toBe(true);
    expect(details.querySelector('[id^="gloss-details-"]')?.textContent?.trim().length).toBeGreaterThan(0);
    fireEvent.click(details.querySelector("summary")!);
    expect(details.open).toBe(false);
    const bookmark = card!.querySelector<HTMLButtonElement>(".eco-cardhead button")!;
    const pressed = bookmark.getAttribute("aria-pressed");
    fireEvent.click(bookmark);
    expect(bookmark.getAttribute("aria-pressed")).not.toBe(pressed);
    fireEvent.click(bookmark);
  });

  it("finds an accented term typed without its accent", async () => {
    const input = await renderGlossary();

    search(input, "integrità");
    const withAccent = countCards();
    expect(withAccent).toBeGreaterThan(0);

    search(input, "integrita");
    expect(countCards()).toBe(withAccent);
  });

  it("matches diacritics in both directions for a second core term", async () => {
    const input = await renderGlossary();

    search(input, "disponibilità");
    const withAccent = countCards();
    expect(withAccent).toBeGreaterThan(0);

    search(input, "disponibilita");
    expect(countCards()).toBe(withAccent);
  });

  it("Enter in the search box scrolls to the results and leaves the filter intact", async () => {
    const input = await renderGlossary();
    // jsdom has no layout engine: stub scrollIntoView to observe the call.
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };

    search(input, "backup");
    const filtered = countCards();
    expect(filtered).toBeGreaterThan(0);

    input.focus();
    fireEvent.keyDown(input, { key: "Enter" });

    expect(scrolled.map((el) => el.id)).toEqual(["glossary_results"]);
    expect(document.activeElement).not.toBe(input);
    expect(countCards()).toBe(filtered);
  });

  it("a short query matches word starts only and lists the exact term first", async () => {
    const input = await renderGlossary();
    const total = countCards();

    search(input, "RTO");
    const cards = [...document.querySelectorAll('[id^="glossary_card_"]')];
    // "rto" used to match inside "supporto", "report", "importante"...: ~150 of 850.
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.length).toBeLessThan(total / 5);
    // The RTO entry itself comes first.
    expect(cards[0].querySelector("h3")?.textContent?.toUpperCase()).toContain("RTO");

    // Partial words still work from their start: "integr" finds "Integrità".
    search(input, "integr");
    expect(countCards()).toBeGreaterThan(0);
  });

  it("still matches plain terms and returns nothing for a non-existent one", async () => {
    const input = await renderGlossary();

    search(input, "backup");
    expect(countCards()).toBeGreaterThan(0);

    search(input, "zzzznotaterm");
    expect(countCards()).toBe(0);
  });

  it("a word that names a term stays tight instead of flooding via definitions", async () => {
    const input = await renderGlossary();
    const total = countCards();

    // "firewall", "server", "backup" are term names. Before the name-priority
    // fix, matching the word inside every definition and the long `details`
    // body kept dozens-to-hundreds of loosely related cards on screen
    // ("server" alone kept ~250 of 850). The search must now return only the
    // handful of entries actually named with the word.
    for (const [word, max] of [["firewall", 20], ["server", 25], ["backup", 20]] as const) {
      search(input, word);
      const n = countCards();
      expect(n).toBeGreaterThan(0);
      expect(n).toBeLessThan(max);
      expect(n).toBeLessThan(total / 10);
      // The best match — the entry whose name is/starts with the word — leads.
      const first = document.querySelector('[id^="glossary_card_"] h3')?.textContent ?? "";
      expect(first.toLowerCase()).toContain(word);
    }
  });

  it("falls back to definitions for an Italian word that names no term", async () => {
    const input = await renderGlossary();

    // Term names are English (with the Italian in parentheses), so an Italian
    // learner finds a concept like availability only through the definition.
    // The fallback must still return it — and rank the on-topic entry first.
    search(input, "disponibilità");
    expect(countCards()).toBeGreaterThan(0);
    const first = document.querySelector('[id^="glossary_card_"] h3')?.textContent ?? "";
    expect(first.toLowerCase()).toContain("availability");
  });

  it("does not match a word buried only in the long details body", async () => {
    const input = await renderGlossary();

    // A word present in a definition matches; the same search must drop the
    // entries where it appears only deep in the expandable `details` prose,
    // which was the main source of the unfiltered feel.
    search(input, "sicurezza");
    const shown = countCards();
    // Reproduced from the real IT dataset: ~123 definitions vs ~197 details
    // bodies word-start with "sicurezza". Searching details as well kept 277.
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThan(200);
  });
});
