# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `04-lifecycle-law`
Issue root: `issues/open/polish-framework-quality/04-lifecycle-law/17s-polish-issue-lifecycle/`

## User Intent Snapshot

Polish all 8 global issue-series skills in both mirrors plus the init-issues payload and repo issues/.scripts sync (~13.6k lines).

- Requested change: bring `broadcast-issue`, `check-issue`, `consult-issue`, `explain-issue`, `implement-issue`, `init-issues`, `merge-issue`, `seed-issue` in BOTH `~/.claude/skills/` and `~/.codex/skills/` up to quality-standards, polish the init-issues payload TS sources, and sync this repo's `issues/.scripts/` from the polished payload.
- Outcome sought: identical lifecycle semantics with clearer skill prose; mirrors role-swap-identical; repo scripts byte-matched to the payload.
- Why this matters now: the operator explicitly scoped the global issue-series skills into the series ("all of them") and chose polishing the sources over the stamped copy; a 106-line init-issues mirror drift already violates the mirror contract.
- Constraints and exclusions: seed Operator-Locked Decisions bind; lifecycle phase names, CLI verbs, state fields, and locked skill templates frozen; runs only when no other leaf is in flight.
- Decision trigger: operator scope expansion and Phase-01 grill ruling on lifecycle sources (2026-07-01).

## Observed Symptom

Lifecycle law prose and payload scripts predate the standard; the init-issues folders differ by 106 lines and the stamped payload has fallen behind the repo's lifecycle scripts.

Concretely, from direct measurement: per-mirror SKILL.md sizes — broadcast-issue 77, check-issue 244, consult-issue 881, explain-issue 223, implement-issue 217, init-issues 142, merge-issue 142, seed-issue 272 (~2,198 lines of skill prose per mirror). The earlier 719/2781 figures were folder totals that included the init-issues payload. The 106-line init-issues folder delta is not drift inside any shared file: the mirror SKILL.md pairs are byte-identical or legitimately role-swapped, and the delta is exactly one `.claude`-only file, `scripts/sync-payload.ts` (106 lines). The real divergence is between the stamped payload at `~/.claude/skills/init-issues/payload/issues/.scripts/` (8 TS files, lifecycle.ts 1,020 lines) and repo `issues/.scripts/`, where the repo is newer: the payload lacks the `phase` CLI verb, ships a stub `prune-worktree.ts`, and retains dead machinery the repo removed. Because the global SKILL.md files instruct `bun issues/.scripts/lifecycle.ts phase …` as a mandatory first step, a repo freshly stamped from today's payload is broken until the payload catches up.

## Expected Behavior

Identical lifecycle semantics, state transitions, and skill behavior; mirrors role-swap-identical; repo scripts byte-match the payload.

Observable end state: `bun issues/.scripts/lifecycle.ts --self-test` green; `bun run issues:pull-init-payload` reports byte identity; `docs:check-merge-recipe-coverage` (which validates BOTH mirrors' merge-issue SKILL.md against fixtures) green; a role-swap-normalized diff across mirrors is empty; all repo gates green.

## Scope Of The Leaf

~/.claude/skills/{broadcast,check,consult,explain,implement,init,merge,seed}-issue*/** and the ~/.codex mirrors, plus repo issues/.scripts via the sanctioned sync lane.

Named surfaces: 16 global skill folders (8 × 2 mirrors) including the init-issues payload and sync-payload.ts; repo `issues/.scripts/*.ts` updated only through `bun run issues:pull-init-payload`.

## Non-Goals

- No lifecycle semantics changes: phase names (`P-draft` … `D-merge`), CLI verbs (`phase`, `transition`), state.yaml fields, transition guards, and checkpoint-commit behavior are frozen.
- No changes to the locked templates inside consult-issue (Breakdown Schema, SERIES.md template, Leaf Issue template, forbidden-term scan list) beyond wording the templates themselves mark as free prose — template-locked blocks are byte-frozen.
- No direct edits to repo `issues/.scripts/` (sync lane only); no edits to repo workflow scripts (leaf 04).
- Do not run `bun run issues:pull-init-payload` in write mode before the repo→payload port completes: run today it would overwrite the repo's newer lifecycle scripts with the stale payload (confirmed live by leaf 04). The only pre-port run is read-only report mode to capture the baseline delta.

## Cross-Leaf Tripwire Notes (from leaf 04, polish-workflow-scripts)

- **Live-confirmed during leaf 04 verification (2026-07-02): running `issues:pull-init-payload` in a checkout OVERWRITES that checkout's `issues/.scripts/` from the global payload.** In leaf 04's worktree it replaced `classify-merged-issue-roots.ts`, `lifecycle.ts`, and `prune-worktree.ts` with the older payload versions (repo HEAD is newer); the changes were restored via `git checkout -- issues/.scripts/`. This concretely confirms the port-repo-to-payload-first ordering: the sync lane regresses the repo if run before the port.
- `pull-init-issues-payload.ts` left byte-identical by leaf 04 (its diff was verified empty), exactly as this leaf depends on.
- `.claude/workflow/scripts/classify-merge-for-docs-review.ts` imports `type DiffEntry` from `issues/.scripts/audit-reference-index-drift.ts`; renaming or moving that export (or the file) breaks leaf-04 territory and `hooks:typecheck`.
- Leaf 04 created `.claude/workflow/scripts/shared-utils.ts` housing single copies of `assert`, `defaultRoot`, and `normalizeRepoPath` for the workflow scripts. The third `normalizeRepoPath` copy and the `splitMarkdownRow` duplicate in `issues/.scripts/audit-reference-index-drift.ts` were recorded, not touched (this leaf's territory); note that `issues/.scripts/` must stay payload-portable, so it cannot import from `.claude/workflow/scripts/`.
- **Live-confirmed lifecycle defect (2026-07-02): `createdRepresentativePath` in `lifecycle.ts` derives a leaf's `created` timestamp from the lexicographically first tracked file under the leaf folder. When a leaf's implementation later commits a file that sorts before the materialization scaffold (leaf 03's `implementation/artifacts/assertion-inventory-baseline.json`), the derived timestamp shifts and `assertSeriesMatchesPhysical` fails for EVERY transition on the series.** Leaf 04's C-ready transition was unblocked by an operator-approved patch of `state.yaml`'s `polish-hooks-tests.created` to the newly derived value; the heuristic itself (e.g., pinning the representative file at materialization, or taking the earliest creation date across the folder) needs a real fix in this leaf.
- No mirror divergence: every edit lands in both mirrors with only the documented Claude↔Codex role swaps differing.

## Deliverables

- Polished SKILL.md prose for all 8 skills in both mirrors; polished payload TS; reconciled init-issues mirror drift with an evidence-backed account of every drift line; synced repo issues/.scripts; parity notes per file; deferred findings.

## Inputs Reviewed

Parent seed, quality-standards, the consult-issue SKILL.md mirror-contract clause ("any edit to one copy must be applied to the other so they differ only by Claude<->Codex role swaps"), package.json (issues:pull-init-payload, docs:check-merge-recipe-coverage, docs:audit-drift), lifecycle.ts function surface.

## Findings

- This leaf edits the machinery that manages this very series' state — hence the sequential wave with no other leaf in flight (operator-locked). The series' own `state.yaml` transitions during this leaf run on the pre-sync repo scripts; sync lands as the leaf's final step with self-tests immediately after.
- `docs:check-merge-recipe-coverage` already validates both mirrors' merge-issue SKILL.md against repo fixtures — a ready-made cross-mirror acceptance instrument.
- The "106-line init-issues drift" resolves to a single `.claude`-only tooling file (`scripts/sync-payload.ts`), not shared-file divergence; the mirror SKILL.md pairs are byte-identical or role-swapped. The genuine reconciliation target is the payload-vs-repo lag: `lifecycle.ts` (repo adds the `phase` verb, `readIssuePhase`/`readSeriesLeafPhase`, the `created` state field, retirement guards, and a 5-arg `createSeriesState`; payload retains two dropped test blocks and `assertSeriesMatchesPhysical`), `prune-worktree.ts` (payload is a 24-line stub, repo is a ~160-line boundary-aware dirty check with a self-test), and `classify-merged-issue-roots.ts` (payload retains dead `residualLeafFolderPresent` machinery the repo replaced with `isSeriesContainerRetirementEligible`); the other five payload files are byte-identical to repo. The repo side is the live, tested behavior this series itself runs on, so reconciliation is a meaning-preserving repo→payload catch-up. A line-by-line audit must still confirm no line encodes a genuine behavioral fork; any that does escalates to the operator at plan approval, not a silent pick.
- Global folders have no version control (operator declined git init); the mirror-parity diff and the payload byte-identity check are the only cross-checks — implementation should stage scratch copies before editing as working hygiene.

## Recommended Direction

Part II for SKILL.md prose (mirror-paired edits), Part I for payload TS; reconcile the payload-vs-repo lag repo→payload before any sync; sync repo via bun run issues:pull-init-payload only after the port.

Highest-stakes first milestone (land even if later polish stalls): restore the broken contracts. Port the three lagging payload files up to the repo (`lifecycle.ts`, `prune-worktree.ts`, `classify-merged-issue-roots.ts`) as a meaning-preserving catch-up with `lifecycle --self-test` after each; update `SELF_TEST_FILES` in `sync-payload.ts` to add `prune-worktree.ts` (currently missing, though the repo version now self-tests); then run the sync lane, which becomes a byte-identity restore; then mirror the payload to `.codex`. This fixes fresh-stamp breakage and re-establishes the payload↔repo and mirror contracts.

Then the polish, strictly ordered: produce the read-only mirror-diff classification and payload-lag account first; polish skill prose mirror-pair by mirror-pair (edit `.claude` copy, apply role-swapped edit to `.codex` copy, diff-verify), smallest skills first and consult-issue last; polish payload TS with lifecycle self-test as the inner loop; finally run the full repo gate suite. The consult-issue doc catch-up (4-arg → 5-arg `createSeriesState`, and the SKILL prose referencing the `phase` verb) becomes true for fresh stamps only after the port.

## Decision Framing

- Confirm the reconciliation direction is repo→payload (the repo is the live, tested superset). The proposed answer is yes; only a genuine behavioral fork surfaced by the line-by-line audit reopens it, and that escalates to the operator rather than being picked silently.
- Classify the two non-obvious mirror lines as role-swaps, not drift: `consult-issue` `AskUserQuestion` (Claude) vs `request_user_input` (Codex), and the deliberate Standard Review Sequence reorder where each mirror lists its own agent's pass first. If the operator disagrees on the tool-name line, it becomes the one escalated drift line.
- Whether `sync-payload.ts` should exist in the `.codex` mirror too — recommend from how codex-side init actually stamps payloads; today it is the sole `.claude`-only file and the entire 106-line folder delta.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — audit (first, read-only):
- [ ] Role-swap-normalized diff of all 8 skill pairs; classify every differing line, including the `AskUserQuestion`/`request_user_input` line and the deliberate Standard Review Sequence reorder as documented role-swaps.
- [ ] Payload-vs-repo lag account for `lifecycle.ts`, `prune-worktree.ts`, `classify-merged-issue-roots.ts` with the repo→payload port proposal; line-by-line confirmation that no line encodes a behavioral fork (escalate any that does).
- [ ] Baseline: lifecycle --self-test (payload and repo), `issues:pull-init-payload` in report mode (expect differences reported, not identity), docs:check-merge-recipe-coverage, docs:audit-drift.
- [ ] Stage scratch copies of all 16 skill folders before any edit (no git under `~/.claude`/`~/.codex`; scratch copies are the only rollback).

Workstream A2 — reconciliation (contract restoration, before any polish):
- [ ] Port `lifecycle.ts`, `prune-worktree.ts`, `classify-merged-issue-roots.ts` repo→payload as a meaning-preserving catch-up; `lifecycle --self-test` green after each file.
- [ ] Add `prune-worktree.ts` to `SELF_TEST_FILES` in `sync-payload.ts`.
- [ ] Mirror the ported payload to the `.codex` copy; escalate any behavioral fork instead of picking it.

Workstream B — prose polish (per skill, mirror-paired):
- [ ] Part II pass on SKILL.md; frozen: phase names, state fields, locked templates, forbidden-term lists, footer/label formats agents emit.
- [ ] Mirror diff after each skill shows only role swaps.

Workstream C — payload polish:
- [ ] Part I pass on the 8 payload TS files (types, functions, errors, §11 free wins — lifecycle is operator-invoked but frequent).
- [ ] lifecycle --self-test green after every file; payload edits mirrored to the `.codex` payload copy.

Workstream D — sync and verification:
- [ ] `bun run issues:pull-init-payload` syncs repo issues/.scripts (a byte-identity restore, since Workstream A2 already aligned payload↔repo); byte-identity confirmed; lifecycle self-test green on the synced copy.
- [ ] Full repo gate suite green; `docs:check-merge-recipe-coverage` green against both mirrors; series state transitions still function (verified with a `phase` read on this leaf).
- [ ] Parity note per changed file; deferred findings recorded.

## Acceptance Criteria

lifecycle --self-test green, payload sync byte-identity green (after the port), mirror parity diff shows only role swaps, all repo gates green.

Individually checkable: (1) self-test exits 0 on payload and repo, pre- and post-sync; (2) post-port sync reports byte identity; (3) normalized mirror diff empty for all 8 pairs (documented role-swaps excepted); (4) merge-recipe coverage green on both mirrors; (5) the 106-line folder delta is accounted for as `sync-payload.ts` and the payload↔repo three-file lag is reconciled; (6) a fresh stamp exposes the `phase` verb (contract restored); (7) parity notes complete.

## Constraints And Exclusions

Lifecycle phase names, CLI verbs, state.yaml fields, and locked skill templates frozen; edits land in both mirrors.

Binding operator-locked decisions: 1, 2, 4, 5, 6 (lifecycle scripts are hot-listed — benchmark transition/phase paths), 7, 8, 9, 14 (mirror contract, no git), 15 (sync lane), 16, 18 (sequential, nothing else in flight), 20 (see seed).

## Done Means

All 8 issue skills in both mirrors conform or carry justifications, mirrors are role-swap-identical, the payload and repo scripts are byte-matched and self-testing green, and lifecycle behavior is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/llm-context.md`
- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The seed's "106-line init-issues mirror drift" is imprecise: verified by direct measurement, the mirror SKILL.md pairs are byte-identical or role-swapped, and the 106-line folder delta is entirely the `.claude`-only `scripts/sync-payload.ts`. The real divergence is the payload lagging repo `issues/.scripts/`; this leaf owns the repo→payload reconciliation.
- `sync-payload.ts` exists only in the `.claude` mirror — asymmetry to resolve during planning; its `SELF_TEST_FILES` also omits `prune-worktree.ts`, which the repo version now self-tests.
- The stamped payload lacks the `phase` CLI verb that the global SKILL.md files mandate, so repos freshly stamped today are broken until the port lands — a live defect this leaf's first milestone repairs.
- Global skill folders have no version control; operator declined git init — parity diffs and scratch copies are the only rollback evidence.
- The brief's Workstream A baseline "`issues:pull-init-payload` in report mode" references a mode that does not exist: `.claude/workflow/scripts/pull-init-issues-payload.ts` delegates to `sync-payload.ts --into <repo-root>` with no dry-run/report flag, and `sync-payload.ts` parses only `--into` and always copies to the `.codex` payload mirror first. Discovered during the rebuttal grounding pass (2026-07-04); synthesis must replace the baseline with read-only hash/diff commands.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; operator scope expansion (global issue skills, "all of them"), the Phase-01 lifecycle-sources ruling, and grill rounds 1–4 bound this brief (2026-07-01).
- Cross-leaf tripwire notes delivered by leaf 04 implementation (2026-07-02).
- Brief reconciled to verified live measurements (2026-07-02): corrected SKILL.md line counts, reframed the "106-line drift" as the `.claude`-only `sync-payload.ts` plus a payload→repo lag, promoted repo→payload contract restoration to the first milestone (Workstream A2), and forbade running the sync lane before the port. Phase stays `P-draft`; Codex's independent position and both rebuttals remain pending.
