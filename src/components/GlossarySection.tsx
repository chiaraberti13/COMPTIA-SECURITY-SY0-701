import "../ecosystem-layout.css";
import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Search,
  X,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  GraduationCap,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Tag,
  Layers,
} from "lucide-react";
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

/**
 * Per-domain accent colours for badges and filter pills.
 * Domain names are not stored here: they come from the i18n dictionary
 * (`glossDom.<id>.title` / `.short`) so they follow the active language.
 */
const DOMAIN_INFO: Record<
  number,
  { color: string; bg: string; border: string }
> = {
  1: {
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
    border: "border-cyan-500/30",
  },
  2: {
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
  },
  3: {
    color: "text-violet-400",
    bg: "bg-violet-500/10",
    border: "border-violet-500/30",
  },
  4: {
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
  },
  5: {
    color: "text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/30",
  },
};

const CATEGORY_COLORS: Record<string, { badge: string; text: string }> = {
  "Acronimi & Protocolli": {
    badge: "bg-purple-500/10 text-purple-400 border-purple-500/30",
    text: "text-purple-400",
  },
  "Concetti Cardine": {
    badge: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
    text: "text-cyan-400",
  },
  "Controlli & Architetture": {
    badge: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    text: "text-blue-400",
  },
  "Attacchi & Minacce": {
    badge: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    text: "text-amber-400",
  },
  "Metriche & Formule": {
    badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    text: "text-emerald-400",
  },
  "Governance & Normative": {
    badge: "bg-rose-500/10 text-rose-400 border-rose-500/30",
    text: "text-rose-400",
  },
};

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
      className="flex-1 min-w-0 flex flex-col bg-slate-950 custom-scrollbar p-3 sm:p-4 md:p-6"
      id="glossary_root"
    >
      <div className="max-w-7xl w-full mx-auto space-y-6">
        <h1 className="sr-only">{lang === "it" ? "Glossario" : "Glossary"}</h1>
        {/* Persistent live region so copying a definition is announced. */}
        <span className="sr-only" role="status" aria-live="polite">
          {copiedTermId ? t("gloss.copied") : ""}
        </span>
        {/* VIEW SWITCHER: searchable terms vs acronym flashcards */}
        {hasAcronymDrill && (
          <div
            className="grid grid-cols-2 gap-1 rounded-xl bg-slate-900/70 p-1"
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
                { id: "terms", label: t("tab.glossaryShort"), icon: BookOpen },
                { id: "acronyms", label: t("tab.flashShort"), icon: Layers },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`glossary_view_${id}`}
                aria-selected={view === id}
                aria-controls={`glossary_${id}_panel`}
                tabIndex={view === id ? 0 : -1}
                onClick={() => setView(id)}
                className={`min-h-11 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${view === id ? "bg-cyan-700 text-white shadow-sm" : "text-slate-300 hover:text-white hover:bg-slate-800"}`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        {hasAcronymDrill && view === "acronyms" && (
          <div
            className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6 relative overflow-hidden shadow-xl"
            id="glossary_acronyms_panel"
            role="tabpanel"
            aria-labelledby="glossary_view_acronyms"
            tabIndex={-1}
          >
            <div className="absolute -top-16 -left-16 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-16 -right-16 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />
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
            className="space-y-6"
            id="glossary_terms_panel"
            role={hasAcronymDrill ? "tabpanel" : undefined}
            aria-labelledby={
              hasAcronymDrill ? "glossary_view_terms" : undefined
            }
            tabIndex={hasAcronymDrill ? -1 : undefined}
          >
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
              {[
                [allTerms.length, lang === "it" ? "Termini" : "Terms"],
                [
                  allTerms.filter((x) => x.isAcronym).length,
                  lang === "it" ? "Acronimi" : "Acronyms",
                ],
                [
                  allTerms.filter((x) => x.examTip).length,
                  lang === "it" ? "Suggerimenti esame" : "Exam tips",
                ],
                [
                  bookmarkedIds.length,
                  lang === "it" ? "Preferiti" : "Bookmarks",
                ],
              ].map(([n, label]) => (
                <div key={label} className="eco-stat">
                  <strong>{n}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <div className="eco-controls" id="glossary_hero">
              {/* MAIN SEARCH BAR */}
              <div className="mt-6 relative" id="glossary_search_container">
                <div className="relative flex items-center">
                  <Search className="w-5 h-5 absolute left-4 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    enterKeyHint="search"
                    aria-label={t("gloss.searchPlaceholder")}
                    placeholder={t("gloss.searchPlaceholder")}
                    className="w-full bg-slate-950/80 border border-slate-700/80 focus:border-cyan-500 text-slate-100 placeholder-slate-500 text-sm pl-11 pr-10 py-3.5 rounded-lg shadow-inner focus:outline-none focus:ring-1 focus:ring-cyan-500 transition-all"
                    id="glossary_search_input"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="ds-btn ds-btn-ghost ds-btn--icon ds-btn--sm absolute right-3.5"
                      title={t("gloss.clearSearch")}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 mt-2 px-1">
                  <span role="status" aria-live="polite" aria-atomic="true">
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
                    <button
                      onClick={resetFilters}
                      className="ds-btn ds-btn-link"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {t("gloss.resetFilters")}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* FILTER CONTROLS PANEL */}
            <div
              className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 md:p-5 space-y-4"
              id="glossary_filters_panel"
            >
              {/* DOMAIN FILTER PILLS */}
              <div>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  {t("gloss.filterByDomain")}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    aria-pressed={selectedDomain === "ALL"}
                    onClick={() => setSelectedDomain("ALL")}
                    className="ds-btn ds-btn--sm"
                  >
                    {t("gloss.allDomains", { n: allTerms.length })}
                  </button>

                  {[1, 2, 3, 4, 5].map((domNum) => {
                    const count = allTerms.filter((t) =>
                      inDomain(t, domNum),
                    ).length;
                    const isSelected = selectedDomain === domNum;

                    return (
                      <button
                        key={domNum}
                        aria-pressed={isSelected}
                        onClick={() =>
                          setSelectedDomain(
                            isSelected ? "ALL" : (domNum as 1 | 2 | 3 | 4 | 5),
                          )
                        }
                        className="ds-btn ds-btn--sm"
                      >
                        <span>{t("sidebar.domShort", { n: domNum })}</span>
                        <span className="text-xs opacity-75">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CATEGORY FILTER PILLS */}
              <div>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-purple-400" />
                  {t("gloss.filterByCategory")}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    aria-pressed={selectedCategory === "ALL"}
                    onClick={() => setSelectedCategory("ALL")}
                    className="ds-btn ds-btn--sm"
                  >
                    {t("gloss.allCategories")}
                  </button>

                  {Object.keys(CATEGORY_COLORS).map((catName) => {
                    const isSelected = selectedCategory === catName;
                    const count = allTerms.filter(
                      (t) => t.category === catName,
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
                        <span>{catLabel(catName)}</span>
                        <span className="text-xs opacity-75">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ALPHABETICAL JUMP BAR & TOGGLE BADGES */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Alphabet Bar */}
                <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar pb-1 max-w-full">
                  <span className="text-xs font-semibold text-slate-400 mr-1 shrink-0">
                    {t("gloss.azIndex")}
                  </span>
                  {availableLetters.map((letter) => {
                    const isSelected = selectedLetter === letter;
                    return (
                      <button
                        aria-pressed={isSelected}
                        key={letter}
                        onClick={() =>
                          setSelectedLetter(isSelected ? "ALL" : letter)
                        }
                        className="ds-btn ds-btn--sm ds-btn--icon shrink-0"
                      >
                        {letter === "ALL" ? "*" : letter}
                      </button>
                    );
                  })}
                </div>

                {/* Quick Toggle Switches */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    aria-pressed={onlyExamTips}
                    onClick={() => setOnlyExamTips(!onlyExamTips)}
                    className="ds-btn ds-btn--sm"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t("gloss.examTipsToggle")}</span>
                  </button>

                  <button
                    aria-pressed={onlyAcronyms}
                    onClick={() => setOnlyAcronyms(!onlyAcronyms)}
                    className="ds-btn ds-btn--sm"
                  >
                    <Tag className="w-3.5 h-3.5 text-purple-400" />
                    <span>{t("gloss.onlyAcronyms")}</span>
                  </button>

                  <button
                    id="glossary_only_bookmarks"
                    aria-pressed={onlyBookmarks}
                    onClick={() => setOnlyBookmarks(!onlyBookmarks)}
                    className="ds-btn ds-btn--sm"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5 text-cyan-400" />
                    <span>
                      {t("gloss.savedToggle", { n: bookmarkedIds.length })}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* GLOSSARY CARDS GRID */}
            <div ref={resultsRef} id="glossary_results" className="scroll-mt-4">
              {filteredTerms.length === 0 ? (
                <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-12 text-center my-8">
                  <div className="w-12 h-12 bg-slate-800/80 rounded-full flex items-center justify-center mx-auto text-slate-400 mb-3">
                    <Search className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-200">
                    {t("gloss.noTermsTitle")}
                  </h3>
                  <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
                    {t("gloss.noTermsDesc", { query: searchTerm })}
                  </p>
                  <button
                    onClick={resetFilters}
                    className="ds-btn ds-btn-primary mt-4"
                  >
                    {t("gloss.resetAll")}
                  </button>
                </div>
              ) : (
                <div className="eco-grid" id="glossary_grid">
                  {filteredTerms.map((item) => {
                    const domStyle = DOMAIN_INFO[item.domainId];
                    const catStyle =
                      CATEGORY_COLORS[item.category] ||
                      CATEGORY_COLORS["Concetti Cardine"];
                    const isBookmarked = bookmarkedIds.includes(item.id);
                    const isExpanded = expandedTermId === item.id;
                    const isCopied = copiedTermId === item.id;

                    return (
                      <div
                        key={`${item.domainId}_${item.id}`}
                        className={`bg-slate-900/70 border hover:border-slate-700 rounded-xl p-5 flex flex-col justify-between transition-colors duration-200 group relative ${
                          isBookmarked
                            ? "border-cyan-500/40 shadow-lg shadow-cyan-500/5"
                            : "border-slate-800/80"
                        }`}
                        id={`glossary_card_${item.id}`}
                      >
                        <div>
                          {/* CARD HEADER: BADGES & BOOKMARK */}
                          <div className="flex items-start justify-between gap-2 mb-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {/* Domain Badge */}
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-extrabold uppercase border ${domStyle.bg} ${domStyle.color} ${domStyle.border}`}
                              >
                                {t("sidebar.domShort", { n: item.domainId })}
                              </span>

                              {/* Category Badge */}
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-semibold uppercase border ${catStyle.badge}`}
                              >
                                {catLabel(item.category)}
                              </span>

                              {/* Acronym Pill */}
                              {item.isAcronym && (
                                <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-purple-950 text-purple-300 border border-purple-800/80">
                                  {t("gloss.acronym")}
                                </span>
                              )}
                            </div>

                            {/* Bookmark Button */}
                            <button
                              aria-pressed={isBookmarked}
                              onClick={(e) => toggleBookmark(item.id, e)}
                              className="ds-btn ds-btn-ghost ds-btn--icon ds-btn--sm"
                              title={
                                isBookmarked
                                  ? t("gloss.removeBookmark")
                                  : t("gloss.addBookmark")
                              }
                              aria-label={`${
                                isBookmarked
                                  ? t("gloss.removeBookmark")
                                  : t("gloss.addBookmark")
                              }: ${item.term}`}
                            >
                              <Bookmark
                                className={`w-4 h-4 ${isBookmarked ? "fill-cyan-400" : ""}`}
                              />
                            </button>
                          </div>

                          {/* TERM TITLE */}
                          <h3 className="text-lg font-bold text-slate-50 tracking-tight group-hover:text-cyan-400 transition-colors flex items-center gap-2">
                            <span>{item.term}</span>
                          </h3>

                          <div className="text-xs text-slate-400 font-medium mt-0.5 mb-2">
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

                          {/* SHORT DEFINITION */}
                          <div className="text-sm text-slate-300 leading-relaxed font-normal bg-slate-950/60 p-3 rounded-lg border border-slate-800/60 my-2">
                            {item.definition}
                          </div>

                          {/* EXPANDABLE DETAILS */}
                          {isExpanded && (
                            <div
                              id={`gloss-details-${item.id}`}
                              className="mt-3 text-xs text-slate-300 space-y-2 border-t border-slate-800 pt-3 animate-fade-in"
                            >
                              <div className="font-semibold text-slate-200 text-xs uppercase tracking-wider text-cyan-400">
                                {t("gloss.detailsHeading")}
                              </div>
                              <div className="text-slate-300 whitespace-pre-line leading-relaxed text-sm bg-slate-950/40 p-2.5 rounded border border-slate-800/40">
                                {item.details}
                              </div>

                              {item.keyFormulas &&
                                item.keyFormulas.length > 0 && (
                                  <div className="bg-emerald-950/30 border border-emerald-500/30 p-2.5 rounded text-xs text-emerald-300 space-y-1">
                                    <span className="font-bold text-emerald-400">
                                      {t("gloss.keyFormulasShort")}
                                    </span>
                                    {item.keyFormulas.map((f, idx) => (
                                      <div
                                        key={idx}
                                        className="font-mono text-xs bg-slate-950/80 p-1 rounded border border-emerald-500/20"
                                      >
                                        {f}
                                      </div>
                                    ))}
                                  </div>
                                )}
                            </div>
                          )}

                          {/* EXAM TIP BOX */}
                          {item.examTip && (
                            <div className="mt-3 bg-amber-950/20 border border-amber-500/20 rounded-lg p-2.5 text-xs text-amber-300/90 flex items-start gap-2">
                              <GraduationCap className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                              <div>
                                <strong className="text-amber-400 font-semibold block text-xs uppercase tracking-wider">
                                  {t("gloss.examTipShort")}
                                </strong>
                                <span>{item.examTip}</span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* CARD FOOTER ACTIONS */}
                        <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                          <button
                            onClick={() =>
                              setExpandedTermId(isExpanded ? null : item.id)
                            }
                            className="ds-btn ds-btn-link"
                            aria-expanded={isExpanded}
                            aria-controls={
                              isExpanded ? `gloss-details-${item.id}` : undefined
                            }
                          >
                            {isExpanded ? (
                              <>
                                <span>{t("gloss.reduce")}</span>
                                <ChevronUp className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                <span>{t("gloss.showDetails")}</span>
                                <ChevronDown className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => handleCopyTerm(item, e)}
                              className="ds-btn ds-btn-ghost ds-btn--icon ds-btn--sm"
                              title={t("gloss.copyDefinition")}
                            >
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {isCopied ? t("gloss.copied") : t("gloss.copy")}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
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
