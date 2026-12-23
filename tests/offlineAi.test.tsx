// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { LanguageProvider } from "../src/i18n";
import { useRemediation } from "../src/hooks/useRemediation";

const wrapper = ({ children }: { children: ReactNode }) => <LanguageProvider>{children}</LanguageProvider>;
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("comptia_sy0701_lang", "it");
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("remediation offline", () => {
  it("blocks the adaptive remediation call before fetch when offline", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useRemediation({ onLocked: vi.fn() }), { wrapper });
    await act(async () => {
      await result.current.start([], []);
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.remediationActive).toBe(false);
    expect(result.current.remediationError).toContain("connessione Internet");
  });
});
