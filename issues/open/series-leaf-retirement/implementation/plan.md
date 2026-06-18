# Implementation Brief

Issue root: `issues/open/series-leaf-retirement/`
Status: Execution plan synthesized. Awaiting operator approval to execute (advance to `I-ready`). Planning is approved; do not start coding until this brief is approved.

## Inherited Intent Snapshot

- **Requested change:** Move series-leaf retirement eligibility into one deterministic authority and stop per-leaf merges from deleting leaf folders / `SERIES.md` rows mid-series.
- **Execution outcome sought:** A lifecycle predicate + guard decide retirement; the sweep classifier and the merge prose consult it; the whole container retires atomically at final-leaf merge; the worktree prune succeeds on the superseded-snapshot happy path.
- **Why this implementation matters now:** The defect reproduced on `strategy-7r-audit` (`509aba7d`/`1946684c`) and recurs for every series leaf.
- **Constraints and exclusions:** No change to standalone cleanup or ledger retain-terminal semantics; one authority, no third decision site; narrow prune fix.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Implementation synthesis approved and issue marked `I-ready`.

## Implementation Scope

- `issues/.scripts/lifecycle.ts` — one pure terminality predicate over `SeriesState` plus a raising guard, with self-test coverage.
- `issues/.scripts/classify-merged-issue-roots.ts` — route container classification through the predicate; remove the two over-delete surfaces (the `residualLeafFolderPresent` pending trigger and the per-leaf `D-merge` gather loop); remove the code those two changes orphan; relock the self-test verdict matrix.
- `issues/.scripts/prune-worktree.ts` — resolve the owned-artifact boundary and `--force`-remove only when all worktree dirt is inside it; otherwise keep the refuse-and-raise.
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md` — de-contradict FINALIZE/SWEEP prose to one rule, byte-identical except Claude↔Codex role.
- `.claude/docs/reference-index.md` — update the classifier row (~283) and the `lifecycle.ts` row (~404).

## Non-Goals

- Standalone (non-series) issue merge cleanup — unchanged; it is the analogy the series rule mirrors, not a target.
- The durable series ledger's retain-terminal-leaf semantics — unchanged.
- The completed local remediation (`1946684c`) — done, out of scope.
- Upgrading this into a series issue — this is one standalone systemic contract.
- Widening the prune force lane to `issues/open/**` — explicitly rejected (Fork C).

## Deliverables

1. `issues/.scripts/lifecycle.ts`: exported `isSeriesContainerRetirementEligible(seriesState)` predicate + `assertSeriesLeafRetirementAllowed(seriesState, leaf)` raising guard + self-test cases.
2. `issues/.scripts/classify-merged-issue-roots.ts`: predicate-routed container classification, both over-delete surfaces removed, orphaned code deleted, self-test matrix relocked.
3. Both global merge-issue mirrors: FINALIZE/SWEEP prose de-contradicted and aligned, verified identical except role.
4. `issues/.scripts/prune-worktree.ts`: owned-boundary force lane with a pure, testable dirt classifier + focused coverage.
5. `.claude/docs/reference-index.md`: classifier and lifecycle rows updated to the new contract.

## Ordered Execution Structure

Execute in dependency order, smallest blast radius first. The verification at the end runs after every step lands.

### Step 1 — `lifecycle.ts`: predicate + guard + self-test

- Add a pure exported `isSeriesContainerRetirementEligible(seriesState: SeriesState): boolean` returning `Object.values(seriesState.leaves).every((leafState) => leafState.phase === 'D-merge')`. Place it beside `discoverSeriesStates` / `assertSeriesMatchesPhysical`. Use the `SeriesState` shape at `lifecycle.ts:41`.
- Add `assertSeriesLeafRetirementAllowed(seriesState: SeriesState, leaf: string): void` that throws a structured error naming `series`, the target `leaf`, and the non-terminal leaf keys when the predicate is false.
- Name for **phase terminality / container-retirement eligibility only** — not "mergeable" or "safe-to-delete". Branch ancestry and live-worktree checks stay the classifier's job. This preserves the documented lifecycle-owns-executable-law vs skills-own-prompt-semantics split (`reference-index.md:397`).
- Extend `runSelfTest()`: predicate `true` on an all-`D-merge` leaves literal, `false` on a mixed literal; guard returns on eligible, throws (via the existing `assertThrows`) on a live leaf.
- **Load-bearing-now vs future-proofing (Fork A, settled):** the change that stops the bug right now is the classifier no longer emitting a per-leaf `merged` verdict (Step 2). The guard has **no production caller today** — deletion is SWEEP-prose-driven, not code-driven — so it is a tested refusal primitive for future cleanup/hardening code. State this plainly so review does not read it as dead code or invent a fake call site.

### Step 2 — `classify-merged-issue-roots.ts`: route through the predicate and remove both over-delete surfaces

These are **two separate required edits.** An implementer must not satisfy one and assume the bug is fixed:

- **Edit 2a (stops the mid-series deletion verdict):** Remove the per-leaf gather loop in `collectIssueRootSignals` (`classify-merged-issue-roots.ts:357`, `for (const leaf of seriesLeafArtifactsByPhase(...'D-merge')) results.push(gatherIssueRoot(...))`). This loop is the load-bearing over-delete path: `gatherIssueRoot → classifyIssueRoot` returns `merged` for a terminal leaf whose branch is gone/ancestor with deliverables in `HEAD`, and the SWEEP prose acts on that verdict. After this, a live series emits only its one container classification.
- **Edit 2b (lets the final container become eligible):** Drop `residualLeafFolderPresent` from the `classifySeriesContainer` pending disjunction (`classify-merged-issue-roots.ts:175`), since retained leaf folders are now the expected physical state until container retirement. This alone does **not** stop mid-series deletion — 2a does — but without it the all-terminal container could never retire while its own retained folders exist.
- Import `isSeriesContainerRetirementEligible` and replace the two inline `anyLeafNonTerminal` computations — `gatherSeriesContainer` (`:328`) and `gatherRootSeed` (`:307`) — with `!isSeriesContainerRetirementEligible(seriesState)` (DRY; no third copy of the rule).
- Final container eligibility = predicate true (all leaves terminal) **AND** no live leaf worktree **AND** all leaf branches gone-or-ancestor. The container `merged` verdict becomes the single deletion authority and removes all leaf folders + `SERIES.md` + master `state.yaml` + parent `seed_path` together.
- **Orphan cleanup (remove after proving unreferenced):** Edits 2a/2b leave dead code. A pre-removal `rg` confirmed the sole consumers are `:175` and `:357`; re-confirm at execution time, then delete: the `residualLeafFolderPresent` field (`:42`), its label (`:118`), the recursive fs helper (`:238`), and the `seriesLeafArtifactsByPhase` (`:270`) / `collectSeriesLeafArtifacts` (`:256`) / `SeriesLeafArtifact` (`:48`) chain. **Do not touch** the similarly named exported `findSeriesLeavesByPhase` / `resolveSeriesLeafArtifact` in `lifecycle.ts` — different functions.
- Update `runSelfTest()`: fix the three `classifySeriesContainer` call sites that pass `residualLeafFolderPresent: false` (`:425`/`:428`/`:431`) to drop that key, and keep the verdict matrix: active leaf → `pending`, all-terminal → `merged`, terminal + non-ancestor leaf branch → `unknown`.

### Step 3 — `prune-worktree.ts`: resolve the owned boundary, force only owned dirt

Today the script is `branchForSlug(name)` + bare `git worktree remove` with no path resolution and no `--force`.

- Resolve `name` → owned boundary by **reusing the exported lifecycle helpers** (`discoverSeriesStates`, `seriesDir`, `issueDir`, `normalizeRepoPath`) — no independent path vocabulary. Scan `discoverSeriesStates(execRoot, config)` for a series whose `leaves` contains key `name`; if found, the boundary is `seriesDir(config, series)` (`issues/open/<series>/`, because the inert snapshot may span `SERIES.md` and master `state.yaml`, not just the leaf folder); otherwise it is `issueDir(config, name)` (`issues/open/<name>/`, standalone).
- Run `git -C <dir> status --porcelain -z` (NUL-delimited, to dodge rename/quoting ambiguity). No dirt → keep the plain `git worktree remove`.
- Extract a pure `dirtOutsideBoundary(porcelainZ: string, boundary: string): string[]` (mirroring the classifier's pure-`classify*`-vs-fs/git-`gather*` separation) so the boundary logic is unit-testable. Use path-segment-aware prefix matching (`boundary + '/'` or exact equal) so `issues/open/foo` never matches `issues/open/foobar`.
- If every dirty path is inside the boundary → `git worktree remove --force <dir>`. If any dirty path is outside → keep the refuse-and-raise with full context (`name`, `path`, `branch`, offending paths). Do not blanket-`--force`; do not widen to `issues/open/**` (a foreign `issues/open/<other>/` folder dirty in the worktree must still refuse).
- Add focused coverage: force-on-owned-snapshot succeeds; foreign `issues/open/<other>/` dirt refuses.

### Step 4 — both merge-issue mirrors (out-of-repo, paired)

- FINALIZE (step 4): the series-leaf path advances the ledger only and **retains** the leaf folder + `SERIES.md` row; remove the self-tense "remove this root" clause as applied to leaves.
- SWEEP (step 5): whole-container retirement at final-leaf merge is the **single** removal path — all leaf folders + `SERIES.md` + `state.yaml` + parent `seed_path` in **one atomic cleanup commit** (the atomicity requirement: never a sequence of independent leaf removals an interleaved `auditLiveSeries` could catch mid-drift). Remove per-leaf-folder removal language.
- Apply byte-identical edits except Claude↔Codex role to `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`. Confirm exactly one non-contradictory statement of the rule remains, matching the predicate.
- Record an explicit two-file inspection in the review — the issue branch cannot carry these.

### Step 5 — `reference-index.md`

- Rewrite the classifier row (~line 283) from "deletes only and all provably merged residue" to the retain-until-series-terminal residue contract (per-leaf folders retained while the container is live; only whole-container retirement removes them).
- Add the predicate/guard to the `lifecycle.ts` row enumeration (~line 404).
- Smallest factual edit; delete prose the change makes stale.

### Verification (after all steps)

Lead with the issue-specific self-tests, then the cross-cutting typecheck:

1. `bun issues/.scripts/lifecycle.ts --self-test`
2. `bun issues/.scripts/classify-merged-issue-roots.ts --self-test`
3. the new prune coverage command
4. `bun run hooks:typecheck`

## Review Addendum

Synthesized from both consultant positions and both rebuttals; no unresolved fork. Settled points carried into execution:

- **Two-edit discipline (both, emphasized by Codex):** Step 2 is two separate required edits (loop removal stops the bug; disjunct drop enables container eligibility). Stated separately so neither is skipped.
- **Guard honesty (both):** classifier non-emission is load-bearing now; the guard is a tested future-proofing primitive with no caller today. Named as such, not wired to a fake site.
- **Dead-code removal phrasing (Claude full removal, Codex conditioned):** remove the orphaned field/label/helper/type chain **after** re-proving unreferenced by `rg`; protect `findSeriesLeavesByPhase` / `resolveSeriesLeafArtifact`.
- **Prune resolver reuse (Codex):** reuse `discoverSeriesStates` / `seriesDir` / `issueDir` / `normalizeRepoPath`; force lane is exactly "own root" or "owning series container", never `issues/open/**`.
- **Stale status line (Codex catch, Claude conceded):** this brief's old "Awaiting planning approval" line was corrected during synthesis.

## Regression Checklist

- `bun issues/.scripts/lifecycle.ts --self-test`
- `bun issues/.scripts/classify-merged-issue-roots.ts --self-test`
- New prune coverage: force-on-owned-snapshot succeeds; foreign `issues/open/<other>/` dirt refuses.
- `bun run hooks:typecheck`.
- `assertSeriesMatchesPhysical` / `auditLiveSeries` hold for a live series with retained terminal leaves.
- Standalone-issue merge cleanup unchanged (folder removed on merge).
- Ledger retain-terminal-leaf behavior unchanged; `state.yaml` leaves still record each merged leaf at `D-merge`.
- No third decision site for retirement introduced.

## Rollout Notes

- Out-of-repo prose edits (both global merge-issue mirrors) land outside the issue worktree/branch and are not proven by repo tests; verify both files by inspection and record the two-file check before sign-off.
- Orphan-code removal is gated on a re-run `rg` proof at execution time.

## Done Means

A merged series leaf keeps its folder and `SERIES.md` row, one lifecycle predicate decides retirement eligibility for both the sweep classifier and the aligned merge prose, the whole container retires atomically in one cleanup commit only when every leaf is terminal, and the worktree prune no longer needs a manual force — all proven by self-tests and consistent with the existing physical-vs-ledger audit.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `issues/.scripts/classify-merged-issue-roots.ts`
- `issues/.scripts/prune-worktree.ts`
- `.claude/docs/reference-index.md`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`

## Doc/Code Tensions

- **`implementation/plan.md` status line was stale (resolved this pass).** The brief opened with "Awaiting planning approval" while planning was synthesized/approved and the control-root phase was `I-draft`. Corrected during synthesis to read as the current execution-planning contract.
- **Classifier dead-code sole-caller facts (confirmed).** `rg` confirms `residualLeafFolderPresent` is consumed only at `classify-merged-issue-roots.ts:175` and `seriesLeafArtifactsByPhase` only at `:357`; removing both surfaces orphans the field/label/helper/type chain. Re-confirm before deletion at execution time.
- Planning-phase tensions remain recorded in `planning/plan.md` and are not duplicated here.

## Addendum Log

- 2026-06-18 — Implementation scaffold seeded at issue creation. Awaiting planning approval before implementation positions are written.
- 2026-06-18 — Claude and Codex independent implementation positions written, then one rebuttal round each. Both converged on the same four-slice architecture (lifecycle predicate+guard, classifier predicate-routing + over-delete-surface removal, owned-boundary prune, both prose mirrors).
- 2026-06-18 — Implementation synthesis: merged both positions + both rebuttals into this execution brief. No unresolved fork. Resolved details: two-edit discipline in Step 2, guard-honesty framing, dead-code removal gated on re-proven `rg`, prune resolver reuses lifecycle helpers, stale status line corrected. Awaiting operator approval to advance to `I-ready`.
