<div align="center">

# 👨‍💻 Git Repository Statistics & Changelog Generator

**A zero-runtime-dependency Node.js CLI utility that analyzes Git commit history and generates an interactive, self-contained HTML analytics dashboard (`repo-stats.html`) and a collapsible Markdown changelog (`repo-stats.md`).**

<p align="center">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=000" alt="javaScript"/>
  <img src="https://img.shields.io/badge/Node.js-6DA55F?logo=node.js&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/License-GPLv3-blue" alt="License GPL-3.0"/>
  <img src="https://img.shields.io/badge/Version-1.0.1-green" alt="Version 1.0.1"/>
</p>

[![Demo](https://img.shields.io/badge/GitHub-Demo-green?logo=github)](https://dmibbb.github.io/git-repo-stats/repo-stats.html)

</div>

### ✨ Key Features

- **Interactive HTML Dashboard:** KPI cards, 6-metric volume banner, GitHub-style contribution heatmap with year selector, SVG code churn timeline (Linear / Log scales), release notes with one-click copy, sticky TOC, live search, print styles, and Light/Dark/System theme toggle.
- **Comprehensive Markdown Report:** Collapsible `<details>` sections for both **Releases & Tags** and daily **Changelog Details**, ASCII activity histograms (time of day, weekday, month), churn hotspots, legacy files, file lifecycle breakdown, and contributors.
- **Repository Overview:** Repo age, active days ratio, current & max streaks, longest gaps, commit/churn records, and dual tech stack rankings (by file touches and by lines changed) with inline SVG language icons.
- **Smart Filtering:** Automatically excludes lock files (`package-lock.json`, `yarn.lock`, `Cargo.lock`, etc.), build folders (`dist/`, `build/`, `vendor/`, etc.), and minified/map assets from statistics while keeping them visible in commit tables.
- **Zero Runtime Dependencies:** Built purely on Node.js standard library (`fs`, `path`, `child_process`). Works completely offline.

### 📋 Requirements

- **Node.js:** `^20.19.0 || ^22.13.0 || >=24`
- **Git:** Available in system `PATH`

### 🤷‍♂️ Known Limitations

- **Merge commits are excluded:** `--no-merges` is always applied so merge commits do not duplicate line churn or skew contributor statistics.
- **Local timezone for streaks:** `Current streak`, `Repo age`, and `Legacy` file ages are calculated relative to the local calendar date of the machine running the CLI, while commit timestamps preserve each author's original timezone (`--date=iso`).
- **Git log buffer limit (`200 MB`):** The entire `git log` output is buffered in memory (sufficient for ~100k commits). For massive monorepos, either narrow the range with `--since=YYYY-MM-DD` or override the limit via `REPO_STATS_MAX_BUFFER` (in bytes, e.g. `REPO_STATS_MAX_BUFFER=524288000`).
- **Performance on large repositories:** Computing file diffs (`--raw --numstat`) across tens of thousands of commits can take several seconds. To speed up Git history traversal, precompute the commit graph once in the target repository with `git commit-graph write --reachable` (or narrow the range via `--since=YYYY-MM-DD`).

### 🚀 Usage

> Customize default flags, output filenames, limits, and ignore rules in `config.js`.

Run directly with Node.js or link globally via `npm link` to use the `repo-stats` command anywhere:

```bash
# Link globally (run once inside the repository folder)
npm link

# Generate HTML dashboard for the current repository (default)
repo-stats
# or without linking:
node git-repo-stats.js

# Generate Markdown report or both formats
repo-stats --md
repo-stats --html --md

# Generate release changelog (repo-stats-changelog.md)
repo-stats --changelog

# Override config.js defaults using negative flags
repo-stats --no-html --md

# Filter by date range, set custom output folder, and open in browser
repo-stats --since=2026-01-01 --until=2026-12-31 --out=reports --open
repo-stats --since 2026-01-01 --out reports

# Filter by date range, author, or subdirectory
repo-stats --since=2026-01-01 --until=2026-12-31 --out=reports --open
repo-stats --author="Alice" --path=src/

# Analyze a specific repository
repo-stats /path/to/target-repo
```

### 🏗️ Project Structure

- `git-repo-stats.js` — CLI entry point, argument parser, and pipeline orchestrator
- `config.js` — Default CLI flags, output filenames, aggregation limits, and ignore patterns
- `git-client.js` — Git subprocess runner (`execFileSync`) and `--raw` / `--numstat` log parser
- `stats.js` — Statistical aggregations, streaks, releases, tech stack, and file lifecycle metrics
- `render-html.js` — Self-contained HTML dashboard and SVG chart generator
- `render-md.js` — Collapsible Markdown report and ASCII histogram generator
- `repo-stats.css` & `repo-stats-client.js` — Inlined dashboard styles and interactive client logic
- `lang-icons.js` — Inline 16×16 SVG language icons and extension aliases
- `utils.js` — Shared formatting, date arithmetic, path normalization, and ignore rules
- `scripts/generate-test-repo.js` — Helper CLI to generate synthetic Git repositories (`rich`, `edge-cases`, `empty`) for manual testing

### 🧪 Development & Testing

Common development and testing commands:

```bash
# Run native Node.js test suite (no external test runner required)
npm test

# Run ESLint
npm run lint

# Run ESLint and tests
npm run fulltest
```

Playing with a synthetic test data:

```bash
# Generate a synthetic test repository and open the dashboard
node scripts/generate-test-repo.js --preset=rich --run          # default preset
node scripts/generate-test-repo.js --preset=edge-cases --run

# Check empty repo
node scripts/generate-test-repo.js --preset=empty --run
```

### 📷 Demo & Screenshots

Sample **Markdown report** (live demo of this repo): [**https://dmibbb.github.io/git-repo-stats/repo-stats.md**](https://dmibbb.github.io/git-repo-stats/repo-stats.md)

Sample **HTML report** (live demo of this repo): [**https://dmibbb.github.io/git-repo-stats/repo-stats.html**](https://dmibbb.github.io/git-repo-stats/repo-stats.html)

<div align="center">
  <img src="misc/git-repo-stats_01.png" alt="Header and Files/Tech stack" width="850"><br>
  <details><summary>More screenshots</summary>
  <img src="misc/git-repo-stats_02.png" alt="Records and Contribution" width="850"><br>
  <img src="misc/git-repo-stats_03.png" alt="Activity patterns" width="850"><br>
  <img src="misc/git-repo-stats_04.png" alt="Code timeline and Releases" width="850"><br>
  <img src="misc/git-repo-stats_05.png" alt="Changelog details" width="850"><br>
  </details>
</div>

### 📄 License

GNU General Public License v3.0 (GPL-3.0)

<div align="center">Made with ♥ by <a href="https://github.com/dmibbb" target="_blank" rel="noopener noreferrer">Димасик</a> in 2026</div>
