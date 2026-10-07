# Worker brief U5 — flag-parsing verifiers

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dist-root-binding-u5

## 1. Goal

Migrate the five verifiers whose `parseArgs` carries a `--dist-dir` branch to `--dist-root` through the shared reader (plan D4/D5): `verify-analytics-id.js`, `verify-archetype-intent.js`, `verify-consent-lifecycle.js`, `verify-nav-closure.js`, `verify-schema-conformance.js`.

## 2. Acceptance criteria

1. In each file under `.claude/skills/dev-build-astro/scripts/`:
   - Replace the `--dist-dir` arg branch with `--dist-root` (consume next arg into `parsed.distRoot`), or simply let `parseDistRoot(argv)` handle it — but the file must still skip the flag's value when scanning positional/known args. Keep the reader as the single validator: after arg parsing, `const flag = parseDistRoot(process.argv.slice(2))` → on `flag.error` print `<CODE>: <message>` stderr + exit 1; then `assertDistRoot(path.resolve(parsed.projectPath), flag.distRoot)` → same print+exit; use `dist.distRoot` in place of `resolveDistDir(...)`.
   - Note: `parseDistRoot` returns `DIST_ROOT_LEGACY_FLAG` when `--dist-dir` appears at all — remove the old `--dist-dir` branch so it isn't consumed silently before `parseDistRoot` sees it (read it early, or have your own parser treat `--dist-dir` as an unknown flag that you leave in argv for `parseDistRoot`; simplest: parse known flags but let `parseDistRoot` run on the raw argv and exit first on any error).
   - Drop `parseDistDirName`/`resolveDistDir` imports; drop `distDir = 'dist'` defaults from internal functions.
   - Source/config reads (`--analytics-config-path`, `--indexability-intent-path`, `--composition-maps-path`, `--navigation-closure-intent-path`, `--schema-recommendations-path`) stay resolved against `project_path`/given path — unchanged.
   - `--self-test` invocations pass `--dist-root <fixtureDist>`; internal-call self-tests pass the dist path directly.
2. `verify-consent-lifecycle.js` `readDistHtml(projectPath, distDir)` signature becomes `(distPath)` or `(projectPath, distRoot)` — whichever is the smaller diff; only the dist read uses it.
3. Green: `node scripts/verify-<x>.js --self-test` exits 0 for all five.
4. `--dist-dir <anything>` exits 1 with `DIST_ROOT_LEGACY_FLAG` in each migrated file.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — reader API (landed wave 1).
- The five verifier files; `verify-analytics-id.js` and `verify-consent-lifecycle.js` show the `--dist-dir` branch pattern at their `parseArgs`.
- `.claude/skills/dev-build-astro/scripts/fixtures/{analytics-id,archetype-intent,consent-lifecycle,nav-closure,schema-conformance}/` — self-test roots (records added by wave-1 unit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: the five verifier files only.

Reader API (landed):

```js
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
parseDistRoot(argv) → { distRoot } | { error: { code, message } }   // DIST_ROOT_MISSING / DIST_ROOT_LEGACY_FLAG
assertDistRoot(projectPath, distRoot) → { distRoot } | { error: { code, message } }  // NOT_FOUND/NOT_DIRECTORY/EMPTY/FOREIGN_BUILD
```

Error print shape: `console.error(`${e.code}: ${e.message}`); process.exit(1)`.

## 5. Do-not, reasons, exceptions

- Do not edit `dist-dir.js`, gates json, fixtures, or other verifiers — owned elsewhere.
- Do not keep a `--dist-dir` alias, silent skip, or `dist` default — that's the removed bug class (criteria 3,4).
- Do not change findings logic or wording on the happy path.
- Reasons/exceptions restated: no alias and no fallback are the leaf's contract; sibling files belong to other units; scope conflicts return as mismatch with evidence.

## 6. Ordered steps (~5 files)

1. `verify-analytics-id.js` — convert `--dist-dir` branch, run self-test.
2. `verify-consent-lifecycle.js` (`readDistHtml` at :49-51, `verifyConsentLifecycle` at :207), `verify-archetype-intent.js` (:26-27, :74, :172), `verify-nav-closure.js` (:39-40, :137, :278), `verify-schema-conformance.js` (:29-30, :197-199, :248) — same pattern; self-test each.
3. Negative spot check on one file for `DIST_ROOT_LEGACY_FLAG` and `DIST_ROOT_MISSING`.

## 7. Commands

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
for s in verify-analytics-id verify-archetype-intent verify-consent-lifecycle verify-nav-closure verify-schema-conformance; do node .claude/skills/dev-build-astro/scripts/$s.js --self-test || echo "FAIL: $s"; done
```
AKROGON_BASE=10aedf84ce91d1162fa8ce99663f217f79c4ccd1 (export it). Run from the worktree root.

## 8. Done-when, evidence, report

Committed on top of HEAD (one commit). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
