<img src="./assets/hero-banner.svg" alt="Akil S — Software Developer" width="100%" />

[Portfolio](https://akil4.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/akil4/) · [Resume (PDF)](https://akil4.vercel.app/resume.pdf) · [Email](mailto:akils4388@gmail.com)

I build full-stack web apps (PostgreSQL + Prisma), published developer tools, and offline Python data pipelines—questioning defaults, stripping away bloat, and keeping systems understandable down to the metal. CS '26 in Chennai; open to Software Developer roles.

<img src="./assets/telemetry-card.svg" alt="Live engineering and off-the-clock telemetry" width="100%" />

<sub>Sources: [npm](https://www.npmjs.com/package/conventionalize) · [VS Code](https://marketplace.visualstudio.com/items?itemName=akil4.conventionalize-vscode) · [Open VSX](https://open-vsx.org/extension/akil4/conventionalize-vscode) · [Chess.com](https://www.chess.com/member/daikdiil)</sub>

### Showcase

- **[Handback](https://github.com/akil4/handback)** — `Next.js` · `React` · `TypeScript` · `Prisma` · `PostgreSQL` · `Zod` · `Vitest` · [Live](https://handback-sable.vercel.app)  
  Digital Permit to Work workflow for industrial maintenance—10-state backend-enforced approval machine requiring two distinct approvers with RBAC blocking self-approval across 4 roles. Shares one PostgreSQL/Prisma schema across 4 hazard types (`HOT_WORK`, `CONFINED_SPACE`, `WORKING_AT_HEIGHT`, `LOTO`) with SIMOPS conflict blocking, field-level audit logs, automatic permit expiry (`/api/cron/expire` + lazy sweep), QR field badges, canvas sign-off signatures, and 27 Vitest tests (5 suites) on Vercel and Neon.
- **[Conventionalize](https://github.com/akil4/conventionalize)** — `TypeScript` · `Node.js` · `VS Code API` · `Vitest` · `esbuild` · [npm](https://www.npmjs.com/package/conventionalize) · [VS Code](https://marketplace.visualstudio.com/items?itemName=akil4.conventionalize-vscode) · [Open VSX](https://open-vsx.org/extension/akil4/conventionalize-vscode)  
  Built for a practical middle ground between 5-prompt wizards (`commitizen`) and post-hoc lint errors (`commitlint`). Shared TypeScript monorepo (`@conventionalize/core`, CLI, VS Code extension) pairing instant offline diff heuristics with optional Claude, ChatGPT, and Gemini generation (live model discovery) and `prepare-commit-msg` hook setup, backed by 81 Vitest tests (11 suites), `esbuild` bundling, and GitHub Actions CI.
- **[Reconciler-Verifier](https://github.com/akil4/reconciler-verifier)** — `Python` · `RapidFuzz` · `pytest` · `Ruff` · `GitHub Actions`  
  Single-core offline entity matcher across two 50k-row company registers using NFKD normalization, stopword-filtered blocking, and sibling-conflict penalties to avoid 2.5 billion brute-force comparisons—raising `0.5370` F1 baseline to `0.9846` precision, `0.9303` recall, and `0.9567` F1 in `18.9s` (`168.1 MiB` peak RSS, 5-fold CV). Paired with a 3-class Brier probability calibration and source-triage verifier covered by 14 pytest modules and CI.
- **[Famree](https://github.com/akil4/tree)** — `JavaScript` · `SheetJS` · `SVG` · `node:test` · [Live App](https://akil4.github.io/tree/)  
  Zero-backend genealogy visualizer and kinship solver—uses SheetJS to import `.csv` and `.xlsx` files (`up to 5 MB / 20k rows`) in the browser with duplicate, cycle, and impossible birth-order checks, resolving shortest family relationships via upward BFS Lowest Common Ancestor into an interactive 2D SVG lineage tree (`23` `node:test` unit tests, GitHub Pages CI).
