import ExamScreen from "./components/ExamScreen";
import ScrollDock from "./components/ScrollDock";
import { useExamSession } from "./hooks/useExamSession";
import { assembleExam, availableExamPbqs } from "./exam";
import React, { useState, useEffect, useEffectEvent, useMemo } from "react";
import { X, AlertTriangle, Activity, ClipboardList, Layers, BookOpen, ClipboardCheck, CircleCheck, ArrowRight } from "lucide-react";
import { domainIcon } from "./domainIcons";
import {
  getDomainTopics,
  getDomainQuestions,
  questionUid,
  sourceQuestionId,
} from "./localizedData";
import { ALL_OBJECTIVES, questionIdsByObjective } from "./questionObjectives";
import { Question } from "./types";
import { MotionConfig } from "motion/react";
import { GlossarySection } from "./components/GlossarySection";
import { useLang, type UIKey } from "./i18n";
import { getDomainGuide } from "./domainGuides";
import { STORAGE_KEYS, readJSON } from "./storage";
import { sanitizeChecklist } from "./progressBackup";
import { buildGlossaryIndex } from "./glossaryIndex";
import { useOfflineStudy } from "./hooks/useOfflineStudy";
import { useQuizSession } from "./hooks/useQuizSession";
import { useStudySession } from "./hooks/useStudySession";
import { useQuizSetup, SIMULATION_LENGTHS } from "./hooks/useQuizSetup";
import QuizSetupScreen from "./components/QuizSetupScreen";
import QuizResultsScreen from "./components/QuizResultsScreen";
import QuizQuestionScreen from "./components/QuizQuestionScreen";
import NewQuestionsModal from "./components/NewQuestionsModal";
import Onboarding from "./components/Onboarding";
import AppHeader, { type AppTab } from "./components/AppHeader";
import OfflineStatus from "./components/OfflineStatus";
import ChecklistSidebar from "./components/ChecklistSidebar";
import StudyContent from "./components/StudyContent";
import OverviewPanel from "./components/OverviewPanel";
import PbqScreen from "./components/PbqScreen";
import { usePbqSession } from "./hooks/usePbqSession";
import { getPbqScenarios } from "./localizedPbq";
import { useFlashcards } from "./hooks/useFlashcards";
import { buildAcronymDeck, type AcronymCard } from "./flashcards";
import {
  computeReadiness,
  selectReviewObjectives,
  summarizeRunByObjective,
} from "./readiness";
import {
  shuffle,
  selectDueReviewQuestions,
  summarizeWeakTopics,
  isSelectionCorrect,
  EXAM_QUESTION_COUNT,
} from "./quiz";
import type { StudyAction } from "./studyPaths";
import { parseStudyAnchor } from "./studyAnchors";

export default function App() {
  // Localization
  const { lang, t } = useLang();
  const DOMAIN_1_TOPICS = useMemo(() => getDomainTopics(1, lang), [lang]);
  const DOMAIN_2_TOPICS = useMemo(() => getDomainTopics(2, lang), [lang]);
  const DOMAIN_3_TOPICS = useMemo(() => getDomainTopics(3, lang), [lang]);
  const DOMAIN_4_TOPICS = useMemo(() => getDomainTopics(4, lang), [lang]);
  const DOMAIN_5_TOPICS = useMemo(() => getDomainTopics(5, lang), [lang]);
  const DOMAIN_1_QUESTIONS = useMemo(() => getDomainQuestions(1, lang), [lang]);
  const DOMAIN_2_QUESTIONS = useMemo(() => getDomainQuestions(2, lang), [lang]);
  const DOMAIN_3_QUESTIONS = useMemo(() => getDomainQuestions(3, lang), [lang]);
  const DOMAIN_4_QUESTIONS = useMemo(() => getDomainQuestions(4, lang), [lang]);
  const DOMAIN_5_QUESTIONS = useMemo(() => getDomainQuestions(5, lang), [lang]);
  // Glossary terms (acronyms like SIEM/ZTA and full names like "Zero Trust")
  // linked from questions, concepts and the domain guides.
  const GLOSSARY_INDEX = useMemo(
    () =>
      buildGlossaryIndex(
        [
          DOMAIN_1_TOPICS,
          DOMAIN_2_TOPICS,
          DOMAIN_3_TOPICS,
          DOMAIN_4_TOPICS,
          DOMAIN_5_TOPICS,
        ].flatMap((groups) => groups.flatMap((g) => g.subtopics)),
      ),
    [
      DOMAIN_1_TOPICS,
      DOMAIN_2_TOPICS,
      DOMAIN_3_TOPICS,
      DOMAIN_4_TOPICS,
      DOMAIN_5_TOPICS,
    ],
  );

  const ALL_QUESTIONS = useMemo(
    () => [
      ...DOMAIN_1_QUESTIONS,
      ...DOMAIN_2_QUESTIONS,
      ...DOMAIN_3_QUESTIONS,
      ...DOMAIN_4_QUESTIONS,
      ...DOMAIN_5_QUESTIONS,
    ],
    [
      DOMAIN_1_QUESTIONS,
      DOMAIN_2_QUESTIONS,
      DOMAIN_3_QUESTIONS,
      DOMAIN_4_QUESTIONS,
      DOMAIN_5_QUESTIONS,
    ],
  );

  // Navigation & General App State
  // Panoramica (Overview) is the home: it orients a beginner before any study.
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    const seg = window.location.hash.replace(/^#/, "").split("/")[0];
    return (["overview", "studio", "practice", "quiz", "glossary"] as const).includes(
      seg as AppTab,
    )
      ? (seg as AppTab)
      : "overview";
  });
  // Keep the active tab in the URL hash so a page refresh restores the section
  // instead of always returning to the overview. Deeper stable-link anchors
  // (e.g. "#studio/4/CVE") keep their first segment equal to the tab, so they
  // are left untouched.
  useEffect(() => {
    const seg = window.location.hash.replace(/^#/, "").split("/")[0];
    if (seg !== activeTab) {
      try {
        window.history.replaceState(null, "", "#" + activeTab);
      } catch {
        /* history unavailable */
      }
    }
  }, [activeTab]);
  // Inside the Simulator tab: the full timed exam, or the PBQ practice drill
  // (the former standalone "Pratica" tab, folded in here).
  const [simMode, setSimMode] = useState<"exam" | "practice">("exam");
  // The study area: domain, selected concept and ticked checklist.
  const study = useStudySession();
  const { activeDomain } = study;
  const handleSwitchDomain = study.switchDomain;
  // Read once at start-up:
  // the "Where do I start?" panel opens only for a learner with no progress.
  const [isNewLearner] = useState(
    () =>
      Object.keys(
        sanitizeChecklist(readJSON<unknown>(STORAGE_KEYS.checklist, {})),
      ).length === 0 &&
      readJSON<unknown[]>(STORAGE_KEYS.quizHistory, []).length === 0,
  );
  const DOMAIN_GUIDE = useMemo(
    () => getDomainGuide(activeDomain, lang),
    [activeDomain, lang],
  );
  // Offline-study lifecycle (service worker).
  const offline = useOfflineStudy();

  // Performance-based scenarios (ordering / matching), their own in-memory run.
  const pbq = usePbqSession();
  const PBQ_SCENARIOS = useMemo(() => getPbqScenarios(lang), [lang]);

  // Acronym flashcards: deck derived from the study content, spaced-repetition
  // schedule persisted locally (reuses the quiz intervals).
  const flashcards = useFlashcards();
  const ACRONYM_DECK = useMemo<AcronymCard[]>(
    () =>
      buildAcronymDeck({
        1: DOMAIN_1_TOPICS,
        2: DOMAIN_2_TOPICS,
        3: DOMAIN_3_TOPICS,
        4: DOMAIN_4_TOPICS,
        5: DOMAIN_5_TOPICS,
      }),
    [
      DOMAIN_1_TOPICS,
      DOMAIN_2_TOPICS,
      DOMAIN_3_TOPICS,
      DOMAIN_4_TOPICS,
      DOMAIN_5_TOPICS,
    ],
  );

  // Inline notification, replacing window.alert().
  const [toast, setToast] = useState<string | null>(null);

  // Quiz state
  // Objective of the run in progress, when it is an objective quiz.
  const [activeObjective, setActiveObjective] = useState<string | null>(null);
  const [showNewQuestionsModal, setShowNewQuestionsModal] = useState(false);
  // Manual (studio) concepts index: a persistent left column on wide desktop
  // (open by default there), a collapsible disclosure on narrower screens. One
  // ChecklistSidebar instance either way (its ids are unique in the document).
  const [manualQuery, setManualQuery] = useState("");
  const [indexOpen, setIndexOpen] = useState(
    () =>
      typeof window !== "undefined" &&
      !!window.matchMedia?.("(min-width: 1024px)")?.matches,
  );
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try { return !localStorage.getItem("comptia-onboarded"); } catch { return false; }
  });
  const dismissOnboarding = () => {
    try { localStorage.setItem("comptia-onboarded", "1"); } catch { /* ignore */ }
    setShowOnboarding(false);
  };

  // The simulator run and the progress it saves.
  const quiz = useQuizSession({ paused: false });
  const {
    activeQuestions,
    quizStarted,
    currentQuestionIndex,
    selectedOptions,
    quizCompleted,
    showFeedback,
    wrongQuestions,
    quizAnswers,
    setTimerEnabled,
    questionProgress,
  } = quiz;
  const exam = useExamSession(quiz.recordExam);
  const handleSelectOption = quiz.select;
  const handleConfirmAnswer = quiz.confirm;
  const handleNextQuestion = quiz.next;
  const handleClearHistory = quiz.clearHistory;

  // Topics of the domain on screen.
  const STUDY_TOPICS = [
    DOMAIN_1_TOPICS,
    DOMAIN_2_TOPICS,
    DOMAIN_3_TOPICS,
    DOMAIN_4_TOPICS,
    DOMAIN_5_TOPICS,
  ][activeDomain - 1];

  // Auto-dismiss the inline notification.
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Localized label for a question difficulty level. Falls back to the raw
  // value for levels not in the dictionary (e.g. AI-generated English levels).
  const levelLabel = (lvl: string): string => {
    const key = `level.${lvl}` as UIKey;
    const label = t(key);
    return label === key ? lvl : label;
  };

  // Render markdown helper
  // Quiz Handling

  /**
   * Starts a simulator run on the given set. Every entry point into a run
   * goes through here, so the session (useQuizSession) and the state kept in
   * App (the active objective) are always reset together.
   */
  const beginQuizRun = (questions: Question[]) => {
    quiz.begin(questions);
    setActiveObjective(null);
  };

  const handleStartExam = () => {
    const counts = setup.customCounts;
    const items = assembleExam(
      counts,
      Math.min(setup.examPbqCount, availableExamPbqs(counts, PBQ_SCENARIOS)),
      {
        1: DOMAIN_1_QUESTIONS,
        2: DOMAIN_2_QUESTIONS,
        3: DOMAIN_3_QUESTIONS,
        4: DOMAIN_4_QUESTIONS,
        5: DOMAIN_5_QUESTIONS,
      },
      PBQ_SCENARIOS,
      questionIdsByObjective(
        Object.fromEntries(
          [1, 2, 3, 4, 5].map((d) => [d, getDomainQuestions(d, "it")]),
        ),
        sourceQuestionId,
      ),
    );
    exam.begin(items, quiz.timerEnabled);
  };

  const handleStartQuiz = () => {
    const questionsToUse = setup.draw({
      1: DOMAIN_1_QUESTIONS,
      2: DOMAIN_2_QUESTIONS,
      3: DOMAIN_3_QUESTIONS,
      4: DOMAIN_4_QUESTIONS,
      5: DOMAIN_5_QUESTIONS,
    });

    if (questionsToUse.length === 0) {
      setToast(t("quiz.selectAtLeastOne"));
      return;
    }

    beginQuizRun(questionsToUse);
  };

  const dueReviewQuestions = useMemo(
    () => selectDueReviewQuestions(ALL_QUESTIONS, questionProgress),
    [ALL_QUESTIONS, questionProgress],
  );

  const weakTopicSummary = useMemo(
    () => summarizeWeakTopics(ALL_QUESTIONS, questionProgress),
    [ALL_QUESTIONS, questionProgress],
  );

  // Question ids per official objective. Built once from the Italian source,
  // whose topics key the mapping; the ids are the same in both languages.
  const questionsByObjective = useMemo(
    () =>
      questionIdsByObjective(
        Object.fromEntries(
          [1, 2, 3, 4, 5].map((d) => [d, getDomainQuestions(d, "it")]),
        ),
        sourceQuestionId,
      ),
    [],
  );

  // The ten questions added last to Domain 1, offered as a short test.
  const NEW_QUESTIONS = DOMAIN_1_QUESTIONS.filter(
    (q) => q.id >= questionUid(1, 141) && q.id <= questionUid(1, 150),
  );
  const handleStartNewQuestions = () => beginQuizRun(NEW_QUESTIONS);

  const handleStartObjectiveQuiz = (code: string = objectiveChoice) => {
    const ids = new Set(questionsByObjective.get(code) ?? []);
    const questions = ALL_QUESTIONS.filter((q) => ids.has(q.id));
    if (questions.length === 0) return;
    setQuizFocus("objective");
    beginQuizRun(shuffle(questions));
    setActiveObjective(code);
  };

  // "Train objective X" from the readiness view: the same run as choosing it in the list.
  const handleTrainObjective = (code: string) => {
    setObjectiveChoice(code);
    handleStartObjectiveQuiz(code);
  };

  const readiness = useMemo(
    () =>
      computeReadiness({
        questions: ALL_QUESTIONS,
        progress: questionProgress,
        questionsByObjective,
      }),
    [ALL_QUESTIONS, questionProgress, questionsByObjective],
  );

  // Per-objective breakdown of the finished run, for the post-session analysis
  // on the results screen (empty until the run is over). An unanswered question
  // (timer expiry) counts as wrong, like the score itself.
  const runObjectives = useMemo(() => {
    if (!quizCompleted) return [];
    const run = activeQuestions.map((q) => ({
      id: q.id,
      correct:
        quizAnswers[q.id] !== undefined &&
        isSelectionCorrect(q, quizAnswers[q.id]),
    }));
    return summarizeRunByObjective(run, questionsByObjective);
  }, [quizCompleted, activeQuestions, quizAnswers, questionsByObjective]);

  const handleStartSmartReview = () => {
    if (dueReviewQuestions.length === 0) return;
    setQuizFocus("review");
    beginQuizRun(shuffle(dueReviewQuestions));
  };

  // Spaced review rolled up to the official objective: the objectives with
  // questions due now, weakest first, each reviewable on its own.
  const reviewObjectives = useMemo(
    () =>
      selectReviewObjectives({
        questions: ALL_QUESTIONS,
        progress: questionProgress,
        questionsByObjective,
      }),
    [ALL_QUESTIONS, questionProgress, questionsByObjective],
  );

  // The official sub-topics of each objective (bilingual, from the domain
  // guides): what the learner is pointed at to re-read before reviewing.
  const objectiveSubtopics = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const d of [1, 2, 3, 4, 5]) {
      for (const o of getDomainGuide(d, lang).objectives) {
        if (o.keyTopics?.length) map[o.code] = o.keyTopics;
      }
    }
    return map;
  }, [lang]);

  // Review just the questions of one objective that are due now (spaced), not
  // the whole objective: a short, targeted sitting that respects the schedule.
  const handleReviewObjective = (code: string) => {
    const entry = reviewObjectives.find((o) => o.code === code);
    const ids = new Set(entry?.dueIds ?? []);
    const questions = ALL_QUESTIONS.filter((q) => ids.has(q.id));
    if (questions.length === 0) return;
    setQuizFocus("review");
    beginQuizRun(shuffle(questions));
    setActiveObjective(code);
  };

  const handleRetryMistakes = () => {
    const mistakes = activeQuestions.filter((question) =>
      wrongQuestions.includes(question.id),
    );
    if (mistakes.length === 0) return;
    setQuizFocus("review");
    beginQuizRun(shuffle(mistakes));
  };

  /* ---------------------------------------------------------------- *
   * Keyboard shortcuts for the question screens: 1-4 to pick an option,
   * Enter to confirm and to move on. Typing in the chat must not trigger them.
   * ---------------------------------------------------------------- */
  useEffect(() => {
    // Keyboard shortcuts drive the active quiz question.
    if (
      exam.items.length ||
      activeTab !== "quiz" ||
      !quizStarted ||
      quizCompleted
    )
      return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      )
        return;

      const current = activeQuestions[currentQuestionIndex];
      if (!current) return;

      const digit = Number(e.key);
      if (
        Number.isInteger(digit) &&
        digit >= 1 &&
        digit <= current.options.length
      ) {
        e.preventDefault();
        handleSelectOption(digit - 1);
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        if (showFeedback) {
          handleNextQuestion();
        } else {
          handleConfirmAnswer();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    exam.items.length,
    activeTab,
    quizStarted,
    quizCompleted,
    currentQuestionIndex,
    showFeedback,
    selectedOptions,
    activeQuestions,
  ]);

  const maxQuestionsByDomain: Record<number, number> = {
    1: DOMAIN_1_QUESTIONS.length,
    2: DOMAIN_2_QUESTIONS.length,
    3: DOMAIN_3_QUESTIONS.length,
    4: DOMAIN_4_QUESTIONS.length,
    5: DOMAIN_5_QUESTIONS.length,
  };

  // The set-up screen: preset, questions per domain, chosen objective.
  const setup = useQuizSetup({ maxByDomain: maxQuestionsByDomain });
  const { setQuizFocus, objectiveChoice, setObjectiveChoice } = setup;
  const applyPreset = setup.applyPreset;

  /**
   * Brings an element into view once it is rendered (a tab switch mounts it on
   * the next frames) and moves keyboard focus to it or to `focusId`.
   */
  const revealElement = (id: string, focusId = id) => {
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let frames = 0;
    const tick = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({
          block: "center",
          behavior: reduceMotion ? "auto" : "smooth",
        });
        document.getElementById(focusId)?.focus({ preventScroll: true });
      } else if (++frames < 60) {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  };

  /**
   * Sets up and reveals a timed exam simulation of `total` questions, split
   * across the domains by the official SY0-701 weights. The timer is turned on;
   * it stays optional, since the learner can untick it before starting.
   */
  const handleApplyBlueprint = (total: number) => {
    setActiveTab("quiz");
    const weights = Object.fromEntries(
      [1, 2, 3, 4, 5].map((d) => [d, getDomainGuide(d, lang).weight]),
    );
    setup.applyBlueprint(total, weights);
    setTimerEnabled(true);
    revealElement("custom_quiz_summary_box", "start_quiz_btn");
  };

  /** Performs the jump behind a step of the "Where do I start?" paths. */
  const openDomainPractice = (domain: 1 | 2 | 3 | 4 | 5) => {
    setActiveTab("quiz");
    // Never discard a running quiz, exam or PBQ when opening a manual link.
    if ((exam.items.length > 0 && !exam.completed) ||
        (quizStarted && !quizCompleted) ||
        (pbq.started && !pbq.finished)) {
      setToast(lang === "it" ? "Completa la sessione in corso prima di iniziare una nuova esercitazione." : "Finish the current session before starting new practice.");
      return;
    }
    if (exam.items.length > 0) exam.exit();
    setup.applyCounts(Object.fromEntries([1, 2, 3, 4, 5].map(d => [d, d === domain ? Math.min(10, maxQuestionsByDomain[d]) : 0])));
    setSimMode("exam");
    beginQuizRun(shuffle(getDomainQuestions(domain, lang)).slice(0, 10));
  };

  const runStudyAction = (action: StudyAction) => {
    switch (action.kind) {
      case "guide": {
        handleSwitchDomain(action.domain);
        setActiveTab("studio");
        const openGuide = () => {
          const guide = document.getElementById(
            `domain_guide_${action.domain}`,
          ) as HTMLDetailsElement | null;
          if (!guide) return requestAnimationFrame(openGuide);
          guide.open = true;
          if (action.objective) {
            const target = `guide_objective_${action.objective.replace(".", "_")}`;
            revealElement(target, target);
          } else {
            revealElement(
              `domain_guide_${action.domain}`,
              `domain_guide_${action.domain}_summary`,
            );
          }
        };
        requestAnimationFrame(openGuide);
        break;
      }
      case "concept":
        study.openConcept(action.domain, action.checklistKey);
        setActiveTab("studio");
        revealElement(
          `concept_card_${action.checklistKey}`,
          `concept_title_${action.checklistKey}`,
        );
        break;
      case "glossary":
        setActiveTab("glossary");
        break;
      case "quiz":
        setActiveTab("quiz");
        applyPreset(action.preset);
        revealElement("custom_quiz_summary_box", "start_quiz_btn");
        break;
      case "exam":
        handleApplyBlueprint(EXAM_QUESTION_COUNT);
        break;
      case "review":
        setActiveTab("quiz");
        revealElement("smart_review_box", "smart_review_start_btn");
        break;
      case "objective":
        setActiveTab("quiz");
        revealElement("objective_quiz_box", "objective_select");
        break;
    }
  };

  // Stable links (src/studyAnchors.ts): "#studio/4/CVE" opens that concept,
  // "#guida/1/1.4" that objective of a guide, on load and whenever the hash
  // changes (a link inside the app, the back button, a pasted address).
  const followAnchor = useEffectEvent(() => {
    const action = parseStudyAnchor(
      window.location.hash,
      (domain, key) =>
        getDomainTopics(domain, "it").some((g) =>
          g.subtopics.some((s) => s.checklistKey === key),
        ),
      (objective) => ALL_OBJECTIVES.includes(objective),
    );
    if (action) runStudyAction(action);
    else {
      const tab = window.location.hash.slice(1) as AppTab;
      if ((["overview", "studio", "practice", "quiz", "glossary"] as const).includes(tab)) setActiveTab(tab);
    }
  });
  useEffect(() => {
    // The first read waits one frame, so the study area it targets is mounted.
    const frame = requestAnimationFrame(() => followAnchor());
    const onHashChange = () => followAnchor();
    window.addEventListener("hashchange", onHashChange);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);

  // Manual (studio tab) header stats, mirroring the stats band the sibling apps'
  // manuals carry (domains · concepts · questions · studied).
  const MANUAL_DOMAINS = [1, 2, 3, 4, 5] as const;
  const manualTopicsOf = (d: (typeof MANUAL_DOMAINS)[number]) => getDomainTopics(d, lang).flatMap((g) => g.subtopics);
  const manualConcepts = MANUAL_DOMAINS.reduce((n, d) => n + manualTopicsOf(d).length, 0);
  const manualStudied = MANUAL_DOMAINS.reduce((n, d) => n + manualTopicsOf(d).filter((tp) => study.checkedItems[tp.checklistKey]).length, 0);
  const manualQuestions = MANUAL_DOMAINS.reduce((n, d) => n + getDomainQuestions(d, lang).length, 0);
  const normalizeManual = (value: string) => value.toLocaleLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const manualMatches = manualQuery.trim() ? MANUAL_DOMAINS.flatMap(domain => manualTopicsOf(domain).filter(topic => normalizeManual([topic.name, topic.definition, topic.details, topic.examTip, topic.checklistKey].join(" ")).includes(normalizeManual(manualQuery.trim()))).map(topic => ({ domain, topic }))) : [];

  return (
    // reducedMotion="user": animations follow the operating-system setting
    // "reduce motion" (WCAG 2.3.3), transforms are skipped and only opacity fades.
    <MotionConfig reducedMotion="user">
      <div
        className="min-h-screen bg-slate-950 flex flex-col font-sans text-slate-100"
        id="app_root"
      >
        {/* Skip link: focusable, jumps to the main landmark. preventDefault keeps
          it from writing the hash, which drives tab routing. */}
        <a
          href="#main_split_layout"
          className="sr-only focus:not-sr-only focus:absolute focus:z-[300] focus:top-2 focus:left-2 focus:rounded-md focus:bg-cyan-700 focus:px-4 focus:py-2 focus:text-white focus:shadow-lg"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("main_split_layout")?.focus();
          }}
        >
          {lang === "it" ? "Vai al contenuto" : "Skip to content"}
        </a>
        {/* Top Professional Header - Sleek Interface Style */}
        {/* Phones and tablets: brand and language on the first row, the four
          sections as equal columns on the second, all visible without
          scrolling. From lg up everything sits on one row. */}
        <AppHeader
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onHelp={() => setShowOnboarding(true)}
        />

        {/* Main Content Area Grid — single main landmark for every tab. */}
        <main
          className="flex-1 flex relative"
          id="main_split_layout"
          tabIndex={-1}
          aria-label={lang === "it" ? "Contenuto principale" : "Main content"}
        >
          {/* TAB 0: PANORAMICA (home / overview) */}
          {activeTab === "overview" && (
            <OverviewPanel
              readiness={readiness}
              onTrainObjective={handleTrainObjective}
              onStudyAction={runStudyAction}
              onNavigate={setActiveTab}
              checkedItems={study.checkedItems}
            />
          )}

          {/* TAB 1: STUDIO & CHECKLIST */}
          {activeTab === "studio" && (
            <div className="flex-1 min-w-0 p-4 sm:p-6" id="studio_layout">
              <h1 className="sr-only">
                {lang === "it" ? "Manuale" : "Manual"}
              </h1>
              <div className="cs-manual-shell eco-page eco-catalog-stack">
                <header className="ds-page-head">
                  <p className="ds-eyebrow">CompTIA Security+ SY0-701</p>
                  <h2 className="ds-h1">{lang === "it" ? "Manuale Security+" : "Security+ manual"}</h2>
                  <p className="ds-lead">{lang === "it" ? "Seleziona un dominio, consulta obiettivi e concetti e poi esercitati sulle domande corrispondenti." : "Choose a domain, read objectives and concepts, then practise the corresponding questions."}</p>
                </header>
                <div className="eco-stats">
                  <div className="eco-stat"><div className="eco-stat-top"><strong>5</strong><Layers className="eco-stat-icon" aria-hidden="true" /></div><span>{lang === "it" ? "Domini" : "Domains"}</span></div>
                  <div className="eco-stat"><div className="eco-stat-top"><strong>{manualConcepts}</strong><BookOpen className="eco-stat-icon" aria-hidden="true" /></div><span>{lang === "it" ? "Concetti" : "Concepts"}</span></div>
                  <div className="eco-stat"><div className="eco-stat-top"><strong>{manualQuestions}</strong><ClipboardCheck className="eco-stat-icon" aria-hidden="true" /></div><span>{lang === "it" ? "Domande" : "Questions"}</span></div>
                  <div className="eco-stat"><div className="eco-stat-top"><strong>{manualStudied}/{manualConcepts}</strong><CircleCheck className="eco-stat-icon" aria-hidden="true" /></div><span>{lang === "it" ? "Studiati" : "Studied"}</span></div>
                </div>
                <section className="eco-controls" aria-label={lang === "it" ? "Ricerca nel manuale" : "Search the manual"}>
                  <div className="eco-searchrow">
                    <label htmlFor="manual-content-search">{lang === "it" ? "Cerca concetti in tutti i domini" : "Search concepts across all domains"}
                      <input id="manual-content-search" type="search" value={manualQuery} onChange={(e) => setManualQuery(e.target.value)} />
                    </label>
                    {manualQuery.trim() && <button type="button" className="ds-btn ds-btn--sm" onClick={() => {
                      setManualQuery("");
                      document.getElementById("manual-content-search")?.focus();
                    }}>{t("pbq.resetFilters")}</button>}
                  </div>
                  {manualQuery.trim() && <>
                    <p className="eco-count" role="status">{manualMatches.length} {lang === "it" ? "risultati" : "results"}</p>
                    {!manualMatches.length && <p>{lang === "it" ? "Nessun concetto trovato." : "No concepts found."}</p>}
                    {manualMatches.length > 50 && <p>{lang === "it" ? "Primi 50 risultati: affina la ricerca." : "First 50 results: refine your search."}</p>}
                    <ul className="eco-manual-grid">{manualMatches.slice(0, 50).map(({domain, topic}) => <li key={`${domain}-${topic.checklistKey}`}><button type="button" className="eco-manual-card h-full w-full" onClick={() => { setManualQuery(""); runStudyAction({ kind: "concept", domain, checklistKey: topic.checklistKey }); }}><span className="eco-tile">{(() => { const Icon = domainIcon(domain); return <Icon aria-hidden="true" />; })()}</span><span className="eco-card-title">{topic.name}</span><span className="eco-count">{lang === "it" ? "Dominio" : "Domain"} {domain}</span><span className="eco-actions" aria-hidden="true">{lang === "it" ? "Leggi argomento" : "Read topic"}<ArrowRight /></span></button></li>)}</ul>
                  </>}
                </section>
                <nav aria-label={lang === "it" ? "Domini del manuale" : "Manual domains"} className="eco-manual-grid">
                  {([1, 2, 3, 4, 5] as const).map(domain => {
                    const guide = getDomainGuide(domain, lang);
                    const topics = getDomainTopics(domain, lang).flatMap(group => group.subtopics);
                    const studied = topics.filter(topic => study.checkedItems[topic.checklistKey]).length;
                    return <button key={domain} type="button" className="eco-manual-card cs-domain-card" aria-pressed={activeDomain === domain} onClick={() => handleSwitchDomain(domain)}>
                      <span className="eco-cardhead"><span className="eco-tile">{(() => { const Icon = domainIcon(domain); return <Icon aria-hidden="true" />; })()}</span><span className="eco-tag">{guide.weight}% <small>{lang === "it" ? "dell'esame" : "of the exam"}</small></span></span>
                      <span className="eco-card-title">{domain} · {guide.title}</span>
                      <span className="eco-count">{studied}/{topics.length} {lang === "it" ? "concetti studiati" : "concepts studied"}</span>
                      <span className="eco-actions" aria-hidden="true">{lang === "it" ? "Leggi dominio" : "Read domain"}<ArrowRight /></span>
                    </button>;
                  })}
                </nav>
                <div className="cs-manual-toolbar">
                  <button type="button" className="ds-btn ds-btn-primary" onClick={() => openDomainPractice(activeDomain)}>
                    {lang === "it" ? "Esercitazione · Dominio" : "Practice · Domain"} {activeDomain}
                  </button>
                </div>
              </div>

              {/* Canonical reader with the concept index first in DOM and on desktop.
                  On narrow viewports it stacks as a collapsible disclosure. */}
              <div className="cs-reader eco-manual-reader eco-manual-reader-indexed">
                <details
                  className="eco-manual-index cs-manual-index"
                  open={indexOpen}
                  onToggle={(e) => setIndexOpen(e.currentTarget.open)}
                >
                  <summary>{lang === "it" ? "Obiettivi e concetti · indice" : "Objectives and concepts · index"}</summary>
                  <ChecklistSidebar study={study} domainTopics={STUDY_TOPICS} />
                </details>
                <div className="eco-manual-body">
                  <StudyContent
                    study={study}
                    domainTopics={STUDY_TOPICS}
                    domainGuide={DOMAIN_GUIDE}
                    glossaryIndex={GLOSSARY_INDEX}
                    isNewLearner={isNewLearner}
                    onStudyAction={runStudyAction}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "practice" && (
            <div className="flex-1 min-w-0 p-4 sm:p-6" id="practice_layout">
              <div className="eco-page space-y-6">
                <header className="ds-page-head">
                  <p className="ds-eyebrow">CompTIA Security+ SY0-701</p>
                  <h1 className="ds-h1">{t("tab.practiceShort")}</h1>
                  <p className="ds-lead">{t("ov.cardPracticeDesc")}</p>
                </header>
                <PbqScreen session={pbq} scenarios={PBQ_SCENARIOS} />
              </div>
            </div>
          )}

          {/* TAB 2: HIGH-STAKES SIMULATOR - Sleek Interface Style */}
          {/* Centred with my-auto, not items-center: in a scrolling flex container
            items-center pushes the top of a tall panel out of reach (above the
            scroll origin), which hid the quiz set-up on phones. Auto margins
            centre when there is room and collapse to 0 when not. */}
          {activeTab === "quiz" && (
            <div
              className="flex-1 bg-slate-950 p-4 sm:p-6"
              id="quiz_layout"
            >
              <h1 className="sr-only">
                {lang === "it" ? "Verifica" : "Assessment"}
              </h1>
              <div
                className="mx-auto w-full max-w-7xl min-w-0 relative"
                id="quiz_panel_container"
              >

                {/* Simulator mode: the timed exam, or the PBQ practice drill
                  (folded in from the former "Pratica" home tab). Shown on the
                  landing screens only, so it never interrupts an active run. */}
                {((simMode === "exam" &&
                  exam.items.length === 0 &&
                  (!quizStarted || quizCompleted)) ||
                  (simMode === "practice" &&
                    (!pbq.started || pbq.finished))) && (
                  <div
                    className="relative grid grid-cols-2 gap-1 rounded-xl bg-slate-900/70 p-1 mb-5"
                    role="tablist"
                    aria-label={t("sim.modeSwitcher")}
                    id="sim_mode_switcher"
                  >
                    {(
                      [
                        {
                          id: "exam",
                          label: t("sim.modeExam"),
                          icon: Activity,
                        },
                        {
                          id: "practice",
                          label: t("sim.modePractice"),
                          icon: ClipboardList,
                        },
                      ] as const
                    ).map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        id={`sim_mode_${id}`}
                        aria-selected={simMode === id}
                        onClick={() => setSimMode(id)}
                        className={`min-h-[var(--ds-control-min)] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${simMode === id ? "bg-cyan-700 text-white shadow-sm" : "text-slate-300 hover:text-white hover:bg-slate-800"}`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {simMode === "practice" ? (
                  <div className="relative">
                    <PbqScreen session={pbq} scenarios={PBQ_SCENARIOS} />
                  </div>
                ) : exam.items.length > 0 ? (
                  <ExamScreen
                    session={exam}
                    onConfigure={exam.exit}
                    onRepeat={handleStartExam}
                    onStudyAction={runStudyAction}
                  />
                ) : !quizStarted ? (
                  <QuizSetupScreen
                    quiz={quiz}
                    setup={setup}
                    maxQuestionsByDomain={maxQuestionsByDomain}
                    dueReviewQuestions={dueReviewQuestions}
                    weakTopicSummary={weakTopicSummary}
                    reviewObjectives={reviewObjectives}
                    objectiveSubtopics={objectiveSubtopics}
                    onReviewObjective={handleReviewObjective}
                    onStudyAction={runStudyAction}
                    questionsByObjective={questionsByObjective}
                    simulationLengths={SIMULATION_LENGTHS}
                    onApplyBlueprint={handleApplyBlueprint}
                    onStartQuiz={handleStartQuiz}
                    onStartExam={handleStartExam}
                    examPbqAvailable={availableExamPbqs(
                      setup.customCounts,
                      PBQ_SCENARIOS,
                    )}
                    onStartObjectiveQuiz={() => handleStartObjectiveQuiz()}
                    onStartSmartReview={handleStartSmartReview}
                    onClearHistory={handleClearHistory}
                    onStartNewQuestions={handleStartNewQuestions}
                    onShowNewQuestions={() => setShowNewQuestionsModal(true)}
                    readiness={readiness}
                    onTrainObjective={handleTrainObjective}
                  />
                ) : quizCompleted ? (
                  /* Completed Screen. */
                  <QuizResultsScreen
                    quiz={quiz}
                    activeObjective={activeObjective}
                    runObjectives={runObjectives}
                    onRestart={handleStartQuiz}
                    onRetryMistakes={handleRetryMistakes}
                    onStudyAction={runStudyAction}
                    onBackToStudio={() => setActiveTab("studio")}
                  />
                ) : (
                  /* ACTIVE MAIN QUIZ QUESTION SCREEN */
                  <QuizQuestionScreen
                    quiz={quiz}
                    glossaryIndex={GLOSSARY_INDEX}
                    levelLabel={levelLabel}
                  />
                )}
              </div>
            </div>
          )}

          {/* TAB 3: GLOSSARIO SY0-701 (+ acronym flashcards) */}
          {activeTab === "glossary" && (
            <GlossarySection
              flashcards={flashcards}
              acronymDeck={ACRONYM_DECK}
              onStudyConcept={(card) =>
                runStudyAction({
                  kind: "concept",
                  domain: card.domainId as 1 | 2 | 3 | 4 | 5,
                  checklistKey: card.conceptKey,
                })
              }
            />
          )}


          {/* Modal per visualizzare i testi delle nuove domande tradotte */}
          {showNewQuestionsModal && (
            <NewQuestionsModal
              questions={NEW_QUESTIONS}
              onClose={() => setShowNewQuestionsModal(false)}
              onStart={() => {
                handleStartNewQuestions();
                setShowNewQuestionsModal(false);
              }}
            />
          )}
        </main>

        {/*
        Study-notes disclaimer.
        The READMEs already say this, but nobody using the app reads the
        README, so the statement has to live where the study happens.
      */}
        <OfflineStatus offline={offline} />
        <footer className="eco-footer" id="app_disclaimer">
          <p className="eco-footer-note">{lang === "it"
            ? "Strumento didattico · Dati sintetici · Nessuna azione reale o di rete · Non è una certificazione."
            : "Educational tool · Synthetic data · No real or network actions · Not a certification."}</p>
          <p className="eco-footer-note">
            <span className="font-semibold">{t("disclaimer.notOfficial")}</span>{" "}
            {t("disclaimer.verify")}
          </p>
          <div className="eco-footer-meta">
            <span>{lang === "it" ? "Costruito da Chiara Berti © 2026" : "Built by Chiara Berti © 2026"} · <a href="https://github.com/chiaraberti13/COMPTIA-SECURITY-SY0-701" target="_blank" rel="noopener noreferrer">GitHub</a></span>
            <span><a href="https://github.com/chiaraberti13/COMPTIA-SECURITY-SY0-701/blob/main/PRIVACY.md" target="_blank" rel="noopener noreferrer">Privacy</a> · {lang === "it" ? "Progressi salvati nel browser" : "Progress stays in this browser"}</span>
          </div>
        </footer>

        {/* Inline notification (replaces window.alert) */}
        {toast && (
          <div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] max-w-sm w-[calc(100%-3rem)] bg-slate-900 border border-amber-500/40 text-amber-200 rounded-lg shadow-2xl px-4 py-3 flex items-start gap-3"
            id="app_toast"
            role="alert"
          >
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-400" />
            <p className="text-sm leading-relaxed flex-1">{toast}</p>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label={t("toast.dismiss")}
              className="ds-btn ds-btn-ghost ds-btn--icon ds-btn--sm shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        <ScrollDock />
        {showOnboarding && <Onboarding language={lang} onDone={dismissOnboarding} />}
      </div>
    </MotionConfig>
  );
}
