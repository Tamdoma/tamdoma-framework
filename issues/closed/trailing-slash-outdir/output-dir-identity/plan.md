# Plan: output-dir-identity

Slot A synthesis from `brief.md` and `design.md`. Bug: `output_dir` spelled with a trailing `/` makes `batch-lane.ts` emit `//` unit paths; the unit-outcome reader then re-roots each `//` item path under `output_dir` a second time and reports every finished unit unfinished (#390). Fix: one resolver in `unit-outcomes.ts`, spelling-free comparisons in the readers, normalized-key hashing in `requestIdFor`.

## Read-first paths

- `.claude/skills/_shared/scripts/unit-outcomes.ts` — resolver home; `unitPathOf`, `resolveDeclaredPath`, `requestIdFor`, `evaluateUnits` outputs map.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `resolveOutdir` (line ~87), `loadDeclaredBatches` (`create`/`fit`), `repair`, `emitDeclared` (`create`/`rewrite`).
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `batchItems` rebase (`outdirRel + '/' + path`), `siblingHeroes` page lookup, `batchHandoffJson` `deliverable_dir`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `repoRoot`, `resolveInRepo`, `resolveRepoPathField`, `TEST_SPEC_ROOT_ENV`.
- `.claude/hooks/infrastructure/paths.ts` — re-exports `repoRoot` from the same module (see D7).
- `.claude/hooks/tests/harness/scratch-repo.ts`, `temp-project-root.ts`, `spec-sandbox-preload.ts` — fixture harnesses.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts`, `batch-lane-rewrite.test.ts`, `unit-outcome-consumers.test.ts`, `unit-outcomes.test.ts` — fixture patterns for CLI create/rewrite, seeded attempts, log-facts logs.
- `.claude/skills/write-batch/SKILL.md` — `batch.reads`: create units need `spec_path` + `source_paths` keys; `model`/`effort` pins feed `workerPoolCapacity`.
- `learnings/LESSONS.md` — env/cwd guard lesson 2026-10-10: child CLIs pin `CLAUDE_PROJECT_DIR` to a git-inited scratch root, never in-process env juggling.

## Decisions

- D1 (design: resolver, verbatim): `unit-outcomes.ts` exports `resolveOutputDir(envelopeDir: string, outputDir: unknown): string`. The key is `jqTruthy(outputDir) ? jqRender(outputDir) : ''`; `normalizeOutputDirKey` collapses `/` runs and strips trailing slashes except a whole-key `'/'`. `''` gives `envelopeDir`; `'/'` gives `repoRoot()`; another leading `/` gives `repoRoot() + key` (repo-absolute, the producer rule); anything else `join(envelopeDir, key)`. Result has no `//` and no trailing slash. `batch-lane.ts` `resolveOutdir` delegates to it and its own rule is deleted. The emitted `outdirRel` collapses any remaining single trailing `/` (`'/'` → `''`) at the three derivation sites so `outdirRel + '/' + path` never writes `//`.
- D2 (design: request identity, verbatim): `requestIdFor` hashes `normalizeOutputDirKey(manifest.output_dir)` when it is a string; non-strings pass through `asJson` unchanged, preserving main's id byte-for-byte.
- D3 (design: reader compares resolved paths): `unitPathOf` collapses `\`→`/` and `/` runs in `unit.path` before classification. A leading-`/` `unit.path` is repo-absolute and returns as spelled (collapsed); a host-absolute `unit.path` that exists returns verbatim (host-temp coverage kept); a relative `unit.path` joins under the normalized `output_dir` key (leading `/` → repo-absolute spelling, `''` or relative → `manifestDir`), matching main's return forms so every downstream comparison stays on the same string forms as today.
- D4 (design: readers compare resolved paths): `resolveDeclaredPath` collapses `/` runs in the normalized declared path before the exists-check, so a declared `//` artifact resolves to the same repo-rooted file as its `/` spelling.
- D5 (design: one rule): `evaluateUnits`' log-output rebase reuses the normalized `output_dir` key instead of `outputDir.replace(/\/+$/,'')`; identical for clean keys, correct for slash keys.
- D6 (open question): the two `repoRoot` sources are already one. `hooks/infrastructure/paths.ts` re-exports `repoRoot` from `skills/_shared/libraries/repo-paths`; `unit-outcomes.ts` keeps its existing import, `batch-lane.ts` keeps its direct import. No unification needed.
- D7 (open question): `unitPathOf` keeps both return forms — host-absolute for host-absolute units, repo-absolute (`/x`) for repo-absolute units — because main already returns both and `resolveDeclaredPath` is the single consumer that resolves them. The fixed change is that every spelling of one path normalizes to one of those forms before comparison, not one absolute form.
- D8 (open question): host-absolute coverage stays in `unit-outcomes.test.ts` (`writeManifest` writes `output_dir: <tmpdir>/out` and item paths host-absolute). `create` never produced a working host-absolute round (`resolveOutdir` re-roots leading `/`), so the kept host coverage is the reader's `resolveDeclaredPath` exists-branch, exercised exactly as on main.
- D9 (non-goal): `.claude/workflow/scripts/check-gate-run-receipts.ts:232` holds a third `output_dir` join, but it takes the repo root as a `temp` argument rather than reading `repoRoot()` — a different signature outside the leaf's declared surface. `path.join` already normalizes there, so it produces no `//`. Left untouched.

## Interface

```ts
// unit-outcomes.ts (new export)
export function resolveOutputDir(envelopeDir: string, outputDir: unknown): string;
// internal
const normalizeOutputDirKey: (key: string) => string;
```

`resolveOutdir(envelope, envelopeDir)` in `batch-lane.ts` keeps its signature and delegates.

## Checklist (waves)

| Wave | Unit | Owned paths | Shared test resource | Lands after |
|---|---|---|---|---|
| W1 | U1: tests for criteria 1–6 | `.claude/hooks/tests/output-dir-identity.test.ts` (new), `.claude/hooks/tests/unit-outcomes.test.ts` (extend) | none | — |
| W2 | U2: resolver + readers | `.claude/skills/_shared/scripts/unit-outcomes.ts`, `.claude/skills/_shared/scripts/batch-lane.ts` | none | U1 |

Serial-solo: each wave holds one unit; A implements the plan itself (implement-issue rule).

Docs: no agent or human doc is affected — behavior fix inside the module boundary; SKILL.md contracts unchanged.

Non-goal per D9: `check-gate-run-receipts.ts` untouched. No change to `batch-size-fit.ts` (its joins are clean once `outdirRel` is clean).

## Done-criterion proofs

| # | Observation | Boundary | Before → after | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | `create` on `output_dir: '/.temp/output-dir-identity/out/'` emits handoff JSON where `outputs.deliverable_dir` and every `work.items[].path`/`output_path` contain no `//`. | `bun batch-lane.ts create` CLI in a scratch repo | `/out//pages/u1.md` → `/out/pages/u1.md` | `bun test ./.claude/hooks/tests/output-dir-identity.test.ts -t 'trailing-slash output_dir'` | seconds | unit-outcomes.ts, batch-lane.ts change |
| 2 | That handoff evaluated by the real `evaluateAttempt` after artifacts + a done log exist returns every unit `complete`; `unfinishedUnits` reads both output_dir spellings empty. | `evaluateAttempt`/`unfinishedUnits` spawned under the scratch root | all units `unresolved` → `complete` | `bun test ./.claude/hooks/tests/output-dir-identity.test.ts -t 'unit-outcome reader'` | seconds | unit-outcomes.ts change |
| 3 | `requestIdFor` returns one id for the manifest spelled `out` vs `out/`; the no-slash id equals the literal id computed on the worktree head (`sha256:6d9e1f7ddd126f433b2aa33b01cb234339fab773123d31149628408eefd3f7c0`). | `requestIdFor` export in-process | two ids → one id | `bun test ./.claude/hooks/tests/unit-outcomes.test.ts -t 'request id'` | seconds | requestIdFor change |
| 4 | `rewrite` on the slash manifest emits item paths with no `//` and resolves `sibling_heroes` for the unselected route sibling. | `bun batch-lane.ts rewrite` CLI | `//` item paths → clean; sibling page read resolves | `bun test ./.claude/hooks/tests/output-dir-identity.test.ts -t 'rewrite'` | seconds | batch-lane.ts, batch-size-fit.ts change |
| 5 | A handoff whose `work.items[].path` carries `//` (main's spelling) evaluates `complete` for the artifact on disk. | `evaluateAttempt` in-process under a temp project root | `unresolved` → `complete` | `bun test ./.claude/hooks/tests/unit-outcomes.test.ts -t '// unit paths'` | seconds | unitPathOf, resolveDeclaredPath change |
| 6 | `resolveOutputDir` contract plus CLI: relative (`out`), empty, repo-absolute (`/.temp/.../out`) keys emit identical literal item paths and `deliverable_dir` as main's rule. | `resolveOutputDir` export + `create` CLI | new function absent → contract pinned | `bun test ./.claude/hooks/tests/unit-outcomes.test.ts -t 'resolveOutputDir'`; `bun test ./.claude/hooks/tests/output-dir-identity.test.ts -t 'unchanged resolution'` | seconds | resolver change |

No criterion needs `merge_checks` beyond what the leaf's own tests cover; no new proof machinery — all proofs run through `bun test` which exists at `AKROGON_BASE`.

## Implementation notes

2026-10-25: `unit-outcomes.ts` cannot import `jqTruthy`/`jqRender` from `batch-size-fit.ts` — that file already imports `unfinishedUnits` from `unit-outcomes.ts`, so the reverse import closes a cycle (design C). `resolveOutputDir` therefore carries its own 3-line jq-equivalent key extraction (null/undefined/false → `''`, string verbatim, else `JSON.stringify`).

2026-10-25: The `outdirRel` trailing-`/` collapse lands in `batch-lane.ts` at the two derivation sites (`loadDeclaredBatches`, `repair`) as `.replace(/\/+$/,'')` on `relPath(outdirAbs)` — only `repoRoot()` produces `'/'`, which becomes `''` so `outdirRel + '/' + path` emits `/path`.

## Red-run record

Observed on the worktree head before product code (2026-10-25), via `akrogon run-check`:

- `check c1-c2-c4-c6-cli: 1` — `implementation/check-c1-c2-c4-c6-cli-1792918557808-52124.log`. Red: C1 `deliverable_dir` `/…/lane/out//` and item paths `/…/out//pages/u1.md` contain `//`; C2 all three dispositions `unresolved`; C4 rewrite item path `/…/lane/rewrite//pages/u1.md` contains `//`. Green: C6 CLI pin (same paths as main, by construction).
- `check c3-c5-c6-reader: 1` — `implementation/check-c3-c5-c6-reader-1792918560748-52846.log`. Red: C3 slash spelling hashes `sha256:075d…` ≠ no-slash `sha256:6d9e…`; C5 `//` item-path handoff reads `unresolved`; C6b `resolveOutputDir is not a function`. The no-slash id literal already equals main's value.
- Baseline: the 20 pre-existing `unit-outcomes.test.ts` tests pass unchanged on this head.
