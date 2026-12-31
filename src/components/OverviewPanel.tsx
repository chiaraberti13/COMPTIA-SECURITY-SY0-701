import { BookOpen, ClipboardCheck, LibraryBig, ArrowRight, Target, Gauge, FlaskConical, Layers } from "lucide-react";
import { useLang, type UIKey } from "../i18n";
import { getDomainTopics, getDomainQuestions } from "../localizedData";
import { getDomainGuide } from "../domainGuides";
import { OFFICIAL_OBJECTIVES } from "../questionObjectives";
import type { Readiness } from "../readiness";
import type { StudyAction } from "../studyPaths";
import type { AppTab } from "./AppHeader";
import ReadinessPanel from "./ReadinessPanel";
import StudyPathsPanel from "./StudyPathsPanel";

/**
 * The Panoramica (Overview) home, aligned with the sibling apps' first section.
 * It orients a beginner before any study: where to start, a snapshot of
 * readiness, shortcut cards to the other sections, and — restoring the
 * per-objective manual the learner expects — an index of every official
 * SY0-701 objective that jumps straight into that objective's chapter of the
 * Manual (reusing the shared guide anchors).
 */
export default function OverviewPanel({
  readiness,
  onTrainObjective,
  onStudyAction,
  onNavigate,
  checkedItems = {},
}: {
  readiness: Readiness;
  onTrainObjective: (code: string) => void;
  onStudyAction: (action: StudyAction) => void;
  onNavigate: (tab: AppTab) => void;
  checkedItems?: Record<string, boolean>;
}) {
  const { t, lang } = useLang();

  const shortcuts: {
    tab: AppTab;
    icon: typeof BookOpen;
    title: UIKey;
    desc: UIKey;
  }[] = [
    { tab: "studio", icon: BookOpen, title: "ov.cardManualTitle", desc: "ov.cardManualDesc" },
    { tab: "practice", icon: FlaskConical, title: "ov.cardPracticeTitle", desc: "ov.cardPracticeDesc" },
    { tab: "glossary", icon: LibraryBig, title: "ov.cardGlossaryTitle", desc: "ov.cardGlossaryDesc" },
    { tab: "quiz", icon: ClipboardCheck, title: "ov.cardExamTitle", desc: "ov.cardExamDesc" },
  ];

  const domainMeta = [1, 2, 3, 4, 5] as const;
  const domainTopics = domainMeta.map((domain) => ({ domain, topics: getDomainTopics(domain, lang).flatMap((g) => g.subtopics) }));
  const resume = domainTopics.map(({ domain, topics }) => ({ domain, topic: topics.find((topic) => !checkedItems[topic.checklistKey]) })).find(({ topic }) => topic);
  const recQuestions = resume ? getDomainQuestions(resume.domain, lang).length : 0;

  return (
    <div
      className="flex-1 bg-slate-950 p-4 sm:p-6"
      id="overview_layout"
      aria-labelledby="overview_title"
    >
      <div className="mx-auto w-full max-w-7xl eco-dashboard-stack">
        {/* Page-specific h1 (the brand is no longer a heading); the visible hero
          title stays an h2 so the section hierarchy below it does not skip. */}
        <h1 className="sr-only">{lang === "it" ? "Panoramica" : "Overview"}</h1>
        {/* Intro */}
        <header className="ds-hero eco-dashboard-hero"><div>
          <p className="ds-eyebrow">{t("ov.eyebrow")}</p>
          <h2 id="overview_title" className="ds-hero-title">
            {t("ov.title")}
          </h2>
          <p className="ds-hero-lead">
            {t("ov.subtitle")}
          </p>
          <div className="eco-actions"><button className="ds-btn ds-btn-primary" onClick={() => resume?.topic ? onStudyAction({ kind: "concept", domain: resume.domain, checklistKey: resume.topic.checklistKey }) : onNavigate("studio")}>{lang === "it" ? "Continua manuale" : "Continue manual"}</button><button className="ds-btn" onClick={() => onNavigate("practice")}>{t("tab.practiceShort")}</button></div></div>
          <div className="eco-flow prac-preview">
            <div className="eco-flow-top">
              <span>{lang === "it" ? "Anteprima pratica" : "Practice preview"}</span>
              <span className="prac-tag">{lang === "it" ? "Scenario sintetico" : "Synthetic scenario"}</span>
            </div>
            <div className="prac-tiles">
              <div className="prac-tile active">
                <span>{lang === "it" ? "Dominio" : "Domain"}</span>
                <strong>{resume ? `D${resume.domain}` : "—"}</strong>
              </div>
              <div className="prac-tile">
                <span>{lang === "it" ? "Concetto" : "Concept"}</span>
                <strong>{resume?.topic ? resume.topic.name : "—"}</strong>
              </div>
              <div className="prac-tile">
                <span>{lang === "it" ? "Domande del dominio" : "Domain questions"}</span>
                <strong>{resume ? String(recQuestions) : "—"}</strong>
              </div>
            </div>
            <p className="prac-cap">{lang === "it" ? "Leggi gli obiettivi, esercitati e verifica le risposte con spiegazione." : "Read the objectives, practice and check answers with explanations."}</p>
            <button type="button" className="ds-btn ds-btn-primary prac-cta" onClick={() => onNavigate("practice")}>{lang === "it" ? "Prova lo scenario" : "Try the scenario"}<ArrowRight aria-hidden="true" /></button>
          </div>
        </header>

        <div className="eco-stats">
          {([
            [domainMeta.length, lang === "it" ? "Domini" : "Domains", Layers],
            [Object.values(OFFICIAL_OBJECTIVES).flat().length, lang === "it" ? "Obiettivi" : "Objectives", Target],
            [domainMeta.reduce((n, d) => n + getDomainTopics(d, lang).reduce((a, g) => a + g.subtopics.length, 0), 0), lang === "it" ? "Concetti" : "Concepts", BookOpen],
            [domainMeta.reduce((n, d) => n + getDomainQuestions(d, lang).length, 0), lang === "it" ? "Domande" : "Questions", ClipboardCheck]
          ] as const).map(([value, name, Icon]) => <div className="eco-stat" key={name}><div className="eco-stat-top"><strong>{value}</strong><Icon className="eco-stat-icon" aria-hidden="true" /></div><span>{name}</span></div>)}
        </div>
        {/* Section catalog — placed right after the KPIs like the OSI curriculum,
            using the shared eco-card so it matches the domain cards below. */}
        <section className="eco-dashboard-section" aria-labelledby="overview_sections_title">
          <h2 className="eco-subhead" id="overview_sections_title">{lang === "it" ? "Scegli cosa fare" : "Choose an activity"}</h2>
          <nav aria-labelledby="overview_sections_title" className="eco-dashboard-grid">
            {shortcuts.map(({ tab, icon: Icon, title, desc }) => (
              <button
                key={tab}
                type="button"
                id={`overview_card_${tab}`}
                onClick={() => onNavigate(tab)}
                className="eco-card eco-dashboard-card text-left"
              >
                <span className="eco-tile"><Icon aria-hidden="true" /></span>
                <h3>{t(title)}</h3>
                <p>{t(desc)}</p>
                <span className="eco-actions items-center">
                  {t("ov.open")}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            ))}
          </nav>
        </section>

        <div className="eco-grid">
          {domainMeta.map(domain => (
            <button
              key={domain}
              type="button"
              className="eco-card"
              onClick={() => onStudyAction({ kind: "guide", domain, objective: OFFICIAL_OBJECTIVES[domain][0] })}
            >
              <span className="eco-cardhead">
                <span className="eco-tile"><BookOpen aria-hidden="true" /></span>
                <span className="eco-tag">{getDomainGuide(domain, lang).weight}% <small>{lang === "it" ? "dell'esame" : "of the exam"}</small></span>
              </span>
              <span className="eco-card-title">{t(`domainMeta.${domain}.name` as UIKey)}</span>
              <span className="eco-card-desc">{OFFICIAL_OBJECTIVES[domain].length} {lang === "it" ? "obiettivi" : "objectives"}</span>
              <span className="eco-count">{domainTopics.find(d => d.domain === domain)!.topics.filter(topic => checkedItems[topic.checklistKey]).length}/{domainTopics.find(d => d.domain === domain)!.topics.length} {lang === "it" ? "concetti studiati" : "concepts studied"}</span>
              <span className="eco-actions">{t("ov.open")} <ArrowRight aria-hidden="true" /></span>
            </button>
          ))}
        </div>

        {/* Readiness snapshot from the saved progress */}
        <section aria-labelledby="overview_readiness_title" className="space-y-3">
          <div className="flex items-center gap-2 text-cyan-400">
            <Gauge className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h3 id="overview_readiness_title" className="eco-subhead">
              {t("ov.readinessTitle")}
            </h3>
          </div>
          <ReadinessPanel readiness={readiness} onTrainObjective={onTrainObjective} />
        </section>

        {/* Where do I start? */}
        <StudyPathsPanel defaultOpen={false} onAction={onStudyAction} />

        {/* Per-objective manual index: jump straight into the Manual at an objective */}
        <section
          aria-labelledby="overview_objectives_title"
          className="space-y-3 rounded-lg border border-slate-800 bg-slate-900 p-4"
          id="overview_objectives"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-cyan-400">
              <Target className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h3 id="overview_objectives_title" className="eco-subhead">
                {t("ov.objectivesTitle")}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">{t("ov.objectivesSubtitle")}</p>
          </div>

          <div className="space-y-4">
            {domainMeta.map((domain) => (
              <div key={domain} className="space-y-2">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                  {t(`domainMeta.${domain}.name` as UIKey)}
                </h4>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {OFFICIAL_OBJECTIVES[domain].map((code) => (
                    <li key={code}>
                      <button
                        type="button"
                        id={`overview_objective_${code.replace(".", "_")}`}
                        onClick={() =>
                          onStudyAction({ kind: "guide", domain, objective: code })
                        }
                        className="flex w-full items-start gap-2.5 rounded-md border border-slate-800 bg-slate-950/40 px-3 py-2 text-left transition-colors hover:border-cyan-500/50 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                      >
                        <span className="shrink-0 font-mono text-xs font-bold text-cyan-400">
                          {code}
                        </span>
                        <span className="min-w-0 flex-1 text-sm leading-snug text-slate-300">
                          {t(`objective.${code}` as UIKey)}
                        </span>
                        <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
