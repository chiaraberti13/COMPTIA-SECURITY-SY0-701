<p align="center">
  <img src="assets/banner.svg" alt="Security+ Training Studio: preparazione pratica e bilingue a CompTIA Security+ SY0-701" width="100%">
</p>

<p align="center"><a href="README.md">🇬🇧 English</a> · <a href="README.it.md">🇮🇹 Italiano</a></p>

<p align="center">
  <img src="https://img.shields.io/badge/status-active-F2C94C?style=flat-square" alt="Stato del progetto: attivo">
  <img src="https://img.shields.io/badge/category-LEARNING-22D3EE?style=flat-square" alt="Categoria: apprendimento">
  <img src="https://img.shields.io/badge/stack-TypeScript-8B949E?style=flat-square" alt="Stack: TypeScript">
  <img src="https://img.shields.io/badge/languages-EN%20%7C%20IT-8B5CF6?style=flat-square" alt="Lingue: inglese e italiano">
  <img src="https://img.shields.io/badge/licence-GPL--3.0-2EA043?style=flat-square" alt="Licenza: GPL-3.0">
  <a href="https://scorecard.dev/viewer/?uri=github.com/chiaraberti13/COMPTIA-SECURITY-SY0-701"><img src="https://api.scorecard.dev/projects/github.com/chiaraberti13/COMPTIA-SECURITY-SY0-701/badge?style=flat-square" alt="Punteggio di sicurezza OpenSSF Scorecard"></a>
</p>

> Un ambiente di studio bilingue e pratico per CompTIA Security+ SY0-701, con obiettivi strutturati, scenari realistici e un trainer di cybersecurity assistito dall’IA.

<p align="center"><a href="https://comp-tia-security-sy-0-701.vercel.app"><strong>Demo live</strong></a> · <a href="SECURITY.md">Sicurezza</a> · <a href="LICENSE">Licenza</a> · <a href="https://github.com/chiaraberti13/CompTIA-Security-SY0-701/issues">Segnala un problema</a></p>

---

## Navigazione rapida

- [Diagramma dell’architettura](#diagramma-dellarchitettura)
- **Dataset di evidenze sintetiche** — log, PCAP, alert, timeline e IOC fittizi con esercizi bilingui e licenza esplicita: [catalogo](datasets/README.md).
- **[Cos'è](#cosè)** — L'idea dietro il trainer e come è strutturato.
- **[Funzionalità](#funzionalità)** — Checklist, glossario, simulatore d'esame, trainer AI.
- **[Prerequisiti](#prerequisiti)** — Cosa serve installare prima di iniziare.
- **[Chiave API Gemini](#chiave-api-gemini)** — Come ottenere la chiave gratuita usata dall'AI.
- **[Variabili d'ambiente](#variabili-dambiente)** — Il file `.env` letto dall'applicazione.
- **[Installazione](#installazione)** — Passo-passo per Linux, macOS e Windows.
- **[Container](#container)** — Un'immagine Docker irrobustita per ospitare l'app in proprio.
- **[Script](#script)** — I comandi npm e cosa fa ciascuno.
- **[Architettura](#architettura)** — Dove vive il codice nel repository.
- **[Risoluzione dei problemi](#risoluzione-dei-problemi)** — I due errori più probabili e come risolverli.
- **[Licenza](#licenza)** — GPL-3.0 per il codice; i marchi CompTIA restano dei rispettivi proprietari.

> [!TIP]
> **Hai trovato un errore in una domanda o in una traduzione, o hai un'idea?** Apri una [issue su GitHub](https://github.com/chiaraberti13/CompTIA-Security-SY0-701/issues) — bilingue, self-hosted e privacy-first è l'unico vero requisito.

---

## Cos'è

Un'unica app web self-hosted per prepararsi all'esame **CompTIA Security+ SY0-701**. Gira
interamente sulla tua macchina o sul tuo server: il frontend React è servito da un piccolo
backend Express che funge anche da proxy verso l'API di Google Gemini, così la tua API key
resta lato server e non viene mai inviata al browser.

Tutto nell'app è **bilingue**. L'italiano è la fonte di verità (`src/data.ts`) e l'inglese è
un overlay a chiavi (`src/data.en.ts`) che ricade sull'italiano per ciò che non è ancora
tradotto, il tutto collegato da `src/localizedData.ts` — i subtopic e le domande di quiz di
tutti e cinque i domini sono pienamente disponibili in entrambe le lingue.

La filosofia, condivisa con gli altri repository:

- **Self-hosted** — nessun account di terze parti per l'app stessa; clona ed esegui.
- **Privacy-first** — la tua chiave Gemini vive in un `.env` locale ed è usata solo dal tuo
  server; nulla dei tuoi dati di studio lascia la tua macchina.
- **Gratuito e open-source**, sotto licenza GNU GPL-3.0.

## Funzionalità

- **Checklist interattiva SY0-701** — traccia i progressi su tutti i 5 domini ufficiali
  (General Security Concepts; Threats, Vulnerabilities & Mitigations; Security Architecture;
  Security Operations; Security Program Management & Oversight).
- **Glossario completo SY0-701** — ricerca istantanea con filtri per dominio e categoria
  (acronimi, controlli, attacchi, metriche/formule, governance), indice A–Z e segnalibri.
- **Trainer AI Senior di Cybersecurity** — basato sull'**API Google Gemini** per
  spiegazioni passo-passo, confronti concettuali e chiarimenti sulle metriche d'esame
  (ALE, SLE, ARO, RTO, RPO e altre).
- **Riepiloghi di fine modulo** — ogni guida di dominio si chiude con i concetti chiave,
  gli acronimi del dominio, la lettura corretta degli errori frequenti e un'autovalutazione
  da spuntare, salvata nel browser e nel backup dei progressi.
- **Simulatore d'esame high-stakes** — domande basate su scenari di livello
  Analisi/Applicazione con motivazioni dettagliate e analisi dei distrattori.
- **Generatore AI di domande di recupero** — dopo una sessione di pratica, l'AI genera
  dinamicamente domande mirate sugli argomenti dove sei stato più debole.
- **Ripasso intelligente privacy-first** — la padronanza di ogni domanda resta nel browser;
  gli errori tornano subito e le risposte corrette seguono intervalli di 1–3–7–14–30 giorni.
- **Localizzazione completa Inglese / Italiano** — ogni subtopic e domanda di quiz in
  entrambe le lingue, commutabile nell'app.
- **Lab su richiesta** — sessioni Docker locali con scadenza automatica, rientro, ripristino e limiti di risorse. Costi e uso in [Lab on demand](docs/labs-on-demand.md).
- **Modalità esame configurabile** — 1–90 MCQ/PBQ, conteggi esatti per dominio, timer facoltativo, navigazione e segnali di revisione, spiegazioni dopo la consegna e analisi per dominio/obiettivo. Vedi [simulatore d’esame](docs/exam-simulator.md).
- **Studio senza rete (PWA)** — dopo una prima visita online, attendi «Pronto per studiare
  offline»: guide, glossario, quiz e scenari pratici funzionano senza rete in entrambe
  le lingue, con i progressi salvati nel browser. L’AI richiede Internet; gli aggiornamenti
  attendono il riavvio che scegli tu. Vedi [studio offline](docs/offline-study.md).
- **Laboratori pratici** — esercizi da svolgere sul proprio computer, con regole d'ingaggio,
  livello di rischio e cleanup verificato: vedi [`labs/`](labs/README.md). Il primo esamina
  gli header di sicurezza e il limite di richieste di questa stessa app.

## Prerequisiti

- **Node.js** `22.13` o superiore — consigliata la LTS `24.x` (la versione indicata in [`.nvmrc`](.nvmrc)).
  Node 18 e 20 sono a fine vita e non sono più supportati dagli strumenti di test e lint.
- **npm** `10.x` o superiore (incluso con Node.js).
- **Git** — per clonare il repository.

## Chiave API Gemini

Il trainer AI e il generatore di domande di recupero usano l'SDK ufficiale `@google/genai` e
richiedono una **`GEMINI_API_KEY`** gratuita:

1. Vai su **Google AI Studio**: <https://aistudio.google.com/>
2. Accedi con il tuo account Google.
3. Clicca **"Get API key"**.
4. Clicca **"Create API key"** (scegli un progetto Google Cloud nuovo o esistente).
5. Copia la stringa generata (es. `AIzaSy...`) — andrà nel file `.env`.

## Variabili d'ambiente

Copia `.env.example` in un nuovo file chiamato `.env` nella radice del progetto:

```env
# Obbligatoria — Trainer AI Google Gemini e motore di recupero
GEMINI_API_KEY="Incolla_Qui_La_Tua_Chiave_Gemini"

# Opzionale — URL base dell'applicazione
APP_URL="http://localhost:3000"

# Opzionali — limiti di costo e di resilienza per gli endpoint AI
AI_DAILY_LIMIT=500        # chiamate AI totali per giorno UTC, tutti gli utenti insieme; 0 disattiva l'AI
GEMINI_TIMEOUT_MS=30000   # una chiamata a Gemini più lunga viene abbandonata e riceve 504
TRUST_PROXY=1             # reverse proxy davanti a Node; 0 se i browser si collegano direttamente
AI_ACCESS_TOKEN=          # facoltativo: l'AI risponde solo a chi inserisce questo codice

# Opzionale — interfaccia di rete (predefinita 0.0.0.0, tutte le interfacce)
HOST=127.0.0.1            # raggiungibile solo da questo computer: per i lab e le demo locali
```

`AI_DAILY_LIMIT` si aggiunge al limite per indirizzo IP (30 richieste ogni 15 minuti): in
un'installazione pubblica limita ciò che molti indirizzi diversi possono spendere insieme.
Il contatore vive nel processo del server, quindi con più istanze il tetto effettivo è il
limite moltiplicato per il numero di istanze.

`TRUST_PROXY` indica al limite per IP dove leggere l'indirizzo del client. Lascia `1` dietro
un reverse proxy (Cloud Run, Vercel, Render, un solo nginx). Imposta `0` se i browser
raggiungono Node direttamente: altrimenti un client può inviare un'intestazione
`X-Forwarded-For` inventata e ottenere una quota nuova a ogni richiesta.

`AI_ACCESS_TOKEN` protegge il budget Gemini di un sito pubblico: chiunque può studiare,
ma il Trainer AI e la remediation adattiva chiedono prima il codice. Generane uno lungo e
casuale, per esempio con `openssl rand -base64 24`, e condividilo solo con chi deve usare
l'AI. Il browser lo conserva solo per la scheda aperta.

> [!WARNING]
> Non committare mai il file `.env` su un repository pubblico — contiene una credenziale API privata.

## Installazione

### 🐧 Linux (Ubuntu, Debian, Fedora, Arch)

```bash
# 1. Installa i prerequisiti
# Ubuntu / Debian:
sudo apt update && sudo apt install -y curl git
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
# Fedora / RHEL:   sudo dnf install -y git nodejs
# Arch:            sudo pacman -S git nodejs npm

# 2. Verifica
node -v   # v22.13.x o superiore (consigliata v24.x)
npm -v    # v10.x.x o superiore

# 3. Clona, installa, configura
git clone https://github.com/chiaraberti13/CompTIA-Security-SY0-701.git
cd CompTIA-Security-SY0-701
npm install
cp .env.example .env
nano .env          # incolla la tua GEMINI_API_KEY

# 4. Avvia
npm run dev        # sviluppo, hot reload → http://localhost:3000
# oppure
npm run build && npm start   # produzione
```

### 🍎 macOS (Intel & Apple Silicon)

```bash
# 1. Installa i prerequisiti (Homebrew)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew install node git

# 2. Clona, installa, configura
cd ~/Documents
git clone https://github.com/chiaraberti13/CompTIA-Security-SY0-701.git
cd CompTIA-Security-SY0-701
npm install
cp .env.example .env
nano .env          # incolla la tua GEMINI_API_KEY (CTRL+O, INVIO, CTRL+X)

# 3. Avvia
npm run dev                    # → http://localhost:3000
# oppure
npm run build && npm start
```

### 🪟 Windows (PowerShell / CMD / WSL2)

**Nativo (PowerShell come Amministratore):**

```powershell
# 1. Installa i prerequisiti
winget install OpenJS.NodeJS.LTS
winget install Git.Git
# (riavvia il terminale dopo)

# 2. Clona, installa, configura
cd $HOME\Documents
git clone https://github.com/chiaraberti13/CompTIA-Security-SY0-701.git
cd CompTIA-Security-SY0-701
npm install
Copy-Item .env.example .env
notepad .env       # incolla la tua GEMINI_API_KEY, poi salva

# 3. Avvia
npm run dev                    # → http://localhost:3000
# oppure
npm run build ; npm start
```

**WSL2:** apri la shell WSL (es. Ubuntu) e segui i passi Linux qui sopra — l'app risponde su
`http://localhost:3000` anche nel browser di Windows.

## Container

Il `Dockerfile` crea un'immagine di produzione pensata per ospitare l'app in proprio:

- **multi-stage:** gli strumenti di build restano nella prima fase; l'immagine contiene
  solo `dist/`, con il server impacchettato insieme alle librerie che usa;
- **runtime distroless** (`gcr.io/distroless/cc-debian12`) con il binario di Node.js della
  fase di build, così Node resta all'ultima release di sicurezza di Node 24: niente shell,
  niente gestore di pacchetti, circa 225 MB;
- utente **non root** (`nonroot`, uid 65532) e file di proprietà di root, così l'app non
  può modificare il proprio codice;
- immagini base **fissate per digest** e aggiornate da Dependabot;
- un `HEALTHCHECK` su `/healthz` e un arresto pulito con `docker stop`.

```bash
docker build -t comptia-sy0701 .
docker run --rm -p 3000:3000 \
  --read-only --cap-drop=ALL --security-opt=no-new-privileges \
  -e GEMINI_API_KEY=la-tua-chiave \
  comptia-sy0701
```

`--read-only` rende tutto il filesystem di sola lettura, `--cap-drop=ALL` toglie ogni
capability di Linux e `no-new-privileges` impedisce l'escalation di privilegi: l'app
funziona con tutti e tre, e la CI lo verifica a ogni modifica. Le variabili d'ambiente sono
quelle di [Variabili d'ambiente](#variabili-dambiente); passale con `-e` o `--env-file`,
mai dentro l'immagine.

## Script

| Comando | Cosa fa |
| :--- | :--- |
| `npm run dev` | Express + middleware Vite in sviluppo, hot reload su `http://localhost:3000`. |
| `npm run build` | Compila il frontend React (Vite) e impacchetta il backend Express (esbuild) in `dist/server.cjs`. |
| `npm start` | Avvia il server compilato in produzione (`node dist/server.cjs`). |
| `npm run typecheck` | Controllo dei tipi TypeScript (`tsc --noEmit`). |
| `npm run lint` | ESLint sul sorgente (regole TypeScript + React Hooks). |
| `npm test` | Suite Vitest: integrità del dataset, logica del quiz e copertura i18n. |
| `npm run check` | Typecheck + lint + test, lo stesso controllo eseguito dalla CI. |
| `npm run maturity-dashboard` | Rigenera [`docs/maturity-dashboard.md`](docs/maturity-dashboard.md): salute del progetto fra copertura, freschezza, link, accessibilità, sicurezza e traduzioni. Un test fa fallire la CI se è obsoleto. |
| `npm run smoke` | Dopo `npm run build`: avvia `dist/server.cjs` in modalità produzione e verifica pagina dell'app, header di sicurezza, fallback della SPA e validazione degli input delle API. Eseguito anche dalla CI. |
| `npm run lab:session -- help` | Gestisce sessioni locali Docker su richiesta, con scadenza, ripristino e limiti; aiuto IT/EN. |
| `npm run lab:verify` | Richiede l’immagine `comptia-labs` e Docker: verifica isolamento, limiti, ripristino e scadenza reali. |
| `npm run e2e:offline` | Dopo `npm run build`: verifica ricaricamento senza rete, entrambe le lingue, progressi dei quiz salvati e aggiornamenti espliciti in Chromium su desktop e telefono. Incluso nella suite end-to-end completa della CI. |
| `npm run clean` | Rimuove gli artefatti di build (`dist`, `server.js`). |

## Diagramma dell’architettura

```mermaid
flowchart TD
    accTitle: Architettura di COMPTIA-SECURITY-SY0-701
    accDescr: Guide, esercitazioni e monitoraggio dei progressi funzionano nel browser. Le richieste al tutor e quelle per il ripasso personalizzato passano da Express, che le convalida e custodisce la chiave API Gemini sul server.
    content["Contenuti bilingui SY0-701"] --> study["Studio e simulatore d’esame · React"]
    study --> progress["Progressi e storico del ripasso · localStorage"]
    cache["Cache per lo studio offline"] --> study
    ui["Tutor IA e ripasso personalizzato · React"] --> api["Express API"]
    api --> guard["Validazione e limiti di utilizzo"]
    guard --> provider["API Gemini"]

    classDef core fill:#23313a,stroke:#7193a7,color:#f4f7f8;
    classDef output fill:#2b3035,stroke:#8b959e,color:#f4f7f8;
    class study,ui,api,guard core;
    class progress,cache,provider output;
```

Guide, esercitazioni e monitoraggio dei progressi funzionano nel browser. Le richieste al tutor e quelle per il ripasso personalizzato passano da Express, che le convalida e custodisce la chiave API Gemini sul server.

## Architettura

Struttura **full-stack** integrata — un unico server Express serve il frontend e fa da proxy a Gemini:

```text
├── server.ts                 # Avvio: legge l'ambiente, Vite in sviluppo, ascolto, arresto ordinato
├── server/
│   ├── app.ts                # createApp(): header di sicurezza, /healthz, rate limit, rotte AI, file statici
│   └── aiGuard.ts            # Budget giornaliero AI e lettura sicura dei limiti numerici
├── src/
│   ├── App.tsx               # Componente React principale (Studio, Glossario, Quiz, AI)
│   ├── components/           # Guida di dominio, glossario, "I tuoi dati" (esporta/importa/cancella)
│   ├── main.tsx              # Punto di ingresso React 19
│   ├── data.ts               # Fonte di verità in italiano — 5 domini e banca domande
│   ├── data.en.ts            # Sovrapposizione inglese caricata su richiesta (ripiega sull'italiano)
│   ├── localizedData.ts      # Unisce le due lingue, assegna gli id alle domande
│   ├── domainGuides.ts       # Guida ragionata per dominio (IT/EN)
│   ├── questionObjectives.ts # Collega ogni domanda ai suoi obiettivi SY0-701
│   ├── subgroups.ts          # Mappa checklistKey → sottogruppo tematico
│   ├── quiz.ts               # Logica pura del quiz (mescolamento, soglia, storico, ripasso spaziato)
│   ├── progressBackup.ts     # Formato di backup e sanificatori dei progressi salvati
│   ├── remediation.ts        # Validazione delle domande generate dall'AI
│   ├── storage.ts            # Funzioni protette per localStorage
│   ├── i18n.tsx              # Traduzione dell'interfaccia e cambio lingua
│   ├── types.ts              # Interfacce TypeScript
│   └── index.css             # Stili Tailwind CSS v4
├── tests/                    # Vitest: integrità dei dati, parità IT/EN, API, componenti, logica
├── e2e/                      # Playwright + axe a larghezza telefono e desktop
├── scripts/                  # Smoke test e generatore della matrice di copertura
├── docs/coverage-matrix.md   # Generato: domande per obiettivo
├── docs/maturity-dashboard.md # Generato: salute del progetto in sei dimensioni
├── docs/errata.md            # Errori di contenuto già corretti
├── docs/quality-baseline.md  # Baseline misurata: domande, test, audit, Lighthouse
├── docs/DESIGN_SYSTEM.md     # Standard di design dell'ecosistema: token, header, temi Light/Dark
├── docs/ROADMAP.md           # Registro unico di pianificazione
├── docs/content-templates.md # Come si scrive ogni tipo di contenuto, e il suo test
├── docs/style-guide.md       # Tono, terminologia, sigle e traduzioni approvate
├── docs/gap-analysis.md      # Concetti senza esempio, cifre senza fonte
├── labs/                     # Laboratori pratici: regole d'ingaggio, template, esercizi
├── public/favicon.svg        # Icona dell'app
├── .github/workflows/        # ci.yml (controlli, smoke, e2e) e security.yml (gitleaks, audit, CodeQL)
├── .env.example              # Modello delle variabili d'ambiente
├── eslint.config.js          # Configurazione ESLint (flat config)
├── package.json              # Dipendenze e script
├── vite.config.ts            # Configurazione Vite (chunk separati per dataset e vendor)
└── tsconfig.json             # Configurazione TypeScript
```

## Risoluzione dei problemi

**Errore AI: _"GEMINI_API_KEY non configurata"_**
`.env` mancante o chiave non valida. Assicurati che `.env` esista nella radice del progetto
con una chiave valida da Google AI Studio, poi riavvia il server (`npm run dev`).

**`Error: listen EADDRINUSE: address already in use :::3000`**
La porta 3000 è occupata. Liberala:

- **Linux / macOS:** `npx kill-port 3000`
- **Windows PowerShell:** `Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process`

## Licenza

Il codice di questo repository è distribuito sotto **licenza GNU GPL-3.0** — vedi
[`LICENSE`](LICENSE) per il testo completo. Sei libero di usarlo, studiarlo, modificarlo e
ridistribuirlo, anche commercialmente, purché venga mantenuta la nota di copyright; è fornito
"così com'è", senza garanzie.

I font inclusi, Inter e JetBrains Mono, sono sotto SIL Open Font License 1.1: le loro note
di copyright e la licenza sono distribuite con l'app in [`public/licenses/`](public/licenses/).
Le licenze di ogni dipendenza sono nella SBOM prodotta dal workflow Security, e le pull
request sono controllate con un elenco di licenze compatibili con GPL-3.0.

Questo progetto è un ausilio allo studio indipendente e a scopo educativo. **CompTIA** e
**Security+** sono marchi registrati di CompTIA, Inc.; questo progetto non è affiliato né
approvato da CompTIA, e tali marchi appartengono ai rispettivi proprietari.

## Nota sui contenuti didattici

I materiali di studio di questa piattaforma (checklist, glossario, domande e spiegazioni)
sono **note di studio personali e originali**, scritte per favorire la comprensione dei
concetti. Non sono materiale ufficiale CompTIA, non riproducono domande dell'esame reale e
non vanno intesi come "exam dump": superare l'esame richiede la comprensione autentica degli
argomenti, non la memorizzazione di quesiti.

I contenuti sono allineati agli **obiettivi ufficiali SY0-701** al meglio delle conoscenze
di chi li ha redatti, ma possono contenere imprecisioni ed essere superati dagli
aggiornamenti del programma d'esame. Verifica sempre sulle **fonti ufficiali CompTIA**:

- gli obiettivi d'esame aggiornati e il loro numero di versione;
- il costo del voucher, la durata e il numero di domande;
- le politiche di rinnovo (CEU), retake e scadenza della certificazione;
- le date e le modalità di erogazione (test center o proctoring online).

In caso di divergenza fra queste note e la documentazione ufficiale CompTIA, **fa fede
sempre la documentazione ufficiale**.

La copertura di ogni obiettivo ufficiale (numero di domande per livello cognitivo ed esercizi
guidati) è pubblicata in [`docs/coverage-matrix.md`](docs/coverage-matrix.md), generata dal
dataset e verificata dalla CI. Le funzioni NIST CSF 2.0, i CIS Controls v8 e le tattiche MITRE ATT&CK
più vicini a ogni obiettivo sono in [`docs/framework-mapping.md`](docs/framework-mapping.md).

Gli errori di contenuto sostanziali già corretti (una definizione sbagliata, una porta
errata, una risposta che contraddiceva la spiegazione) sono elencati in
[`docs/errata.md`](docs/errata.md), con il commit di ogni correzione. Per segnalarne uno
nuovo apri una issue.

---

<p align="center">
  <sub>Realizzato con 🛡️ da <a href="https://github.com/chiaraberti13">@chiaraberti13</a></sub>
</p>

---

[Release versionate · Versioned releases](docs/releases.md)

## Revisione dei contenuti e ortografia

- [Deploy attivo, anteprime delle PR e controlli](docs/deployment.md)
- [Dominio 1 / Domain 1: rapporto di revisione](docs/domain-1-review.md)
- [Controllo ortografico IT/EN / IT/EN spelling](docs/italian-spelling.md)

Percorsi Blue Team e Red Team: apri il pannello dei percorsi di studio. [Laboratori e verifica](docs/ethical-team-paths.md#italiano).

## Comunità e collaborazione

- [Come contribuire](CONTRIBUTING.md)
- [Codice di condotta](CODE_OF_CONDUCT.md)
- [Segnalazioni di sicurezza](SECURITY.md)
- [Accessibilità e limiti delle verifiche](ACCESSIBILITY.md)
- [Segnalare un problema o proporre un miglioramento](https://github.com/chiaraberti13/COMPTIA-SECURITY-SY0-701/issues/new/choose)
- [Licenza del progetto](LICENSE)
