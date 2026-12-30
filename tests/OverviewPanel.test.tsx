// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import OverviewPanel from "../src/components/OverviewPanel";
import { LanguageProvider } from "../src/i18n";
import { computeReadiness } from "../src/readiness";

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("comptia_sy0701_lang", "it");
});
afterEach(cleanup);

it("exposes the prototype's four dashboard destinations in canonical order without changing actions", () => {
  const onNavigate = vi.fn();
  const readiness = computeReadiness({ questions: [], progress: {}, questionsByObjective: new Map() });
  render(<LanguageProvider><OverviewPanel readiness={readiness} onNavigate={onNavigate} onTrainObjective={vi.fn()} onStudyAction={vi.fn()} /></LanguageProvider>);
  expect(screen.getByRole("heading", { name: "Scegli cosa fare" })).toBeTruthy();
  const nav = screen.getByRole("navigation", { name: "Scegli cosa fare" });
  const buttons = within(nav).getAllByRole("button");
  expect(buttons.map(button => button.id)).toEqual([
    "overview_card_studio", "overview_card_practice", "overview_card_glossary", "overview_card_quiz",
  ]);
  buttons.forEach(button => fireEvent.click(button));
  expect(onNavigate.mock.calls).toEqual([["studio"], ["practice"], ["glossary"], ["quiz"]]);
});
