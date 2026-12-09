# Design Spec: `akil4/akil4` GitHub Profile Repository

**Date:** 2026-12-08  
**Author:** Akil S + Antigravity  
**Status:** Ready for user approval (builder-checked)

---

## 1. Intent & Why

Create the GitHub profile repository (`github.com/akil4/akil4`) so anyone landing on `github.com/akil4` immediately sees:

1. **Recruiters (top priority):** Clear entry-level Full-Stack Developer positioning (Chennai / remote), four code-verified shipped projects with live links, concise grouped tech stack, and one-click contact/portfolio/resume actions inside a 10-second scan.
2. **Co-developers (secondary priority):** Genuine technical depth backed by source-code analysis (monorepo architecture, offline algorithms, testing discipline, CI/CD automation) and a self-updating GitHub Actions SVG pipeline.
3. **Personal texture (subtle):** Continuity with `akil4.vercel.app` (`#080808` carbon + `#E10600` Ducati crimson Pit-Wall aesthetic) and understated nods to Akil's off-keyboard life: MotoGP, cycling, climbing, live chess (`Lichess` + `Chess.com`), and ascetic/minimalist philosophy reading (Buddha, Mahavira, Diogenes, Thiruvalluvar, Vallalar).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **100% reliable rendering on GitHub:** All SVG assets live locally in `assets/` and are rendered via `<img src="./assets/...">` so there is zero dependence on external card services (`github-readme-stats`, `streak-stats`) that frequently 503 or rate-limit.
- **Zero third-party npm runtime dependencies:** Generator and tests run purely on Node.js 22+ built-ins (`fetch`, `node:fs/promises`, `node:test`, `node:assert`), matching the zero-dependency approach used in `akil4/tree`.
- **Self-updating telemetry via GitHub Actions:** Daily scheduled workflow + manual dispatch updates live GitHub metrics, `conventionalize` npm & Open VSX install counts, live Lichess/Chess.com rapid ratings, and rotating philosophy lines.
- **Fault-tolerant caching:** If any external API fails or returns unexpected JSON during a scheduled run, only the failing metric falls back to `data/telemetry-cache.json` (and `profile.json` defaults) instead of overwriting good data with blanks or breaking the build.
- **Code-verified project selection:** Feature complete, tested, deployed repositories ahead of coursework diagrams or early take-home exercises.

### Non-Goals
- Mirroring the full PDF resume (academic percentages, school history, short trainings stay on the resume and portfolio).
- Highlighting `fullstackopen` (Mermaid diagrams only) or `accuknox-application` (trainee take-home exercise) as flagship profile projects.
- Requiring a personal access token (PAT) secret—standard workflow `GITHUB_TOKEN` is sufficient for public profile telemetry.
- Automatically pushing to GitHub during initial creation without user confirmation / credentials.

### Anti-Goals
- No wall of colorful shields.io badges or "GitHub Trophy" clutter.
- No fabricated metrics or misleading claims on work-in-progress repositories (e.g., `reconciler-verifier` must be accurately framed as active WIP with measured recall benchmarks, not a finished 50k-row production engine).
- No external `@import` CSS fonts inside SVGs (GitHub's `camo` proxy CSP strips external stylesheets in `<img>`-embedded SVGs).

---

## 3. Approaches Considered

1. **Approach 1 — Dark Telemetry Header + Scannable Markdown (Static):** Custom local SVG header + plain Markdown, no GitHub Actions. Fast and reliable, but static numbers go stale.
2. **Approach 2 — Pure Editorial Markdown:** Zero graphics, text-only. Minimalist, but drops the distinctive dark/crimson motorsport identity of `akil4.vercel.app`.
3. **Approach 3 (Selected) — Self-Updating "Live Telemetry" Profile (Visual Option A: Pit-Wall Telemetry):** Combines custom `#080808` + `#E10600` Pit-Wall SVGs with clean scannable Markdown and a daily GitHub Actions pipeline. Demonstrates CI/CD engineering in action while keeping recruiters' core project/stack details in plain searchable Markdown.

---

## 4. Architecture & File Layout

```text
akil4/
├── .github/
│   └── workflows/
│       └── update-profile.yml      # Daily cron + manual dispatch + script-change trigger
├── .gitignore                      # Ignores .superpowers/, .DS_Store, node_modules/
├── assets/
│   ├── hero-banner.svg             # 840x160 Pit-Wall header SVG (subtle track/climb/chess motifs)
│   └── telemetry-card.svg          # 840x240 auto-updated live telemetry + off_the_clock card
├── data/
│   └── telemetry-cache.json        # Last-known-good fetched telemetry snapshot
├── docs/
│   └── superpowers/
│       └── specs/
│           └── 2026-12-08-github-profile-design.md
├── scripts/
│   └── update-profile.mjs          # Pure Node 22 ESM fetcher, fallback merger, and SVG renderer
├── test/
│   └── telemetry.test.mjs          # Unit + mock-fetch + SVG integrity tests (`node --test`)
├── package.json                    # `"type": "module"`, `"test": "node --test"`, `"update": "node scripts/update-profile.mjs"`
├── profile.json                    # Declarative config (handles, book override, 5 philosophy quotes, defaults)
└── README.md                       # Recruiter-first GitHub profile markdown
```

---

## 5. Data Sources & Failure Handling

`scripts/update-profile.mjs` fetches from five public endpoints concurrently (`Promise.allSettled`, per-request `AbortSignal.timeout(8000)`):

1. **GitHub Public Telemetry (`https://github.com/users/akil4/contributions` + REST `https://api.github.com/users/akil4` & `/users/akil4/repos?per_page=100` + per-repo `/languages`):**
   - Fetches 12-month contributions from `https://github.com/users/akil4/contributions` (parsed from the public contribution summary `"<N> contributions in the last year"` — works with **zero PAT** and reflects Akil's public profile total, including anonymized private contribution counts when enabled in GitHub profile settings).
   - Fetches public non-fork repo count and total stars from `/users/akil4/repos?per_page=100`, and byte-weighted top 3 languages across owned non-fork repositories via each repo's `languages_url`.
   - Sends `Authorization: Bearer ${GITHUB_TOKEN}` when `GITHUB_TOKEN` is present in the environment (avoids unauthenticated 60 req/hr limits in GitHub Actions without needing a custom PAT or GraphQL `contributionsCollection`, which can fail with `Resource not accessible by integration` under a repository-scoped `GITHUB_TOKEN`).
2. **npm Downloads (`https://api.npmjs.org/downloads/point/last-month/conventionalize`):**
   - Extracts `.downloads` (last 30 days).
3. **Open VSX Registry (`https://open-vsx.org/api/akil4/conventionalize-vscode`):**
   - Extracts `.downloadCount` and `.version`.
4. **Lichess Public API (`https://lichess.org/api/user/akil4`):**
   - Extracts `.perfs.rapid.rating` and total games `.count.all`.
5. **Chess.com Public API (`https://api.chess.com/pub/player/daikdiil/stats`, sent with a descriptive `User-Agent` header):**
   - Extracts `.chess_rapid.last.rating`.

### Merge & Cache Semantics
- On each run, load `profile.json` (static config + baseline defaults verified from initial session fetch: `contributions12m: 357`, `publicRepos: 7`, `totalStars: 4`, `npmLastMonth: 20`, `openVsxDownloads: 70`, `openVsxVersion: "1.0.1"`, `lichessRapid: 1328`, `chesscomRapid: 632`, `topLanguages: [{name:"TypeScript",pct:37},{name:"JavaScript",pct:36},{name:"Python",pct:27}]`) and `data/telemetry-cache.json` (if present).
- Each remote source updates only its own field(s) if valid finite numbers/strings are returned; any failed/timed-out source preserves the cached value from `data/telemetry-cache.json` (or `profile.json` baseline on first run).
- `data/telemetry-cache.json` is written with the merged result (including `updatedAt` ISO date `YYYY-MM-DD`).
- All dynamic values inserted into SVG `<text>` nodes pass through `escapeXml()` (`&`, `<`, `>`, `"`, `'`) to guarantee valid XML.

### Philosophy Quotes & `currentlyReading` Config (`profile.json`)
- `currentlyReading` defaults to `""` (unset); when set to a non-empty string in `profile.json`, `telemetry-card.svg` displays `reading: <currentlyReading>` above a single-line quote, or displays the rotating ascetic/minimalist quote when `currentlyReading` is empty.
- Five verified quotes rotated deterministically by UTC day-of-year (pre-checked to wrap cleanly in `<= 2 lines` at `<= 44 chars/line`):
  1. `"Happy indeed we live, we who possess nothing."` — *Dhammapada 200*
  2. `"The fault lies not in possessions themselves, but in the attachment to them."` — *Mahavira*
  3. `"It is the privilege of the gods to want nothing, and of godlike men to want little."` — *Diogenes*
  4. `"From whatever one detaches, from that one has no pain."` — *Thirukkural 341*
  5. `"Compassion to living beings is the true path of virtue."` — *Vallalar*

---

## 6. Visual & Content Specification

### 6.1 Visual Identity (Option A — Pit-Wall Telemetry)
- **Palette:**
  - Canvas background: `#080808` (matches `akil4.vercel.app`) with `#262626` `1px` frame so cards remain sharp and legible on both GitHub Light and Dark themes.
  - Accent: `#E10600` (Ducati Rosso, matching `akil4.vercel.app` & `win-design-agency/LiveryContext.tsx`).
  - Typography colors: `#FAFAFA` primary, `#A3A3A3` secondary, `#737373` / `#525252` metadata.
- **Typography constraint:** System sans-serif (`-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif`) and monospace (`ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace`) only—no external font URLs.

### 6.2 `assets/hero-banner.svg` (`840 x 160`)
- Top `4px` full-width `#E10600` telemetry bar.
- Eyebrow: `FULL-STACK DEVELOPER · CHENNAI`
- Headline: `AKIL S / WEB APPS, APIS & DEV TOOLS` (slash `/` in `#E10600`).
- Subtitle: `TypeScript · React · Next.js · Python · Node.js · PostgreSQL`
- Right-corner subtle vector motif: minimalist elevation/route contour (`cycling` & `climbing`), coordinate label `SEC-01 · 13.08°N` (Chennai / racing sector), and a crisp geometric chess knight outline in `#2A2A2A` / `#525252`.

### 6.3 `assets/telemetry-card.svg` (`840 x 240`)
Two-column grid inside `#080808` with `#1C1C1C` divider (`x=470`):
- **Left Column (`LIVE TELEMETRY`, `470px`):**
  - `conventionalize`: `npm <N>/mo · openvsx <N> (v<ver>)`
  - `github (12m)`: `<N> commits · <N> public repos · <N> stars`
  - `top stack`: Top 3 languages with percentages and a proportional 3-segment bar (`#E10600`, `#737373`, `#3F3F46`)
  - Footer: `UPDATED DAILY VIA GITHUB ACTIONS · YYYY-MM-DD UTC`
- **Right Column (`// OFF_THE_CLOCK`, `370px`):**
  - `chess`: `lichess <N> rapid · chess.com <N>`
  - `track`: `MotoGP telemetry (ApexClean)`
  - `move`: `cycling · climbing`
  - `reading`: Curated ascetic/philosophy quote rotated deterministically by UTC day-of-year from `profile.json` (`Buddha`, `Mahavira`, `Diogenes`, `Thiruvalluvar`, `Vallalar`), or `currentlyReading` if configured in `profile.json`, wrapped cleanly into <= 2 fixed lines (`<= 44 chars/line`) so it never overflows the `370px` column.

### 6.4 `README.md` Structure (Recruiter-First)
1. **Header SVG + Quick Links Row:** Embeds `./assets/hero-banner.svg`, followed immediately by clean Markdown links:
   - Portfolio: `https://akil4.vercel.app/`
   - LinkedIn: `https://www.linkedin.com/in/akil4/`
   - Resume (PDF): `https://akil4.vercel.app/resume.pdf` (hosted externally on his portfolio, not committed into this repository)
   - Email: `mailto:akils4388@gmail.com` (`akils4388@gmail.com`)
2. **Intro (2 lines):** 2026 CSE graduate in Chennai building full-stack web applications and developer tools; open to entry-level full-stack roles.
3. **Live Telemetry SVG + Direct Chess/Package Links:** Embeds `./assets/telemetry-card.svg`, plus one unobtrusive muted link line underneath (`npm` · `Open VSX` · `Lichess` · `Chess.com`) so every metric in the SVG is click-verifiable.
4. **Featured Work (4 code-audited shipped projects):**
   - **Conventionalize** (`github.com/akil4/conventionalize` · `npmjs.com/package/conventionalize`) — TypeScript monorepo (`@conventionalize/core`, CLI, VS Code / Open VSX extension) inferring Conventional Commits from staged git diffs via offline heuristics or Copilot/Gemini/OpenAI; CI + 7 Vitest test suites.
   - **ApexClean** (`apexclean.vercel.app` · private source) — React 19 + Vite MotoGP telemetry & schedule hub featuring championship standings, race calendars, and a CSS-variable light/dark 3D card system.
   - **WIN Design Agency** (`github.com/akil4/win-design-agency` · `win-design-agency.vercel.app`) — Next.js 16 + React 19 + Tailwind CSS showcase with Utopia fluid typography, Lenis smooth scroll, and dynamic MotoGP livery palettes (`Desmosedici Red`, `RC16 Orange`, `VR46 Neon`).
   - **Famree** (`github.com/akil4/tree` · `akil4.github.io/tree`) — Zero-backend genealogical relationship solver and 2D lineage tree visualizer (`kinship.js` LCA traversal, browser spreadsheet parsing, 5 `node --test` suites, GitHub Pages).
5. **In the Lab & Systems (2 concise bullets):**
   - **reconciler-verifier** (`github.com/akil4/reconciler-verifier`) — Python entity reconciliation & claim verification toolkit (active WIP; normalized first-word fuzzy matcher benchmarked at `0.9078` recall across 2,500+ records with `pytest` & `ruff`).
   - **Match 3 Engine** (`github.com/akil4/playground/tree/main/match3`) — From-scratch 2D puzzle game loop and matrix transformation engine written in C with Raylib.
6. **Tech Stack:** Compact 4-row grouped Markdown table aligned with `akil4.vercel.app`'s verified stack plus resume/repo-verified tools (no unverified claims):
   - **Languages:** TypeScript, JavaScript (ES6+), Python, C, SQL
   - **Frontend:** React, Next.js, Redux, Tailwind CSS
   - **Backend & Data:** Node.js, Express, Django, GraphQL, PostgreSQL, MongoDB
   - **Testing & DevOps:** Vitest, Playwright, pytest, node:test, Docker, GitHub Actions

---

## 7. GitHub Actions Workflow (`.github/workflows/update-profile.yml`)

- **Triggers:**
  - `schedule`: `cron: '30 2 * * *'` (daily at 08:00 IST)
  - `workflow_dispatch`
  - `push` on paths `['scripts/**', 'profile.json', '.github/workflows/update-profile.yml']` (intentionally excludes `assets/**` and `data/**` to prevent infinite workflow re-triggers)
- **Permissions:** `contents: write`
- **Steps:**
  1. `actions/checkout@v4`
  2. `actions/setup-node@v4` (`node-version: '22'`)
  3. Run tests: `node --test`
  4. Generate assets: `node scripts/update-profile.mjs` with `env: GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}`
  5. Stage `assets/*.svg` and `data/telemetry-cache.json`; commit and push only if `git status --porcelain assets data` is non-empty.

---

## 8. Verification Plan

- Unit and integration tests in `test/telemetry.test.mjs` executed via `node --test`:
  - XML escaping of special characters (`&`, `<`, `>`, quotes).
  - Language byte aggregation and percentage normalization summing to `100%`.
  - Quote selection determinism by date and line-wrap clamping within SVG bounds.
  - Partial API failure resilience (merging partial live responses with `telemetry-cache.json` without losing prior valid metrics).
  - Full SVG render checks verifying valid root `<svg>`, expected dimensions, and absence of `NaN`, `undefined`, or `null`.
- Live end-to-end local generator run verifying `assets/hero-banner.svg`, `assets/telemetry-card.svg`, and `data/telemetry-cache.json` generate cleanly against the live public APIs.

---

## 9. Left to the Builder

- Exact SVG `<path>` coordinates for the subtle cycling/climbing contour and knight motif, and exact vertical line spacing within the `840x160` and `840x240` viewBoxes (provided text has generous horizontal padding and never clips).
- Exact Markdown table/list styling of the 4 Featured Work entries and 4-row Tech Stack table.
- Exact test data fixtures in `test/telemetry.test.mjs`.
