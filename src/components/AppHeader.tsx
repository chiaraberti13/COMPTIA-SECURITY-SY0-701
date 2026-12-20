import { Activity, FileText, BookOpen, LayoutGrid, MessageSquare } from "lucide-react";
import { AppHeader as ShellHeader, Icon, type NavItem } from "../ds";
import { useLang, type UIKey } from "../i18n";

export type AppTab = "overview" | "studio" | "quiz" | "glossary";

const TABS: { id: AppTab; label: UIKey; icon: typeof BookOpen }[] = [
  { id: "overview", label: "tab.overviewShort", icon: LayoutGrid },
  { id: "studio", label: "tab.studioShort", icon: BookOpen },
  { id: "glossary", label: "tab.glossaryShort", icon: FileText },
  { id: "quiz", label: "tab.quizShort", icon: Activity },
];

/** Studio shell header: brand · tabs · AI trainer · IT|EN · sun|moon · hamburger. */
export default function AppHeader({ activeTab, onTabChange, sidebarOpen, onToggleSidebar }: {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}) {
  const { t, lang, setLang, isLoadingLang } = useLang();
  const items: NavItem[] = TABS.map(({ id, label, icon }) => ({
    id,
    label: t(label),
    icon,
    current: activeTab === id,
    tabId: `tab_btn_${id}`,
    onSelect: () => onTabChange(id),
  }));

  return (
    <ShellHeader
      id="app_header"
      fluid
      lang={lang}
      onLangChange={setLang}
      langDisabled={{ en: isLoadingLang }}
      langBusy={isLoadingLang ? "en" : undefined}
      langIdPrefix="lang_btn"
      brand={{
        mark: <svg viewBox="0 0 576 512" aria-hidden="true" focusable="false"><path d="M48 195.8l209.2 86.1c9.8 4 20.2 6.1 30.8 6.1s21-2.1 30.8-6.1l242.4-99.8c9-3.7 14.8-12.4 14.8-22.1s-5.8-18.4-14.8-22.1L318.8 38.1C309 34.1 298.6 32 288 32s-21 2.1-30.8 6.1L14.8 137.9C5.8 141.6 0 150.3 0 160L0 456c0 13.3 10.7 24 24 24s24-10.7 24-24l0-260.2zm48 71.7L96 384c0 53 86 96 192 96s192-43 192-96l0-116.6-142.9 58.9c-15.6 6.4-32.2 9.7-49.1 9.7s-33.5-3.3-49.1-9.7L96 267.4z" fill="currentColor" /></svg>,
        title: "CompTIA Security+ SY0-701",
        titleAs: "h1",
        titleId: "header_title",
        subtitle: t("header.subtitle"),
      }}
      items={items}
      navVariant="tabs"
      navLabel={t("a11y.mainNavigation")}
      actions={
        <button
          id="toggle_sidebar_btn"
          type="button"
          className="ds-btn"
          aria-label={t("tab.aiTrainer")}
          aria-pressed={sidebarOpen}
          onClick={onToggleSidebar}
        >
          <Icon icon={MessageSquare} />
          <span className="ds-btn-label">{t("tab.aiShort")}</span>
        </button>
      }
    />
  );
}
