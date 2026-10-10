# Worker brief U6 — mixed readers + mpa-navigation outDir

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dist-root-binding-u6

## 1. Goal

Migrate the three built-output readers that join `dist` themselves (plan D6) and convert the `mpa-navigation` test project to a nondefault `outDir` (plan D12 — criterion-6 proof vehicle).

## 2. Acceptance criteria

1. `verify-script-execution.js` — add `--dist-root <abs>` flag to `parseArgs`; the `path.join(projectPath, 'dist')` at ~:284 is replaced by the validated `distRoot`. Flow: parse args → `parseDistRoot(process.argv.slice(2))` → on error print `<CODE>: <msg>` + exit 1 → `assertDistRoot(resolved projectPath, parsed.distRoot)` → same. The `--base-url` path skips all dist reads (unchanged). `SCRIPT_EXECUTION_DIST_MISSING`/`SCRIPT_EXECUTION_NO_HTML` reasons are superseded by `DIST_ROOT_NOT_FOUND`/`DIST_ROOT_EMPTY` — delete the dead pre-checks only where the reader now covers them (keep `--base-url` mode's no-dist behavior). Self-test fixtures: pass `--dist-root <fixtureDist>`; fixture projects under `scripts/fixtures/script-execution-gate/` may need record files — check, and note in report if wave-1 coverage missed any (do not hand-edit sitemap fixture trees owned elsewhere; adding missing `.build-origin.json`/`.build-published.json` under `fixtures/script-execution-gate/` and `fixtures/font-delivery/` IS in scope if absent).
2. `scripts/lib/architecture/css-checks.js` — `checkFontDeliveryEvidence(projectPath, options)` gains `distRoot` param; the `path.join(projectPath, 'dist')` at :226 becomes the passed `distRoot`. Signature suggestion: `checkFontDeliveryEvidence(projectPath, distRoot, options)` — update the two call sites listed below.
3. `verify-astro-architecture.js` — parse `--dist-root`; pass to `checkFontDeliveryEvidence` at the live call (~:907) AND every self-test call (~:219-344). Font-delivery self-test fixture roots need `.build-published.json` + `dist/.build-origin.json` (fabricated literal `build_id`, e.g. `"fixture-font-delivery-x"`) — create under `scripts/fixtures/font-delivery/` matching their existing layout. `--self-test` and `--self-test-font-delivery` paths must stay green.
4. `scripts/prune-sitemap-noindex.js` — CLI takes `<project> --dist-root <abs>` instead of `path.join(projectPath,'dist')`; validate through the shared reader. Keep `--self-test`; its fixture (`scripts/fixtures/prune-sitemap-noindex/`) needs record files added the same way.
5. `mpa-navigation` outDir conversion: `test/mpa-navigation/astro.config.mjs` gains `outDir: 'dist-mpa'` (inside `defineConfig`, top-level option); `test/mpa-navigation/.gitignore` gains `dist-mpa/` and `.build-published.json`. In `run.js` change ONLY the `distDir` constant at :12 to `path.join(here, 'dist-mpa')` — a different unit owns the verifier arg changes; if `run.js`'s verifier table lacks `--dist-root`, that's the sibling unit's job, do not add it.
6. After build in `run.js`... STOP — `run.js` decoy-write also belongs to the sibling unit; your only run.js change is the `distDir` const line. (Keeping this explicit to avoid an overlap conflict.)

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — reader API (landed wave 1).
- `verify-script-execution.js:30-56` (parseArgs), `:284-305` (dist usage).
- `scripts/lib/architecture/css-checks.js:185-260` (checkFontDeliveryEvidence).
- `verify-astro-architecture.js:219,241-344,895-910` (font-delivery call sites).
- `scripts/prune-sitemap-noindex.js:88-100` (CLI block).
- `test/mpa-navigation/{astro.config.mjs,.gitignore,run.js}`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: `verify-script-execution.js`, `scripts/lib/architecture/css-checks.js`, `verify-astro-architecture.js`, `scripts/prune-sitemap-noindex.js`, `scripts/fixtures/script-execution-gate/**` + `scripts/fixtures/font-delivery/**` + `scripts/fixtures/prune-sitemap-noindex/**` (record files only), `test/mpa-navigation/astro.config.mjs`, `test/mpa-navigation/.gitignore`, `test/mpa-navigation/run.js` (ONE line: the `distDir` const).

Reader API (landed):

```js
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
parseDistRoot(argv) → { distRoot } | { error: { code, message } }
assertDistRoot(projectPath, distRoot) → { distRoot } | { error: { code, message } }
```

Shared test resource note: `test/mpa-navigation/run.js` is also touched by the gates worker (verifier args at ~:205-216); you own only line ~12 (`const distDir = ...`). Distinct regions, same file — merged by serial cherry-pick.

## 5. Do-not, reasons, exceptions

- Do not edit `verification-gates.json` files, `run-gates.ts`, `gate-script-execution.ts`, or the verifier arg table in `run.js` beyond the `distDir` const — sibling unit owns them.
- Do not add a default dist to `checkFontDeliveryEvidence` — its callers must supply `distRoot` (no hidden join).
- Do not change font-delivery finding semantics — only where the dist path comes from.
- Do not modify `verify-composition-coverage.js` or `verify-motion-coverage.js` — source-only.
- Reasons/exceptions restated: hidden joins are the bug class; sibling-owned paths create cherry-pick conflicts; scope conflicts return as mismatch.

## 6. Ordered steps (~8 files)

1. `css-checks.js` signature + `verify-astro-architecture.js` wiring; add font-delivery fixture records; run `node scripts/verify-astro-architecture.js --self-test-font-delivery` and `--self-test`.
2. `verify-script-execution.js` flag + reader; `node scripts/verify-script-execution.js --self-test`.
3. `prune-sitemap-noindex.js` CLI + self-test fixture records; run `node scripts/prune-sitemap-noindex.js --self-test`.
4. mpa-navigation: `outDir`, `.gitignore`, `distDir` const.

## 7. Commands

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-font-delivery
node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test
node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test
node .claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js --self-test
```
AKROGON_BASE=10aedf84ce91d1162fa8ce99663f217f79c4ccd1 (export it). Run from the worktree root.

## 8. Done-when, evidence, report

Committed on top of HEAD (one commit). If you edited files under `test/` or `fixtures/`, add `Test-Change: <path> <reason>` trailers per changed existing test file; fixture-record additions get one trailer covering them. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
