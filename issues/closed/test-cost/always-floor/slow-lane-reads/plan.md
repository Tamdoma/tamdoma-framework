# Plan: slow-lane-reads

Debate: off (`state.yaml` `debate: "no"`). Synthesized directly from brief and design.

## Evidence gathered this pass

Probed `computeReadSets` at AKROGON_BASE (`8e93f3da2`) with an instrumented copy of `test-changed-reads.ts` (debug copy discarded; never touched the repo file). Per-lane verdicts:

- `test:playback-probe` — **bounded today**. dirs: `.claude/hooks/tests/fixtures/mockup-video/`, `.claude/skills/_shared/libraries/`, `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/`. Config-only conversion.
- `test:variant-parity` — repoAll from exactly two reads: `existsSync(file)`/`readFileSync(file)` at `verify-variant-parity.ts:63,68`. Owner is `undefined` because `scanFuncs`' post-params `[^{;]*` lands the brace inside the `: Promise<{...}>` return annotation, so `serve`'s registered body ends early and the createServer callback reads never defer to `serve`'s `rootDir` param. Resolver-limit, not repo-wide.
- `test:variant-review` — repoAll from owner misattribution: `realpathSync(absoluteRoot)` in `readMockupDependencies` (`mockup-dependencies.ts:50`) attributed to `mapMockupReferences` (whose span runs to EOF — `parenGroup` counts `}` inside its many regexes' quote-neighboring strings), plus `resolveAssignmentsPath`'s `inDir`/`derived` (`active-set.ts:62,67`) and `join(dir, '_variant-review', 'summary.json')` (`check-refine-freshness.ts:63`) reading through param bases the resolver loses.
- `test:render-satellite` — repoAll from fixture-path expressions at module/test-callback top level: `join(siteDir(root,"site-1"),...)` (`run-render-sites.test.ts`), `join(net.artifactRoot,...)`, `join(siteRoot,...)`, `personaPath`, `photosPath`, `recordPath`. Bases are anonymous-callback params or call results (`siteDir`, `siteRoot`, `makeRepo`-shaped fixture objects) that resolve `unknown`, so `join(unknown,'lit')` → `under ''` → repoAll. Reads themselves are temp-fixture paths, not repo paths.
- `test:satellite-content` / `test:satellite-network` / `test:audit-satellite-network` — same class at scale: `repo.control`/`repo.artifact` members (`RepoFixture` from `makeRepo()`, mkdtemp-rooted), `join(snapshotRoot,...)` (`deployedSnapshotRoot` over `networkControlRoot`), `join(networkRoot,...)` (`networkArtifactRoot` over `resolveInRepo('seo','satellite-network',id)`), `tempRoot`-based reads. All fixture/temp or runtime-artifact paths; none proven repo-wide.

RepoAll producers confirmed: only `under ''`/`punder ''` (unknown base + concrete-but-nonexistent suffix), `root`, and `pbound` reach repoAll; `under 'x/y'` with a missing prefix and `UNKNOWN` fall to the bounded union fallback. `.claude/` and `node_modules/` appear as claimed dirs for the satellite lanes (map keys will carry them; `node_modules/` is gitignored and inert).

No credentials needed: `env: []`, `akrogon status` shows no `Missing:` lines.

## Decisions

D1. Extend the resolver (`test-changed-reads.ts`) in place — same pattern as bounded-lane-ownership. Four scoped fixes:

- **D1a quote-safe span tracking.** `parenGroup` and `topLevelIndices` decrement depth on `}` inside `'...'`/`"..."` strings and mis-track `${}` frames. Move both to a single stack that treats `'`, `"`, `` ` `` as opaque until their closer and pushes a `${` frame for template expressions (nested `()[]{}` inside `${}` handled by normal push/pop; `}` closes the innermost open frame). Removes the owner-misattribution class (`siteFixtureHtml`, `mapMockupReferences`) and wrong arg-group slicing.
- **D1b return-annotation braces.** After a function's param `)`, scan the annotation text; a `{...}` group followed by the real body `{` (or `;`/`=`/`:` continuation) is annotation, not body. Fixes `serve`'s registered span and restores deferral of `file`.
- **D1c anonymous callback FuncDefs.** Register `(...args) => {` / `async (...) => {` bodies and named-method bodies as FuncDefs (synthetic name is fine; only params+span matter) so param-reaching reads defer instead of resolving eager-`repoAll`. Deferred reads whose param has no in-closure call site keep today's `UNKNOWN → union fallback` (bounded).
- **D1d return/member resolution for fixture helpers.** In `resolveExpr`'s call branch: (i) an unrecognized call propagates `external` when any argument resolves `external` (fixes `resolve(root)`, `realpathSync(mkdtemp...)`); (ii) for a callee whose FuncDef is visible in the scanned closure, resolve the callee's single top-level `return` expression (or the return of a single-expression arrow body) with args bound to params, depth-capped at 4, cycle-guarded — covers `siteDir(root,id)`, `networkArtifactRoot(id)`, `deployedSnapshotRoot(...)`; (iii) member access `expr.field` on a result that is a resolved object literal / `Object.freeze({...})` binds the field's expression — covers `repo.artifact`, `net.artifactRoot`.

D2. Keep the conservative wall: `root`, `pbound`, `under ''`, `punder ''` still record `repoAll`; `UNKNOWN` still takes the union fallback. No `for..of` element binding, no `fileURLToPath`, no spawn-argument introspection — same exclusions as bounded-lane-ownership D6; resolver-invisible reads are covered by D4 ownership.

D3. Conversion gate per lane: after D1, recompute `computeReadSets` on real `package.json`. A lane converts iff its `ReadSet.repoAll === false`; then write its ownership entry (D4) and regenerate the map (D5). A lane still `repoAll` stays `"always"` and the implementation report names the surviving source expression(s) per done-criterion 2 — `verify-variant-parity.ts:63` `file` under `serve(rootDir)` (argv/`opts` mode) is the standing candidate if deferral binds to an unbounded domain.

D4. Ownership entries name only resolver-invisible roots: each lane's skill/test dir plus spawned/runtime roots. Predicted:

```json
"test:playback-probe": ".claude/skills/test-audit-design-impeccable/",
"test:variant-parity": ".claude/skills/dev-build-astro/",
"test:variant-review": [".claude/skills/test-audit-design-impeccable/", ".claude/skills/design-create-mockup/"],
"test:render-satellite": [".claude/skills/dev-render-satellite/", ".claude/workspaces/seo/satellite-network/", "seo/"],
"test:satellite-content": [".claude/skills/write-satellite-content/", "seo/"],
"test:satellite-network": [".claude/workspaces/seo/satellite-network/", "seo/"],
"test:audit-satellite-network": [".claude/skills/test-audit-satellite-network/", "seo/"]
```

`seo/` is the `resolveInRepo('seo','satellite-network',...)` runtime-artifact root the satellite lanes read under test: untracked, so it can appear in `ls-files --others`; listing it is honest breadth, never a selection driver in a clean tree. Resolver-visible reads stay out of ownership (the paths map carries them).

D5. Regenerate `test-changed-paths.json` only via `bun run test:changed-paths:write` after D1, then confirm `bun run test:changed-reads` green. Never hand-edit. D1 changes every leaf's computed set, so a wide regen diff is expected and required.

D6. Serial-solo run: U1 (tests) → U2 (resolver) → U3 (ownership + map + report) are strictly ordered; A implements per implement-issue's serial-solo rule.

D7. Report artifact: `implementation/report.md` carries the per-lane verdict table (converted / kept-always + named expression + evidence line) so criterion 2's report obligation lives in one place.

## Read-first

- `.claude/workflow/scripts/test-changed-reads.ts` — `parenGroup` (:153), `topLevelIndices` (:113), `scanFuncs` (:498), `readArg`/`bindDeferred`/`paramDomains` (:424-505), `resolveExpr` call branch (:718+), `concatRes`/`record` (:300-345, :790+).
- `.claude/workflow/scripts/run-test-changed.ts` — `scriptOwnership`/`keyMatches`/`selectionForChanges`; do not edit.
- `.claude/workflow/scripts/run-test-changed.test.ts` — `mkRepo`/`mkRepo2`/`fixtureScripts`, existing reference-check tests (~:306-560); new cases extend this file.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveInRepo`/`rootSpecDir`/`claudeDir` semantics behind `JOIN_BASE_FUNCS`/`DIR_FUNC_PATHS`/`ROOT_FUNC_NAMES`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` + `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — fixture-root and helper shapes D1d must bind.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (`makeRepo`/`RepoFixture`), `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (`siteDir`/`RUNS`), `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (`serve`) — per-lane driver shapes.
- `issues/open/test-cost/always-floor/bounded-lane-ownership/plan.md` — conversion recipe this leaf repeats.

## Interfaces

Existing, reused unchanged: `computeReadSets(scripts, repoRoot): Map<string, ReadSet>`, `expectedPathMap`, `checkPathsFile`, `loadOwnership`, `selectionForChanges`, `loadPathMap`. D1 adds no exported surface — internal scanning changes only.

## Units

### Wave 1 — U1 (planned tests, commit before product code)

Owns: `.claude/workflow/scripts/run-test-changed.test.ts`

Before writing assertions, run a patched-copy probe of D1 (copy `test-changed-reads.ts`, apply D1a-D1d, recompute the seven lanes) to fix the converted set; the probe file lives outside the repo and is deleted after.

Add cases to `describe('test-changed shared-file selection and reference check')`:

- **T-resolve**: real `package.json` `computeReadSets`; every converted lane asserts `repoAll === false`. Red today: six of seven resolve `repoAll`.
- **T-select**: real `selectionForChanges` against real ownership/pathMap: `docs/reference-index.md` alone selects none of the converted lanes (negative); one owned path per lane selects it (positive, e.g. `.claude/skills/test-audit-satellite-network/x.ts` → `test:audit-satellite-network`, `.claude/workspaces/seo/satellite-network/test/x.ts` → `test:satellite-network`, `.claude/skills/write-satellite-content/test/x.ts` → `test:satellite-content`, `.claude/skills/dev-render-satellite/test/x.ts` → `test:render-satellite`, `.claude/skills/design-create-mockup/scripts/x.ts` → `test:variant-review`, `.claude/skills/dev-build-astro/test/x.ts` → `test:variant-parity`, `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/x.mjs` → `test:playback-probe`). Red today: all seven are `always`.
- **T-mapmiss**: `checkPathsFile` with a converted lane removed from one of its real map keys yields a violation naming it. Red today: no key lists them.
- **T-resolver fixtures** (mkRepo2, per D1 fix): a `}`-inside-string between a `broken()` def and a param-bound reader defers correctly (D1a); a `): Promise<{...}>` annotated function's reads defer to its param domain (D1b); `existsSync(join(helper(mkdtempSync(join(tmpdir(),'x-'))),'lit'))` where `helper` returns its arg records no repo read (D1d-i/ii); `obj.field` member resolution (D1d-iii). Red today: each fixture currently resolves `repoAll` or claims a wrong union dir.

Commit trailer: `Test-Change: .claude/workflow/scripts/run-test-changed.test.ts gains slow-lane boundedness, selection, map-miss and resolver-fixture cases for slow-lane-reads`.

### Wave 2 — U2 (resolver)

Owns: `.claude/workflow/scripts/test-changed-reads.ts`. Prerequisite: U1 (reds recorded).

Apply D1a-D1d minimal-diff. Keep D2 semantics: no repoAll relaxation. `bun run test:changed-reads` may go red only on `repoAll`-violation lines for lanes still `"always"`; fix ordering with U3's ownership flips.

### Wave 3 — U3 (ownership + map + report)

Owns: `.claude/workflow/scripts/test-changed-ownership.json`, `.claude/workflow/scripts/test-changed-paths.json`, `implementation/report.md` (leaf folder). Prerequisite: U2.

D3 gate per lane → D4 entries for converted lanes → D5 regen → `bun run test:changed-reads` green → write the per-lane verdict table in the report (D7).

## Criterion → proof

| # | Done-criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Converted lane selected by a touched read, skipped by an untouched one | `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` (T-select) | selection drift, ownership holes | seconds | ownership/paths/resolver edit |
| 2 | Per-lane: converted or named repo-wide expression | `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` (T-resolve) + `implementation/report.md` verdict table | silent repoAll retention, missing expression names | seconds | resolver or read-set change |
| 3 | Reference check fails when a converted lane's mapping misses a file it reads | `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` (T-mapmiss + existing stale-map test) | silent map drift | seconds | paths.json or read sets change |
| 4 | `test_changed` and `cheap` pass | `akrogon run-check --name 'test_changed' -- sh -c '...bun run test:changed...'` and `akrogon run-check --name 'cheap' -- sh -c '...bun run framework:verify:cheap...'` (akrogon.yaml commands verbatim) | any leaf regression | test_changed: hours — `.claude/workflow/` unaccounted → select-all → full `framework:verify:core`; cheap: minutes | any code change |

Check status this pass: `bun run test:changed-reads` green; `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` 29 pass baseline green. `TMPDIR` (`/tmp/akr-1000/<uid>/<pane>`) must exist before bun test — created it this pass.

No new proof machinery; every proof is a `bun test` on an existing file or an existing `akrogon run-check`.

Slow-run restart boundaries: unit commits (U1 tests, U2 resolver, U3 config); the single `akrogon run-check test_changed` invocation is the sole long pole — rerun it alone on failure, no re-run of earlier units.

## Intended-red record

U1 probe (patched copy outside the repo, deleted after) fixed the converted set: `test:playback-probe` (already bounded), `test:variant-parity`, `test:variant-review`. The four satellite lanes stay `always` (report names why). D1d is not built: no converted lane needs it, and `test:render-satellite` would still be repoAll through `fileURLToPath` bases that D2 excludes.

Red run at `38ef05f8d` + U1 tests: `akrogon run-check --name slow-lane-red -- bun test ./.claude/workflow/scripts/run-test-changed.test.ts`, exit 1, 27 pass 6 fail.

| Test | Criterion | Red output |
|---|---|---|
| converted slow lanes resolve bounded in the real package.json | 2 | `error: test:variant-parity` Expected: false Received: true |
| converted slow lanes select on their reads and skip unrelated changes | 1 | `unrelated change selected test:playback-probe` |
| reference check names a converted slow lane missing from its map entry | 3 | `error: no map key lists test:variant-parity` |
| param-bound reads defer past brackets in strings, annotations, nesting and shadowed consts | 2 | first fixture (`'}'` in `strip`) Expected: false Received: true; all six fixtures repoAll on base, bounded on the patched copy |

Pre-existing red on the base, not from this leaf: `the six de-always lanes resolve bounded` (`error: test:e2e:emdash-kit` repoAll) and `de-always lanes select on their owned paths` (`unrelated change selected test:e2e:emdash-kit`). Base commit `38ef05f8d` marked `test:e2e:emdash-kit` `always` without updating those two tests.

## Docs

- `test-changed-reads.ts` header comment: update the resolver-capability paragraph if D1 changes stated semantics.
- No agent or human doc found describing resolver internals beyond that header; no other doc affected.
