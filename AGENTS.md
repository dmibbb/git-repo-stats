# Project Context: git-repo-stats

> **Last Updated:** 2026-12-03
> **Current Phase / Version:** v1.0.2 (Released)

---

## 1. Assistant & Output Rules (STRICT)

- **Communication Language:** Always respond to the user in **Russian** (informal, direct, peer-to-peer engineering tone; no corporate fluff).
- **Code & Git Language:** ALL code identifiers, JSDoc comments, inline comments, and commit messages MUST be written strictly in **English**.
- **Minimal Diffs Only:** NEVER dump an entire existing file if only a few lines or functions changed. Show only modified snippets with 2–3 lines of surrounding context and exact file paths. Output full files ONLY when creating new files or explicitly requested.
- **No Unsolicited Changes:** Do NOT refactor working code, rename identifiers, or alter formatting outside the explicit scope of the user's request.
- **Brutal Honesty & Critique:** No sugarcoating or empty praise. Point out architectural flaws, edge cases, or over-engineering directly.

---

## 2. Project Identity & Core Constraints

- **What it is:** Zero-runtime-dependency Node.js CLI that analyzes a Git repository's commit history and generates a self-contained interactive HTML analytics dashboard (`repo-stats.html`) and Markdown changelog (`repo-stats.md`).
- **Target Environment:** Node.js `^20.19.0 || ^22.13.0 || >=24` (CommonJS), offline `file://` execution, target performance `< 5s` for 50k commits.
- **Non-Negotiable Constraints (HARD RULES):**
  - **Zero runtime dependencies:** NEVER add anything to `"dependencies"` in `package.json`. Use Node.js stdlib (`fs`, `path`, `child_process`) only (`devDependencies` like ESLint are allowed).
  - **CommonJS only:** Use `require()` / `module.exports`. No ESM (`import`/`export`).
  - **Self-contained HTML output:** `repo-stats.html` MUST embed all CSS and JS inline so it works via `file://` with zero network calls, external assets, or CDNs.
  - **XSS-safe & no dynamic execution:** Every user-controlled string (subject, author, tag, file path, repo name) MUST pass through `escapeHtml()` (or `escapePipe()` + `wrapInlineCode()` for MD). No `eval` or `Function()`.
  - **Graceful degradation:** Unborn/empty repos, missing authors (`'Unknown'`), binary-only commits, and CRLF line endings must never throw.

---

## 3. Tech Stack & Directory Map

- **Stack:** Node.js 20+ (CommonJS), ESLint (`@eslint/js`), Node built-in test runner (`node:test`), Vanilla HTML/CSS/JS.
- **Architecture Pattern:** Linear data pipeline (`git log` -> `parseRawLog` -> `groupCommitsByDate` -> pure `stats.js` aggregations -> `render-html.js` / `render-md.js`).

```text
git-repo-stats/
├── config.js                 # All default constants (limits, separators, top counts)
├── git-repo-stats.js         # CLI entry point, flag parsing, orchestration
├── git-client.js             # Shells out to git (execFileSync) and parses raw log
├── stats.js                  # Pure aggregation functions (KPIs, streaks, releases, distributions)
├── render-html.js            # Pure HTML dashboard renderer
├── render-md.js              # Pure Markdown renderer
├── repo-stats-client.js      # Browser-side JS (theme, debounced search, tabs, dropdown, deep links)
├── repo-stats.css            # Dashboard styles (light/dark/print, content-visibility: auto)
├── utils.js                  # Shared helpers (UTC dates, path normalization, HTML/MD escaping)
├── lang-icons.js             # Inline SVG icons for 21 languages (+ 31 extension aliases)
├── scripts/
│   └── generate-test-repo.js # Synthetic test repository generator
└── test/*.test.js            # Unit and edge-case tests via node:test
```

---

## 4. Coding Conventions & Key Patterns

- **Code Style:** `const` by default (`let` only if reassigned, never `var`), mandatory semicolons, single quotes for strings, named exports, JSDoc on exported functions, magic numbers extracted to named constants in `config.js`.
- **Git & Path Rules:**
  - Preserve `--no-merges` semantics across all stats.
  - Normalize git rename paths (`old => new`, `src/{old => new}.js`) via `normalizeGitPath()` before using them as Map keys.
  - Keep the **ignored files contract**: lock files, `dist/`, `build/`, `*.min.js`, and generated `repo-stats.*` reports are excluded from stats but MUST remain visible in commit tables (`*` in MD, `(ignored)` in HTML).
  - Use UTC dates internally (`Date.UTC`, `getUTCFullYear`) to prevent DST bugs.
- **UI & Emoji Rules to Preserve:**
  - **Section titles (`.section-title`):** emoji on the left, matching 1:1 with Sticky TOC links (`Files & Tech Stack` -> `Records` -> `Code Hygiene` -> `Activity Patterns` -> `Contribution` -> `Code Timeline` -> `Releases & Tags` -> `Changelog Details`).
  - **Unique icons:** Keep emojis distinct across section headers, the volume banner, cards, and tabs.
  - **Cards without header controls:** large right-aligned `.card-icon` (`1.7rem`), plain text `.card-title`.
  - **Cards with header controls (tabs, `.heatmap-dropdown`, chart legend):** inline emoji on the left inside `.card-title` (no duplicate emoji on neighboring cards in the same row).
  - **Search-sensitive labels:** NEVER add emojis inside `.delta-breakdown` (`Added:`, `Modified:`, `Renamed:`, `Deleted:`) or `.commit-author` (`Author:`), as click-to-filter matches against `row.textContent`.
  - **Theme toggle:** 2-state `Dark <-> Light` switcher in `repo-stats-client.js` (CSS `@media (prefers-color-scheme: dark)` handles initial load when `localStorage` is unset).
  - Keep `min-width: 0` on `.card` and `.kpi-sub-subject` / `.kpi-sub-date` so long commit subjects truncate cleanly without hiding dates.
  - **Search-sensitive labels:** NEVER add emojis inside `.delta-breakdown` (`Added:`, `Modified:`, `Renamed:`, `Deleted:`) or `.commit-author` (`Author:`), as click-to-filter matches against `row.textContent`.
  - Keep `min-width: 0` on `.card` and `.kpi-sub-subject` / `.kpi-sub-date` so long commit subjects truncate cleanly without hiding dates.

---

## 5. Dependency Matrix (When Modifying X, Check Y)

| If you modify…                                      | Also check / update…                                                                                                                               |
| :-------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git-client.js` parser / `COMMIT_SEP` / `FIELD_SEP` | `test/git-client.test.js` (7+ tests depend on exact field order)                                                                                   |
| `stats.js` aggregations                             | Both `render-html.js` and `render-md.js` (keep icons/metrics in sync)                                                                              |
| `render-html.js` DOM or `data-*` attributes         | `repo-stats-client.js` selectors (`data-date`, `data-files`, `data-filter-file`, `data-release-id`, `data-tab`, `data-panel`, `data-heatmap-view`) |
| `repo-stats.css` class names                        | Both `render-html.js` and `repo-stats-client.js`                                                                                                   |
| `config.js` defaults / `package.json` engines       | `test/git-repo-stats.test.js`, `utils.js` re-exports, `README.md`, `printHelp()`                                                                   |
| `render-html.js` (new sections)                     | update `<nav class="sticky-toc">`                                                                                                                  |

---

## 6. Known Quirks & Technical Debt

- **200 MB Git Log Buffer:** Default cap in `config.js` (override via `REPO_STATS_MAX_BUFFER` env var); whole log is parsed in memory (fine up to ~100k commits).
- **Timezone Split:** "Today" uses local calendar date, while commits use author local timezone (`--date=iso`).
- **Browser Shortcuts & Print:** Do NOT hijack `Ctrl+K` / `Cmd+K` or `Ctrl+F` (handle `Escape` only inside `.search-input` and `.heatmap-dropdown`). Keep `content-visibility: auto` on `.changelog-day` and auto-expand `<details>` in `@media print`.

---

## 7. Current Focus & Scope Boundaries

- **In Progress / Maintenance:**
  - [ ] Bug fixes and minor polish only on request (`npm run lint` + `npm test` must pass before tagging).
- **Consciously Rejected / Out of Scope (DO NOT IMPLEMENT):**
  - Filtering changelog by tag pill click (must jump to `#release-...` card instead), persisting expanded `<details>` state in `sessionStorage`, exporting per-release `.md` files, streaming `spawn` parser, and external GitHub/GitLab API metrics.
