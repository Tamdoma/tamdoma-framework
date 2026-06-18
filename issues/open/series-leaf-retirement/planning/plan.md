# Planning Brief

Issue root: `issues/open/series-leaf-retirement/`
Seed: `issues/open/series-leaf-retirement.md`

## User Intent Snapshot

- **Requested change:** Stop the merge tooling from retiring a series leaf's issue artifacts when a single leaf merges. Make leaf-folder + `SERIES.md`-row retirement a deterministic decision owned by one authority, eligible only when the whole series is terminal.
- **Outcome sought:** A series-leaf merge delivers code to `main` and advances only the durable ledger; the leaf folder and its `SERIES.md` row stay in place until the final leaf merges, at which point the entire series container retires in one pass. The merged-worktree prune also succeeds on the happy path.
- **Why this matters now:** It already fired in production. Commit `509aba7d` deleted the `01p-persuasion-doctrine` leaf folder (6 files, 654 lines) and its `SERIES.md` row while `strategy-7r-audit` was still live; `1946684c` was the manual restore. It will recur for every leaf of every series until the contract is enforced in code.
- **Constraints and exclusions:** Do not change standalone-issue merge cleanup; mirror it at series granularity. Do not alter the durable ledger's retain-terminal-leaf behavior. One deterministic authority, not a third decision site. Keep the prune fix narrow — it must not loosen protection against discarding genuine unmerged work.
- **Decision trigger:** Operator approval of this planning brief, after both consultants post independent positions and one rebuttal round each, advances the issue to implementation planning.

## Scope

In scope (one systemic contract, one deterministic authority):

- A retirement-eligibility predicate in `issues/.scripts/lifecycle.ts` answering deterministically whether a series container's leaf folders/rows are retirement-eligible — true only when every leaf is terminal (`D-merge`).
- A companion guard in the same module that raises if per-leaf retirement is attempted while the series is live, so the wrong behavior fails loudly.
- Routing the merged-root sweep classifier (`issues/.scripts/classify-merged-issue-roots.ts`) through that predicate: it must stop classifying a terminal-phase leaf folder as independently deletable residue while the series container is live. Container-level retirement becomes the only path that removes leaf folders, and only when all leaves are terminal.
- De-contradicting the merge-issue skill prose so it states one rule: per-leaf merge advances the ledger only; the leaf folder and `SERIES.md` row are retained; the whole container retires together at final-leaf merge.

Coupled secondary defect (in scope, separable workstream at execution time):

- The merged-worktree prune step (`issues/.scripts/prune-worktree.ts`) failing because the worktree still carries the inert, superseded issue-folder snapshot as dirt.

## Non-Goals

- Standalone (non-series) issue merge cleanup. That behavior is correct and is the analogy the series rule mirrors at series granularity, not alter.
- The durable series ledger's semantics beyond keeping it authoritative. State leaves already correctly retain terminal leaves; do not touch that.
- The already-completed local remediation (`1946684c`) that restored the one folder and row this incident removed. Done, not part of this fix.
- Upgrading this into a series issue. This is one systemic contract; it materializes as a single standalone issue.

## Deliverables

1. `issues/.scripts/lifecycle.ts` — new exported retirement-eligibility predicate + raising guard, plus self-test cases proving both, with the existing two inline "all leaves terminal" computations folded into the predicate (DRY).
2. `issues/.scripts/classify-merged-issue-roots.ts` — series-container classification and the per-leaf gather changed so terminal leaf folders are never independently classified deletable while the container is live; self-test updated to lock the new verdict matrix.
3. `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md` — FINALIZE/SWEEP prose de-contradicted and aligned to the deterministic authority (out-of-repo, mirrored pair; see Doc/Code Tensions).
4. `issues/.scripts/prune-worktree.ts` — prune succeeds when the only worktree dirt is the superseded issue-folder snapshot, without weakening the unmerged-work guard; self-test or fixture coverage.
5. `.claude/docs/reference-index.md` — row for `classify-merged-issue-roots.ts` (line ~283) updated to the new "retain-until-series-terminal" residue contract; `lifecycle.ts` row (line ~404) updated if the predicate is named in it.

## Inputs Reviewed

- Seed report `issues/open/series-leaf-retirement.md` (pre-planning source material).
- `issues/.scripts/lifecycle.ts` — phase model, series state, `assertSeriesMatchesPhysical`, `discoverSeriesStates`, `auditLiveSeries`.
- `issues/.scripts/classify-merged-issue-roots.ts` — `classifySeriesContainer`, `classifyIssueRoot`, `collectIssueRootSignals`, `seriesLeafArtifactsByPhase`, self-test.
- `issues/.scripts/prune-worktree.ts` — the bare `git worktree remove` (no `--force`).
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md` — FINALIZE step 4, SWEEP step 5.
- `.claude/docs/reference-index.md` — rows 283/397/404 describing the current contract and the skills-vs-module authority split.
- Live incident: commits `509aba7d` (removal) and `1946684c` (restore) on `strategy-7r-audit`.

## Findings

- **The bug already violates an existing in-repo invariant.** `assertSeriesMatchesPhysical` (lifecycle.ts:404-426) requires the set of physical leaf artifacts to equal the set of state-ledger leaf keys. The ledger retains a merged leaf at `D-merge`, so deleting that leaf's folder while its state entry survives makes physical ≠ state and trips the audit. That is almost certainly why the operator had to restore the folder. The retention rule the seed wants is therefore not a new constraint — it is what the lifecycle module already implicitly enforces. The fix aligns the merge paths to an invariant the codebase already holds.
- **Two independent code paths plus prose decide leaf-folder fate today.** (1) The merge-issue SKILL FINALIZE step removes "this root" and reconciles the `SERIES.md` row. (2) `collectIssueRootSignals` gathers every `D-merge` leaf as an independent issue root via `gatherIssueRoot`/`classifyIssueRoot`, which returns `merged` once the branch is gone/ancestor and deliverables are in `HEAD`; the SWEEP prose then deletes `MERGED` residue. Either path removes a terminal leaf folder mid-series.
- **`residualLeafFolderPresent` currently fights the desired end-state.** `classifySeriesContainer` returns `pending` whenever any `^\d{2}[ps]-` folder remains. Under the desired rule, leaf folders are *supposed* to persist until container retirement, so the container could otherwise never become eligible while its own retained folders exist. This is the surface that must change: container eligibility keys on "all leaves terminal" (the predicate) plus git-safety signals, not on absence of leaf folders.
- **The "all leaves terminal" decision is already computed twice inline** — in `gatherSeriesContainer` (`leafState.phase !== 'D-merge'`) and in `gatherRootSeed`. Centralizing it in a lifecycle predicate is a genuine DRY consolidation and gives the seed's "single authority" for free.
- **The deterministic split the reference-index documents fits this fix.** reference-index.md:397: "the skills own prompt-native phase semantics ... while `issues/.scripts/lifecycle.ts` owns executable parser/writer law." Retirement eligibility is an executable, deterministic computation over phase state — it belongs in `lifecycle.ts`. The sweep classifier composes that phase-law predicate with git reality (no live worktree, branches gone/ancestor). The prose stops *deciding* and starts *citing*.
- **The prose deliverable is out-of-repo and doubled.** `merge-issue/SKILL.md` is a global skill at `C:/Users/ijura/.claude/skills/` mirrored byte-for-byte at `C:/Users/ijura/.codex/skills/`. It is NOT a repo file, so the seed's anchor `.claude/skills/merge-issue/SKILL.md` resolves to nothing in this checkout. Prose alignment edits land outside the issue's worktree/branch/merge flow and must be applied to both copies so they differ only by Claude↔Codex role.
- **The prune dirt is the same superseded snapshot.** `prune-worktree.ts` calls `git worktree remove` without `--force`; a worktree whose only modification is the inert issue-folder snapshot is refused, forcing manual force-removal every series-leaf merge.

## Decision Framing

Inherited operator-locked decisions (settled, not re-opened): retain leaf folder + row until series-terminal; retire the whole container exactly once at final-leaf merge; one deterministic authority; do not change standalone cleanup; do not change ledger retain-terminal semantics; keep the prune fix narrow. **Operator-locked (2026-06-18): the merge-prose fix is applied to BOTH global merge-issue mirrors — `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md` and `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md` — as part of this issue's implementation; the two move together and differ only by Claude↔Codex role.**

Open forks planning/implementation must resolve:

- **Fork A — Where does the raising guard actually bind?** The deterministic decision site that authorizes deletion is the sweep classifier (code), not the merge prose (LLM). Option 1: predicate-only in the classifier (a live container simply never yields a per-leaf `merged` verdict) plus a self-test. Option 2: predicate **plus** an exported `assert...RetirementAllowed` that throws, wired into any code path that could remove a leaf folder, satisfying the seed's literal "refuses (raises)" with a throwing self-test. Leaning Option 2 because the seed explicitly wants loud failure; the predicate stays the pure source of truth and the guard is a thin wrapper.
- **Fork B — What replaces `residualLeafFolderPresent` in container eligibility?** Drop it as a `pending` trigger (leaf folders are expected until retirement) and gate on the predicate + worktree/branch git-safety signals. Confirm no other caller depends on `residualLeafFolderPresent` meaning "blocks retirement."
- **Fork C — How narrowly is the prune "superseded snapshot" recognized?** Proposed: before removal, read `git -C <worktree> status --porcelain`; if every dirty path is under `issues/open/**` (the reconciled issue artifacts), `git worktree remove --force`; if any dirty path is outside `issues/open/`, keep today's refuse-and-raise. This preserves the unmerged-work guard. Confirm the path predicate is the right boundary.
- **Fork D — Out-of-repo prose handling. RESOLVED (operator-locked 2026-06-18):** the implementation edits both global mirrors directly as part of this issue — `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md` and `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`. They are tracked as out-of-repo deliverables (not carried by the issue's worktree/branch/merge), verified by inspection, and must end identical except for Claude↔Codex role swaps. Implementation must explicitly confirm both files changed before sign-off, since the issue's merge flow cannot prove it.

## Detailed Checklist

### Workstream 1 — Deterministic authority in `lifecycle.ts`

- [ ] Add a pure exported predicate, e.g. `isSeriesContainerRetirementEligible(seriesState: SeriesState): boolean`, returning `true` iff every leaf phase is `D-merge`.
- [ ] Add a raising guard, e.g. `assertSeriesLeafRetirementAllowed(seriesState, leaf)`, that throws a context-rich error (`series`, `leaf`, offending non-terminal leaves) when the predicate is false.
- [ ] Refactor the two inline "all leaves terminal" computations (`gatherSeriesContainer`, `gatherRootSeed` in the classifier consume this) to call the predicate — no third copy of the rule.
- [ ] Extend `runSelfTest()` in `lifecycle.ts`: predicate true on all-`D-merge` leaves, false on any non-terminal leaf; guard returns on eligible, throws on a live leaf.
- [ ] Confirm the predicate composes cleanly with `assertSeriesMatchesPhysical` — retained folders + retained state entries keep physical == state; container retirement removes both atomically.

### Workstream 2 — Route the sweep classifier through the authority

- [ ] In `classify-merged-issue-roots.ts`, replace the inline `anyLeafNonTerminal` logic in `gatherSeriesContainer` and `gatherRootSeed` with the lifecycle predicate.
- [ ] Change `classifySeriesContainer` so `residualLeafFolderPresent` no longer forces `pending` (leaf folders are expected to persist until container retirement); eligibility = all leaves terminal + no live leaf worktree + all leaf branches gone/ancestor.
- [ ] Remove (or neutralize) the `collectIssueRootSignals` loop that gathers each `D-merge` leaf via `gatherIssueRoot` and can yield an independent `merged` verdict, so a terminal leaf folder is never independently deletable while the container is live.
- [ ] Ensure the only deletion authorization for leaf folders is the container-level `merged` verdict, which removes all leaf folders + `SERIES.md` + master `state.yaml` + parent `seed_path` together.
- [ ] Update `runSelfTest()`: a live series with one terminal leaf classifies the container `pending` and yields no per-leaf `merged` residue; an all-terminal series classifies the container `merged`; a terminal container with a present non-ancestor leaf branch stays `unknown`.

### Workstream 3 — De-contradict and align merge-issue prose (out-of-repo, mirrored)

- [ ] In FINALIZE (step 4), make the series-leaf path advance the ledger only: retain the leaf folder, retain the `SERIES.md` row, remove the self-tense "remove this root" clause as applied to leaves.
- [ ] In SWEEP (step 5), state container retirement as the single removal path: at final-leaf merge, retire `issues/open/<series>/` (all leaf folders, `SERIES.md`, `state.yaml`, parent `seed_path`) in one pass; remove per-leaf-folder removal language.
- [ ] Apply identical edits to `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`; verify the two differ only by Claude↔Codex role swaps.
- [ ] Confirm exactly one non-contradictory statement of the rule remains in the prose, matching the predicate.

### Workstream 4 — Prune fix (`prune-worktree.ts`)

- [ ] Before `git worktree remove`, inspect `git -C <worktree> status --porcelain`.
- [ ] If every dirty entry is under `issues/open/**`, remove with `--force`; otherwise keep the current refuse-and-raise with full context (name, path, branch, offending paths).
- [ ] Preserve the structured error on genuine unmerged work; do not blanket-`--force`.
- [ ] Add focused coverage proving force-on-superseded-snapshot succeeds and refuse-on-foreign-dirt still raises.

### Workstream 5 — Documentation/index alignment

- [ ] Update `.claude/docs/reference-index.md` row for `classify-merged-issue-roots.ts` (~line 283) to the retain-until-series-terminal residue contract.
- [ ] Update the `lifecycle.ts` row (~line 404) if the new predicate/guard is named there.
- [ ] Make the smallest edit that records the new truth; delete prose the change makes stale (per merge-issue docs rule).

### Preservation constraints

- [ ] Standalone-issue merge cleanup behavior unchanged (folder removed on merge).
- [ ] Ledger retain-terminal-leaf behavior unchanged; `state.yaml` leaves still record each merged leaf at `D-merge`.
- [ ] `assertSeriesMatchesPhysical` / `auditLiveSeries` still pass for a live series with terminal leaves retained.
- [ ] No third decision site for retirement is introduced.
- [ ] `bun issues/.scripts/lifecycle.ts --self-test` and `bun issues/.scripts/classify-merged-issue-roots.ts --self-test` pass.

## Acceptance Criteria

- A series-leaf merge leaves the leaf's folder and `SERIES.md` row intact and advances only the durable ledger; no per-leaf merge removes leaf artifacts.
- The merged-root sweep classifier does not flag any leaf folder as deletable while the series is live; a leaf folder can only become deletable as part of whole-container retirement.
- A single deterministic lifecycle predicate is the only place the leaf-vs-series retirement rule is decided; both the merge-finalize prose and the sweep classifier consult it, and a guard rejects premature leaf retirement deterministically, proven by a test.
- Final-leaf merge retires the whole container — all leaf folders, `SERIES.md`, `state.yaml`, and parent seed — in one pass, and only then.
- The merge-issue prose (both global mirrors) contains exactly one, non-contradictory statement of the rule, matching the deterministic authority.
- A merged worktree carrying only the inert issue-folder snapshot prunes successfully on the happy path with no manual override, while a worktree with genuine unmerged work is still refused.
- Lifecycle and classifier self-tests pass; `assertSeriesMatchesPhysical` holds for a live series with retained terminal leaves.

## Done Means

A merged series leaf keeps its folder and `SERIES.md` row, one lifecycle predicate decides retirement eligibility for both the sweep classifier and the (aligned) merge prose, the whole container retires atomically only when every leaf is terminal, and the worktree prune no longer needs a manual force — all proven by self-tests and consistent with the existing physical-vs-ledger audit.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `issues/.scripts/classify-merged-issue-roots.ts`
- `issues/.scripts/prune-worktree.ts`
- `.claude/docs/reference-index.md`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`

## Doc/Code Tensions

- **Seed anchor resolves out-of-repo.** The seed lists `.claude/skills/merge-issue/SKILL.md` as a grounding anchor, but no such repo file exists in this checkout. The merge-issue prose is a global skill at `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, mirrored byte-for-byte at `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`. Diverged: the in-repo path is empty; the prose deliverable lives in two global mirrors that must move together.
- **Merge prose is internally self-tense (confirmed).** FINALIZE step 4 says a `chore(<slug>): remove merged issue folder` commit "removing this root" while the same step also says "never delete a leaf folder while its series row survives." Two compliant readers produce opposite leaf outcomes. This is the core contradiction the issue resolves.
- **SWEEP code over-deletes (confirmed).** `collectIssueRootSignals` gathers each `D-merge` leaf as an independent root and `classifyIssueRoot` can return `merged`; combined with the SWEEP "delete only MERGED residue" prose, a terminal leaf folder is deletable mid-series. Diverged from the operator-confirmed retain-until-series-end contract.
- **`residualLeafFolderPresent` encodes the wrong default (confirmed).** `classifySeriesContainer` keeps a container `pending` while any leaf folder remains, which conflicts with retaining leaf folders until one-pass container retirement. Must change.
- **Ledger is right; retirement paths are wrong (confirmed).** `state.yaml` leaves retain each merged leaf at `D-merge`, and `assertSeriesMatchesPhysical` (lifecycle.ts:404-426) requires physical leaf folders to match those state keys — so per-leaf folder removal already breaks the live-series audit. The fix aligns the merge paths to an invariant the module already enforces.
- **Reference-index documents the current (about-to-change) contract.** reference-index.md:283 describes the sweep as deleting "only and all provably merged residue"; this row needs updating to the retain-until-series-terminal contract after implementation. reference-index.md:397's skills-vs-module authority split supports placing the predicate in `lifecycle.ts`.

## Addendum Log

- 2026-06-18 — Imported from seed `issues/open/series-leaf-retirement.md` as a single standalone issue (one systemic contract, one authority; operator said "create issue"). Grounding pass re-resolved all seed anchors against live code; confirmed the live incident (`509aba7d` removal, `1946684c` restore) and that the bug violates the existing `assertSeriesMatchesPhysical` invariant. Claude independent planning position written; `planning/codex.md` pending.
- 2026-06-18 — Operator decision: apply the merge-prose fix to both global merge-issue mirrors (`.codex` and `.claude`). Fork D resolved; recorded as out-of-repo, paired deliverables. No global skill edited during planning (implementation-phase work, gated on approval).
