# `akil4` GitHub Profile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `akil4/akil4` GitHub profile repository with a recruiter-first `README.md`, `#080808` + `#E10600` Pit-Wall SVG generators, fault-tolerant live telemetry caching, and a daily GitHub Actions updater.

**Architecture:** Modular Node.js 22+ ESM scripts under `scripts/` separate pure data fetching/aggregation (`scripts/telemetry.mjs`), SVG rendering (`scripts/svg.mjs`), and CLI file orchestration (`scripts/update-profile.mjs`). `profile.json` holds static config, five verified philosophy quotes, and initial fallback metrics, while `data/telemetry-cache.json` persists the latest good snapshot across partial API failures.

**Tech Stack:** Node.js 22+ ESM (zero third-party runtime dependencies), `node:test` + `node:assert/strict`, SVG 1.1, GitHub-Flavored Markdown, GitHub Actions.

**Spec:** [2026-12-08-github-profile-design.md](../specs/2026-12-08-github-profile-design.md)

## Global Constraints

- Node.js 22+ built-ins only (`fetch`, `node:fs/promises`, `node:path`, `node:test`, `node:assert/strict`) — zero third-party npm runtime dependencies.
- All SVGs are generated locally in `assets/` (`assets/hero-banner.svg` at `840x160`, `assets/telemetry-card.svg` at `840x240`) with `#080808` background, `#262626` border, `#E10600` accent, and system sans/monospace fonts only (no `@import` font URLs).
- Zero PAT secret required: GitHub telemetry uses public `https://github.com/users/akil4/contributions` + REST `/users/akil4/repos` + per-repo `/languages` (with optional `Authorization: Bearer ${GITHUB_TOKEN}` header).
- Partial external API failures preserve the corresponding last-known value from `data/telemetry-cache.json` (or `profile.json` baseline) rather than failing or rendering blanks/`NaN`/`undefined`.
- All dynamic values placed in SVG `<text>` elements must pass through `escapeXml()`, and `currentlyReading` / quote text in the `370px` right column must wrap to `<= 2` lines (`<= 42` chars/line).
- `README.md` features the 4 code-verified shipped projects (`Conventionalize`, `ApexClean`, `WIN Design Agency`, `Famree`), 2 Lab items (`reconciler-verifier` accurately noted as active WIP, `Match 3 Engine`), and the 4-row Tech Stack table aligned with `akil4.vercel.app` and verified repos.
- `.superpowers/` must be ignored in `.gitignore`.

## Review Focus

- **Partial API failure or malformed JSON/HTML from npm, Open VSX, Lichess, Chess.com, or GitHub:** `fetchAllTelemetry` + `mergeTelemetry` must isolate each source via `Promise.allSettled` and keep the cached field intact. (Covered in Task 2)
- **GitHub contributions HTML formatting variance (newlines, commas like `1,240`, or `0` contributions):** `parseContributionsHtml` must strip commas, tolerate whitespace/newlines, and return `null` on no match. (Covered in Task 2)
- **Special XML characters (`&`, `<`, `>`, `"`, `'`) in repo language names or book titles (`currentlyReading`):** `escapeXml` and SVG tests must verify valid XML without raw `<` or `&`. (Covered in Task 2 & Task 3)
- **Long `currentlyReading` or quote lines overflowing the `370px` SVG column:** `wrapLines(text, 42, 2)` must wrap on word boundaries and truncate with `...` at max lines/width. (Covered in Task 2 & Task 3)
- **GitHub Actions infinite commit loop or failing on no-op diff:** `.github/workflows/update-profile.yml` `push.paths` excludes `assets/**` and `data/**`, and the commit step only commits/pushes when `git status --porcelain assets data` is non-empty. (Covered in Task 4)

---

### Task 1: Repository Scaffold, Config & Initial Cache

**Files:**
- Create: `.gitignore`
- Create: `package.json`
- Create: `profile.json`
- Create: `data/telemetry-cache.json`

**Interfaces:**
- Produces:
  - `profile.json`: `{ username, locationLabel, coordinatesLabel, handles: { lichess, chesscom }, packages: { npm, openVsxNamespace, openVsxExtension }, currentlyReading, quotes: Array<{ text, author }>, defaults: TelemetryState }`
  - `data/telemetry-cache.json`: `TelemetryState` `{ contributions12m, publicRepos, totalStars, topLanguages: Array<{ name, pct }>, npmLastMonth, openVsxDownloads, openVsxVersion, lichessRapid, chesscomRapid, updatedAt }`

- [ ] **Step 1: Initialize git repository on `main` (if `.git` does not exist) and create `.gitignore`**

Run `git status` check; if not a git repo yet, run `git init -b main`. Write `.gitignore` ignoring `.superpowers/`, `node_modules/`, and `.DS_Store`.

- [ ] **Step 2: Write `package.json`**

Configure `"name": "akil4"`, `"private": true`, `"type": "module"`, `"engines": { "node": ">=22" }`, and scripts `"test": "node --test"` and `"update": "node scripts/update-profile.mjs"`. Zero `dependencies` or `devDependencies`.

- [ ] **Step 3: Write `profile.json` and seed `data/telemetry-cache.json`**

Populate `profile.json` with:
- `username: "akil4"`, `displayName: "AKIL S"`, `eyebrow: "FULL-STACK DEVELOPER · CHENNAI"`, `headlineSuffix: "WEB APPS, APIS & DEV TOOLS"`, `stackLine: "TypeScript · React · Next.js · Python · Node.js · PostgreSQL"`, `coordinatesLabel: "SEC-01 · 13.08°N"`
- `handles: { lichess: "akil4", chesscom: "daikdiil" }`
- `packages: { npm: "conventionalize", openVsxNamespace: "akil4", openVsxExtension: "conventionalize-vscode" }`
- `currentlyReading: ""`
- `quotes`: the 5 verified quotes from the spec (`Dhammapada 200`, `Mahavira`, `Diogenes`, `Thirukkural 341`, `Vallalar`)
- `defaults`: `{ contributions12m: 357, publicRepos: 7, totalStars: 4, topLanguages: [{ name: "TypeScript", pct: 37 }, { name: "JavaScript", pct: 36 }, { name: "Python", pct: 27 }], npmLastMonth: 20, openVsxDownloads: 70, openVsxVersion: "1.0.1", lichessRapid: 1328, chesscomRapid: 632, updatedAt: "2026-12-08" }`

Seed `data/telemetry-cache.json` with `profile.json`'s `defaults` object.

- [ ] **Step 4: Verify JSON syntax and git ignore behavior**

Run: `node -e "JSON.parse(require('fs').readFileSync('package.json')); JSON.parse(require('fs').readFileSync('profile.json')); JSON.parse(require('fs').readFileSync('data/telemetry-cache.json')); console.log('JSON OK')" ; git status --short`
Expected: `JSON OK`, and `.superpowers/` does NOT appear as untracked in `git status`.

- [ ] **Step 5: Commit**

```bash
git add .gitignore package.json profile.json data/telemetry-cache.json
git commit -m "chore: initialize profile config, cache, and gitignore"
```

---

### Task 2: Telemetry Parsing, Aggregation & Fault-Tolerant Fetcher

**Files:**
- Create: `scripts/telemetry.mjs`
- Test: `test/telemetry.test.mjs`

**Interfaces:**
- Consumes: `profile.json` & `data/telemetry-cache.json` shapes from Task 1.
- Produces (exported from `scripts/telemetry.mjs`):
  - `escapeXml(value: unknown): string`
  - `formatCompactNumber(value: number): string`
  - `parseContributionsHtml(html: string): number | null`
  - `computeLanguageShares(languageMaps: Array<Record<string, number>>, limit?: number): Array<{ name: string, pct: number }>`
  - `pickDailyQuote(quotes: Array<{ text: string, author: string }>, date?: Date): { text: string, author: string }`
  - `wrapLines(text: string, maxChars?: number, maxLines?: number): string[]`
  - `mergeTelemetry(previous: TelemetryState, partial: Partial<TelemetryState>, updatedAt: string): TelemetryState`
  - `fetchAllTelemetry(config: ProfileConfig, options?: { fetchFn?: typeof fetch, token?: string }): Promise<Partial<TelemetryState>>`

- [ ] **Step 1: Write the failing unit tests in `test/telemetry.test.mjs`**

Test all pure helpers and edge cases:
1. `escapeXml`: escapes `&`, `<`, `>`, `"`, `'` (`"A & B <C> \"D\" 'E'"` -> `"A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos;"`).
2. `parseContributionsHtml`: parses `"357\n      contributions\n        in the last year"` -> `357`, parses `"1,240 contributions in the last year"` -> `1240`, parses `"0 contributions in the last year"` -> `0`, returns `null` when missing.
3. `computeLanguageShares`: aggregates `{ TypeScript: 800, JavaScript: 200 }` + `{ TypeScript: 200, Python: 1000 }` -> top 3 percentages summing to `100` (`[{ name: "TypeScript", pct: 45 }, { name: "Python", pct: 45 }, { name: "JavaScript", pct: 10 }]` or largest-remainder rounding summing to `100`), ignores zero/empty maps.
4. `pickDailyQuote`: returns deterministic quote index using UTC day-of-year modulo `quotes.length` (e.g., consecutive UTC days advance cleanly without out-of-bounds).
5. `wrapLines`: wraps `"It is the privilege of the gods to want nothing, and of godlike men to want little."` with `(44, 2)` into `<= 2` lines each `<= 44` chars, and appends `"..."` when exceeding `maxLines`.
6. `mergeTelemetry`: given a populated cache and partial update `{ npmLastMonth: 25, lichessRapid: null, chesscomRapid: Number.NaN }`, updates `npmLastMonth` to `25`, preserves cached `lichessRapid` & `chesscomRapid`, and sets `updatedAt`.
7. `fetchAllTelemetry`: with mocked `fetchFn` where npm returns `200`, Open VSX returns `200`, Lichess returns `503`, Chess.com rejects, GitHub contributions returns valid HTML, and GitHub `/users/akil4/repos` returns 2 repos (1 fork ignored, 1 non-fork with `/languages`), verifies returned partial object has exact live values for successful sources and `null`/`undefined` (not throwing) for failed sources, plus sends `User-Agent` to Chess.com and `Authorization: Bearer` to GitHub REST when `token` is passed.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/telemetry.test.mjs`
Expected: FAIL with module not found (`scripts/telemetry.mjs`).

- [ ] **Step 3: Implement `scripts/telemetry.mjs`**

Implement each exported pure function cleanly:
- `computeLanguageShares`: aggregate byte counts per language across `languageMaps`, sort descending by bytes (tie-break alphabetically), take top `limit`, normalize percentages with largest-remainder rounding so non-empty result sums to `100`.
- `fetchAllTelemetry`: issue concurrent fetches via `Promise.allSettled` with `AbortSignal.timeout(8000)`, ignore forked repos when counting `publicRepos`, `totalStars`, and language maps, parse `https://github.com/users/${username}/contributions`, `https://api.github.com/users/${username}/repos?per_page=100`, `https://api.npmjs.org/downloads/point/last-month/${npm}`, `https://open-vsx.org/api/${ns}/${ext}`, `https://lichess.org/api/user/${lichess}`, and `https://api.chess.com/pub/player/${chesscom}/stats` (with `User-Agent`).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test test/telemetry.test.mjs`
Expected: PASS (all tests green).

- [ ] **Step 5: Commit**

```bash
git add scripts/telemetry.mjs test/telemetry.test.mjs
git commit -m "feat(telemetry): add live api fetchers, cache merge, and pure helpers"
```

---

### Task 3: Pit-Wall SVG Renderers & CLI Runner

**Files:**
- Create: `scripts/svg.mjs`
- Create: `scripts/update-profile.mjs`
- Test: `test/svg.test.mjs`
- Generate (verified output): `assets/hero-banner.svg`, `assets/telemetry-card.svg`, `data/telemetry-cache.json`

**Interfaces:**
- Consumes: `escapeXml`, `formatCompactNumber`, `pickDailyQuote`, `wrapLines`, `mergeTelemetry`, `fetchAllTelemetry` from `scripts/telemetry.mjs`.
- Produces:
  - `scripts/svg.mjs`:
    - `renderHeroSvg(config: ProfileConfig): string`
    - `renderTelemetrySvg(config: ProfileConfig, telemetry: TelemetryState, nowDate?: Date): string`
  - `scripts/update-profile.mjs`:
    - `runUpdate(options?: { rootDir?: string, dryRun?: boolean, fetchFn?: typeof fetch, token?: string, nowDate?: Date }): Promise<{ telemetry: TelemetryState, heroSvg: string, telemetrySvg: string }>`
    - CLI entrypoint parsing `--dry-run` and writing `assets/hero-banner.svg`, `assets/telemetry-card.svg`, and `data/telemetry-cache.json`.

- [ ] **Step 1: Write the failing SVG & runner tests in `test/svg.test.mjs`**

Test:
1. `renderHeroSvg(profile)`: starts with `<svg`, has `viewBox="0 0 840 160"`, `#080808` background, `#E10600` accent, contains escaped `profile.displayName`, `profile.eyebrow`, `profile.coordinatesLabel`, has zero `@import` CSS font rules, zero `NaN`/`undefined`.
2. `renderTelemetrySvg(profile, telemetry, new Date('2026-12-09T00:00:00Z'))`: starts with `<svg`, has `viewBox="0 0 840 240"`, displays `npm 20/mo`, `openvsx 70`, `357 contributions`, `7 repos`, `lichess 1328`, `chess.com 632`, `MotoGP telemetry (ApexClean)`, `cycling · climbing`, proportional language bar widths summing to expected total width (`<= 340px`), and includes the selected philosophy quote wrapped in `<= 2` `<text>` lines without unescaped `&` or `<`.
3. `renderTelemetrySvg` with `currentlyReading: "Siddhartha & Co <Draft>"`: escapes XML (`Siddhartha &amp; Co &lt;Draft&gt;`), renders `reading:` line + truncated/wrapped cleanly without `NaN` or raw `&`/`<`.
4. `runUpdate` integration test using a temporary directory (`fs.mkdtemp`), fake `fetchFn`, and `dryRun: true` vs `dryRun: false`: verifies `assets/hero-banner.svg`, `assets/telemetry-card.svg`, and `data/telemetry-cache.json` are written only when `dryRun: false`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/svg.test.mjs`
Expected: FAIL with module not found (`scripts/svg.mjs`, `scripts/update-profile.mjs`).

- [ ] **Step 3: Implement `scripts/svg.mjs` and `scripts/update-profile.mjs`**

- `scripts/svg.mjs`:
  - `renderHeroSvg`: `840x160` Pit-Wall `#080808` card with `4px` `#E10600` top bar, `#262626` border, eyebrow, bold display title (`AKIL S / WEB APPS, APIS & DEV TOOLS`), stack subtitle, subtle right-side cycling/climbing elevation contour path, minimal geometric knight path, and `SEC-01 · 13.08°N` tag. Uses system sans/monospace fonts only.
  - `renderTelemetrySvg`: `840x240` two-column card (`x=470` `#1C1C1C` divider), left `LIVE TELEMETRY` column (`conventionalize`, `github (12m)`, `top stack` + 3-segment proportional bar in `#E10600` / `#737373` / `#3F3F46`, `UPDATED DAILY VIA GITHUB ACTIONS · YYYY-MM-DD UTC`), right `// OFF_THE_CLOCK` column (`chess`, `track`, `move`, and `reading`/daily quote wrapped safely with `wrapLines(..., 42, 2)` + thinker attribution).
- `scripts/update-profile.mjs`:
  - Loads `profile.json` and `data/telemetry-cache.json` (fallback to `profile.defaults`), calls `fetchAllTelemetry`, calls `mergeTelemetry`, renders both SVGs, writes outputs unless `dryRun` is true. Guard `import.meta.url` entrypoint cleanly on Windows (`pathToFileURL(process.argv[1]).href` or `realpathSync`).

- [ ] **Step 4: Run test suite and execute live generator**

Run: `node --test`
Expected: All tests in `test/telemetry.test.mjs` and `test/svg.test.mjs` PASS.
Run: `node scripts/update-profile.mjs`
Expected: Writes `assets/hero-banner.svg`, `assets/telemetry-card.svg`, and updates `data/telemetry-cache.json` cleanly with live telemetry.

- [ ] **Step 5: Commit**

```bash
git add scripts/svg.mjs scripts/update-profile.mjs test/svg.test.mjs assets/hero-banner.svg assets/telemetry-card.svg data/telemetry-cache.json
git commit -m "feat(svg): add Pit-Wall hero and live telemetry SVG generators"
```

---

### Task 4: Recruiter-First `README.md` & GitHub Actions Workflow

**Files:**
- Create: `README.md`
- Create: `.github/workflows/update-profile.yml`

**Interfaces:**
- Consumes: `./assets/hero-banner.svg` and `./assets/telemetry-card.svg` from Task 3; `node --test` and `node scripts/update-profile.mjs` from Tasks 1–3.

- [ ] **Step 1: Write `README.md`**

Include in exact recruiter-first order from Spec Section 6.4:
1. `<img src="./assets/hero-banner.svg" alt="Akil S — Full-Stack Developer" width="100%" />` + Quick Links line: [Portfolio](https://akil4.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/akil4/) · [Resume (PDF)](https://akil4.vercel.app/resume.pdf) · [Email](mailto:akils4388@gmail.com)
2. Concise 2-sentence intro (2026 CSE graduate in Chennai building full-stack web applications and developer tools; open to entry-level full-stack roles).
3. `<img src="./assets/telemetry-card.svg" alt="Live engineering and off-the-clock telemetry" width="100%" />` + subtle verification links underneath (`npm` · `Open VSX` · `Lichess` · `Chess.com`).
4. **Featured Work** (4 code-audited shipped projects): `Conventionalize`, `ApexClean` (live site, private source), `WIN Design Agency`, and `Famree` (`akil4/tree`).
5. **In the Lab & Systems** (2 concise bullets): `reconciler-verifier` (active Python WIP w/ `0.9078` recall benchmark) and `Match 3 Engine` (`akil4/playground/tree/main/match3`, C + Raylib).
6. **Tech Stack** (4-row grouped Markdown table: `Languages`, `Frontend`, `Backend & Data`, `Testing & DevOps`).

- [ ] **Step 2: Write `.github/workflows/update-profile.yml`**

Configure:
- `on`: `schedule` (`cron: '30 2 * * *'`), `workflow_dispatch`, and `push` on `['scripts/**', 'profile.json', '.github/workflows/update-profile.yml']`
- `permissions`: `contents: write`
- Steps: `actions/checkout@v4`, `actions/setup-node@v4` (`node-version: '22'`), `node --test`, `node scripts/update-profile.mjs` (with `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}`), and conditional commit/push if `git status --porcelain assets data` is non-empty.

- [ ] **Step 3: Verify README asset links, workflow YAML syntax, tests, and generator**

Run:
1. `node --test`
2. `node scripts/update-profile.mjs --dry-run`
3. Verify referenced relative paths in `README.md` (`./assets/hero-banner.svg`, `./assets/telemetry-card.svg`) exist and are non-empty, and verify `.github/workflows/update-profile.yml` has valid indentation/structure (no tabs, valid YAML keys).

- [ ] **Step 4: Commit**

```bash
git add README.md .github/workflows/update-profile.yml
git commit -m "docs(profile): add recruiter-first README and daily GitHub Actions updater"
```
