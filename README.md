<img src="./assets/hero-banner.svg" alt="Akil S — Software Developer" width="100%" />

[Portfolio](https://akil4.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/akil4/) · [Resume (PDF)](https://akil4.vercel.app/resume.pdf) · [Email](mailto:akils4388@gmail.com)

I build frontend web applications, published developer tools, and offline Python data pipelines—questioning defaults, stripping away bloat, and keeping systems understandable down to the metal. CS '26 in Chennai; open to Software Developer roles (web, Python & dev tools).

<img src="./assets/telemetry-card.svg" alt="Live engineering and off-the-clock telemetry" width="100%" />

<sub>Sources: [npm](https://www.npmjs.com/package/conventionalize) · [VS Code](https://marketplace.visualstudio.com/items?itemName=akil4.conventionalize-vscode) · [Open VSX](https://open-vsx.org/extension/akil4/conventionalize-vscode) · [Chess.com](https://www.chess.com/member/daikdiil)</sub>

### Showcase

- **[Conventionalize](https://github.com/akil4/conventionalize)** — `TypeScript` · `Node.js` · `VS Code API` · `Vitest` · `esbuild` · [npm](https://www.npmjs.com/package/conventionalize) · [VS Code](https://marketplace.visualstudio.com/items?itemName=akil4.conventionalize-vscode) · [Open VSX](https://open-vsx.org/extension/akil4/conventionalize-vscode)  
  Built for a practical middle ground between 5-prompt wizards (`commitizen`) and post-hoc lint errors (`commitlint`). TypeScript npm-workspaces monorepo (`@conventionalize/core`, CLI, VS Code extension) generating Conventional Commits from staged git diffs via offline heuristics or Copilot / Gemini / OpenAI, with automatic `prepare-commit-msg` hook installation, `esbuild` bundling, 68 Vitest tests across 11 suites, and GitHub Actions CI.
- **[Reconciler-Verifier](https://github.com/akil4/reconciler-verifier)** — `Python` · `RapidFuzz` · `pytest` · `Ruff` · `GitHub Actions`  
  Single-core Python entity-matching pipeline across two 50k-row company registers using NFKD normalization, stopword-filtered multi-key blocking, and sibling-conflict scoring penalties—raising the `0.5370` F1 exact-match baseline to `0.9846` precision, `0.9303` recall, and `0.9567` F1 in `18.9s` (`168.1 MiB` peak RSS, 5-fold CV). Paired with a 3-class Brier probability calibration and source-triage verifier covered by 14 pytest modules and CI.
- **[Famree](https://github.com/akil4/tree)** — `JavaScript` · `SheetJS` · `SVG` · `node:test` · [Live App](https://akil4.github.io/tree/)  
  Zero-backend genealogy visualizer and kinship solver—parses `.csv`, `.xlsx`, and `.xls` files (`up to 5 MB / 20k rows`) in the browser with header normalization, cycle detection, and parent birth-order validation, then resolves relationships via upward BFS Lowest Common Ancestor into an interactive 2D SVG lineage tree (`23` unit tests with `node:test`, GitHub Pages CI).
- **[WIN Design Agency](https://github.com/akil4/win-design-agency)** — `Next.js` · `React` · `TypeScript` · `Tailwind CSS` · `Lenis` · [Live Demo](https://win-design-agency.vercel.app/)  
  Fluid-responsive studio showcase built with continuous `clamp()` typography (`360px–1440px`), Lenis inertial scrolling, hydration-safe dark/light theme switching, React Context dynamic color themes, and client-side contact form validation.
