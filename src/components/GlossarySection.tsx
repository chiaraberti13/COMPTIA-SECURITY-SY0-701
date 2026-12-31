import "../ecosystem-layout.css";
import React, { useState, useMemo, useEffect, useRef } from "react";
import { Search, X, BookOpen, Bookmark, GraduationCap, LibraryBig, TextCursorInput } from "lucide-react";
import { getDomainTopics } from "../localizedData";
import { TopicGroup, Subtopic } from "../types";
import { useLang, translate, type Lang, type UIKey } from "../i18n";
import { STORAGE_KEYS, readJSON, writeJSON } from "../storage";
import { sanitizeBookmarks } from "../progressBackup";
import { canonicalBookmark, conceptRef } from "../canonicalTerms";
import FlashcardScreen from "./FlashcardScreen";
import type { FlashcardSession } from "../hooks/useFlashcards";
import type { AcronymCard } from "../flashcards";

export interface GlossaryTerm {
  id: string;
  term: string;
  definition: string;
  details: string;
  examTip?: string;
  domainId: 1 | 2 | 3 | 4 | 5;
  domainName: string;
  domainShort: string;
  groupTitle: string;
  category:
    | "Acronimi & Protocolli"
    | "Concetti Cardine"
    | "Controlli & Architetture"
    | "Attacchi & Minacce"
    | "Metriche & Formule"
    | "Governance & Normative";
  isAcronym: boolean;
  firstLetter: string;
  keyFormulas?: string[];
  /** Other domains where this concept is studied, sharing this definition (src/canonicalTerms.ts). */
  alsoIn: number[];
}

/**
 * Lower-cases and strips diacritics so the search matches regardless of
 * accents: an Italian learner who types "integrita" or "disponibilita" still
 * finds "Integrità" and "Disponibilità". Decomposing to NFD separates each
 * accent into a combining mark (U+0300–U+036F) that is then removed.
 */
const foldText = (value: string): string =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/**
 * Index of the first place `query` occurs in `text` at the START of a word
 * (after a space, slash, bracket, hyphen...), or -1. A plain substring test
 * made short queries match almost everything: "rto" is inside "supporto",
 * "report", "importante", so searching "RTO" kept ~150 of 850 entries. The
 * position is used to rank an earlier mention above a later one. Both
 * arguments must be folded.
 */
const wordStartIndex = (text: string, query: string): number => {
  let from = 0;
  for (;;) {
    const at = text.indexOf(query, from);
    if (at === -1) return -1;
    if (at === 0 || !/[a-z0-9]/.test(text[at - 1])) return at;
    from = at + 1;
  }
};

/** True when `query` starts a word in `text`. */
const hasWordStart = (text: string, query: string): boolean =>
  wordStartIndex(text, query) !== -1;

/**
 * A term matches by NAME when the query starts a word in the term itself.
 * This is the primary, predictable match a glossary user expects — like a
 * dictionary index — and the one that keeps results tight.
 */
const matchesName = (item: GlossaryTerm, query: string): boolean =>
  hasWordStart(foldText(item.term), query);

/**
 * A term matches by CONTENT when the query starts a word in its concise
 * definition or its exam tip. Glossary term names are mostly English (with the
 * Italian translation in parentheses), so an Italian learner who searches a
 * generic word ("integrità", "disponibilità") finds the concept only through
 * this field. A content match is used only as a FALLBACK — when no term name
 * matches at all (see `filteredTerms`) — so searching for a word that IS a
 * term stays tight.
 *
 * The long `details` body and the section `groupTitle` are deliberately NOT
 * searched: a word mentioned deep in a paragraph ("sicurezza" appears in ~200
 * `details` bodies, vs ~120 definitions) made the search feel unfiltered — a
 * single query kept a third of the 850 entries on screen. A term is "about"
 * the query when it names it or summarises it, not when it merely mentions it.
 */
const matchesContent = (item: GlossaryTerm, query: string): boolean =>
  hasWordStart(foldText(item.definition), query) ||
  (item.examTip ? hasWordStart(foldText(item.examTip), query) : false);

/**
 * Sort key for a query match: `[tier, position]`, compared left to right so a
 * lower tier always wins and, within a tier, an earlier mention ranks first.
 * Tiers (lower is stronger): 0 exact term name, 1 name starts with the query,
 * 2 query starts a word inside the name, 3 query starts a word in the concise
 * definition, 4 elsewhere (exam tip only). The position tie-break lifts a term
 * whose definition LEADS with the query above one that mentions it in passing,
 * so a broad word surfaces the entries that are really about it first.
 */
const relevanceKey = (item: GlossaryTerm, query: string): [number, number] => {
  const name = foldText(item.term);
  if (name === query) return [0, 0];
  if (name.startsWith(query)) return [1, 0];
  const inName = wordStartIndex(name, query);
  if (inName !== -1) return [2, inName];
  const inDef = wordStartIndex(foldText(item.definition), query);
  if (inDef !== -1) return [3, inDef];
  return [4, 0];
};

/** Compares two sort keys: tier first, then position. */
const byRelevance = (a: [number, number], b: [number, number]): number =>
  a[0] - b[0] || a[1] - b[1];

/** Category labels come from the localized dictionary; the card palette is shared. */
const CATEGORIES: GlossaryTerm["category"][] = [
  "Acronimi & Protocolli",
  "Concetti Cardine",
  "Controlli & Architetture",
  "Attacchi & Minacce",
  "Metriche & Formule",
  "Governance & Normative",
];

// Helper function to categorize subtopics automatically
function determineCategory(
  sub: Subtopic,
  groupTitle: string,
): GlossaryTerm["category"] {
  // Acronimi e Protocolli
  if (
    /^(AAA|CIA|MFA|SSO|SAML|OIDC|LDAP|RADIUS|TACACS\+|DNSSEC|DKIM|SPF|DMARC|IPSEC|TLS|SSH|HTTPS|SNMP|BGP|OSPF|EAP|GCMP|SAE|TKIP|MIC|WPA\d?|RBAC|ABAC|MAC|DAC|RuBAC|PKI|CRL|OCSP|CSR|CA|HSM|TPM|CVE|CVSS|SIEM|SOAR|XDR|EDR|NDR|EPP|NIDS|NIPS|HIDS|HIPS|NGFW|WAF|UTM|SWG|CASB|SASE|ZTNA|DLP|SAST|DAST|IAST|RAID|UPS|SLA|MOU|MOA|ISA|NDA|DPA|GDPR|HIPAA|PCI|NIST|CIS|ISO|BIA|BCP|DRP|RTO|RPO|ALE|SLE|ARO|AV|EF|MTTR|MTTD|MTBF|MTTF)$/.test(
      sub.name,
    ) ||
    // The acronym appendix (group "Appendice sigle…" / "Acronym appendix…")
    // is the official SY0-701 acronym list; every one of its entries belongs
    // in this category, not in the generic "Concetti Cardine" fallback.
    /protocollo|protocol|acronimo|acronym|standard|sigle/i.test(groupTitle) ||
    /protocollo|algoritmo/i.test(sub.definition)
  ) {
    return "Acronimi & Protocolli";
  }

  // Metriche e Formule
  if (
    /ALE|SLE|ARO|MTTR|MTTD|MTBF|MTTF|RTO|RPO|BIA|CVSS|EF|AV|CALCOLO|FORMULA|METRICA/i.test(
      sub.name,
    ) ||
    /metriche|calcoli|quantitativ/i.test(groupTitle) ||
    (sub.keyFormulas && sub.keyFormulas.length > 0)
  ) {
    return "Metriche & Formule";
  }

  // Attacchi e Minacce
  if (
    /attacc|minacc|malware|phishing|ransomware|vulnerability|vulnerabil|exploit|vector|surface|injection|overflow|spoofing|social engineering|threat/i.test(
      sub.name,
    ) ||
    /minacc|vulnerabil|attacchi|malware/i.test(groupTitle)
  ) {
    return "Attacchi & Minacce";
  }

  // Governance e Normative
  if (
    /governance|policy|politica|normativ|compliance|gdpr|hipaa|pci|iso|nist|cis|audit|framework|risk management|dpo|owner|custodian|controller|processor|sla|mou|nda/i.test(
      sub.name,
    ) ||
    /governance|conformità|policy|rischio/i.test(groupTitle)
  ) {
    return "Governance & Normative";
  }

  // Controlli e Architetture
  if (
    /firewall|proxy|waf|ngfw|vpn|segmentat|vlan|sdn|zero trust|cloud|hsm|tpm|bastion|air gap|honeypot|siem|soar|edr|xdr|dlp|backup|raid|ups|cctv|badge/i.test(
      sub.name,
    ) ||
    /architettur|controll|rete|dispositiv|soluzioni/i.test(groupTitle)
  ) {
    return "Controlli & Architetture";
  }

  return "Concetti Cardine";
}

// Check if term is an acronym (mostly uppercase short word or contains uppercase brackets)
function checkIfAcronym(term: string): boolean {
  const clean = term.trim();
  if (clean.length <= 6 && clean === clean.toUpperCase() && /[A-Z]/.test(clean))
    return true;
  if (/^[A-Z0-9\-+/]{2,8}$/.test(clean)) return true;
  if (/\([A-Z0-9\-+]{2,8}\)/.test(clean)) return true;
  return false;
}

// Maps the canonical (Italian) category identifier to its UI translation key.
const CATEGORY_LABEL_KEY: Record<string, UIKey> = {
  "Acronimi & Protocolli": "cat.acronyms",
  "Concetti Cardine": "cat.core",
  "Controlli & Architetture": "cat.controls",
  "Attacchi & Minacce": "cat.attacks",
  "Metriche & Formule": "cat.metrics",
  "Governance & Normative": "cat.governance",
};

/**
 * Build the unified glossary dataset for the given language.
 *
 * Display strings come from the localized dataset, but the category is derived
 * from the ITALIAN source: `determineCategory()` matches Italian keywords
 * ("attacc", "minacc", "normativ", ...), so running it on translated names
 * dropped nearly every English term into the "Concetti Cardine" fallback and
 * made the category filter useless in English.
 */
function buildGlossaryDataset(lang: Lang): GlossaryTerm[] {
  const domains: {
    id: 1 | 2 | 3 | 4 | 5;
    groups: TopicGroup[];
    source: TopicGroup[];
  }[] = [
    {
      id: 1,
      groups: getDomainTopics(1, lang),
      source: getDomainTopics(1, "it"),
    },
    {
      id: 2,
      groups: getDomainTopics(2, lang),
      source: getDomainTopics(2, "it"),
    },
    {
      id: 3,
      groups: getDomainTopics(3, lang),
      source: getDomainTopics(3, "it"),
    },
    {
      id: 4,
      groups: getDomainTopics(4, lang),
      source: getDomainTopics(4, "it"),
    },
    {
      id: 5,
      groups: getDomainTopics(5, lang),
      source: getDomainTopics(5, "it"),
    },
  ];

  const termsMap = new Map<string, GlossaryTerm>();

  // A concept studied in several domains appears once, as its canonical entry,
  // with the other domains listed: "domain:checklistKey" -> those domains.
  const alsoIn = new Map<string, number[]>();
  domains.forEach(({ id, groups }) => {
    groups.forEach((g) =>
      g.subtopics.forEach((sub) => {
        if (!sub.canonical) return;
        const ref = conceptRef(
          sub.canonical.domainId,
          sub.canonical.checklistKey,
        );
        alsoIn.set(ref, [...(alsoIn.get(ref) ?? []), id]);
      }),
    );
  });

  domains.forEach(({ id, groups, source }) => {
    // checklistKey -> Italian subtopic and its Italian group title.
    const sourceByKey = new Map<
      string,
      { sub: Subtopic; groupTitle: string }
    >();
    source.forEach((g) => {
      g.subtopics.forEach((sub) =>
        sourceByKey.set(sub.checklistKey, { sub, groupTitle: g.title }),
      );
    });

    groups.forEach((group) => {
      group.subtopics.forEach((sub) => {
        if (sub.canonical) return;
        const key = `${id}_${sub.name.toLowerCase().trim()}`;
        if (!termsMap.has(key)) {
          const isAcr = checkIfAcronym(sub.name);
          const src = sourceByKey.get(sub.checklistKey);
          const cat = determineCategory(
            src?.sub ?? sub,
            src?.groupTitle ?? group.title,
          );
          const letterMatch = sub.name.trim().match(/^[A-Za-z]/);
          const firstLetter = letterMatch ? letterMatch[0].toUpperCase() : "#";

          termsMap.set(key, {
            id: sub.checklistKey || key,
            term: sub.name,
            definition: sub.definition,
            details: sub.details,
            examTip: sub.examTip,
            domainId: id,
            domainName: translate(lang, `glossDom.${id}.title` as UIKey),
            domainShort: translate(lang, `glossDom.${id}.short` as UIKey),
            groupTitle: group.title,
            category: cat,
            isAcronym: isAcr,
            firstLetter,
            keyFormulas: sub.keyFormulas,
            alsoIn: alsoIn.get(conceptRef(id, sub.checklistKey)) ?? [],
          });
        }
      });
    });
  });

  return Array.from(termsMap.values()).sort((a, b) =>
    a.term.localeCompare(b.term, lang, { sensitivity: "base" }),
  );
}

/** A term belongs to its own domain and to those where it is studied as a duplicate. */
const inDomain = (term: GlossaryTerm, domainId: number) =>
  term.domainId === domainId || term.alsoIn.includes(domainId);

interface GlossarySectionProps {
  /**
   * Acronym flashcard drill, relocated here from its former top-level tab.
   * Optional so the glossary can still render terms-only in unit tests; the
   * acronym view switcher appears only when the live app wires these in.
   */
  flashcards?: FlashcardSession;
  acronymDeck?: AcronymCard[];
  onStudyConcept?: (card: AcronymCard) => void;
}

export const GlossarySection: React.FC<GlossarySectionProps> = ({
  flashcards,
  acronymDeck,
  onStudyConcept,
}) => {
  const { lang, t } = useLang();
  const allTerms = useMemo(() => buildGlossaryDataset(lang), [lang]);

  // Two views under the Glossary tab: the searchable term cards and the acronym
  // flashcard drill (previously its own home tab, moved here). The drill shows
  // only when the parent provides its session and deck.
  const hasAcronymDrill = Boolean(flashcards && acronymDeck);
  const [view, setView] = useState<"terms" | "acronyms">("terms");

  // Localized label for a (canonical, Italian) category identifier.
  const catLabel = (cat: string): string => {
    const key = CATEGORY_LABEL_KEY[cat];
    return key ? t(key) : cat;
  };

  // Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDomain, setSelectedDomain] = useState<number | "ALL">("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string | "ALL">(
    "ALL",
  );
  const [selectedLetter, setSelectedLetter] = useState<string | "ALL">("ALL");
  const [onlyExamTips, setOnlyExamTips] = useState(false);
  const [onlyAcronyms, setOnlyAcronyms] = useState(false);
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);

  // UI States
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(
    // Sanitised: a non-array value here would crash the glossary on .includes().
    // A bookmark on a duplicate concept moves to its canonical entry, the one
    // the glossary now shows.
    () => [
      ...new Set(
        sanitizeBookmarks(readJSON<unknown>(STORAGE_KEYS.bookmarks, [])).map(
          canonicalBookmark,
        ),
      ),
    ],
  );

  const [expandedTermId, setExpandedTermId] = useState<string | null>(null);
  const [copiedTermId, setCopiedTermId] = useState<string | null>(null);

  // Save bookmarks to localStorage
  useEffect(() => {
    writeJSON(STORAGE_KEYS.bookmarks, bookmarkedIds);
  }, [bookmarkedIds]);

  const toggleBookmark = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setBookmarkedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      // Removing the last saved term while the "only bookmarks" filter is on
      // empties the list and would drop focus; move it to that filter instead.
      if (onlyBookmarks && next.length === 0) {
        requestAnimationFrame(() =>
          document.getElementById("glossary_only_bookmarks")?.focus(),
        );
      }
      return next;
    });
  };

  const handleCopyTerm = (term: GlossaryTerm, e: React.MouseEvent) => {
    e.stopPropagation();
    const tip = term.examTip ? t("gloss.copyTip", { tip: term.examTip }) : "";
    const textToCopy = t("gloss.copyTemplate", {
      term: term.term,
      domain: term.domainShort,
      definition: term.definition,
      tip,
    });
    // The Clipboard API is unavailable on insecure origins and can reject.
    void navigator.clipboard?.writeText(textToCopy).catch(() => undefined);
    setCopiedTermId(term.id);
    setTimeout(() => setCopiedTermId(null), 2000);
  };

  // The results sit below the hero and the filter panel, often off-screen.
  // Enter in the search box brings them into view and, on touch devices,
  // dismisses the on-screen keyboard that would otherwise cover them.
  const resultsRef = useRef<HTMLDivElement>(null);
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    e.currentTarget.blur();
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    resultsRef.current?.scrollIntoView?.({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedDomain("ALL");
    setSelectedCategory("ALL");
    setSelectedLetter("ALL");
    setOnlyExamTips(false);
    setOnlyAcronyms(false);
    setOnlyBookmarks(false);
    document.getElementById("glossary_search_input")?.focus();
  };

  // Available Alphabet Letters
  const availableLetters = useMemo(() => {
    const letters = new Set<string>();
    allTerms.forEach((t) => letters.add(t.firstLetter));
    return ["ALL", ...Array.from(letters).sort()];
  }, [allTerms]);

  // Filtered dataset
  const query = useMemo(() => foldText(searchTerm.trim()), [searchTerm]);
  const filteredTerms = useMemo(() => {
    // Everything that passes the non-search filters (domain, category, letter,
    // toggles). The text query is applied afterwards, in tiers.
    const base = allTerms.filter((item) => {
      if (selectedDomain !== "ALL" && !inDomain(item, selectedDomain))
        return false;
      if (selectedCategory !== "ALL" && item.category !== selectedCategory)
        return false;
      if (selectedLetter !== "ALL" && item.firstLetter !== selectedLetter)
        return false;
      if (onlyExamTips && !item.examTip) return false;
      if (onlyAcronyms && !item.isAcronym) return false;
      if (onlyBookmarks && !bookmarkedIds.includes(item.id)) return false;
      return true;
    });

    if (!query) return base;

    // Tiered search (accent-insensitive, word-start — see matchesName/Content):
    //   1. Terms whose NAME matches — precise, the behaviour a user expects.
    //   2. Only when NO name matches, fall back to content matches so a query
    //      that names no term still finds something instead of "no results".
    // This stops a common word that is also a term (e.g. "sicurezza") from
    // leaving a third of the glossary on screen through definition matches.
    const byName = base.filter((item) => matchesName(item, query));
    const pool =
      byName.length > 0
        ? byName
        : base.filter((item) => matchesContent(item, query));

    // Most relevant first (exact term, then term starting with the query, then
    // term containing it, then definition matches led by the earliest mention).
    // Stable sort keeps the alphabetical order within each rank and position.
    return [...pool].sort((a, b) =>
      byRelevance(relevanceKey(a, query), relevanceKey(b, query)),
    );
  }, [
    allTerms,
    selectedDomain,
    selectedCategory,
    selectedLetter,
    onlyExamTips,
    onlyAcronyms,
    onlyBookmarks,
    bookmarkedIds,
    query,
  ]);

  return (
    <div
      className="flex-1 min-w-0 flex flex-col bg-slate-950 custom-scrollbar p-4 sm:p-6"
      id="glossary_root"
    >
      <div className="eco-page eco-glossary">
        <h1 className="sr-only">{lang === "it" ? "Glossario" : "Glossary"}</h1>
        {/* Persistent live region so copying a definition is announced. */}
        <span className="sr-only" role="status" aria-live="polite">
          {copiedTermId ? t("gloss.copied") : ""}
        </span>
        {/* VIEW SWITCHER: searchable terms vs acronym flashcards */}
        {hasAcronymDrill && (
          <div
            className="eco-tabs"
            role="tablist"
            aria-label={t("gloss.viewSwitcher")}
            id="glossary_view_switcher"
            onKeyDown={(e) => {
              // Horizontal tablist (APG): Left/Right move relative with wrap and
              // Home/End jump to the ends. Up/Down are left to the page so the
              // list never traps vertical scrolling.
              if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key))
                return;
              e.preventDefault();
              const order = ["terms", "acronyms"] as const;
              const i = Math.max(
                0,
                order.indexOf(view as (typeof order)[number]),
              );
              const next =
                (e.key === "Home"
                  ? order[0]
                  : e.key === "End"
                    ? order[order.length - 1]
                    : e.key === "ArrowRight"
                      ? order[(i + 1) % order.length]
                      : order[(i - 1 + order.length) % order.length]) ??
                "terms";
              setView(next);
              requestAnimationFrame(() =>
                document.getElementById(`glossary_view_${next}`)?.focus(),
              );
            }}
          >
            {(
              [
                { id: "terms", label: t("tab.glossaryShort") },
                { id: "acronyms", label: t("tab.flashShort") },
              ] as const
            ).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`glossary_view_${id}`}
                aria-selected={view === id}
                aria-controls={`glossary_${id}_panel`}
                tabIndex={view === id ? 0 : -1}
                onClick={() => setView(id)}
                className="ds-btn"
              >
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        <header className="eco-hero">
          <span className="eco-tile">
            <BookOpen aria-hidden="true" />
          </span>
          <div>
            <h2>{t("gloss.heroTitle")}</h2>
            <p>{t("gloss.heroSubtitle")}</p>
          </div>
        </header>
        <div className="eco-stats">
          {([
            [allTerms.length, lang === "it" ? "Termini" : "Terms", LibraryBig],
            [
              allTerms.filter((x) => x.isAcronym).length,
              lang === "it" ? "Acronimi" : "Acronyms",
              TextCursorInput,
            ],
            [
              allTerms.filter((x) => x.examTip).length,
              lang === "it" ? "Suggerimenti esame" : "Exam tips",
              GraduationCap,
            ],
            [bookmarkedIds.length, lang === "it" ? "Preferiti" : "Bookmarks", Bookmark],
          ] as const).map(([n, label, Icon]) => (
            <div key={label} className="eco-stat">
              <div className="eco-stat-top"><strong>{n}</strong><Icon className="eco-stat-icon" aria-hidden="true" /></div>
              <span>{label}</span>
            </div>
          ))}
        </div>
        {hasAcronymDrill && view === "acronyms" && (
          <div
            className="eco-controls"
            id="glossary_acronyms_panel"
            role="tabpanel"
            aria-labelledby="glossary_view_acronyms"
            tabIndex={-1}
          >
            <div className="relative max-w-2xl mx-auto">
              <FlashcardScreen
                session={flashcards!}
                deck={acronymDeck!}
                onStudyConcept={onStudyConcept}
              />
            </div>
          </div>
        )}

        {(!hasAcronymDrill || view === "terms") && (
          <div
            className="eco-glossary"
            id="glossary_terms_panel"
            role={hasAcronymDrill ? "tabpanel" : undefined}
            aria-labelledby={
              hasAcronymDrill ? "glossary_view_terms" : undefined
            }
            tabIndex={hasAcronymDrill ? -1 : undefined}
          >
            <div className="eco-controls" id="glossary_hero">
              <div className="eco-searchrow" id="glossary_search_container">
                <label htmlFor="glossary_search_input">
                  {lang === "it" ? "Cerca un termine" : "Search a term"}
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    enterKeyHint="search"
                    aria-label={t("gloss.searchPlaceholder")}
                    aria-describedby="glossary_search_status"
                    placeholder={t("gloss.searchPlaceholder")}
                    id="glossary_search_input"
                  />
                </label>
                {searchTerm && (
                  <button
                    className="ds-btn"
                    aria-label={t("gloss.clearSearch")}
                    onClick={() => {
                      setSearchTerm("");
                      document.getElementById("glossary_search_input")?.focus();
                    }}
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="eco-searchmeta">
                <span
                  id="glossary_search_status"
                  className="eco-count"
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {t("gloss.showingOf", {
                    shown: filteredTerms.length,
                    total: allTerms.length,
                  })}
                </span>
                {(searchTerm ||
                  selectedDomain !== "ALL" ||
                  selectedCategory !== "ALL" ||
                  selectedLetter !== "ALL" ||
                  onlyExamTips ||
                  onlyAcronyms ||
                  onlyBookmarks) && (
                  <button className="ds-btn ds-btn--sm" onClick={resetFilters}>
                    {t("gloss.resetFilters")}
                  </button>
                )}
              </div>
            </div>

            <section className="eco-controls" id="glossary_filters_panel">
              <div
                className="eco-filtergroup"
                role="group"
                aria-label={t("gloss.filterByDomain")}
              >
                <span className="eco-filterlabel">
                  {t("gloss.filterByDomain")}
                </span>
                <div className="eco-pills">
                  <button
                    aria-pressed={selectedDomain === "ALL"}
                    onClick={() => setSelectedDomain("ALL")}
                    className="ds-btn ds-btn--sm"
                  >
                    {t("gloss.allDomains", { n: allTerms.length })}
                  </button>
                  {([1, 2, 3, 4, 5] as const).map((domNum) => {
                    const count = allTerms.filter((term) =>
                      inDomain(term, domNum),
                    ).length;
                    const isSelected = selectedDomain === domNum;
                    return (
                      <button
                        key={domNum}
                        aria-pressed={isSelected}
                        onClick={() =>
                          setSelectedDomain(isSelected ? "ALL" : domNum)
                        }
                        className="ds-btn ds-btn--sm"
                      >
                        {t("sidebar.domShort", { n: domNum })}{" "}
                        <span className="eco-chipcount">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div
                className="eco-filtergroup"
                role="group"
                aria-label={t("gloss.filterByCategory")}
              >
                <span className="eco-filterlabel">
                  {t("gloss.filterByCategory")}
                </span>
                <div className="eco-pills">
                  <button
                    aria-pressed={selectedCategory === "ALL"}
                    onClick={() => setSelectedCategory("ALL")}
                    className="ds-btn ds-btn--sm"
                  >
                    {t("gloss.allCategories")}
                  </button>
                  {CATEGORIES.map((catName) => {
                    const isSelected = selectedCategory === catName;
                    const count = allTerms.filter(
                      (term) => term.category === catName,
                    ).length;
                    return (
                      <button
                        key={catName}
                        aria-pressed={isSelected}
                        onClick={() =>
                          setSelectedCategory(isSelected ? "ALL" : catName)
                        }
                        className="ds-btn ds-btn--sm"
                      >
                        {catLabel(catName)}{" "}
                        <span className="eco-chipcount">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div
                className="eco-alpha"
                role="group"
                aria-label={t("gloss.azIndex")}
              >
                {availableLetters.map((letter) => {
                  const isSelected = selectedLetter === letter;
                  return (
                    <button
                      aria-pressed={isSelected}
                      key={letter}
                      onClick={() =>
                        setSelectedLetter(isSelected ? "ALL" : letter)
                      }
                      className="ds-btn ds-btn--sm"
                    >
                      {letter === "ALL"
                        ? lang === "it"
                          ? "Tutti"
                          : "All"
                        : letter}
                    </button>
                  );
                })}
              </div>
              <div
                className="eco-pills"
                role="group"
                aria-label={lang === "it" ? "Filtri rapidi" : "Quick filters"}
              >
                <button
                  aria-pressed={onlyExamTips}
                  onClick={() => setOnlyExamTips(!onlyExamTips)}
                  className="ds-btn ds-btn--sm"
                >
                  {t("gloss.examTipsToggle")}
                </button>
                <button
                  aria-pressed={onlyAcronyms}
                  onClick={() => setOnlyAcronyms(!onlyAcronyms)}
                  className="ds-btn ds-btn--sm"
                >
                  {t("gloss.onlyAcronyms")}
                </button>
                <button
                  id="glossary_only_bookmarks"
                  aria-pressed={onlyBookmarks}
                  onClick={() => setOnlyBookmarks(!onlyBookmarks)}
                  className="ds-btn ds-btn--sm"
                >
                  {t("gloss.savedToggle", { n: bookmarkedIds.length })}
                </button>
              </div>
            </section>

            {/* GLOSSARY CARDS GRID */}
            <div ref={resultsRef} id="glossary_results" className="scroll-mt-4">
              {filteredTerms.length === 0 ? (
                <div className="eco-controls text-center">
                  <div className="eco-tile mx-auto">
                    <Search className="w-6 h-6" />
                  </div>
                  <h3 className="eco-subhead">{t("gloss.noTermsTitle")}</h3>
                  <p className="eco-count max-w-md mx-auto">
                    {t("gloss.noTermsDesc", { query: searchTerm })}
                  </p>
                  <button
                    onClick={resetFilters}
                    className="ds-btn ds-btn-primary justify-self-center"
                  >
                    {t("gloss.resetAll")}
                  </button>
                </div>
              ) : (
                <div className="eco-grid" id="glossary_grid">
                  {filteredTerms.map((item) => {
                    const isBookmarked = bookmarkedIds.includes(item.id);
                    const isExpanded = expandedTermId === item.id;
                    const isCopied = copiedTermId === item.id;

                    return (
                      <article
                        key={`${item.domainId}_${item.id}`}
                        className="eco-card"
                        id={`glossary_card_${item.id}`}
                      >
                        <div className="eco-cardhead">
                          <div className="eco-pills">
                            <span className="eco-tag eco-tag--cat">
                              {catLabel(item.category)}
                            </span>
                            <span className="eco-tag eco-tag--area">
                              {t("sidebar.domShort", { n: item.domainId })}
                            </span>
                            {item.isAcronym && (
                              <span className="eco-tag eco-tag--acr">
                                {t("gloss.acronym")}
                              </span>
                            )}
                          </div>
                          <button
                            aria-pressed={isBookmarked}
                            onClick={(e) => toggleBookmark(item.id, e)}
                            className="ds-btn ds-btn--sm"
                            title={
                              isBookmarked
                                ? t("gloss.removeBookmark")
                                : t("gloss.addBookmark")
                            }
                            aria-label={`${isBookmarked ? t("gloss.removeBookmark") : t("gloss.addBookmark")}: ${item.term}`}
                          >
                            <Bookmark
                              className="w-4 h-4"
                              fill={isBookmarked ? "currentColor" : "none"}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                        <h3>{item.term}</h3>
                        <div className="eco-count">
                          {t("gloss.group", { title: item.groupTitle })}
                          {item.alsoIn.length > 0 && (
                            <span
                              className="block"
                              id={`glossary_also_in_${item.id}`}
                            >
                              {t("gloss.alsoIn", {
                                domains: item.alsoIn
                                  .map((n) => t("sidebar.domShort", { n }))
                                  .join(", "),
                              })}
                            </span>
                          )}
                        </div>
                        <p className="eco-def">{item.definition}</p>
                        {item.examTip && (
                          <p className="eco-tip">
                            <GraduationCap
                              className="eco-tipicon"
                              aria-hidden="true"
                            />
                            <span>
                              <strong>{t("gloss.examTipShort")}: </strong>
                              {item.examTip}
                            </span>
                          </p>
                        )}
                        <details open={isExpanded}>
                          <summary
                            onClick={(event) => {
                              event.preventDefault();
                              setExpandedTermId(isExpanded ? null : item.id);
                            }}
                          >
                            {isExpanded
                              ? t("gloss.reduce")
                              : t("gloss.showDetails")}
                          </summary>
                          {isExpanded && (
                            <div id={`gloss-details-${item.id}`}>
                              <strong>{t("gloss.detailsHeading")}</strong>
                              <p className="whitespace-pre-line">
                                {item.details}
                              </p>
                              {item.keyFormulas &&
                                item.keyFormulas.length > 0 && (
                                  <div className="eco-tip">
                                    <div className="min-w-0">
                                      <strong>
                                        {t("gloss.keyFormulasShort")}
                                      </strong>
                                      {item.keyFormulas.map((f, idx) => (
                                        <p
                                          key={idx}
                                          className="font-mono break-words"
                                        >
                                          {f}
                                        </p>
                                      ))}
                                    </div>
                                  </div>
                                )}
                            </div>
                          )}
                        </details>
                        <div className="eco-actions">
                          <button
                            onClick={(e) => handleCopyTerm(item, e)}
                            className="ds-btn ds-btn--sm"
                            title={t("gloss.copyDefinition")}
                          >
                            {isCopied ? t("gloss.copied") : t("gloss.copy")}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
