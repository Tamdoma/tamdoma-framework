# Implementation Brief - migrate-and-retire

> Phase: implementation. Canonical execution plan for series leaf `04-migrate-and-retire` of `issue-state-refactor`.
> Inherited decision context: `../planning/plan.md` (operator-approved 2026-05-31; six gates resolved, no operator decision open).
> Status: `D-merge`. Implementation and contract review are complete; the next durable step is merge/cleanup.

## Inherited Intent Snapshot

- **Requested change:** Perform the single sanctioned one-time prefix-strip rename of every existing issue root, series leaf, and standalone seed to slug-only / order-marker-only paths, then delete the now-dead rename-coping defenses (`merge-issue` NORMALIZE path-as-state coping / D3 / D7; `consult-issue` duplicate-state guard, issue-state-sync rule, active-worktree name-sync clause) and the remaining `lifecycle.ts` bridge plumbing in the same pass, and add the deferred F6/D3 fail-loud guard for a stranded prefixed standalone root.
- **Execution outcome sought:** No `<PREFIX>-<slug>` path remains under `issues/`; no path-as-state defense or bridge remains in either global skill tree or the framework scripts; a merge of one issue never inspects, stashes, restores, or reconciles another issue's state; a stranded prefixed root lacking `state.yaml` fails loud; `--self-test`/`--audit-bridge`/`framework:verify` green over both series.
- **Why this implementation matters now:** Fourth hard barrier of the strictly sequential series; the strip can only run after leaf 03 froze names, and leaves 05-06 assume slug-only paths.
- **Constraints and exclusions:** Sole sanctioned rename (not a new transition mechanism); worktree relocation (leaf 05), `init-issues` (leaf 06), and the status board excluded. Preserve `created`/`branch`-derived/clean-slug-keying invariants. Claude/Codex parity mandatory, atomic per surface. The live `worktree-pr-prompt-intake` worktree untouched.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: delete dead bridge plumbing rather than leaving it unreachable; strip path-as-state slices out of the defenses surgically rather than rewriting whole sections; reuse the marker-only recognizers the freeze already added.
- **Execution trigger:** Authored for `implement-issue` once the operator advances `I-synth → I-ready`. Both implementation consultant positions and rebuttals have converged; no fork is open.

## Implementation Scope

Four execution surfaces, split by whether they ride this repo's leaf branch (in-repo) or land in the two global skill trees in place (out-of-repo, behavior-equivalent per the leaf-02/03 pattern):

- **In-repo (rides the leaf branch to `main`):**
  - The bulk prefix-strip rename of all 19 prefixed paths + the locator/cross-reference fixups (`SERIES.md` File columns, `Parent seed:` lines, `lifecycle.ts:512` literal, inline brief references).
  - `issues/.scripts/lifecycle.ts` bridge-plumbing retirement + its self-test fixture migration.
  - `.claude/workflow/scripts/classify-merged-issue-roots.ts` post-strip seed discovery + the F6/D3 fail-loud guard + durable test coverage in `test-merge-docs-scripts.ts`.
  - `.claude/docs/llm-context.md` one named term-overload edit.
- **Out-of-repo (both global trees, in place):**
  - `merge-issue/SKILL.md` NORMALIZE path-as-state strip + D3/D7 delete + bounded stale shape-cue prose sweep, with the `.claude/workflow/fixtures/tamdoma-merge-issue/` recipe-coverage fixture updated in lockstep.
  - `consult-issue/SKILL.md` defense removal (state-sync rule, duplicate-state prefix machinery, active-worktree name-sync clause) with the series-slug-collision check and worktree-location guidance preserved.

## Non-Goals

- No worktree home relocation and no worktree lifecycle automation (leaf 05). The live `worktree-pr-prompt-intake` worktree is untouched; only its main-checkout folder is renamed.
- No `init-issues` skill and no fail-fast precondition (leaf 06).
- No status board; no `issues/open/` relocation or merge-time folder deletion (separate seeded issue — this leaf only renames its seed).
- No new lifecycle state; no change to the eight phases, their order, or routing semantics.
- No second rename after this one. No materialization of the absent `pr-blueprint-phasing` `01-blueprint-contract/` leaves and no deletion of the phantom rows (locator-normalization only).
- No cosmetic `--audit-bridge` / `auditLiveSeries` rename (the "bridge" name outlives the bridge era; deferred as logged debt).

## Deliverables

1. The bulk prefix-strip applied to all 19 prefixed paths (6 `issue-state-refactor` leaf seeds + 10 `pr-blueprint-phasing` leaf folders + 3 standalone seeds), committed as pure `git mv` renames isolated from content edits and from the uncommitted consult artifacts.
2. Both live `SERIES.md` File columns rewritten to the stripped paths; the `pr-blueprint-phasing` phantom-row decision applied (locator normalization + drift note, or strict-minimal fallback); all `Parent seed:` and inline cross-references updated; `lifecycle.ts:512` path literal updated.
3. `issues/.scripts/lifecycle.ts` bridge-plumbing retirement: `stagedRenameSourceFor`, `createdForCurrentRepresentative`, and the orphaned `createdLogEntries` deleted; `assertSeriesMatchesPhysical` repointed to `createdFor`; `artifactMarkerSlug` reduced to marker-only; one stray-prefixed-artifact throw added; `parseIssueRootName` left as the single fail-loud detector. The self-test fixture migrated to marker-only and `--self-test` extended; `--audit-bridge` green over both series.
4. `.claude/workflow/scripts/classify-merged-issue-roots.ts` post-strip seed discovery (any top-level `issues/*.md` is a root seed) + the F6/D3 fail-loud guard, with the per-entry decision extracted as a pure function and durable coverage added to `test-merge-docs-scripts.ts`.
5. `merge-issue/SKILL.md` (both trees) with NORMALIZE path-as-state coping + D3 + D7 removed, the bounded stale shape-cue prose swept, and ordinary pre-merge hygiene retained; the `tamdoma-merge-issue` recipe-coverage fixture updated in lockstep; behavior-equivalent across trees.
6. `consult-issue/SKILL.md` (both trees) with the duplicate-state guard prefix machinery + issue-state-sync rule + active-worktree name-sync clause removed, the series-slug-collision check and worktree-location guidance preserved, and residual legacy-mirror prose swept; behavior-equivalent across trees.
7. `.claude/docs/llm-context.md:112` updated to the post-migration invariant; satellite docs (`naming-convention.md`, `phase-lifecycle.md`) unedited (default); `audit-reference-index-drift.ts` green.
8. A verification battery: `--self-test`, `--audit-bridge` over both series, `framework:verify`, `hooks:typecheck`, `test-merge-docs-scripts.ts`, the no-prefix-remaining scan, the no-cross-issue-inspection / no-D3 / no-D7 scan, and the both-trees parity diff.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Delete dead bridge plumbing rather than leaving it unreachable; strip path-as-state slices surgically rather than rewriting whole defense sections; reuse the marker-only recognizers the leaf-03 freeze already added; keep exactly one prefix recognizer (`parseIssueRootName`) with zero resolution paths.

## Risks

- **R1 (high) — bridge-audit checkpoint misplacement.** `--audit-bridge` cannot be green strictly between the two rename commits: after a pure `git mv`, `assertSeriesMatchesPhysical` still compares each `SERIES.md` File-column path against the now-stripped physical path (`lifecycle.ts:339`) and `auditLiveSeries` still calls `createdFor('issues/refactor-issues.md', …)` (`:512`), which stops resolving once the seed is renamed (`createdFor:98` throws). Running it after commit 1 would report a false failure and could trigger a needless rollback of a correct rename. Mitigation: verify commit 1 with rename-purity + `--follow` only; assert `--audit-bridge` once, after commit 2.
- **R2 (high) — fixture/skill verify breakage from in-place strips.** The lifecycle self-test fixture is itself prefixed (`createFixtureRepo` writes `02-folder/02p-folder/`, `lifecycle.ts:478`/`:482`) and the `check-merge-recipe-coverage` fixture encodes the `normalize:staged-rename-reconcile` / D3 / D7 recipes. Reducing `artifactMarkerSlug` to marker-only without migrating the self-test fixture breaks `--self-test`; stripping the recipes from `merge-issue` without updating the coverage fixture reports unmatched coverage and reds `framework:verify`/`hooks:selftest`. Mitigation: each fixture migrates in the **same** surface as its corresponding strip — lockstep, not follow-up.
- **R3 (high) — irreversible deletion before its committed precondition.** Adding the module stray-prefixed throw (Step 3) or the classifier F6 guard (Step 4) before commit 1 lands makes them throw on the still-prefixed live and fixture trees; removing `stagedRenameSourceFor` before the rename is committed strands `created` derivation mid-migration. Mitigation: hard ordering — rename committed first, plumbing/guard after; never interleave.
- **R4 (medium) — `created` loss from an over-eager rename commit.** Any content edit folded into commit 1, a low git rename-similarity, or sweeping the uncommitted consult artifacts into the commit can defeat `git log --follow` and shift `created`. Mitigation: commit 1 is a targeted `git mv` of exactly the 19 paths (never `git add -A`), rename-only (R100), verified by `diff --summary` + a `--follow` spot check before proceeding.
- **R5 (medium) — both-trees drift in Step 5.** The `~/.claude` and `~/.codex` copies of `merge-issue`/`consult-issue` must land behavior-equivalent; a half-applied strip is a mixed-representation install. These edits are out-of-repo and do not affect `--audit-bridge`. Mitigation: apply each edit to both trees in one pass per surface; close with a both-trees parity diff.
- **R6 (medium) — leaf-merge self-conflict.** The strip renames `main`'s tree; if `main` and the leaf branch both moved those paths the merge conflicts on bookkeeping. Mitigation: the series is strictly sequential and merges between leaves, and the strip is a pure rename, so `main` has not independently renamed; verify the merge is conflict-free on the bookkeeping tree.
- **R7 (low) — phantom-row over-reach.** Materializing `01-blueprint-contract/` or deleting the phantom `pr-blueprint-phasing` rows would change series membership and risk the bridge. Mitigation: locator normalization only, with the strict-minimal fallback of leaving the rows untouched.
- **R8 (low) — typecheck blind spot (inherited).** `tsconfig.hooks.json` does not cover `issues/.scripts/`; the simplified module functions are checked at Bun run / `--self-test` only. Flagged, consistent with leaves 01-03.

## Ordered Execution Structure

> Sequencing is the safety mechanism: every irreversible deletion is gated behind a committed precondition, and the live audit is asserted exactly once, after the representation and its locators agree.

### Step 1 — Commit 1: pure `git mv` of all 19 paths, zero content edits
- `git mv` (targeted, never `git add -A`; keep the uncommitted `state.yaml` edit and this leaf's `planning/` + `implementation/` files **out** of the commit):
  - 6 `issue-state-refactor` leaf seeds `<PREFIX>-<NN>s-<slug>.md` → `<NN>s-<slug>.md`.
  - 10 `pr-blueprint-phasing` leaf-root folders `<PREFIX>-<NN><mode>-<slug>/` → `<NN><mode>-<slug>/`.
  - 3 standalone seeds `issues/<PREFIX>-<slug>.md` → `issues/<slug>.md`.
- Verify with the two checks valid at this point: `git --no-pager diff --summary` (HEAD~1) shows only renames (every `R100`, zero content delta); `git log --follow --diff-filter=A --format=%aI -- <new path>` resolves the original add on a sampled seed and a sampled folder (`created` preserved). **Do not run `--audit-bridge` here (R1).**

### Step 2 — Commit 2: locator + reference fixups, then assert the bridge
- Rewrite both `SERIES.md` File columns to the stripped paths.
- Phantom `pr-blueprint-phasing` rows 01-03: strip their File-column prefix text as **locator normalization only** (the series index is a stateless `Order | Mode | Leaf | File` locator; phase lives in the series master `state.yaml`), add a one-line `## Addendum Log` drift note; do not materialize `01-blueprint-contract/` and do not delete the rows. `assertSeriesMatchesPhysical` tolerates them because it iterates `state.yaml` keys, not all `SERIES.md` rows (`lifecycle.ts:330-332`). Strict-minimal fallback: leave the rows untouched.
- Update the `lifecycle.ts:512` path literal `issues/refactor-issues.md` → `issues/refactor-issues.md` (timestamp unchanged — `--follow` resolves the original add); update every `Parent seed:` line and inline `issues/<PREFIX>-…` brief reference.
- **Now** run `bun issues/.scripts/lifecycle.ts --audit-bridge` — green over both series — plus a closing `<PREFIX>-` grep under `issues/` and `.claude/` (allowing only the deliberate fail-loud detector strings and retained prefixed example text in the module self-test).

### Step 3 — Module bridge-plumbing retirement (`issues/.scripts/lifecycle.ts`), only after Step 1 committed
- Delete `stagedRenameSourceFor` (`:299-315`), `createdForCurrentRepresentative` (`:317-321`), and the now-orphaned `createdLogEntries` (`:295-297`, used only by the wrapper). Repoint `assertSeriesMatchesPhysical:343` to `createdFor(artifact.repoPath, execRoot)`, leaving exactly one `created`-derivation function. (`:512` already calls `createdFor`; only its path literal changed, in Step 2.)
- Reduce `artifactMarkerSlug` (`:240-245`) to the marker-only branch (drop the `parseIssueRootName` resolution). Add the module's single stray-artifact throw in `collectPhysicalArtifacts` (`:273-285`): before recursing into a directory, `if (parseIssueRootName(entry.name) !== null) throw` naming it a stray prefixed migration artifact. **Call site 1 of exactly 2** for `parseIssueRootName`.
- Migrate `createFixtureRepo` to marker-only (`:478`, `:482` → `02-folder/02p-folder/`) **in lockstep** with the fail-loud flip. Extend `--self-test`: a committed marker-only artifact's `created` via `createdFor`; a stray prefixed dir added to the fixture makes discovery throw; the structural invariant holds on the stripped fixture. Keep the existing `parseIssueRootName('D-merge-…')` asserts (`:516-520`) — they now validate the detector that powers the throw.
- Re-run `--self-test` + `--audit-bridge` green.

### Step 4 — Classifier discovery + F6/D3 guard (`.claude/workflow/scripts/classify-merged-issue-roots.ts`), after Step 1 committed
- Replace the `parseIssueRootName(entry.name) !== null` seed gate (`:228-231`) with "any top-level `issues/*.md` is a root seed, slug = basename." Top-level `issues/*.md` is exactly the 3 stripped seeds; `config.yaml` is excluded (not `.md`). Series-leaf discovery via `findSeriesLeavesByPhase(..., 'D-merge')` is unchanged (it reads `state.yaml`).
- Add the F6/D3 guard in the same `readdirSync` loop: a top-level entry that `isDirectory()`, has a prefixed name (`parseIssueRootName(entry.name) !== null`), and lacks `state.yaml` → throw, naming it a stranded migration input. **Call site 2 of 2.** Detect via `!== null`, **never** via the parsed `.state` field — `test-merge-docs-scripts.ts:112-127` forbids `/named\.state\s*[!=]==/` in this file. The two live series roots are slug-only (`parseIssueRootName` returns null → they pass); marker-only leaves live nested under phase folders, so a top-level scan never reaches them (covers the planning R4 over-correction concern).
- Extract the per-entry decision into a pure function (`{name, isDirectory, hasStateYaml}` → `seed(slug) | series-candidate | throw`) and unit-test it in `test-merge-docs-scripts.ts`, matching that file's pure-input style. Keep `collectIssueRootSignals` the thin unexported filesystem shell. Cover slug-only-seed-discovered and stray-prefixed-dir-throws.
- Classifier `--self-test` + `bun .claude/hooks/tests/test-merge-docs-scripts.ts` green.

### Step 5 — Global-skill defense removal (both trees, applied in place, behavior-equivalent)
- `merge-issue/SKILL.md`: surgically strip from NORMALIZE (`:63`) the duplicate-prefix scan, the single-slug pure-rename `git restore`, the foreign-rename `git stash`, and the three-way reconcile; delete D3 (`:131`) and D7 (`:133`). **Before deleting D7, confirm no surviving merge step performs a hard reset** — D7 (patch-replay-across-reset) is only dead because the reconcile flows that triggered a reset are gone. Keep the hygiene that never touched prefixes: confirm `D-merge` via `state.yaml`, commit a dirty worktree, rebase behind `main`, capture `git rev-parse main` and abort on change, stop on foreign uncommitted work. NORMALIZE keeps its name.
- `merge-issue` bounded stale shape-cue prose sweep (R6, adopted): rewrite the misleading "`D-merge-…` is the legacy mirror / shape cue" prose (`:53`, `:59`), the SWEEP "classify every leftover `D-merge-…` root" (`:70`), and the Failure Rule "keep the issue in `D-merge-…`" (`:115`) to the slug-only / marker-only / root-seed end state — bounded to the shape-cue/SWEEP/failure-rule wording, preserving ordinary merge hygiene and `state.yaml`-based `D-merge` confirmation.
- `.claude/workflow/fixtures/tamdoma-merge-issue/`: remove the `normalize:staged-rename-reconcile` / D3 / D7 recipe rows **in lockstep** so `check-merge-recipe-coverage` stays green (R2).
- `consult-issue/SKILL.md`: delete `## Issue State Sync Rule` wholesale; delete the `## Duplicate-State Guard` prefix machinery but **preserve and relocate** the series-slug-collision clause into the materialization sub-flow; remove only the `## Active Worktree Rule` name-sync clause, preserve the write-to-worktree guidance (leaf 05 owns it); sweep the `## Issue Root State` "legacy mirror / frozen prefix / frozen until the sanctioned migration leaf" prose to the slug-only invariant, bounded so it does not touch leaf-05 worktree wording.
- Apply each surface to both trees in one pass; close with a both-trees parity diff.

### Step 6 — Doc term-overload retirement (in-repo)
- One named edit: replace `llm-context.md:112`'s "Visible legacy prefixes are shape cues only until the migration leaf retires them." with the post-migration invariant (issue paths are slug-only or `NN`-marker-only and invariant across the lifecycle; the authoritative phase is the `state.yaml` value; no visible prefix encodes phase). Lines 113-114 (stateless `SERIES.md` locator; execution marker) need no change.
- `naming-convention.md` / `phase-lifecycle.md` default to **no edit** (their "prefix"/"phase" referents are the skill category and blueprint phase; the overload is retired by the physical deletion). Keep `audit-reference-index-drift.ts` green; the `lifecycle.ts` reference-index row (`reference-index.md:330`) never described the deleted plumbing, so it needs no edit.

### Step 7 — Verification battery
See `## Verification Steps` and `## Regression Checklist`.

## Review Addendum

- Last review date: 2026-06-01
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8 (Claude Code)
- Addendum authored by: Claude
- Issue state: D-merge (migrate-and-retire)
- Summary: Independent check-issue contract review of the Codex implementation (commits `a6c90889` strip + `711c9652` retire), requested as the cross-agent check. Re-ran the full verification battery from scratch (all green) and audited all eight deliverables against the live tree; both global skill trees are byte-identical. No blocking findings — merge-ready. A concurrent Codex self-check reached the same verdict and advanced the leaf to `D-merge` via the module writer (preserved in the Addendum Log); this review confirms that transition.

### Fix Checklist
- [x] No blocking findings. Contract met; no rework required before merge.

### Residual (non-blocking, recorded for honesty)
- [ ] `lifecycle.ts` adds `createdRepresentativePath` beyond the plan's "exactly one created-derivation function." Justified and load-bearing: `pr-blueprint-phasing` leaf artifacts are directories, and `git log --follow` does not cross a rename on a directory pathspec, so a representative tracked file is required to preserve `created` across the strip. Confirmed necessary by `--audit-bridge` green over `pr-blueprint-phasing`. No action.
- [ ] Phantom `pr-blueprint-phasing` rows 01-03 were prefix-stripped (locator normalization) without the one-line `## Addendum Log` drift note the plan's Step 2 option (a) named; this sits between the two sanctioned options (the "leave untouched" fallback was also sanctioned). Optional smallest-fix: a one-line note that `01-blueprint-contract/` is unmaterialized.
- [ ] Stale prefixed example text remains in `.claude/skills/_fixtures/series-import/` and in citations under `_shared/libraries/` + `test-audit-backlink-portfolio/`. None are live issue-path locators on leaf 04's 19-path surface and none gate `framework:verify`; explicitly out of this leaf's scope. Follow-up belongs to the series-import fixture owner.

### Verification re-run (independent, this review)
`--self-test` ✓; `--audit-bridge` (both series) ✓; `framework:verify` ✓; `hooks:typecheck` ✓; classifier `--self-test` ✓; `test-merge-docs-scripts.ts` 30/30 ✓; `docs:check-merge-recipe-coverage` ✓; `git diff --check` ✓; commit-1 renames all R100 (69 moves, zero content delta) ✓; no `<PREFIX>-<slug>` path under `issues/` ✓; `merge-issue`/`consult-issue` `.claude`↔`.codex` parity diff empty ✓; no surviving `git reset --hard` in `merge-issue` ✓; forbidden `.state`-access meta-test intact ✓.

## Regression Checklist

### A — Rename + locators (in-repo)
- [x] Commit 1: targeted `git mv` of all 19 prefixed paths to slug-only / marker-only; zero content edits; uncommitted consult artifacts excluded.
- [x] Verify commit 1: `git --no-pager diff --summary` rename-only (R100); `git log --follow --diff-filter=A --format=%aI -- <new seed>` and `-- <new folder>` resolve the original add.
- [x] Commit 2: both `SERIES.md` File columns; phantom rows 01-03 = strip prefix text + `## Addendum Log` drift note (or leave untouched, fallback); `lifecycle.ts:512` literal; all `Parent seed:` + inline `issues/<PREFIX>-…` references.
- [x] After commit 2: `--audit-bridge` green over both series; closing `<PREFIX>-` grep under `issues/` and `.claude/` (only the fail-loud detector + retained self-test example strings remain).

### B — Module (`issues/.scripts/lifecycle.ts`)
- [x] Delete `stagedRenameSourceFor`, `createdForCurrentRepresentative`, and the orphaned `createdLogEntries`; repoint `assertSeriesMatchesPhysical:343` to `createdFor`.
- [x] `artifactMarkerSlug` → marker-only; add the stray-prefixed throw in `collectPhysicalArtifacts` via `parseIssueRootName(...) !== null` (call site 1 of 2).
- [x] Migrate `createFixtureRepo` to marker-only (`:478`, `:482`); extend `--self-test`: marker-only `created` via `createdFor`, stray-prefixed-dir throws, structural invariant on the stripped fixture.
- [x] `--self-test` + `--audit-bridge` green.

### C — Classifier (`.claude/workflow/scripts/classify-merged-issue-roots.ts`)
- [x] Seed discovery → any top-level `issues/*.md` (slug = basename); drop the `parseIssueRootName` seed gate.
- [x] F6/D3 guard: prefixed top-level dir lacking `state.yaml` throws, via `!== null` (never `.state`) (call site 2 of 2).
- [x] Extract the per-entry decision into a pure function; unit-test slug-only-seed-discovered + stray-prefixed-dir-throws in `test-merge-docs-scripts.ts`; keep `collectIssueRootSignals` unexported.
- [x] Classifier `--self-test` + `bun .claude/hooks/tests/test-merge-docs-scripts.ts` green.

### D — Global skills (both trees, in place)
- [x] `merge-issue/SKILL.md`: strip NORMALIZE path-as-state branches; delete D3 + D7 (confirm no hard reset remains first); keep hygiene; NORMALIZE keeps its name.
- [x] `merge-issue` bounded shape-cue prose sweep (`:53`/`:59`/`:70`/`:115`) to the slug-only / marker-only end state.
- [x] Update `.claude/workflow/fixtures/tamdoma-merge-issue/` recipe rows in lockstep — remove `normalize:staged-rename-reconcile` / D3 / D7 rows so `check-merge-recipe-coverage` stays green.
- [x] `consult-issue/SKILL.md`: delete `## Issue State Sync Rule`; delete `## Duplicate-State Guard` prefix machinery but preserve+relocate the series-slug-collision clause; remove the `## Active Worktree Rule` name-sync clause, keep worktree-location guidance; sweep `## Issue Root State` legacy-mirror prose.
- [x] Both-trees parity diff for `merge-issue` and `consult-issue`.

### E — Docs
- [x] `llm-context.md:112` clause → post-migration invariant; `naming-convention.md` / `phase-lifecycle.md` no edit (default); `audit-reference-index-drift.ts` green.

### F — Verification & preservation
- [x] `--self-test`, `--audit-bridge` (both series), `bun run framework:verify`, classifier + audit-drift self-tests, `test-merge-docs-scripts.ts`, `bun run hooks:typecheck`, `git --no-pager diff --check`.
- [x] Scans: "no `<PREFIX>-<slug>` path under `issues/`"; "no NORMALIZE-stash / no cross-issue inspection / no D3 / no D7" over both trees; both-trees parity.
- [x] Preservation: `created` / `branch`-derived / clean-slug-keying intact; live `worktree-pr-prompt-intake` untouched; series-slug-collision check still present; no worktree relocated; no `init-issues` precondition; no new lifecycle state.

## Verification Steps

- `bun issues/.scripts/lifecycle.ts --self-test` (fixture-only, verification-safe).
- `bun issues/.scripts/lifecycle.ts --audit-bridge` green over **both** `issue-state-refactor` and `pr-blueprint-phasing` (the explicit live-issue audit, kept outside `framework:verify`).
- `bun run framework:verify` green — and it must **not** start sourcing live `issues/` data (verification-lane contract).
- `bun .claude/hooks/tests/test-merge-docs-scripts.ts`; classifier `--self-test`; `audit-reference-index-drift.ts`.
- `bun run hooks:typecheck`; `git --no-pager diff --check`.
- Scans: no `<PREFIX>-<slug>` path under `issues/`; no NORMALIZE-stash / no cross-issue inspection / no D3 / no D7 over both global trees; both-trees parity diff for `merge-issue` and `consult-issue`.

## Rollout Notes

- Two in-repo commits in order: commit 1 pure rename, commit 2 locator/reference fixups. The two-commit split is the preferred path (preserves the auditable pure-`R100` proof); a single combined commit is an explicit fallback only if the intermediate ordering proves operationally noisy — `git log --follow` still resolves `created` across a same-commit zero-content-delta rename.
- In-repo steps (rename, module, classifier, docs) ride the leaf branch; out-of-repo steps (`merge-issue`, `consult-issue`) land in both global trees in place, atomic per surface, behavior-equivalent.
- `--audit-bridge` green over both series is re-asserted after each in-repo step from Step 2 onward.
- Leaf 04 merges to main before leaf 05 begins (`SERIES.md` dependency barrier). It must be mergeable in isolation; the strip is a pure rename so the merge to `main` is conflict-free on the bookkeeping tree.

## Cleanup / Follow-up Notes

- The `--audit-bridge` / `auditLiveSeries` "bridge" CLI-arm and function name are kept as-is; the cosmetic rename is logged debt deferred out of this leaf (renaming churns `package.json`/docs for zero behavior gain).
- Phantom `pr-blueprint-phasing` rows 01-03: default to locator-normalization + drift note; the strict-minimal fallback (leave untouched) is a sanctioned implementer choice that needs no re-consult.

## Done Means

Leaf 04 is mergeable in isolation: every prefixed path under `issues/` is stripped to its invariant slug-only / marker-only form (committed as pure renames with `created` preserved); the `merge-issue` NORMALIZE path-as-state coping + D3 + D7 and the `consult-issue` duplicate-state guard + issue-state-sync rule + active-worktree name-sync clause are gone from both trees while their legitimate non-path-as-state logic survives; the `lifecycle.ts` staged-rename bridge plumbing (with `createdForCurrentRepresentative` and `createdLogEntries`) is retired and `parseIssueRootName` is the single fail-loud detector with two call sites; both fixtures (lifecycle self-test, merge recipe coverage) are migrated in lockstep; the classifier fails loud on a stranded prefixed root and discovers slug-only seeds; `llm-context.md:112` carries the post-migration invariant; `--self-test`/`--audit-bridge`/`framework:verify` are green over both series; and nothing yet relocates a worktree, adds the init precondition, or builds the status board.

## Framework Anchors

### Skills

- `merge-issue/SKILL.md` (both global trees) — the NORMALIZE path-as-state coping, D3/D7, and stale `D-merge-…` shape-cue prose this leaf strips; the pre-merge hygiene it preserves.
- `consult-issue/SKILL.md` (both global trees) — the duplicate-state guard, issue-state-sync rule, and active-worktree name-sync clause this leaf removes; the series-slug-collision check and worktree-location guidance it preserves.

### Documentation

- `.claude/docs/llm-context.md` — the canonical issue-lifecycle vocabulary single source; line 112 is the one named edit (`shape cues only until the migration leaf retires them` → post-migration invariant).
- `.claude/docs/framework-overview.md` — the verification-lane contract (`:519`): `--self-test` fixture-only/verification-safe, `framework:verify` must not source live `issues/`, `--audit-bridge` the explicit live-series audit. This is why R1 defers the audit and R2 keeps the extended self-test fixture-only.
- `.claude/docs/reference-index.md` — the lifecycle-authority split (`:324`): skills own prompt-native phase semantics, `issues/.scripts/lifecycle.ts` owns parser/writer law. This is why Gate 2 keeps a slimmer named NORMALIZE (the skill's half) rather than dissolving it.

### Workflow

- `.claude/workflow/orchestrator.md` — activation marker only; the spawn/lane contract is unaffected by this representation-only leaf.

### Principles

- None consulted this pass.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — the executable parser/writer law this leaf retires bridge plumbing from (read as durable lifecycle law, not live issue data).
- `issues/config.yaml` — the grounding configuration consumed this pass.

## Doc/Code Tensions

- **Defenses-as-documentation (the leaf's thesis).** The `merge-issue` NORMALIZE/D3/D7 rules and the `consult-issue` duplicate-state guard / issue-state-sync / name-sync rules document a failure class that exists only because state was path-encoded. The strip deletes the failure class, so these guards are retired — except the slices independent of path-as-state (pre-merge hygiene, series-slug collision, worktree-location guidance), which survive.
- **The verify suite encodes the shape being deleted.** The lifecycle self-test fixture (`createFixtureRepo`, `lifecycle.ts:478`/`:482`) and the `check-merge-recipe-coverage` fixture both materialize the exact prefixed / path-as-state shape this leaf removes. Surfaced during the implementation grounding pass: removing the shape from production code without migrating the fixtures in the same surface reds `--self-test` and `framework:verify`. Resolved as lockstep migrations (R2), not follow-up cleanup.
- **Term overload retired by deletion, not by rewrite.** `naming-convention.md` ("prefix" = skill category) and `phase-lifecycle.md` ("phase" = blueprint phase) carry no literal issue-lifecycle text; the overload was a shared word with a second live referent, removed physically here. The resolution stays single-sourced in `llm-context.md`, which takes one named edit (`:112`); the satellites default to no edit.
- **Bridge naming outlives the bridge.** The `--audit-bridge` / `auditLiveSeries` lane keeps the "bridge" name after the bridge era ends; renaming it is cosmetic churn, deferred as logged debt rather than required here.

## Addendum Log

- 2026-06-01: check-issue contract review (Claude / claude-opus-4-8), the requested independent cross-agent check of the Codex implementation. Independently re-ran the full verification battery (all green) and audited the two commits against all eight deliverables: pure-R100 strip with `created` preserved, lifecycle bridge-plumbing retirement (plus the necessary `createdRepresentativePath` directory-artifact helper), classifier slug-only discovery + F6 `!== null` guard with the forbidden-`.state` meta-test intact, both global skill trees' defense removal at exact `.claude`↔`.codex` parity, the `llm-context.md:112` post-migration invariant, and both fixtures migrated in lockstep. Concurred with the concurrent Codex check that the leaf is merge-ready; recorded three non-blocking residuals (justified module helper; missing phantom-row drift note; out-of-scope series-import fixture staleness). Leaf confirmed at `D-merge`; no further transition applied.
- 2026-06-01: Codex contract review. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Re-reviewed the two implementation commits, lifecycle module, classifier, merge recipe coverage, hook test updates, `SERIES.md` locators, `llm-context.md`, filesystem prefix scan, verification battery, and both global skill trees. No blocking findings found. Refreshed this active review addendum to the checker format and advanced the leaf to `D-merge` through the lifecycle module writer.

- 2026-06-01: Mandatory implement-issue QA reviewer pass completed. Found and fixed one underscope in exact in-repo issue-artifact path references: live `Leaf seed:` / `Issue root:` style locators still named prefixed marker paths after the prefix-strip commit. Updated those references under `issues/`, verified the lifecycle audit and hook merge-doc tests still pass, marked the regression checklist complete, and advanced the leaf toward `C-ready` review. No blocking QA findings remain.

- 2026-05-31: Implementation synthesis. Judged both implementation independent positions plus both rebuttal addendums authorship-blind against the live tree and the inherited approved planning brief; the two passes **converged on every material point** with the rebuttals producing ordering/precision corrections rather than forks, so no operator decision is required. Promoted this brief from the inert `P-draft` scaffold into the execution contract, folding in: (1) the corrected `--audit-bridge` checkpoint — rename-purity + `--follow` after commit 1, live audit only after commit 2 (`lifecycle.ts:339` repoPath assert + `:512`/`createdFor:98` on the renamed seed make it provably red between commits); (2) the two lockstep fixture migrations (lifecycle self-test `:478`/`:482`; `check-merge-recipe-coverage` recipe rows); (3) the `createdLogEntries` deletion alongside the wrapper, with `assertSeriesMatchesPhysical:343` as the only `created` call-site rewrite and `:512` a path-literal-only change; (4) the bounded `merge-issue` stale shape-cue prose sweep (`:53`/`:59`/`:70`/`:115`); plus the two adopted sharpenings — untracked-artifact commit isolation (commit 1 targeted `git mv`, never `git add -A`) and the classifier's extracted pure per-entry decision with `collectIssueRootSignals` left unexported. Held the two-commit split as preferred with the one-commit fallback. Grounded this pass in `llm-context.md` (line 112 confirmed live), `framework-overview.md` (verification-lane `:519`), and `reference-index.md` (authority split `:324`). Leaf stays `I-synth` pending the operator execution-ready gate (`I-synth → I-ready`).
- 2026-05-31: Implementation brief seeded as a scaffold during `04-migrate-and-retire` materialization, carrying the inherited intent snapshot derived from the leaf seed and leaves 01-03 invariants. Inert until planning synthesizes and is approved.
