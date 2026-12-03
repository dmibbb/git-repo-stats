#!/usr/bin/env node

/**
 * Helper script to generate synthetic Git repositories for manual testing
 * of edge cases, layouts, and report generation.
 *
 * Usage:
 *   node scripts/generate-test-repo.js
 *   node scripts/generate-test-repo.js --preset=rich --commits=120 --run
 *   node scripts/generate-test-repo.js --preset=edge-cases --run
 *   node scripts/generate-test-repo.js --preset=empty --run
 *   node scripts/generate-test-repo.js --out=./tmp-test-repo --run
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const AUTHORS = [
  { name: 'Alice Vance', email: 'alice@example.com' },
  { name: 'Bob Miller', email: 'bob@example.com' },
  { name: 'Димасик 👨‍💻', email: 'dimasik@example.com' },
  { name: 'Charlie Kim', email: 'charlie@example.com' },
  { name: 'Diana Prince', email: 'diana@example.com' },
  { name: 'Evan Wright', email: 'evan@example.com' },
  { name: 'Fiona Gallagher', email: 'fiona@example.com' },
  { name: 'George Lucas', email: 'george@example.com' },
];

const SOURCE_FILES = [
  'src/index.js',
  'src/utils/helpers.js',
  'src/api/client.ts',
  'src/api/types.ts',
  'src/styles/main.css',
  'public/index.html',
  'scripts/deploy.py',
  'cmd/worker/main.go',
  'docs/architecture.md',
  'Makefile',
];

const SUBJECTS = [
  'feat(core): implement streaming data pipeline',
  'fix(ui): prevent layout shift on narrow viewports',
  'refactor(api): extract request retry logic',
  'docs: update installation and usage examples',
  'chore(deps): bump internal tooling configuration',
  'perf(parser): optimize single-pass log aggregation',
  'style(css): align card spacing and header typography',
  'test: add unit coverage for boundary conditions',
];

const PNG_1X1_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const PNG_1X1_ALT_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function parseCliArgs(argv) {
  const options = {
    preset: 'rich',
    commits: 90,
    outDir: null,
    run: false,
  };

  for (const arg of argv) {
    if (arg.startsWith('--preset=')) {
      options.preset = arg.slice('--preset='.length);
    } else if (arg.startsWith('--commits=')) {
      const n = parseInt(arg.slice('--commits='.length), 10);
      if (Number.isFinite(n) && n > 0) options.commits = n;
    } else if (arg.startsWith('--out=')) {
      options.outDir = path.resolve(process.cwd(), arg.slice('--out='.length));
    } else if (arg === '--run') {
      options.run = true;
    } else if (arg === '-h' || arg === '--help') {
      console.log(`
Usage: node scripts/generate-test-repo.js [options]

Options:
  --preset=NAME   Repository preset: rich (default), edge-cases, empty
  --commits=N     Approximate commit count for "rich" preset (default: 90)
  --out=DIR       Target directory (default: unique temp folder in OS tmpdir)
  --run           Run git-repo-stats.js (--html --md --changelog --open) after generation
`);
      process.exit(0);
    }
  }

  return options;
}

function createGitRunner(repoDir) {
  return function git(args, { author = AUTHORS[0], isoDate } = {}) {
    const env = {
      ...process.env,
      GIT_AUTHOR_NAME: author.name,
      GIT_AUTHOR_EMAIL: author.email,
      GIT_COMMITTER_NAME: author.name,
      GIT_COMMITTER_EMAIL: author.email,
    };
    if (isoDate) {
      env.GIT_AUTHOR_DATE = isoDate;
      env.GIT_COMMITTER_DATE = isoDate;
    }
    return execFileSync('git', args, { cwd: repoDir, stdio: 'pipe', env });
  };
}

function writeRepoFile(repoDir, relPath, content) {
  const fullPath = path.join(repoDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content);
}

function formatIsoOffset(baseDate, daysAgo, hour = 14) {
  const d = new Date(baseDate.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  d.setUTCHours(hour, (daysAgo * 17) % 60, (daysAgo * 31) % 60, 0);
  return d.toISOString().replace('.000Z', '+03:00');
}

function buildEmptyPreset(repoDir) {
  const git = createGitRunner(repoDir);
  git(['init', '-b', 'main']);
}

function buildEdgeCasesPreset(repoDir) {
  const git = createGitRunner(repoDir);
  git(['init', '-b', 'main']);
  const now = new Date();

  // 1. XSS payloads in author, subject, file name, and tag + Markdown pipe/backtick characters
  writeRepoFile(repoDir, 'src/normal.js', 'const x = 1;\n');
  writeRepoFile(repoDir, 'src/file with `backticks` & (parens).js', 'module.exports = {};\n');
  git(['add', '.']);
  git(
    [
      'commit',
      '-m',
      'feat: <script>alert("xss")</script> | `inlineCode` & "quotes" ' + 'x'.repeat(350),
    ],
    {
      author: { name: 'Eve <img src=x onerror=alert(1)>', email: 'eve@example.com' },
      isoDate: formatIsoOffset(now, 10, 2),
    },
  );
  git(['tag', 'v0.1.0-alpha+build.1']);

  // 2. Binary-only commit
  writeRepoFile(repoDir, 'assets/pixel.png', Buffer.from(PNG_1X1_BASE64, 'base64'));
  git(['add', '.']);
  git(['commit', '-m', 'chore(assets): add binary logo'], {
    author: AUTHORS[2],
    isoDate: formatIsoOffset(now, 5, 11),
  });

  // 3. Ignored-only commit + tag containing comma without space
  writeRepoFile(repoDir, 'package-lock.json', JSON.stringify({ lockfileVersion: 3 }, null, 2));
  writeRepoFile(repoDir, 'dist/app.min.js', 'console.log(1);');
  git(['add', '.']);
  git(['commit', '-m', 'chore: update lockfile and dist bundle'], {
    author: AUTHORS[1],
    isoDate: formatIsoOffset(now, 2, 19),
  });
  git(['tag', 'v1.0,rc1']);

  // 4. Empty commit (--allow-empty)
  git(['commit', '--allow-empty', '-m', 'ci: trigger empty build check'], {
    author: AUTHORS[0],
    isoDate: formatIsoOffset(now, 1, 23),
  });
}

function buildRichPreset(repoDir, totalCommits) {
  const git = createGitRunner(repoDir);
  git(['init', '-b', 'main']);
  const now = new Date();

  // Seed initial legacy file untouched since ~420 days ago (crosses calendar year boundary)
  writeRepoFile(repoDir, 'legacy/initial-config.json', '{\n  "legacy": true\n}\n');
  writeRepoFile(repoDir, 'src/will-be-renamed.js', 'export const oldName = true;\n');
  writeRepoFile(repoDir, 'src/temp-scratch.js', 'console.log("temporary");\n');
  writeRepoFile(repoDir, 'assets/logo-draft.png', Buffer.from(PNG_1X1_BASE64, 'base64'));
  writeRepoFile(repoDir, 'assets/legacy-splash.png', Buffer.from(PNG_1X1_BASE64, 'base64'));
  git(['add', '.']);
  git(['commit', '-m', 'chore: bootstrap repository structure'], {
    author: AUTHORS[0],
    isoDate: formatIsoOffset(now, 420, 10),
  });
  git(['tag', 'v0.1.0']);

  // Generate chronological commits from 380 days ago up to today
  for (let i = 0; i < totalCommits; i++) {
    const progress = i / Math.max(1, totalCommits - 1);
    const daysAgo = Math.max(0, Math.round((1 - progress) * 380));
    const hour = (i * 5 + 8) % 24;
    const isoDate = formatIsoOffset(now, daysAgo, hour);
    const author = AUTHORS[i % AUTHORS.length];

    // Special milestone commits
    if (i === Math.floor(totalCommits * 0.15)) {
      // Modify binary asset
      writeRepoFile(repoDir, 'assets/logo-draft.png', Buffer.from(PNG_1X1_ALT_BASE64, 'base64'));
      git(['add', 'assets/logo-draft.png']);
      git(['commit', '-m', 'chore(assets): update draft logo binary'], {
        author,
        isoDate,
      });
      continue;
    }

    if (i === Math.floor(totalCommits * 0.25)) {
      // Rename & delete text + binary files to test File Lifecycle and Legacy exclusion
      git(['mv', 'src/will-be-renamed.js', 'src/renamed-module.js']);
      git(['rm', 'src/temp-scratch.js']);
      git(['mv', 'assets/logo-draft.png', 'assets/logo-final.png']);
      git(['rm', 'assets/legacy-splash.png']);
      git(['commit', '-m', 'refactor: rename modules/assets and remove scratch files'], {
        author,
        isoDate,
      });
      continue;
    }

    if (i === Math.floor(totalCommits * 0.45)) {
      // Largest commit (high churn)
      const bigBody = Array.from(
        { length: 450 },
        (_, idx) => `export const line_${idx} = ${idx};`,
      ).join('\n');
      writeRepoFile(repoDir, 'src/generated-table.ts', `${bigBody}\n`);
      git(['add', '.']);
      git(['commit', '-m', 'feat(data): add large lookup table dataset'], {
        author: AUTHORS[2],
        isoDate,
      });
      git(['tag', 'v0.2.0']);
      continue;
    }

    if (i === Math.floor(totalCommits * 0.65)) {
      // Widest commit (14 files -> triggers "Show N more files" collapse) + long subject
      for (let f = 0; f < 14; f++) {
        writeRepoFile(repoDir, `src/modules/mod-${f}.js`, `module.exports = { id: ${f} };\n`);
      }
      writeRepoFile(repoDir, 'package-lock.json', `{"v": ${i}}\n`);
      git(['add', '.']);
      const longSubject =
        'refactor(modules): split monolithic handlers into 14 isolated submodules with shared validation helpers and unified error boundaries across all endpoints';
      git(['commit', '-m', longSubject], { author: AUTHORS[3], isoDate });
      continue;
    }

    if (i === Math.floor(totalCommits * 0.8)) {
      // Release v1.0.0 with two tags on the same commit + binary asset
      writeRepoFile(repoDir, 'assets/badge.png', Buffer.from(PNG_1X1_BASE64, 'base64'));
      writeRepoFile(repoDir, 'README.md', '# Synthetic Test Repository\n\nRelease v1.0.0.\n');
      git(['add', '.']);
      git(['commit', '-m', 'release: v1.0.0 stable milestone'], { author: AUTHORS[0], isoDate });
      git(['tag', 'v1.0.0']);
      git(['tag', 'latest']);
      continue;
    }

    // Regular commit touching 1–3 files
    const primaryFile = SOURCE_FILES[i % SOURCE_FILES.length];
    const extraLine = `// Commit #${i + 1} by ${author.name} (${isoDate})\n`;
    const prevContent = fs.existsSync(path.join(repoDir, primaryFile))
      ? fs.readFileSync(path.join(repoDir, primaryFile), 'utf-8')
      : '';
    const updatedLines = prevContent.split('\n').slice(0, 40).join('\n');
    writeRepoFile(repoDir, primaryFile, `${updatedLines}\n${extraLine}`);

    if (i % 7 === 0) {
      writeRepoFile(repoDir, 'dist/bundle.min.js', `/* minified build ${i} */`);
    }

    git(['add', '.']);
    const subject = `${SUBJECTS[i % SUBJECTS.length]} (#${i + 1})`;
    git(['commit', '-m', subject], { author, isoDate });
  }

  // Add a feature branch + merge commit to verify --no-merges filtering
  git(['checkout', '-b', 'feature/experimental']);
  writeRepoFile(repoDir, 'src/feature.js', 'export const feature = true;\n');
  git(['add', '.']);
  git(['commit', '-m', 'feat: add experimental flag'], {
    author: AUTHORS[1],
    isoDate: formatIsoOffset(now, 0, 12),
  });
  git(['checkout', 'main']);
  git(['merge', '--no-ff', 'feature/experimental', '-m', "Merge branch 'feature/experimental'"], {
    author: AUTHORS[0],
    isoDate: formatIsoOffset(now, 0, 13),
  });
}

function main() {
  const options = parseCliArgs(process.argv.slice(2));
  const targetDir =
    options.outDir || fs.mkdtempSync(path.join(os.tmpdir(), `git-repo-stats-${options.preset}-`));

  fs.mkdirSync(targetDir, { recursive: true });

  if (options.preset === 'empty') {
    buildEmptyPreset(targetDir);
  } else if (options.preset === 'edge-cases') {
    buildEdgeCasesPreset(targetDir);
  } else if (options.preset === 'rich') {
    buildRichPreset(targetDir, options.commits);
  } else {
    console.error(`❌ Unknown preset "${options.preset}". Use: rich, edge-cases, or empty.`);
    process.exit(1);
  }

  console.log(`✅ Generated "${options.preset}" test repository at: ${targetDir}`);

  if (options.run) {
    const cliEntry = path.resolve(__dirname, '..', 'git-repo-stats.js');
    console.log('🚀 Running git-repo-stats.js...');
    execFileSync(
      process.execPath,
      [cliEntry, targetDir, '--html', '--md', '--changelog', '--open'],
      {
        stdio: 'inherit',
      },
    );
  } else {
    console.log(
      `👉 Run report: node git-repo-stats.js "${targetDir}" --html --md --changelog --open`,
    );
  }
}

if (require.main === module) {
  main();
}
