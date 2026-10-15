# Plan: bounded-lane-ownership

Debate: off (`state.yaml` `debate: "no"`). Synthesized directly from brief and design.

## Evidence gathered this pass

- `computeReadSets` at AKROGON_BASE (`7bb07e957`) does not crash in this worktree but crashes in the registered checkout: `TypeError: seg.rel.startsWith is not a function` at `test-changed-reads.ts:860` via `scanConsts:556`, exactly the chart report. Root cause found and reproduced: a bare call to a `Object.prototype` method name (the vendored `toLocaleString(number4, options.locale, localeOptions)` in `emdash-kit/site/node_modules/wrangler/wrangler-dist/cli.js`) passes `JOIN_BASE_FUNCS[head]`'s plain-object lookup, returns `Object.prototype.toLocaleString` as `base`, and `concatRes` receives `{t:'under', rel: <function>}`. Crash is environment-dependent: it fires only when the scanned closure includes the vendored file (fixture `node_modules` installed).
- With the crash past, the four lanes the chart called bounded resolve `repoAll` in this worktree: `existsSync(path.join(cur, '.git'))` inside `assertOutsideGitRepo` in `.claude/skills/_shared/libraries/fixture-install/index.mjs`. `cur` is a const aliased to param `start` then reassigned in a loop; `readArg`'s deferral test (`owner.params.some` direct mention) never sees the param, so the eager `path.join(unknown,'.git')` becomes `under:''`→`punder:''`→repoAll. In a non-worktree checkout it instead claims `.git/` — same defect, different environment.
- After applying the two fixes below on a patched copy, all six lanes resolve bounded on this base (probe output recorded under D2).
- `hooks:verify-mojibake` genuinely reads `.claude/workflow/` and `.claude/skills/` recursively at runtime (`scan-mojibake.ts:9-11` `TARGET_DIRS`), which the resolver cannot see (`for...of` element binding is out of resolver scope), so its ownership folders must cover that real scope.
- `run-test-changed.test.ts` is executed standalone (`bun test ./.claude/workflow/scripts/run-test-changed.test.ts`); no `checks` lane runs it. `.claude/workflow/` paths are unaccounted by ownership/map, so `test_changed` on this leaf correctly runs the full `framework:verify:core`.
- Registered checkout's `test-changed-paths.json` is newer than this base (main is 7 commits ahead); `--write` must regenerate against this worktree's package.json.

## Decisions

D1. Fix the crash with own-property guards on the two function-name tables, not a try/catch or a `.startsWith` guard. In `resolveExpr`, replace `JOIN_BASE_FUNCS[head]` with `Object.hasOwn(JOIN_BASE_FUNCS, head)` and `DIR_FUNC_PATHS[head] !== undefined` with `Object.hasOwn(DIR_FUNC_PATHS, head)`. This removes the whole class: any `Object.prototype` member (`toLocaleString`, `toString`, `valueOf`, `hasOwnProperty`, `constructor`, ...) used as a bare call head resolves `unknown` like every other unrecognized callee instead of a function-typed `rel`/`base` that crashes `concatRes` or `path.posix.dirname`.

D2. Fix deferred param resolution through const chains. Add one helper `paramRefs(expr, owner, env)` that walks identifiers of `expr` through `scan.env` bindings (bounded depth, cycle-safe) and returns the owner params reached. Use it in `readArg`: when `params.size > 0`, defer on `unknown`/`pbound`/`root`/`under`/`punder` (uncertain results); `path`/`external`/`notpath` stay eager. Use it in `bindDeferred` to compute `exprParams`. Consequence verified on the patched copy: `existsSync(path.join(cur,'.git'))` defers, binds `start`→`external`, records `external`; `createFixtureRoot(sourceDir)`'s `cpSync` defers and binds per call site. All six lanes resolve bounded:

```text
test:emdash-kit            repoAll=true  (genuine repo-root reads; stays "always")
hooks:verify-mojibake      bounded       dirs: .claude/hooks/tests/
validators:verify-motion-vocabulary-fixtures  bounded  dirs: .claude/skills/_shared/libraries/motion-vocabulary/
test:motion-probe          bounded       dirs: []
test:e2e:emdash-kit        bounded       dirs: fixture-install/, dev-build-astro/test/emdash-kit/
test:e2e:hero-small-h1     bounded       dirs: dev-build-astro/test/hero-small-h1/
test:version-migration     bounded       dirs: fixture-install/, dev-build-astro/test/{emdash-kit/site,version-migration}/
```

D3. `test:emdash-kit` keeps `"always"`. It genuinely reads the repo root (`path.join(repoRoot, directory)` in `cold-install.test.ts`), and the brief scopes de-always to the six named lanes, `test:emdash-kit` not among them. Do not widen scope.

D4. Ownership entries (resolver-derived plus the reads ownership exists to cover that the resolver cannot see — symlink targets, spawned engine, recursive runtime scans):

```json
"hooks:verify-mojibake": [".claude/workflow/", ".claude/skills/", ".claude/hooks/"],
"validators:verify-motion-vocabulary-fixtures": ".claude/skills/_shared/libraries/motion-vocabulary/",
"test:motion-probe": [
  ".claude/skills/test-audit-design-impeccable/",
  ".claude/skills/_shared/libraries/static-http.mjs",
  ".claude/skills/_shared/libraries/page-measure.mjs",
  "integrations/lens/mockup-types.ts"
],
"test:e2e:emdash-kit": ".claude/skills/dev-build-astro/",
"test:e2e:hero-small-h1": [".claude/skills/dev-build-astro/", ".claude/skills/design-create-compositions/"],
"test:version-migration": ".claude/skills/dev-build-astro/"
```

Rationale per lane: mojibake recursively reads `.claude/workflow/`+`.claude/skills/` at runtime, plus its own `.claude/hooks/` file; motion-probe's fixture copies all of `test/` and symlinks `kit/` under `test-audit-design-impeccable`, and its spawned engine `kit/scripts/lib/motion-probe.mjs` (spawn() arg, invisible to the resolver) imports `_shared/libraries/static-http.mjs`, `page-measure.mjs`, and transitively `integrations/lens/mockup-types.ts` — covered as file-level ownership entries; e2e:emdash-kit spec imports `kit/emdash/` and copies `test/emdash-kit/site`; hero-small-h1 copies the whole `dev-build-astro` skill and symlinks `design-create-compositions`; version-migration copies its test dir and runs `dev-build-astro/scripts/migrate-to-baseline.js` per fixture.

D4 correction (check.review F1, both seats): the original `test:motion-probe` entry covered only the skill dir and missed the spawned engine's shared imports, violating criterion 2 and the breadth lock. `loadOwnership`/`selectionForChanges` accept file paths as ownership entries (exact match; `/`-suffixed entries stay directory prefixes) for exactly this spawned-engine class.

D5. Regenerate `test-changed-paths.json` with `bun run test:changed-paths:write` in the worktree after the resolver fix, commit the regenerated map, and confirm `bun run test:changed-reads` is green. Do not hand-edit the map.

D6. No change to `run-test-changed.ts` selection logic (design: conservative unknown-path selection stays). No for-of element binding, no `fileURLToPath` handling: not needed for the six lanes' boundedness and out of the leaf's scope; their gaps are covered by D4 ownership.

D7. Serial-solo run: tests land first (U1), then the resolver fix (U2), then ownership+map (U3). Every wave holds one unit by prerequisite order, so A implements the plan itself per implement-issue's serial-solo rule.

## Read-first

- `.claude/workflow/scripts/test-changed-reads.ts` — resolver: `readArg`/`deferredReads` (~:629), `paramDomains`/`bindDeferred` (~:430-495), `resolveExpr` call branch (~:718-733), `combineRes`/`concatRes` (~:845-912), `checkPathsFile`/`expectedPathMap` (~:960-1010).
- `.claude/workflow/scripts/run-test-changed.ts` — `scriptOwnership`/`keyMatches`/`selectionForChanges` (~:84-140, 280-390); do not edit.
- `.claude/workflow/scripts/run-test-changed.test.ts` — fixture patterns (`mkRepo`/`mkRepo2`, `fixtureScripts`, existing `computeReadSets`/`checkPathsFile`/`selectionForChanges` tests ~:300-560).
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — the `assertOutsideGitRepo`/`hasLockfile`/`createFixtureRoot` param chains.
- `.claude/hooks/tests/scan-mojibake.ts` — `TARGET_DIRS` real read scope.
- `issues/chart/test-cost/forks/always-floor.md` — locked order and the breadth lock.

## Units

### Wave 1 — U1 (planned tests, commit before product code)

Owns: `.claude/workflow/scripts/run-test-changed.test.ts`

Add cases to the existing `describe('test-changed shared-file selection and reference check')` block:

- T1 (C1): `mkRepo2` fixture; overwrite `dev-cf-pages-deploy/scripts/check.ts` with `const n = toLocaleString(a, b, c); const m = valueOf(x);` (bare Object.prototype-name calls); `computeReadSets` must not throw and `test:suite-pages` must not resolve `repoAll`.
- T2 (C1): real package.json `computeReadSets` does not throw and each of the six named lanes resolves `repoAll === false`.
- T3 (C2): real `selectionForChanges` with real scripts/ownership/pathMap — negative: a change to `.claude/skills/_shared/libraries/ahrefs-client/index.ts` selects none of the six (ahrefs is `test:ahrefs-client`'s mapped key); positive: `.claude/skills/test-audit-design-impeccable/x.ts` selects `test:motion-probe`, `.claude/skills/_shared/libraries/motion-vocabulary/x.ts` selects `validators:verify-motion-vocabulary-fixtures`, `.claude/skills/design-create-compositions/x.ts` selects `test:e2e:hero-small-h1`, `.claude/workflow/foo.md` selects `hooks:verify-mojibake`, `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` selects `test:version-migration` and `test:e2e:emdash-kit`.
- T4 (C3): real `checkPathsFile` against the real pathMap with one regenerated key for `test:motion-probe` dropped produces a violation naming `test:motion-probe`.

Commit message trailer: `Test-Change: .claude/workflow/scripts/run-test-changed.test.ts gains resolver-crash, bounded-lane selection and map-miss cases for bounded-lane-ownership`.

### Wave 2 — U2 (resolver fix)

Owns: `.claude/workflow/scripts/test-changed-reads.ts`

- D1 own-property guards on `JOIN_BASE_FUNCS` and `DIR_FUNC_PATHS` lookups.
- D2 `paramRefs` helper + `readArg` deferral set + `bindDeferred` `exprParams`.
- Prerequisite: U1 (reds observed). Makes T1/T2 green.

### Wave 3 — U3 (ownership + map)

Owns: `.claude/workflow/scripts/test-changed-ownership.json`, `.claude/workflow/scripts/test-changed-paths.json`

- D4 six ownership entries; D5 `--write` regen; verify `bun run test:changed-reads` green. Makes T3/T4 green.
- Prerequisite: U2.

## Criterion → proof

| # | Done-criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Resolver resolves test:emdash-kit without crashing | `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` (T1, T2) | `concatRes`/`dirname` TypeError on prototype-name call heads | seconds | test file or resolver edit |
| 2 | Untouched reads → not selected; touched read → selected | `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` (T3) | selection drift, ownership holes | seconds | ownership/paths/resolver edit |
| 3 | Reference check fails when a lane's map misses a file it reads | `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` (existing stale-map test + T4) | silent map drift | seconds | paths.json or read sets change |
| 4 | `test_changed` and `cheap` pass | `akrogon run-check --name 'test_changed' -- ...` and `--name 'cheap' -- ...` (checks commands) | any leaf regression | hours (test_changed runs full `framework:verify:core` here since `.claude/workflow/` is unaccounted) | any code change on the leaf |

Check status this pass: `cheap` ran green (all lines `Done in ...`). `test_changed` was submitted twice via `akrogon run-check`; both invocations queued on the admission cap (`anon+shmem ~62 GiB >= 48 GiB`, box saturated by sibling leaf runs — the recorded state is environmental admission, not a leaf failure). The criterion stands for the implement/merge phases where `test_changed` must pass.

No new proof machinery; every proof is a `bun test` invocation or an existing check command. Slow-run note: `test_changed` on this leaf selects all leaf scripts (`.claude/workflow/` unaccounted → select-all → `framework:verify:core`, ~13 min plus e2e lanes); restart boundary is the single `akrogon run-check` invocation.

## Intended-red record

Observed `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` before product code: 25 pass, 4 fail — exactly the four planned tests.

- T1 red: `TypeError: seg.rel.startsWith is not a function. (In 'seg.rel.startsWith(SEG)'...)` at `concatRes` (`test-changed-reads.ts:860:29`) via `scanConsts:556` — the real crash signature.
- T2 red: `error: test:motion-probe — Expected: false, Received: true` at the `repoAll` assertion (the four lanes resolve repoAll at base).
- T3 red: the unrelated ahrefs change returned the full ~140-leaf selection list because the six lanes are still `"always"` (selection asserted `not.toContain` for each).
- T4 red: `error: no map key lists test:motion-probe` — no key covers the lane while it is `always`. Turns green when T4's `key` resolves after the D5 regen.

## Docs

No agent or human doc is affected: no doc enumerates the ownership entries, the resolver internals, or the map (grep over `.claude/`, `docs/` for `test-changed` finds only the scripts and this leaf's issues).
