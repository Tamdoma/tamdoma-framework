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

Lifecycle law prose and payload scripts predate the standard; init-issues mirrors show 106 lines of drift.

Concretely: per-mirror sizes — broadcast-issue 719, check-issue 244, consult-issue 881, explain-issue 223, implement-issue 217, init-issues 2781 (`~/.claude`) vs 2675 (`~/.codex`), merge-issue 142, seed-issue 272 lines. The payload at `~/.claude/skills/init-issues/payload/issues/.scripts/` carries 8 TS files (lifecycle.ts ≈ 1.1k lines) that stamp into every initialized repo, plus `scripts/sync-payload.ts` on the `.claude` side only.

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
- The init-issues drift (106 lines) must be classified line-by-line: legitimate role-swap differences, payload-content drift (one side lags), or `sync-payload.ts` presence asymmetry. Reconciliation direction must be meaning-preserving; if any drift line encodes a real behavioral difference, that becomes an operator decision at plan approval, not a silent pick.
- Global folders have no version control (operator declined git init); the mirror-parity diff and the payload byte-identity check are the only cross-checks — implementation should stage scratch copies before editing as working hygiene.

## Recommended Direction

Part II for SKILL.md prose (mirror-paired edits), Part I for payload TS; investigate and reconcile init-issues drift; sync repo via bun run issues:pull-init-payload.

Expansion: first classify the drift and produce the reconciliation account; then polish skill prose mirror-pair by mirror-pair (edit `.claude` copy, apply role-swapped edit to `.codex` copy, diff-verify); then polish payload TS with lifecycle self-test as the inner loop; finally run the sync lane and the full repo gate suite.

## Decision Framing

- Drift reconciliation direction per drift cluster (adopt `.claude` side, adopt `.codex` side, or merge) — evidence per cluster; behavioral differences escalate to the operator.
- Whether `sync-payload.ts` should exist in the `.codex` mirror too — consultants recommend from how codex-side init actually stamps payloads.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — drift audit (first, read-only):
- [ ] Role-swap-normalized diff of all 8 skill pairs; classify every differing line.
- [ ] init-issues drift account: per-cluster classification with reconciliation proposal; escalate behavioral clusters.
- [ ] Baseline: lifecycle --self-test, issues:pull-init-payload byte-report, docs:check-merge-recipe-coverage, docs:audit-drift green.

Workstream B — prose polish (per skill, mirror-paired):
- [ ] Part II pass on SKILL.md; frozen: phase names, state fields, locked templates, forbidden-term lists, footer/label formats agents emit.
- [ ] Mirror diff after each skill shows only role swaps.

Workstream C — payload polish:
- [ ] Part I pass on the 8 payload TS files (types, functions, errors, §11 free wins — lifecycle is operator-invoked but frequent).
- [ ] lifecycle --self-test green after every file; payload edits mirrored to the `.codex` payload copy.

Workstream D — sync and verification:
- [ ] `bun run issues:pull-init-payload` syncs repo issues/.scripts; byte-identity confirmed; lifecycle self-test green on the synced copy.
- [ ] Full repo gate suite green; `docs:check-merge-recipe-coverage` green against both mirrors; series state transitions still function (verified with a `phase` read on this leaf).
- [ ] Parity note per changed file; deferred findings recorded.

## Acceptance Criteria

lifecycle --self-test green, payload sync byte-identity green, mirror parity diff shows only role swaps, all repo gates green.

Individually checkable: (1) self-test exits 0 pre- and post-sync; (2) sync reports byte identity; (3) normalized mirror diff empty for all 8 pairs; (4) merge-recipe coverage green on both mirrors; (5) drift account covers all 106 lines; (6) parity notes complete.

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

- init-issues mirrors drift by 106 lines despite the mirror contract (seed-recorded; this leaf owns reconciliation).
- `sync-payload.ts` exists only in the `.claude` mirror — asymmetry to resolve during planning.
- Global skill folders have no version control; operator declined git init — parity diffs are the only rollback evidence.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; operator scope expansion (global issue skills, "all of them"), the Phase-01 lifecycle-sources ruling, and grill rounds 1–4 bound this brief (2026-07-01).
- Cross-leaf tripwire notes delivered by leaf 04 implementation (2026-07-02).
