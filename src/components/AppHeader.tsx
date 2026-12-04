import { Activity, FileText, BookOpen, MessageSquare, ShieldCheck } from "lucide-react";
import { AppHeader as ShellHeader, Icon, type NavItem } from "../ds";
import { useLang, type UIKey } from "../i18n";

export type AppTab = "studio" | "quiz" | "glossary";

const TABS: { id: AppTab; label: UIKey; icon: typeof BookOpen }[] = [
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
        mark: <ShieldCheck />,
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
