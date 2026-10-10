# Worker brief U4 — positional-arg verifiers

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dist-root-binding-u4

## 1. Goal

Migrate the six positional-arg built-output verifiers to the shared `dist_root` reader (plan D4/D5). Each takes `<project_path> --dist-root <abs>`; the reader validates before any file under the root is read.

## 2. Acceptance criteria

1. In each of `verify-404.js`, `verify-astro-data-granularity.js`, `verify-h1-meta-content.js`, `verify-markdown-leak.js`, `verify-page-map.js`, `verify-sitemap.js` (all under `.claude/skills/dev-build-astro/scripts/`):
   - Drop the `parseDistDirName`/`resolveDistDir` import; import `{ parseDistRoot, assertDistRoot }` from `./lib/dist-dir`.
   - CLI contract: `verify-<x>.js <project_path> --dist-root <abs> [existing flags like --max-json-kb/--runtime]`. Parse `--dist-root` via `parseDistRoot(process.argv.slice(2))`; on `parsed.error` print `<CODE>: <message>` to stderr and `process.exit(1)`. Then `assertDistRoot(path.resolve(projectPath), parsed.distRoot)`; on error same print+exit. Use `dist.distRoot` as the dist path everywhere the old `resolveDistDir(...)` result was used.
   - Remove `distDir = 'dist'` defaults from internal functions — pass `distPath` down.
   - `--self-test` fixture invocations inside each file: pass `--dist-root <fixtureDist>` (fixture project roots now carry `.build-published.json` + record inside `dist/` — already added). Where a self-test calls the internal function directly, pass the fixture dist path.
2. `verify-sitemap.js` keeps its own `readBuildOrigin` `{site, base}` validation on `.build-origin.json` (unchanged semantics; record now has more fields — do not reject extras).
3. `verify-astro-data-granularity.js` still reads source `src/data` JSON from `projectPath`; only the `dist/` JSON budget check uses `distRoot`.
4. `--dist-dir` anywhere in argv exits non-zero with `DIST_ROOT_LEGACY_FLAG` (the reader does this — verify, don't reimplement).
5. Green: `verify-<x>.js --self-test` exits 0 for all six.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — the reader API (landed in wave 1; read the real file).
- Each of the six verifier files; `verify-404.js` is the simplest shape to copy.
- `.claude/skills/dev-build-astro/scripts/fixtures/<name>/` for each verifier's self-test roots.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: the six verifier files only. Reader API (already landed):

```js
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
parseDistRoot(argv) → { distRoot } | { error: { code, message } }
assertDistRoot(projectPath, distRoot) → { distRoot } | { error: { code, message } }
```

Current call pattern to replace (example `verify-404.js`):

```js
const projectPath = path.resolve(args[0] || '.');
process.exit(verifyDist(projectPath, parseDistDirName(args)));
```

Becomes: parse args (project path positional + existing flags), `parseDistRoot` → error exit, `assertDistRoot` → error exit, call internal verify with `distPath`.

## 5. Do-not, reasons, exceptions

- Do not edit `dist-dir.js`, gates json, fixtures, handoff libraries, or docs — other units own them. If a fixture lacks its record files, that's a wave-3 gap note in your report, not a fixture edit (fixture records were added in wave 1 — if one is missing, list it under limitations).
- Do not add new flags, aliases, or a `--dist-dir` fallback — refused by design (criterion 4).
- Do not change any verifier's findings logic, exit codes for real findings, or output wording beyond the error path.
- Do not touch `verify-composition-coverage.js`, `verify-motion-coverage.js`, `verify-mockup-prefix.js` (source-only/excluded).
- Reasons/exceptions restated: the whole point is no fallback and no alias; other files are owned by sibling units; behavior changes beyond arg migration need a mismatch return.

## 6. Ordered steps (~6 files)

1. `verify-404.js` first — smallest. Convert, run `--self-test` green.
2. `verify-astro-data-granularity.js`, `verify-h1-meta-content.js`, `verify-markdown-leak.js`, `verify-page-map.js` same pattern; run each self-test.
3. `verify-sitemap.js` — same migration plus keep `readBuildOrigin`; run `node scripts/verify-sitemap.js --self-test`.
4. Sanity negatives on one file: `node scripts/verify-404.js <fixture-project> --dist-dir x` exits 1 with `DIST_ROOT_LEGACY_FLAG`; without flag exits `DIST_ROOT_MISSING`.

## 7. Commands

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
for s in verify-404 verify-astro-data-granularity verify-h1-meta-content verify-markdown-leak verify-page-map verify-sitemap; do node .claude/skills/dev-build-astro/scripts/$s.js --self-test || echo "FAIL: $s"; done
```
AKROGON_BASE=10aedf84ce91d1162fa8ce99663f217f79c4ccd1 (export it). Run from the worktree root.

## 8. Done-when, evidence, report

Committed on top of HEAD (one commit). No existing test file changes expected → no `Test-Change:` trailer needed unless you edit one. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
