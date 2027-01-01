# Roadmap — CompTIA Security+ SY0-701

## 🎯 Direttiva trasversale — pratica interattiva, hands-on e animazioni (2026-12-20)

**Riferimenti.** Grafica e design system: **OSI-CYBER-EXPLORER** (fonte canonica, invariata). Pratica, interattività e animazioni: ispirazione da **TryHackMe** e **duckintel.io** (riferimenti esterni; alla data non raggiungibili dall'ambiente di sviluppo di sessione — verificarne i pattern su fonte primaria prima di adottarli). Esemplare interno già allineato: **SOC-VIRTUAL-ACADEMY** (missioni evidence-first, identità «Command Center» con movimento sobrio guidato dallo stato).

**Obiettivo (permanente).** Elevare la pratica a esperienza *hands-on* in stile TryHackMe, mantenendo la grafica OSI:
- compiti con **risposta ricavata dall'evidenza** (formato atteso, varianti equivalenti, verifica immediata, «usa questo valore» dallo strumento), oltre alle scelte con distrattori motivati per interpretazione e decisione;
- **strumenti reali nel contesto** su **dati sintetici**, superfici etichettate «Simulazione», elaborazione locale e nessuna richiesta esterna (PBQ e quiz resi più hands-on con terminale/console simulati e artefatti da interpretare);
- **progressione guidata → autonoma**, suggerimenti graduati, avanzamento visibile e salvato;
- **animazioni sobrie guidate dallo stato** (reveal scaglionato, transizioni, feedback corretto/errato, playback di flusso), nel rispetto di `prefers-reduced-motion` e senza regressioni di accessibilità o di performance.

**Vincolo di governance (permanente).** Chiunque acceda a questo repository **continua o migliora** il lavoro e **registra SEMPRE l'avanzamento in questo stesso file** (`docs/ROADMAP.md`), applicando il **team multidisciplinare** di [COMPETENZE.md](COMPETENZE.md) con attivazione selettiva (interviene solo il ruolo pertinente). Non creare roadmap parallele o file di stato duplicati. Pubblicare ogni tranche verificata su `main` (`git push origin HEAD:main`, mai force push) e verificare lo SHA remoto. Distinguere completamento funzionale da validazione finale; non dichiarare concluso ciò che non è stato verificato.


> Registro unico e operativo dello stato e delle priorità del progetto. Viene
> ricostruito a ogni revisione mensile: le voci completate, obsolete o duplicate
> sono rimosse e la cronologia resta in Git, nel [CHANGELOG](../CHANGELOG.md) e nelle
> issue. Niente storico cumulativo qui.
>
> **English summary.** Single operational register of project status and
> priorities, rebuilt each monthly review; completed items are dropped (history
> lives in Git, the CHANGELOG and the issues).

## Stato della revisione — 2026-10-17 (aggiornata il 2026-12-04 con la sezione DS)

**Esito complessivo: OK.** Tutti i gate automatici sono stati rieseguiti verdi
sulla baseline corrente, dopo l'atterraggio su `main` degli aggiornamenti
Dependabot raggruppati settimanali (PR
[#107](https://github.com/chiaraberti13/COMPTIA-SECURITY-SY0-701/pull/107)–[#111](https://github.com/chiaraberti13/COMPTIA-SECURITY-SY0-701/pull/111):
gruppo npm minor/patch, digest Docker `node` e `ubuntu`, gruppo github-actions).
Nessun difetto rotto, regressione o vulnerabilità introdotti dagli aggiornamenti.
Le correzioni di accuratezza dei contenuti delle revisioni precedenti (appendice
sigle, issue [#102](https://github.com/chiaraberti13/COMPTIA-SECURITY-SY0-701/issues/102);
copertura bilingue provata in entrambe le lingue e inventario ufficiale al 100%,
issue [#103](https://github.com/chiaraberti13/COMPTIA-SECURITY-SY0-701/issues/103))
restano chiuse e verificate. Nessuna issue di revisione aperta.

Base della revisione: `main` a `fc4ff2b`. Nessuna routine di sviluppo attiva
all'avvio (ultimo commit > 30 minuti).

## Origine e perimetro

Perimetro del prodotto: guide di dominio (`src/domainGuides.ts`), definizioni e
glossario (`src/data.ts`, `src/data.en.ts`, `src/glossaryIndex.ts`,
`src/canonicalTerms.ts`), banca delle domande, PBQ (`src/pbqData.ts`), flashcard
degli acronimi, laboratori (`labs/`), app full-stack React/TypeScript + Node/Express
con PWA offline e parità IT/EN. Gli artefatti di copertura in `docs/` sono generati
dagli script `npm run objective-coverage|coverage-matrix|maturity-dashboard|acronym-coverage`
e validati in CI.

## Criteri comuni di completamento

- Parità IT/EN: definizione, approfondimento, esempio originale e avvertenza, quando pertinenti.
- Riuso delle definizioni canoniche, identificatori stabili, nessuna duplicazione di concetti già spiegati.
- Termini e acronimi ricercabili nel glossario, con espansione corretta, alias e disambiguazione.
- Fonti primarie e mappatura agli obiettivi SY0-701; niente numeri normativi datati o contenuti di versioni successive spacciati per requisiti SY0-701.
- Esempi con dati sintetici, senza credenziali reali o istruzioni per attaccare sistemi di terzi.
- Esecuzione dei controlli automatici del progetto e aggiornamento degli artefatti di copertura toccati.

## Verifiche del mese — esito per lente

| Lente                                                          | Esito | Note                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Contenuti e didattica (Security+ / instructional / traduttore) | OK    | Copertura obiettivi **249/249 provata in entrambe le lingue** (#103) e acronimi 329/329 al 100%; parità IT/EN verde. Appendice sigle corretta (objective code per voce + definizioni funzionali, #102).                                                                                                                                                                                                                        |
| Codice ed efficienza (dev / performance)                       | OK    | `typecheck`, `lint`, `lint:md` verdi; nessun errore rilevato. Bundle dataset grande ma lazy-split e precompresso (Brotli).                                                                                                                                                                                                                                                                                                     |
| Sicurezza e supply-chain (DevSecOps / privacy)                 | OK    | `npm audit` prod+dev: **0 vulnerabilità** (corrette in sessione 3 segnalazioni transitive — `body-parser`, `undici`, `ip-address` — via `npm audit fix`, sola `package-lock.json`). Nessun segreto nel codice. Nessun `</script>` pericoloso in template literal. L'audit delle dipendenze è ora prodotto mensilmente dal workflow `maintenance.yml` (Dependabot e i workflow CI/security sono stati rimossi dal manutentore). |
| Accessibilità, UX e visual (a11y / UX / visual)                | OK    | Controlli axe nei test E2E (`@axe-core/playwright`) verdi; navigazione da tastiera testata su desktop e mobile.                                                                                                                                                                                                                                                                                                                |
| CI/CD e qualità (QA / DevSecOps)                               | OK    | Unit **1026** passati (114 file), build verde, smoke verde (9 controlli). Corretti 2 test obsoleti (`workflows.test.ts`, `conventions.test.ts`) che referenziavano file rimossi (`security.yml`, `dependabot.yml`), senza disabilitarne la logica valida sui workflow residui.                                                                                                                                                 |
| Documentazione e roadmap (technical writer / PM)               | OK    | README bilingui con banner SVG terminale e firma `@chiaraberti13`; CHANGELOG `[Unreleased]` allineato; artefatti `docs/` generati e aggiornati.                                                                                                                                                                                                                                                                                |

## Correzioni e attività del mese

- Issue [#104](https://github.com/chiaraberti13/COMPTIA-SECURITY-SY0-701/issues/104)
  (CI Playwright: 4 E2E falliti su PBQ ed esame) **verificata e chiusa**: il fix
  della causa (helper `currentMatching` esteso al PBQ 3.4 `payments`, commit
  `9c2916b`; percorso `vpn-pbq` reso deterministico, `6187d19`) è già su `main`.
  Suite E2E completa rieseguita: 163 passati, 0 falliti.
- **Appendice sigle riscritta (#102) — risolta.** Le 236 voci di
  `src/acronymAppendixTopics.ts` hanno ora un objective code per voce (mappa
  `ACRONYM_META`) invece di un obiettivo unico per dominio: CHAP/MSCHAP/2FA/PIV →
  IAM 4.6, ECDSA → 1.4, HIPS → 4.5, SD-WAN → 3.2 e le altre sigle lasciano il
  contenitore 5.1 per i domini reali. La definizione descrive ora la funzione del
  termine (non ripete il nome esteso), con disambiguazione per le sigle a più
  significati (MAC, PAM, RA, RBAC, SAN, SoC). Le sigle sono raggruppate per obiettivo,
  così ogni flashcard eredita il codice corretto; citazioni di ATT&CK e OWASP spostate
  nel dominio 2 (`src/citations.ts`). Nuovo test `tests/acronymAppendix.test.ts` lega
  ogni sigla a un obiettivo SY0-701 valido. 20 forme italiane corrette aggiunte al
  vocabolario `cspell/`.
- **Copertura obiettivi provata in entrambe le lingue (#103) — risolta.**
  `scripts/objective-coverage.ts` ora conta una sotto-voce come spiegata solo se
  reperibile **sia in IT sia in EN** (`every` invece di `some`); `mentions()` tollera
  i plurali inglesi e le forme flesse italiane sono portate come sinonimi, così si
  eliminano i falsi negativi (es. `firewall log` ↔ «firewall logs», `nuova scansione`,
  `withdrawal of the operating license`, `committee`/`board` per le strutture di
  governance). Nessun contenuto inventato: per le 16 voci che fallivano il confronto
  bilingue è stata aggiunta la formulazione realmente presente nella lingua mancante.
  La copertura resta **249/249** con la regola più severa.
- **Inventario ufficiale completo SY0-701 e copertura al 100% (#103, Fasi A+B) — fatto.**
  `scripts/sy0701-inventory.ts` enumera tutte le **654** voci puntate del documento
  ufficiale degli obiettivi (v7.0, © 2023 CompTIA), il denominatore completo oltre ai
  249 termini curati. `npm run inventory-coverage` misura l'ampiezza e genera
  `docs/inventory-coverage.md`. Fase A: baseline 637/654 (97,4%) bilingui con i 17 gap
  elencati. Fase B: i 17 gap **chiusi** — 2 erano solo sinonimi del matcher da
  correggere (4.7 configurazioni standard, 5.6 riconoscere il phishing, già spiegati in
  entrambe le lingue), 15 sono stati coperti con nuovi passaggi didattici bilingui nelle
  guide di dominio (`connections` del D3/D4/D5: device placement e selezione dei
  controlli; audit di sistema/processo, classificazione delle vulnerabilità, selezione
  di protocollo/porta/trasporto, scansione degli URL, assegnazione dei permessi; enti
  governativi, giurisdizioni locale/regionale, attestazione e riconoscimento, impatti
  contrattuali, monitoraggio interno ed esterno). Risultato: **654/654 (100%) bilingui**,
  guard shrink-only a zero (`tests/fixtures/inventory-not-bilingual.json` = `[]`).
- **Ricerca del glossario a priorità sul nome — fatto.** La ricerca
  (`src/components/GlossarySection.tsx`) combaciava la query anche nel corpo lungo
  `details` e nel titolo di gruppo: nel dataset IT le parole comuni di un glossario di
  sicurezza iniziano una parola in un terzo delle definizioni/dettagli, così cercando
  **un termine restavano visibili quasi tutti gli altri**. Misura sul dataset reale
  (850 voci): `sicurezza` 277→171, `sistema` 197→109, `server` **247→8**, `dati`
  **230→1**, `rete` **225→1**, `si` **803→33**, `firewall` 80→8, `phishing` 41→3,
  `zero trust` 14→1, `rto` filtra e mostra «RTO» per primo. La ricerca ora combacia su
  **nome + definizione concisa + exam tip** (il corpo `details` e il `groupTitle` non
  sono più cercati), con strategia a due livelli: se un nome combacia si mostrano solo
  quelli (ricerca del termine stretta), altrimenti si ripiega sul contenuto così una
  parola italiana che non è nome di voce (es. «disponibilità» → «Availability») resta
  comunque trovabile. Ordinamento a livelli con tie-break per posizione: nome esatto →
  nome che inizia con la query → query a inizio parola nel nome → definizione (prima
  occorrenza più in testa = più pertinente). Regressione pinnata in
  `tests/glossarySearch.test.tsx` (8 test: termini stretti, fallback IT, esclusione dei
  match solo-`details`). Verdi typecheck, eslint sui file toccati, unit di glossario.

- **Gate di qualità preesistenti ripristinati a verde — fatto.** Il pacchetto di
  protocollo caricato (`CLAUDE.md`/`AGENTS.md`/`docs/COMPETENZE.md`) aveva rotto tre
  controlli non legati ai contenuti: `tests/conventions.test.ts` (il nome maiuscolo
  `COMPETENZE.md` violava la regola kebab-case) e `npm run lint:md` (`MD022`/`MD058`
  in `COMPETENZE.md`, `MD022`/`MD032`/`MD034` in `AGENTS.md`, `MD051` link-fragment
  nei due README verso l'heading con emoji del diagramma). Risolti senza toccare i
  contenuti: il test consente esplicitamente il file di protocollo (documentato in
  CONTRIBUTING.md); formattazione markdown normalizzata (righe vuote attorno a
  heading/liste/tabelle, URL di `AGENTS.md` tra `<>`); l'ancora del diagramma resa
  canonica togliendo l'emoji dall'heading nei due README. Ora verdi `conventions`
  (7/7), `lint:md` (86 file), typecheck, eslint, spellcheck e l'intera suite **1034/1034**.

## Uniformazione Design System, UI/UX e Visual Identity (DS)

Obiettivo: stessa identità visiva, stessi token, stesso header/hamburger e stesso
selettore di tema (Light/Dark) nei cinque repository dell'ecosistema. Questo repository
è la **fonte canonica** del kit (`src/ds/`, `public/ds-theme-init.js`); gli altri quattro
lo copiano verbatim con `npm run ds:sync` e lo verificano con `npm run ds:check`
(`src/ds/MANIFEST.json`, v2.0.0). Standard: [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
Competenze: [COMPETENZE.md](COMPETENZE.md) (Design System Specialist, Accessibility
Specialist, Frontend Engineer, QA Lead, Localization Engineer).

| ID    | Attività                                                                                                                                 | Stato        | Priorità | Dipendenze     | Criteri di chiusura                                                                                                                                                                                                                                                                                              | Evidenza reale                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------ | -------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| DS-01 | Kit condiviso (token Light/Dark, componenti, `AppHeader` con drawer hamburger, selettore tema + IT/EN, icone Lucide) adottato in COMPTIA | FEATURE_DONE | P0       | —              | Header identico per ordine e comportamento; tema persistente (`ds-theme`) con preferenza di sistema; navigazione a tab invariata; nessuna emoji funzionale                                                                                                                                                       | `tests/AppHeader.test.tsx`; `e2e/header.spec.ts` (26 casi: 10 larghezze 320–1920 in IT/EN, drawer con focus trap, tema, tastiera)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| DS-02 | Verifica del deploy Vercel pubblico dei 5 repository                                                                                     | BLOCKED      | P1       | push su `main` | Le URL pubbliche servono il nuovo header/tema e superano uno smoke test                                                                                                                                                                                                                                          | Le URL `*.vercel.app` non sono raggiungibili da questo ambiente (proxy in uscita); sblocco: eseguire lo smoke da una rete con accesso o verificare dalla dashboard Vercel                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| DS-03 | Ponte Tailwind → token (`src/theme-bridge.css`) per Light completo senza forkare il markup                                               | FEATURE_DONE | P0       | DS-01          | Coppie testo/sfondo AA in entrambi i temi; axe senza violazioni serious/critical                                                                                                                                                                                                                                 | `npm run ds:contrast`; E2E axe (desktop + mobile) verdi dopo le correzioni elencate sotto                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| DS-04 | Matrice responsive/zoom/landscape estesa (320/375/390/430/768/1024/1440/1920, zoom 200%, text scaling)                                   | PARTIAL      | P1       | DS-01          | Nessun overflow orizzontale né sovrapposizione header; target ≥ 44 px                                                                                                                                                                                                                                            | Header provato a 320, 390, 768, 1023, 1024, 1280, 1366, 1440, 1536, 1920 (IT/EN). Mancano 375/430, landscape, zoom e text scaling su tutte le viste                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| DS-05 | Regressione visiva (screenshot baseline Light/Dark × IT/EN)                                                                              | TODO         | P2       | DS-04          | Baseline versionate e confronto automatico                                                                                                                                                                                                                                                                       | Non eseguita: nessuna baseline di screenshot nel repository                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| DS-06 | Audit finale cross-browser (Firefox/WebKit) e performance (Lighthouse)                                                                   | TODO         | P2       | DS-04          | Report senza regressioni rispetto alla baseline                                                                                                                                                                                                                                                                  | Solo Chromium eseguito in questo ambiente                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| DS-07 | Uniformità dei pulsanti su tutti i repository (audit computato e migrazione a `ds-btn`)                                                  | FEATURE_DONE | P0       | DS-01          | Tutti i controlli di azione sono `ds-btn` (varianti default/primary/ghost/danger/success/link, `--sm`, `--icon`, `--block`) con stessa geometria computata (44 px, raggio 8 px, 14 px/600 o 12 px/600 per `--sm`, bordo 1 px) in Light e Dark; stili di pulsante propri delle app rimossi; eccezioni documentate | Audit computato su 3.986 pulsanti × Light/Dark: tutti gli action button a 44 px; vitest 1034/1034; e2e completo 169 passati, 1 saltato (axe incluso). Corretti: pannello AI a larghezza piena su telefono (target-size), race nell'helper `openTab`. Residuo DS-08: toggle di checklist da 24 px (conformi AA 2.5.8, sotto il target 44 px)                                                                                                                                                                                                                                                                              |
| DS-08 | Toggle di checklist (`Mark … as completed`) da 24 px: portarli a 44 px senza alterare la densità della lista                             | FEATURE_DONE | P2       | DS-07          | Bersaglio ≥ 44 px o area cliccabile estesa all'intera riga; e2e target-size verde                                                                                                                                                                                                                                | Toggle e voci della checklist portati a 44 px (area cliccabile estesa su un'icona visiva da 20 px); e2e 169 passati                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| DS-09 | Uniformità di contenuti e header tra le 5 app (card, titoli, campi, tipografia, controlli header 36 px)                                  | FEATURE_DONE | P0       | DS-07          | Stessa impostazione grafica in ogni sezione di ogni app (card, titoli, campi, tabelle, codice, link, scala tipografica) adattata al contenuto, senza testo tagliato né elementi compromessi; header con controlli e logo alla stessa altezza                                                                     | Audit computato a 393 px Light/Dark su tutte le viste delle app (stili di titoli, card, campi, label, tabelle, codice, badge, link; clipping/overflow/ellissi): card 12 px/1 px/20 px senza ombra in tutte; campi 44 px/16 px/bordo marcato; titoli peso 700 su scala 12–30 px; testo corrente ≥ 14 px; testo troncato ora a capo; header 36 px (logo incluso, seg 32 px interni). Test: typecheck, lint, vitest e prettier verdi; e2e 169 passati, 1 saltato (vitest 1034/1034). Verificato a 393 px; 320 px solo per l'header (header.spec). Residuo: padding delle card annidate OSI (20/16/12/8 per livello, voluto) |
| DS-10 | Stati selezionati, etichette a parola singola e spaziatura tra sezioni (feedback da anteprima iPhone)                                    | FEATURE_DONE | P0       | DS-09          | Stato selezionato sempre pieno (nessun grigio su touch), pulsanti d'azione a parola singola, blocchi impilati mai attaccati in tutte le app                                                                                                                                                                      | Causa: la regola `:hover` aveva specificità maggiore di `[aria-pressed='true']` e su touch l'hover resta attivo dopo il tap. Fix nel kit: hover escluso dai controlli selezionati (`:where(:not([aria-pressed='true']))`) e racchiuso in `@media (hover: hover)`; selezionato = primario pieno per seg, `ds-btn`, chip, tab. Etichette a parola singola (percorsi di studio: testo breve visibile + `aria-label` completo). Test: audit hover su 112 controlli selezionati in 5 app Light/Dark = 0 variazioni; audit sezioni adiacenti a 393 px Light/Dark = 0 contatti; vitest 1034/1034; e2e 169 passati, 1 saltato.   |
| DS-11 | Header: collasso misurato sull'ingombro reale, altezze uniformi, brand mai troncato                                                      | FEATURE_DONE | P0       | DS-10          | Nessuna voce di menu fuori formato a nessuna larghezza; header alto 57 px e pill da 28 px in tutte le app; titolo/sottotitolo del brand senza ellissi                                                                                                                                                            | Causa: soglie fisse (768/1024/1280) che non conoscevano numero e lunghezza delle voci; i tab andavano a capo e il titolo veniva troncato. Fix nel kit: misura dell'ingombro prima del paint (`data-fit`), tab su una riga a 36 px, brand che manda a capo il titolo. Test: audit a 40 larghezze (340–1900 px) × IT/EN × 5 app = 0 overflow, 0 troncamenti, altezze uniformi; `e2e/header.spec.ts` reso indipendente dal breakpoint.                                                                                                                                                                                      |

Correzioni emerse dalla validazione in Light (tutte con test): h1 della pagina riportato
nel brand dell'header (`titleAs="h1"`, richiesto dal test sulla gerarchia dei titoli);
rimossa la transizione colore su tab e selettore lingua (axe misurava il contrasto a
metà dissolvenza); timestamp delle bolle utente della chat in `text-white` su `bg-cyan-700`.

## Errori di contenuto noti (tracciati)

Nessuno aperto. Le attività di accuratezza della revisione (#102, #103 Fasi A+B) sono
risolte e verificate; la cronologia resta in Git e nel CHANGELOG.

## Issue aperte

Nessuna issue di revisione aperta.

## Major upgrade dipendenze — valutati in questa revisione

- `motion` 13 → **14**: **applicato.** API `motion/react` (`motion`, `AnimatePresence`,
  `MotionConfig`) invariate; verdi typecheck, lint, build, unit (1030), E2E (163) e
  `npm audit` (0 vulnerabilità).
- `@types/node` 22 → **24**: **applicato.** Allineato al target Node del progetto
  (`engines` `^22.13.0 || >=24`, `.nvmrc` 24). Scelto il **24**, non l'ultimo 26, per non
  tipizzare contro un Node major non supportato dal floor. Solo dev-dependency, nessun
  impatto sul bundle; verdi tutti i gate.
- `typescript` 5.9 → 7.0 (compilatore nativo): **rinviato, motivo concreto.**
  `typescript-eslint` non supporta TS 7.0 (errore esplicito all'avvio di `eslint`;
  tracking [typescript-eslint#10940](https://github.com/typescript-eslint/typescript-eslint/issues/10940),
  serve TS ≥ 7.1) e `tsc` 7 segnala un errore di risoluzione dei tipi di `jsdom`.
  Riesaminare quando `typescript-eslint` pubblicherà il supporto a TS ≥ 7.1.

## Backlog per priorità

1. **P3 — TypeScript 7 (compilatore nativo).** Migrazione pianificata, non in-range:
   riprovare quando `typescript-eslint` supporterà TS ≥ 7.1 e `jsdom`/toolchain saranno
   compatibili. Gli aggiornamenti minori/patch restano gestiti dalle PR settimanali
   raggruppate di Dependabot (cooldown 7 giorni): non applicarli a mano per non aggirare
   la protezione di supply-chain.

## Metriche (baseline inizio revisione → dopo revisione)

| Metrica                                         | Inizio                                                               | Dopo                        | Note                                                |
| ----------------------------------------------- | -------------------------------------------------------------------- | --------------------------- | --------------------------------------------------- |
| Domande attive                                  | 682                                                                  | 682                         | D1 110 · D2 133 · D3 112 · D4 185 · D5 142          |
| Obiettivi coperti da domande                    | 28/28                                                                | 28/28                       | 100%                                                |
| Sotto-voci di obiettivo spiegate (lista curata) | 249/249 (una lingua)                                                 | 249/249 (IT **e** EN)       | regola bilingue più severa (#103)                   |
| Inventario ufficiale completo (654 voci)        | —                                                                    | **654/654 bilingui (100%)** | denominatore completo; Fase A 637→Fase B 654 (#103) |
| Sigle della Acronym List coperte                | 329/329                                                              | 329/329                     | deck di 366 flashcard                               |
| Objective code per sigla d'appendice            | 1 per dominio (errato)                                               | 1 per voce (236/236)        | mappa `ACRONYM_META`                                |
| Guide di dominio                                | 5/5                                                                  | 5/5                         | 46 esercizi guidati                                 |
| Scenari PBQ                                     | 32                                                                   | 32                          | integrati nell'Esame                                |
| Test unitari                                    | 1023 (113 file)                                                      | 1030 (114 file)             | +test sigle e inventario ufficiale; tutti verdi     |
| Test E2E                                        | 163 + 1 skip (12 spec)                                               | 163 + 1 skip                | desktop + mobile, tutti verdi                       |
| Bundle (gzip)                                   | index 274 KB · vendor 124 KB · dataset IT 784 KB · dataset EN 720 KB | invariato                   | dataset lazy-split, precompressi Brotli             |
| Vulnerabilità `npm audit` (prod+dev)            | 0                                                                    | 0                           | —                                                   |
| Issue aperte                                    | 3 (#102, #103, #104)                                                 | 0                           | #104, #102 e #103 chiuse                            |

## Argomenti già coperti nelle spiegazioni

Riferimento per evitare duplicazioni: questi contenuti esistono già e vanno riusati,
non ripetuti (teoria ed esercizio interattivo restano strumenti distinti).

- CIA/AAA, categorie e funzioni dei controlli, change management, hashing/salting, firme, TPM/HSM, formati dei certificati, tokenizzazione.
- Vettori e attori di minaccia, malware/fileless e living off the land, SQLi, buffer overflow, vulnerabilità cloud/supply chain e mitigazioni.
- Segmentazione, VPN/SASE, modelli cloud, disponibilità active/active e active/passive, backup, metriche di resilienza e alimentazione.
- Baseline, MDM/BYOD/COPE, SAST e fuzzing, scansioni, threat intelligence, SIEM, SPF/DKIM/DMARC, DLP/NAC, automazione e risposta agli incidenti.
- Ruoli sui dati, gestione del rischio, BIA, fornitori, accordi, audit, awareness e formazione.

Criteri di accuratezza sempre validi durante le integrazioni: fonti primarie, nessuna
sigla inventata, stato legacy dichiarato per le tecnologie obsolete, nessun importo
normativo datato o statistica incidentale non necessaria.

## Identità di prodotto ed ecosistema — 2026-12-12
Allineamento d'identità dell'ecosistema (richiesta utente: «personalità per prodotto + wow scenico», con allineamento tra le app). Questo repository è la **fonte canonica** dello Studio Design System: i file `src/ds/*` restano invariati (è ciò che allinea tutte le app) — `ds:check` kit v2.0.0 intatto e `ds:contrast` 110/110 PASS. L'identità di prodotto vive in un **livello separato** (`src/identity.css`, importato in `main.tsx` dopo `index.css`), costruito solo sui token canonici e sulla variabile per-kind dei callout.

Fatto: la personalità di CompTIA resta la **palette cyan condivisa** (allineamento) e si distingue per **motivo esame/obiettivo** — glow interno sui callout (le trappole d'esame risaltano), chip di severità/mastery `.sev` sulle coppie semantiche canoniche, e il livello **animazioni di interazione** della famiglia: focus glow additivo, hover con lift+ombra accent su pulsanti/chip/tab, feedback di pressione (scale .97) su ogni pulsante, pulse accent sul CTA primario, transizioni su tab/seg. Tutto il motion è dentro `@media (prefers-reduced-motion: no-preference)`. Scelta tecnica: niente animazioni di *comparsa* sui componenti React (ri-renderizzano su interazione → flicker); il motion è di interazione, sicuro e senza flicker.

Verifiche reali: `ds:check` PASS, `ds:contrast` 110/110 PASS, `npm run build` (vite + server) PASS, `vitest` 1033/1034 (unico rosso **preesistente** e indipendente dal CSS: `tests/linkText.test.ts`, SVG `assets/project-icon.svg` senza nome accessibile — verificato su HEAD pulito, da correggere a parte). Screenshot Chromium 1280/390 chiaro/scuro senza regressioni né errori pagina. Solo `src/identity.css` + una riga di import in `main.tsx`; nessun cambio a DS, contenuti, dati, logica o storage.

Riferimento ecosistema: su SOC Virtual Academy la stessa direzione è spinta oltre (hero scenica animata, framing console dei simulatori, chip severità, reveal/hover/focus) perché ha superfici con hook semantici; qui l'identità statica era già la più forte (è la fonte del DS), quindi la tranche porta soprattutto il livello interazione/animazione. Residuo: hook semantici a livello componente per animazioni di superficie più ricche (hero/pannelli/progress), labs (10) con framing console, Firefox/WebKit, lettore di schermo; correzione separata del nome accessibile di `project-icon.svg`.

### Direttiva trasversale — reveal dello stato per il verdetto (quiz + PBQ) — 2026-12-20
Applicazione della [direttiva trasversale](#-direttiva-trasversale--pratica-interattiva-hands-on-e-animazioni-2026-12-20) (pratica, interattività, animazioni; grafica/DS canonico invariato). Prospettive applicate (COMPETENZE): Interaction Designer, Learning Experience Designer, Accessibility Specialist, Frontend Engineer; nessuna revisione umana.

Rilievo reale: l'identità di COMPTIA (fonte del DS) era già forte su focus/hover/press/pulse, ma priva di **animazioni guidate dallo stato**. Nelle due superfici di pratica principali il verdetto compariva con uno scambio silenzioso: `#quiz_feedback_box` (QuizQuestionScreen, dopo «Conferma») e `#pbq_feedback` (PbqScreen, dopo la correzione). Il colore/icona/testo del verdetto erano già corretti e accessibili (`OptionVerdict`, WCAG 1.4.1); mancava il *momento* del risultato.

Intervento circoscritto a tre file, sui soli token DS canonici (`src/ds/*` invariati): `identity.css` — classe `.cs-reveal` + keyframe `cs-reveal` (una-tantum, 200 ms, `opacity`+`translateY(4px)→0`) **dentro** `@media (prefers-reduced-motion: no-preference)`, nel rispetto del contratto di motion documentato; la classe base non porta opacità, quindi sotto reduced-motion il verdetto è mostrato subito nel suo stato finale e ogni asserzione «no motion» resta statica. `QuizQuestionScreen.tsx` e `PbqScreen.tsx` — aggiunta `cs-reveal` alla rispettiva scatola del verdetto (che monta solo dopo la risposta, quindi reveal genuino una-tantum per domanda/scenario).

Verifiche reali: `typecheck` pulito, `ds:check` kit v2.1.0 intatto (9 file), `vitest` 1034/1034, `npm run build` (vite + server) PASS. Verifica di render nel browser (quiz/PBQ) differita: la correttezza del comportamento è coperta dalla suite e il pattern è identico a quello già reso nel browser su CRACKLAB (`cl-verdict-pop`, stesso contratto). Solo `identity.css` + due `className`; nessun cambio a DS, contenuti, dati, logica o storage. Residuo: render Chromium delle due superfici, estensione del reveal ad altri momenti di stato (risultati, flashcard), Firefox/WebKit, lettore di schermo.

### Dock di scorrimento su/giù uniforme (ecosistema) — 2026-12-20
Richiesta dell'utente: pulsanti «torna su» e «vai in fondo» ovunque, **uguali in tutte le app**. Riferimento: BiteRadar. Qui l'app-shell non scorre a livello di finestra (`#app_root` è `h-screen overflow-hidden`): lo scorrimento avviene **dentro `<main>`**, quindi il dock è parametrizzato sul contenitore di scorrimento.

`src/components/ScrollDock.tsx` (nuovo): dock fisso in basso a destra con due pulsanti tondi da 44 px (`ds-btn-primary`); ↑ dopo ~600 px, ↓ finché resta almeno uno schermo sotto; su pagina corta nessuno. Prop opzionale `scroller` (qui `"main"`): le metriche e lo scroll usano quell'elemento, con un listener `scroll` in **fase di cattura** (lo scroll non fa bubbling dai contenitori interni) più `resize` e un `ResizeObserver`. Scroll fluido che rispetta `prefers-reduced-motion`. Etichette i18n `a11y.scrollTop`/`a11y.scrollBottom` aggiunte in IT ed EN. CSS `.scroll-dock`/`.scroll-dock-btn` in `identity.css` (solo layout, sui token DS; `src/ds/*` invariati), `env(safe-area-inset-bottom)`, nascosto in stampa. Montato una volta in `App.tsx`, copre ogni tab.

Verifiche reali: `typecheck` pulito, `ds:check` kit v2.1.0 intatto, `vitest` 1034/1034 (parità chiavi i18n inclusa), `npm run build` PASS. Render Chromium (tab Manual, scroll interno 5346/634): in cima solo ↓, a metà entrambi, in fondo solo ↑, nessun errore di pagina; dock cyan a due pulsanti. Residuo: render delle altre tab lunghe, Firefox/WebKit, lettore di schermo.

### Header: soglia uniforme dell'ecosistema a 1024px — 2026-12-21
Su richiesta dell'utente (menu inline uguale in tutte le app: inline da ≥1024px, hamburger sotto 1024). L'AppHeader del kit decide con una misura di ingombro; a 1024 COMPTIA sforava di ~1px. Correzione in `src/identity.css` (nessun file del kit, canonico invariato): soglia dura `@media (max-width:1023.98px)` e compattazione `@media (min-width:1024px) and (max-width:1279.98px)` (padding header/tab ridotti, label utility a sola icona). Verifiche Chromium: 1023 hamburger, 1024/1152/1280 inline senza overflow; typecheck pulito, ds:check kit v2.1.0 intatto, test 1034/1034, build OK. Residuo: Firefox/WebKit, lettore di schermo.

### Allineamento al layout Design-System-Cybersecurity — 2026-12-22
- Menu Dashboard / Manuale / Verifica / Glossario. Dashboard con dati reali: 5 domini, 28 obiettivi ufficiali, 864 concetti, 715 domande. Manuale: selettore dei domini, indice espandibile completo e accesso alle esercitazioni del dominio mediante il motore originale (10 domande per sessione). Nessuna sostituzione di guide, concetti, glossario, quiz, simulazioni PBQ, flashcard o dati utente.
- Nessun trainer persistente o barra laterale fissa; supporto di studio opzionale accessibile su richiesta. Verifica senza layout permanente a tre colonne. Tema Light iniziale con preferenza esplicita conservata; kit v2.1.1.
- Verifiche: typecheck, DS check, contrasto (110/110), Vitest 1034/1034. Build Vite, compressione e server esbuild riusciti separatamente (invocazione tsx standard bloccata dal sandbox IPC). Smoke Chromium a 390/768/1024/1440: navigazione manuale e avvio verifica del dominio con 10 domande reali. Suite E2E completa e Firefox/WebKit non eseguiti.


### DS-ALIGN-2026-12-22-FINAL — Consolidamento della Verifica

**READY_TO_CLOSE — priorità alta.** Configurazione Verifica prima di statistiche, ripasso e storico; contenuti, preset, PBQ, ripasso, domande e modalità preesistenti conservati. Test mirati PASS (9).
- Build Vite e typecheck PASS. Nessuna modifica agli archivi didattici, identificativi o schema dei progressi.
- Criterio di chiusura: pubblicazione su main, deploy confermato e audit responsive visuale; quest’ultimo resta da verificare su tutte le larghezze.

### DS-ALIGN-2026-12-29 — Manuale, Dashboard, Pratica

**FEATURE_DONE — priorità alta.** Dipendenza: kit DS v2.1.1 e CSS canonico; nessuna modifica a contenuti, schema di persistenza, glossario o motore PBQ. La dashboard propone quattro porte omogenee (Manuale, Pratica, Glossario, Verifica) e riprende il primo concetto non studiato; i contatori dei domini derivano dalla checklist reale. Il manuale mantiene lettore/indice a due colonne e ricerca testuale in tutti e cinque i domini (titolo, definizione, dettagli, suggerimento d'esame), con apertura del concetto originale; preservati deep link e guide. La nuova voce Pratica apre il catalogo dei PBQ esistenti, con ricerca, filtro dominio, reset e apertura/rientro diretto nello scenario; l'accesso storico da Verifica è conservato. La navigazione riconosce anche le rotte semplici in hashchange.

Evidenze: 24/24 test mirati AppHeader, PBQ, i18n; typecheck e build Vite PASS (precompressione/server eseguiti separatamente per il vincolo IPC di tsx), kit DS 9/9. Rendering Chromium reale: 8/8 combinazioni desktop 1440/mobile 390 × IT/EN × light/dark, quattro porte, ricerca PBQ/zero risultati/reset, apertura e ritorno scenario, ricerca CVE e apertura concetto, nessun overflow a livello documento o page error. Aggiornati contratti E2E per cinque tab e nuovi percorsi. Suite completa tentata contemporaneamente agli altri repo, interrotta per saturazione risorse e timeout: non dichiarata verde. Residuo di consolidamento: suite completa in ambiente non conteso, esecuzione E2E integrale, Firefox/WebKit e verifica Vercel.


### 2026-12-29 — contratto condiviso Dashboard (DONE, Chromium)
- Griglia canonica delle quattro destinazioni (Manuale, Pratica, Glossario, Verifica): 4/2/1 colonne; conservate le griglie a tre schede. Flusso a quattro passi su una riga, anche mobile. Aggiornata guardia SHA del CSS comune.
- Build e guardia Vitest superate. Fixture Playwright di griglia e flusso a 320/390/768/1024/1440; fixture shared hover normale e reduced-motion (11 test Chromium cumulativi superati). Dashboard reale verificata a cinque larghezze con stile canonico. Firefox/WebKit e deploy pubblico non certificati da questa tranche.

## DS-CANON-2026 — Allineamento al prototipo approvato
- [ ] **DS-CANON-01 — P0, PARTIAL:** riferimento HTML e mandato in docs; sincronizzare le primitive comuni con gli altri cinque repository, Inter, palette, gerarchia, icone, hover e reduced motion. Chiusura: hash canonico e computed-style equivalenti, test e build verificati, main remoto.
- [ ] **DS-CANON-02 — P0, TODO** (dipende da 01): migrare ogni superficie reale (Dashboard, Manuale, Pratica, Glossario, Verifica e sezioni specifiche) senza perdere contenuti, rotte, dati o motori; inventario e confronto funzionale prima/dopo.
- [ ] **DS-CANON-03 — P0, TODO** (dipende da 02): collaudo iterativo visivo e funzionale cross-repo/cross-browser, IT/EN e due temi, 320–1920 px, accessibilità, hover/focus/touch/reduced motion; test regressioni e build. Risolvere le discrepanze, aggiornare le evidenze e pubblicare su main. Criteri completi in [DESIGN_SYSTEM_CANONICO.md](DESIGN_SYSTEM_CANONICO.md).

**Evidenza tranche 30/12/2026 — DS-CANON-01 PARTIAL:** foglio condiviso SHA256 `e8b5ea83be2eebd0bd88a30d1e6038381c99518ec37010e3a3a1b63be9a3c319`; guard SHA256 del prototipo approvato nel test standard; schede radius 14, padding 22/17, titolo Inter e hover -4px/240ms (senza movimento con reduced motion), ombre e icone comuni. Test hash PASS; 8 test Playwright computed-style/hover PASS su Chromium; build client, precompress via node --import tsx ed esbuild server PASS (launcher tsx IPC EPERM in ambiente). Heading e ordine delle destinazioni; test mirato dashboard PASS. Nessun contenuto o motore sostituito. Restano migrazione degli override locali e delle superfici specifiche, confronto integrale screenshot/computed-style, Firefox/WebKit e test complessivi: non dichiarare DONE.


**Tranche 30/12/2026 — DS-CANON-01 PARTIAL:** anteprima Pratica della Dashboard centralizzata in `ecosystem-layout.css` (SHA256 `b29e9c05968f42c9db19ddbc861652968cd4bce4e0c7624977d767cd66e63d8e`); eliminato il duplicato locale; ordine canonico Dashboard → Manuale → Pratica → Glossario → Verifica. ds:check, test integrità, build e typecheck PASS; 4 test unitari navigazione PASS; 8 rendering Dashboard e confronto computed-style PASS. Restano E2E completi, confronto integrale di tutte le superfici, Firefox/WebKit e verifica deploy. Nessuna rimozione di contenuti.


**Tranche 30/12/2026 — DS-CANON-01/02 PARTIAL:** aggiunto contratto condiviso del lettore (indice destro/sinistro/tre colonne, pannelli 22/17px senza movimento, link focus visibile, rail responsive) e alias titolo card. CSS SHA256 `619410c4b4dde0ef136684a819555a2fb7ab515a2e1d558d693e7aed0c690243`; ds:check e guard integrità PASS. Test ripetibile `node scripts/eco-reader-contract.cjs chromium firefox webkit` (fixture CSS, 24 controlli per browser; eseguito Chromium su SOC e HEX con esito PASS). Catalogo e lettore con indice canonico, tile Glossario con filtri, dettagli, preferiti e flashcard preservati. Typecheck e build PASS; nuovo test unitario mirato PASS; journey Chromium 390/1440 PASS (retry desktop con timeout 180s). Suite Glossario iniziale: 9 timeout / 12 test, retry in corso. Nessun dataset o motore sostituito. Restano test completi, confronto cross-browser delle app reali, sezioni Pratica/Verifica, contenuti/simulazioni e verifica deploy.

### Qualità — gate lint e test di nuovo verdi (2026-12-30)
Dopo la tranche «harmonize manual reader and glossary» lint e/o test erano rossi su `main`. Correzioni: regola ESLint per gli script CommonJS `scripts/*.cjs` (globali Node+browser, `require` ammesso); nel glossario condiviso `EcosystemGlossary.tsx` (byte-identico in OSI, CRACKLAB, BITERADAR) i preferiti passano dallo `localStorage` grezzo allo store versionato dell'app (`glossarySaved`, validato, con migrazione una tantum della vecchia chiave `<app>.glossary.saved`) e il reset dei filtri da deep link non usa più `setState` dentro un effetto; il flag del dialogo di benvenuto passa per lo store (`hasSeenOnboarding`/`markOnboardingSeen`, stessa chiave). CompTIA: eccezioni documentate per `docs/DESIGN_SYSTEM_CANONICO.md` (nome fissato nei sei repo) e per il `<details>` della tile canonica del glossario. Verifiche: lint, tsc, test e build verdi; prova Chromium su BITERADAR (migrazione, salvataggio, persistenza dopo reload, 0 errori).

### DS-CANON-02 — colonna, titoli e header allineati al prototipo (2026-12-30)
Misure di riferimento del prototipo approvato a 1440 px: colonna 80–1360 px, titoli h2 24 px / peso 680 / spaziatura -0,028em. Interventi in tutte e sei le app, per via condivisa: kit DS canonico v2.1.2 (`--ds-content-max: 1328px`, cioè 1280 px di contenuto più i margini di 24 px; sincronizzato da CompTIA con `ds-sync`, copiato in SOC con manifest aggiornato); `.eco-subhead` nel foglio condiviso e `.sectionhead/.panelhead h2` in `studio.css` alla stessa scala (`clamp(19px, 2vw, 24px)`); OSI: `main` alla larghezza del token invece di `max-w-7xl`; SOC: utilità dell'header nello stesso ordine delle altre app (Roadmap, Backup, Aiuto, lingua, tema) e titolo «Anteprima pratica» non più ingrandito dalla regola del banner. Esito misurato in Chromium a 1440: logo e schede da 80 px, prima scheda 80–387 come il prototipo, h2 di sezione 24 px / 680 in tutte e sei. Lint, test, build e baseline visive aggiornati. Residuo DS-CANON-02: icone nelle schede statistiche (prototipo `stat-top`), Firefox/WebKit.

### DS-CANON-02 — spazi e hover delle schede uniformi (2026-12-30)
Segnalazione della proprietaria con due screenshot (app studio e SOC). Misure in Chromium a 1440 px, con hover reale sulla prima scheda di «Scegli cosa fare»: lo spazio fra la griglia e il blocco successivo valeva BITERADAR 0, CRACKLAB 20, HEXSMITH 20, CompTIA 24, SOC 24, OSI 32 px; in SOC l'hover cambiava lo sfondo (`rgb(227,233,241)`) perché la shell aggiungeva `.ds-btn` alle schede; la freccia «Apri» valeva 14, 16 o 24 px. Correzioni: `studio.css` condiviso con 24 px dopo `.eco-dashboard-grid` e 16 px fra `.eco-stats` e la riga dell'attività consigliata; OSI sezioni a 24 px; HEXSMITH `.wf-overview` a 24 px; SOC schede escluse dalla normalizzazione in pulsanti; foglio condiviso con icone d'azione a 18 px (prototipo). Esito: 24 px e hover identico (sfondo bianco, -4 px, bordo e ombra accent, 240 ms) in tutte e sei, frecce a 18 px. Baseline visive rigenerate con server dedicato (`CI=1`) e controllate a vista; CRACKLAB e BITERADAR non fotografano più il dialogo di benvenuto. Le suite di test non si fidano più del tema di sistema, perché il kit parte in chiaro.

### Mandato aggiornato — il prototipo prevale sulla composizione delle pagine (2026-12-31)
Decisione della proprietaria: le sezioni che il prototipo approvato sostituisce sono superate e possono essere rimosse insieme ai test che le descrivono; i contenuti formativi, i motori e i dati reali restano raggiungibili nelle sezioni del prototipo che li ospitano. `docs/DESIGN_SYSTEM_CANONICO.md` aggiornato, identico nei sei repository.

### DS-CANON-02 — schede statistiche con icona, come nel prototipo (2026-12-31)
Le quattro statistiche principali di ogni Dashboard hanno ora la riga `stat-top` del prototipo: numero e icona lineare da 18 px in colore accento (opacità 0,85) sulla stessa riga, etichetta sotto. Classi condivise `.eco-stat-top` / `.eco-stat-icon` nel foglio comune; misure della scheda allineate al prototipo in `ecosystem-layout.css` e `studio.css` (padding 19/21 px, altezza minima 108 px, numero 32 px / 710, etichetta 12 px, raggio 14 px; sotto 768 px padding 14, altezza 94, numero 27, spazio 10). Misurato in Chromium nelle sei app a 1440 chiaro e 390 scuro: icona 18 px centrata sul numero, stesso margine destro e stessa altezza ovunque, nessun overflow. Lint, test unitari e build verdi; baseline visive rigenerate con `CI=1` e controllate a vista.

### Audit degli spazi su tutte le sezioni (2026-12-31)
Su segnalazione della proprietaria («gli elementi sono troppo attaccati»), audit degli spazi esteso a tutte le sezioni delle sei app. Strumento: misura in Chromium, rotta per rotta a 1280 e 390 px, della distanza fra blocchi vicini quando almeno uno ha bordo o sfondo (soglie: 12 px in verticale, 8 px in orizzontale) e dell'allineamento del testo accanto ai pulsanti; ogni segnalazione controllata a vista prima di correggere, scartando le convenzioni volute (selettore a segmenti, righe di un elenco incorniciato, barre di un istogramma, parti di una stessa finestra terminale, casella da 44 px con quadratino da 16 px). Correzioni comuni: nel foglio condiviso `ecosystem-layout.css` (identico nelle sei app, nuova impronta `8b6c3f2c…` aggiornata in tutti i controlli) la legenda della Verifica non partecipava alla griglia e restava attaccata alla prima opzione, e il blocco delle opzioni toccava testo e pulsanti; ora 12 px dalla legenda e 16 px sopra e sotto. Ritmo di pagina allineato al prototipo (`.wrap`): il contenuto parte 32 px sotto l'intestazione su desktop e 20 px su telefono, con 48/32 px prima del piè di pagina, in tutte le app.

In COMPTIA: argomenti chiave del Manuale e navigazione delle domande d'esame a 8 px (erano 6), etichette sopra le barre di copertura a 8 px (erano 4), contenuto delle schede a 32 px dall'intestazione (era 24) tramite `src/identity.css`. Restano volutamente: selettore di modalità a segmenti (4 px dentro la traccia) e casella di spunta da 44 px dell'indice. Verifiche: lint, 932 test unitari, build. COMPTIA non ha una suite visiva.

### Icone delle schede statistiche più grandi (ecosistema, 2026-12-31)
Su richiesta della proprietaria («le icone delle statistiche sono troppo piccole, riproporziona ma non farle troppo grandi»): nel foglio condiviso `ecosystem-layout.css`, identico nei sei repository, `.eco-stat-icon` passa da 18 a 24 px, e sotto 355 px da 15 a 20 px. Così l'icona sta in rapporto 3 a 4 con il numero da 32 px e resta più piccola di lui. Nuova impronta `f0effea4…` aggiornata in tutti i controlli. Verificato in Chromium nelle sei app a 1440 e 340 px: icone a 24 e 20 px centrate sul numero, nessuno scorrimento orizzontale; test unitari e build superati in tutte e sei. Baseline visive aggiornate dove cambiate (OSI: 6 schermate del glossario; SOC: 3 schermate a 390 px); invariate in CRACKLAB, BITERADAR e HEXSMITH.

### 2027-01-01 — Allineamento puntuale UI/UX (componenti comuni)

Contratto comune: tile 23 × 23 px, azioni 18 × 18 px, icone di suggerimento 16 × 16 px, stroke 1.75; tipografia chip non sovrascritta dal glossario; titoli secondari Verifica gerarchizzati; hover solo su puntatore fine, selezione ferma, rispetto di prefers-reduced-motion. Le metriche mantengono 24/20 px. Fixture CSS a 320/355/356/390/768/1024/1440/1920 px, due temi; assert DOM per icone e geometria (SOC nel proprio browser journey). Nessun cambiamento ai contenuti didattici o alle interfacce operative specifiche.

Titolo preparazione quiz esplicito; regressione del componente reale.

Shared CSS SHA-256: `988ccbc03942b679f49a5f08bb50e5bdf5c0216ab4da6ca1c9e37b995690c25c`.

### Rifiniture richieste dalla proprietaria — Pratica e Verifica (2027-01-01)
- **Pratica, schede degli scenari:** prima tutte avevano la stessa icona. Ora l'icona cambia con il tipo di esercizio:
  - ordinamento: elenco numerato;
  - incidente: sirena;
  - log: pergamena;
  - scelta del controllo: scudo.

  Gli abbinamenti, che sono metà del catalogo, usano l'icona del dominio d'esame: chiave, insetto, rete, attività, bilancia. In tutto 9 icone diverse su 33 schede.
- **Verifica:** «Regole di idoneità», «I tuoi risultati precedenti» e «I tuoi dati» erano stretti e centrati (`max-w-md`). Ora sono larghi quanto la colonna (1280 px) e hanno lo stesso stile degli altri riquadri.

Verifiche: `tsc`, eslint e 932 test superati, build riuscita. Controllate in Chromium le larghezze e le icone, 0 errori di pagina.

### Icone per argomento nelle schede del Manuale (ecosistema, 2027-01-01)
Su richiesta della proprietaria: le schede del Manuale mostravano tutte la stessa icona del libro. Ora ogni scheda ha un'icona lineare legata al suo argomento, nella stessa tessera da 23 px e con lo stesso tratto in tutte e sei le app:
- SOC, 6 tappe (log, terminale, attività, scudo, rete, lampadina);
- CompTIA, 5 domini, con la stessa icona usata dalle schede PBQ di abbinamento (mappa condivisa in `src/domainIcons.ts`), anche nei risultati della ricerca nel Manuale;
- OSI, 29 capitoli (`src/content/chapterIcons.ts`), anche nei risultati della ricerca;
- CrackLab, 7 moduli;
- BiteRadar, 32 guide;
- HEXSMITH, 7 moduli.

Un argomento senza voce nella mappa torna al libro. Verifiche: test e build verdi nelle sei app (i due test del glossario di CompTIA andati in timeout durante l'esecuzione in parallelo passano da soli); sonda in Chromium a 1280 chiaro e 390 scuro: 86 schede, un'icona diversa per scheda in ogni app, tessera 23×23, nessuno scorrimento orizzontale, 0 errori. Baseline visive del Manuale invariate e verdi (SOC, OSI, CrackLab). Nota: le baseline di glossario e dashboard di OSI falliscono anche senza questa modifica, per il commit `8ca0e70` dell'altra sessione; non le ho rigenerate.

### Icone per argomento nelle schede della Pratica (ecosistema, 2027-01-01)
Su richiesta della proprietaria: in tutte e sei le app le schede della Pratica mostravano la stessa icona per gruppo o per formato. Ora ogni scheda ha un’icona lineare legata al suo argomento, con lo stesso tratto e la stessa tessera da 23 px del Manuale; se un argomento non ha una voce nella mappa torna l’icona del gruppo. Misura in Chromium a 1280 px, icone distinte sul totale delle schede: SOC 36/36, CompTIA 33/33, OSI 39/39, CrackLab 23/23, BiteRadar 19 su 22, HEXSMITH 23 su 26. Le ripetizioni rimaste sono volute. In BiteRadar le tre schede «Da dove iniziare» riaprono scene già nel catalogo. In HEXSMITH un laboratorio e una simulazione sullo stesso argomento (HTTP, cookie, hashing) stanno in sezioni diverse e usano la stessa icona. Test e build verdi in tutte le app, nessuno scorrimento orizzontale.

### Pulsanti meno ingombranti e uniformi (ecosistema, 2027-01-01)
Su richiesta della proprietaria tutti i pulsanti erano troppo grandi (44 px di altezza). Il kit canonico passa alla versione 2.1.3: il token `--ds-control-min` vale 36 px con il mouse, la stessa altezza dei controlli dell’\intestazione, e 44 px sugli schermi touch (`pointer: coarse`), sopra il minimo di 24 px di WCAG 2.5.8. Il pulsante del kit ha ora padding 6/14 px, i campi e le tendine 6/12 px. Nel foglio condiviso `ecosystem-layout.css`, in `studio.css` e nei fogli delle singole app i 44 px e 40 px scritti a mano sono diventati il token, comprese le classi Tailwind `min-h-11`/`h-11`. Misura in Chromium a 1280 px sulle cinque sezioni, tutti i controlli visibili: SOC 78/78, OSI 46/46, CrackLab 51/51, BiteRadar 50/50, HEXSMITH 55/55 a 36 px, CompTIA 184 a 36 px. Fanno eccezione le lettere A–Z (34 px) e le righe di elenco dell’\indice di CompTIA, che vanno a capo. Con il touch emulato i pulsanti tornano a 44 px. Test unitari, e2e SOC (71 passi) e build verdi; baseline visive aggiornate in SOC, OSI, CrackLab, BiteRadar e HEXSMITH. I test e2e che verificano i target su telefono ora emulano il touch. Restano da sistemare alcuni test e2e di OSI (`app-shell`, `host-audit-lab`, `manual-*`) che fallivano già prima di questa modifica perché descrivono la vecchia composizione delle pagine.

### Intestazione: controlli di destra come la barra delle sezioni (ecosistema, 2027-01-01)
Su richiesta della proprietaria gli elementi di destra dell’'intestazione dovevano avere la stessa altezza di quelli di sinistra e tutti uguali fra loro. Misurati in Chromium, logo, barra delle sezioni e controlli di destra erano già alti 36 px in tutte e sei le app. La differenza era visiva: a destra bordi scuri e parti attive di IT|EN e tema a 32 px, a sinistra bordo chiaro e scheda attiva a 28 px. Scelta della proprietaria: tutto come la sinistra. Kit 2.1.4: pulsanti e gruppi dell’'intestazione con lo stesso bordo chiaro, fondo e raggio della barra delle sezioni, parti attive a 28 px, altezza esterna 36 px invariata. Test e build verdi; le baseline visive restano entro la tolleranza (aggiornate solo in SOC).
