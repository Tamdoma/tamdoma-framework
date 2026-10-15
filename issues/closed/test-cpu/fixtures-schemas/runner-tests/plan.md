# Plan: runner-tests

Debate off (`debate: "no"`); synthesis is direct from brief/design.

Baseline measured on this worktree (load ~3, idle-ish): `bun test --isolate ./.claude/skills/write-satellite-content/test/` = 35.6 s wall, 58.7 CPU-s (52.1 user + 6.6 sys). Per-file wall: prepare-briefs 12.6 s, verify-network 11.1 s, assemble-page 2.9 s, finalize-network 2.6 s, content-batch-negative 2.0 s, live-plan 1.4 s, outbound-links 1.3 s; all other files < 1 s. Brief baseline is 43.3 CPU-s; target <= 20 CPU-s.

## Decisions

- **D1 — Ban is on spawn targets, not the spawn itself** (same rule as sibling leaf selftest-reruns D1). A child is banned when its argv runs a `*.test.*`/`*.spec.*` file, a `test:*` lane, `bun test`, or any `--self-test`/`--selfcheck` flag. Product invocations stay: verifier scripts, `batch-lane.ts`, `inject-context.ts`, hooks, `advance-phase.ts`, `git`, `pkill`, and `run.js`'s own `playwright test` step (that spec is the lane's body, not a rerun; criterion 2 requires the browser step). A static guard test proves the ban.
- **D2 — Satellite scripts export `main(args): Promise<number>`.** `prepare-briefs.ts`, `finalize-network.ts`, `verify-network.ts`, `assemble-page.ts` get an exported arg-taking main returning the exit code (0/1/2); `if (import.meta.main)` sets `process.exitCode`. Inner `process.exit` calls become thrown errors or returns that preserve today's stderr text exactly (tests assert `POOL_SMELL_FAILED`, `UNMAPPABLE_FINDING`, `PREP_BRIEF_SCHEMA_INVALID`, `reason=unit-over-limit`, `NO_UNITS` strings). Precedent: `verify-variant-plan.ts` (`export function main(args): number` + `process.exitCode`, lines 317/335).
- **D3 — Shared scripts get the same in-process entry.** `batch-lane.ts` exports `main(args)`, and its module-level `execFileSync git rev-parse` (line 55) is replaced by lazy `repoRoot()` per call — required because an in-process call runs in the test process where cwd-resolved git toplevel is the real worktree, not the fixture. `gate-repairs.ts` exports its `emit`/`run-dir`/`write-findings` functions (or `main(args)`) and its `emit`'s `git rev-parse` becomes `repoRoot()`. `pool-smell.ts` already exports `scanPools`; the `POOL_SMELL_FAILED` line format is exported as a formatter so `prepare-briefs` prints identical output without the spawn. `inject-context.ts` wraps its top-level argv dispatch into an exported `run(args)` behind `import.meta.main` so tests can call it in-process.
- **D4 — Tests bind the fixture root in-process; `git init` goes away where nothing spawns.** `setRepoRootOverride(root)` (repo-paths/index.ts:15) bypasses the env/cwd git-checkout guard, and `TAMDOMA_TEST_SPEC_ROOT` still binds `.spec`. Per call: `resetRepoRootCache()` + `setRepoRootOverride` + env pin in try/finally (existing pattern at prepare-briefs.test.ts:443-463, minus `process.chdir`). `git init` stays only in `phase-close.test.ts` and `prepare-briefs-live-plan.test.ts`, whose spawned children need a real checkout; everywhere else it is deleted (45+ spawns).
- **D5 — New test helper `test/run-in-process.ts`.** `runMain(fn, args, {specRoot})` binds repo root + spec root, captures `process.stdout.write`/`stderr.write` and `console.log`/`console.error` into `{code, stdout, stderr}` (precedent: hooks/tests/scan-skill-shape.test.ts:850-860), restores env + caches in finally. All converted call sites use it. One helper file, not per-file duplication.
- **D6 — Runner-reporting decision (criterion 4): keep one case per reporting rule.** Evidence: `dev-build-astro/verification-gates.json` lists the `verify-*` scripts as blocking gates consumed by `posttool/skill-completion.ts`; `subroutines/phases/post-build-gate.md:182` runs them in file order during the skill's build-verify, so agents run the runner scripts as a product verify step, not test-only machinery. Keep: one D4 case (a corrupted fixture-root spawn — `verify-route-source-fixtures` is the cheapest at 0.08 s wall) and one D5 case rewritten as a scratch `package.json` running `bun run --sequential --no-exit-on-error alpha beta` over stub scripts (no real lane), plus the static assertion that `test:redirect-continuity` composes with `bun run --sequential --no-exit-on-error`. Delete: every other D4/D5 case (all spawn `--self-test` or real lanes), `pitch-motion-mount.test.js` (`--self-test` spawn; same rule proven), `diagnostic-retention.test.ts` (spawns `test:e2e:` lanes). Dropped-coverage line for diagnostic-retention goes in the report.
- **D7 — Deletions and lane removals outside the satellite dir.** `selftest-aggregation.test.ts` deleted (its four per-script aggregation tests duplicate the kept D4 rule; each gate lane still runs the real `--self-test` green path) + `test:analytics-selftest-aggregation` removed from package.json and `framework:verify:rest-b`. `variant-review-shared-browser.test.ts` deleted (spawns `--self-test`); `runner-aggregation.test.ts` deleted (spawns `bun test`; bun:test failure aggregation is test-runner machinery, cut list A4); the identical `test-verify/test/runner-aggregation.test.ts` is deleted for the same reason; `test-audit-satellite-network/test/fixture-reporting.test.ts` is deleted (three `bun run-fixtures.ts --selfcheck` lane reruns asserting the runner's own failure printing — A4 again; `run-fixtures.ts`'s `--selfcheck` argv literals are non-spawn and stay). `test:content-prep-live-plan` lane removed — dead lane, in no verify chain, and its file already runs inside `test:satellite-content`. `mpa-navigation/run.js` drops the `astro check` step (criterion 2) and the `nonindexable-archetypes`/`mockup-prefix` `--self-test` gates (banned literal; both covered by their own lanes `test:nonindexable-archetypes`, `test:mockup-prefix` in the same verify run); the `.astro` stale-types cleanup stays (it protects `astro build` config load).
- **D8 — CLI smoke picks (criterion 3).** `prepare-briefs`: `prepare-briefs-live-plan.test.ts` stays a real CLI run (it is the live-pipeline boundary). `finalize-network`: one existing test in `finalize-network.test.ts` keeps `Bun.spawnSync`. `verify-network`: one existing test in `verify-network.test.ts` keeps `Bun.spawnSync`. `assemble-page`: one existing test keeps it. `batch-lane`: `phase-close.test.ts`'s `runSync` keeps it. Every other spawn of these scripts becomes `runMain`.
- **D9 — Remaining `test:satellite-content` spawns.** `content-batch-negative.test.ts` converts PREP/ASSEMBLE/FINALIZE/VERIFY spawns to `runMain` (scrubbed-env case deletes `process.env[BANNED_ENV_API_KEY]` in-process with restore). `page-kind-brief-fields.test.ts` converts PREP; its `inject-context` run keeps the CLI (only asserted external boundary for inject output). `readable-outbound-links-e2e.test.ts` converts `assemble`/`verify` to `runMain`; `renderAssembled` is already in-process. `prepare-briefs-live-plan.test.ts` stays CLI. Projected lane CPU after conversion ≈ 15-18 CPU-s; if the measure still exceeds 20, prune further spawn sites inside the same files before considering test merges.
- **D10 — Docs: none affected.** AREA/SKILL docs do not name the deleted files, lanes or the `astro check` step; `post-build-gate.md` names fixture coverage paths that are untouched.

## Read-first

- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`setRepoRootOverride`, `resetRepoRootCache`, `TEST_SPEC_ROOT_ENV`)
- `.claude/skills/_shared/scripts/{batch-lane,gate-repairs,pool-smell,inject-context}.ts`
- `.claude/skills/write-satellite-content/scripts/{prepare-briefs,finalize-network,verify-network,assemble-page}.ts`
- `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts:299-335` (exported main pattern)
- `.claude/hooks/tests/scan-skill-shape.test.ts:845-865` (stdio capture pattern)
- `.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js`, `mpa-navigation/run.js`
- `.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts`, `.claude/skills/test-verify/test/runner-aggregation.test.ts` (deletion targets)
- `.claude/skills/dev-build-astro/verification-gates.json`, `subroutines/phases/post-build-gate.md:182`
- `package.json` lines 71-75, 103, 123, 171-172, 190, 197

## Interfaces needed

- `prepare-briefs.ts` / `finalize-network.ts` / `verify-network.ts` / `assemble-page.ts`: `export async function main(args: string[]): Promise<number>` (assemble-page may stay sync); internal exits throw typed errors carrying the code.
- `batch-lane.ts`: `export async function main(args: string[]): Promise<number>`; all `REPO` uses resolve `repoRoot()` at call time.
- `gate-repairs.ts`: exported emit entry callable with `(findingsPath, repairsPath)` or `main(args)`; `repoRoot()` instead of `execFileSync git`.
- `pool-smell.ts`: exported failure-line formatter (or reuse existing `PoolSmellFailure` and compose the line at the call site).
- `inject-context.ts`: `export function run(args: string[]): number`.
- `test/run-in-process.ts`: `runMain(main: (args: string[]) => Promise<number> | number, args: string[], opts: { specRoot: string }): Promise<RunResult>` binding override + env + captured stdio. BANNED_ENV_API_KEY scrubbing supported via an `env`-delete option or by the caller mutating `process.env`.

## Waves

- **W1 — U1:** writes `no-test-respawn.test.ts` (guard, committed red-first alone) and `test/run-in-process.ts` (helper). Owns both new files.
- **W2 — U2:** refactors `batch-lane.ts` + `gate-repairs.ts` + `inject-context.ts` (D3). **U3:** refactors `assemble-page.ts` (D2). **U4:** deletions + lane/table edits (D6, D7): `runner-reporting/` rewrite, `selftest-aggregation.test.ts`, `variant-review-shared-browser.test.ts`, `runner-aggregation.test.ts`, `run.js`, `package.json`.
- **W3 — U5:** `prepare-briefs.ts` in-process internals (D2: smellGate→`scanPools`, fitRegroup/create→`batch-lane main` via runMain-style capture or direct exported calls, exits→throws). **U6:** `finalize-network.ts` (batch-lane sync→in-process). **U7:** `verify-network.ts` (gate-repairs emit→in-process).
- **W4 — U8:** `prepare-briefs.test.ts` conversion (D4/D5/D8). **U9:** `assemble-page.test.ts` + `readable-outbound-links-e2e.test.ts`. **U10:** `content-batch-negative.test.ts` + `page-kind-brief-fields.test.ts`.
- **W5 — U11:** `verify-network.test.ts` + `finalize-network.test.ts` (each keeps its one CLI smoke).
- **W6 — U12:** verification pass: all proof commands, report fills criterion-4 evidence and coverage mapping, CPU before/after recorded.

Dependencies: W3 needs W2's exported mains; W4/W5 need W1 helper + W3 scripts; U9/U10 also need U5–U7 scripts they call. Owned paths are disjoint within every wave.

## File/criterion checklist

| File | Change | Criterion |
|---|---|---|
| `write-satellite-content/test/no-test-respawn.test.ts` | new static guard | 1, 2, 3 |
| `write-satellite-content/test/run-in-process.ts` | new helper | 5 |
| `scripts/prepare-briefs.ts` `finalize-network.ts` `verify-network.ts` `assemble-page.ts` | exported `main(args)`, internal spawns→in-process | 3, 5 |
| `_shared/scripts/batch-lane.ts` `gate-repairs.ts` `inject-context.ts` | exported entries, lazy `repoRoot()` | 3, 5 |
| `test/prepare-briefs.test.ts` `verify-network.test.ts` `finalize-network.test.ts` `assemble-page.test.ts` `content-batch-negative.test.ts` `readable-outbound-links-e2e.test.ts` `page-kind-brief-fields.test.ts` | `runMain` conversion, `git init` removed | 3, 5 |
| `test/prepare-briefs-live-plan.test.ts` | unchanged (kept CLI smoke) | 3 |
| `test/phase-close.test.ts` | unchanged (kept batch-lane CLI smoke, spawned hooks need git root) | — |
| `dev-build-astro/test/runner-reporting/` | rewrite to D6 kept cases | 1, 4 |
| `dev-build-astro/test/mpa-navigation/run.js` | drop `astro check` + 2 `--self-test` gates | 1, 2 |
| `arch-create-analytics-config/test/selftest-aggregation.test.ts`, `test-audit-design-impeccable/test/variant-review-shared-browser.test.ts`, `write-satellite-content/test/runner-aggregation.test.ts`, `test-verify/test/runner-aggregation.test.ts`, `test-audit-satellite-network/test/fixture-reporting.test.ts` | delete | 1 |
| `package.json` | remove `test:analytics-selftest-aggregation`, `test:content-prep-live-plan`; update rest-b | 1 |

Docs: no agent or human doc affected (D10).

## Verification

| Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1, 2 (static part), 3 | `akrogon run-check --name 'no-test-respawn' -- bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` | banned spawn literal reintroduced; missing CLI smoke; `astro check` back | seconds | any scanned-file edit |
| 2 (live part) | `akrogon run-check --name 'mpa-navigation' -- bun run test:mpa-navigation` | build/browser/gate regression without astro check | minutes | run.js or fixture edits |
| 3 | `akrogon run-check --name 'satellite-content' -- bun run test:satellite-content` | a converted in-process call diverging from CLI behavior | minutes | script or test edits |
| 4 | report lines (verification-gates.json evidence) + `akrogon run-check --name 'sb-runner-reporting' -- bun run test:sb-runner-reporting` | kept cases broken | seconds | runner-reporting edits |
| 5 | `akrogon run-check --name 'satellite-cpu' -- bash -c 'TIMEFORMAT="%U %S"; { time bun run test:satellite-content >/dev/null 2>&1; } 2>&1 \| tail -1 \| awk "{exit !(\$1+\$2<=20)}"'` (the awk reads user+sys seconds) | lane over 20 CPU-s | minutes | lane edits |
| cheap | `akrogon run-check --name 'cheap' -- bash -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && akrogon guard own-modules && bun run framework:verify:cheap'` | lane removal/typecheck drift | minutes | any edit |

Every proof command uses existing runners (`bun test`, `bun run`, `time`, `akrogon run-check`). No new proof machinery.

## Planned test (committed red-first)

`no-test-respawn.test.ts` — intended red now: `selftest-aggregation.test.ts`, `pitch-motion-mount.test.js`, `variant-review-shared-browser.test.ts`, both `runner-aggregation.test.ts` files, `fixture-reporting.test.ts`, `runner-reporting/*.test.*` and `mpa-navigation/run.js` all carry banned spawn literals on main (`--self-test`, `--selfcheck`, `test:` lanes, `bun test` argv, `astro check`). Failing output recorded below.

Red output (baseline run via `akrogon run-check --name 'no-test-respawn'`):
```
(fail) no banned literal inside any spawn call — 17 hits:
  selftest-aggregation '--self-test'; diagnostic-retention 'test:e2e:${lane}';
  pitch-motion-mount '--self-test' x2; runner-reporting.test.js '--self-test'
  plus runBunScript lanes 'test:motion-coverage', 'test:sitemap-finalizer',
  'test:redirect-continuity' x2; variant-review-shared-browser '--self-test';
  fixture-reporting '--selfcheck' x3; both runner-aggregation files 'test' argv;
  mpa-navigation/run.js 'astro check' arg list (separate case).
5 pass, 2 fail, 7 tests.
```

The criterion-3 cases already pass (the CLI smoke sites exist); they flip red only if a smoke spawn is removed without replacement.

## Implementation notes

- 2026-10-14 (check.fix, review-B F1): **D6 corrected — the runner is test-only machinery; `runner-reporting/` and `test:sb-runner-reporting` are deleted.** D6's evidence was wrong: `verify-route-source-fixtures.js` is not in `dev-build-astro/verification-gates.json`, takes no project argument, and `post-build-gate.md:101` names it fixture coverage for Check 24; lane `test:sb-route-source` (package.json:96, inside `framework:verify:rest-a`) is its only runner. The retained D4 case re-ran that lane's executable inside a test (violating criterion 1) and the D5 case tested Bun's own `--sequential --no-exit-on-error` reporting (cut list A4). Under the brief's conditional rule the tests are deleted; `test:redirect-continuity`'s chain composition stays live in every `framework:verify` run. Verification row 4 becomes report lines only; criterion 4's evidence is the caller trace above.
