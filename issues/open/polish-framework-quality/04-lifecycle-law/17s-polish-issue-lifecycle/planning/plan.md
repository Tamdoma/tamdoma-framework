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

Observable end state: `bun issues/.scripts/lifecycle.ts --self-test` green; `bun run issues:pull-init-payload` completes with its built-in `assertByteIdentity` green; `docs:check-merge-recipe-coverage` (which validates BOTH mirrors' merge-issue SKILL.md against fixtures) green; a role-swap-normalized diff across mirrors is empty; all repo gates green; a directory leaf's `created` value stays stable when later implementation commits add files that sort before the materialization scaffold.

## Scope Of The Leaf

~/.claude/skills/{broadcast,check,consult,explain,implement,init,merge,seed}-issue*/** and the ~/.codex mirrors, plus repo issues/.scripts via the sanctioned sync lane.

Named surfaces: 16 global skill folders (8 × 2 mirrors) including the init-issues payload and sync-payload.ts; repo `issues/.scripts/*.ts` updated only through `bun run issues:pull-init-payload`.

## Non-Goals

- No lifecycle semantics changes: phase names (`P-draft` … `D-merge`), CLI verbs (`phase`, `transition`), state.yaml fields, transition guards, and checkpoint-commit behavior are frozen. **One explicit carve-out:** the `createdRepresentativePath` repair is authorized as an invariant restoration, not a semantics change — a directory leaf's `created` value must not shift because a later implementation commit adds a tracked file that sorts before the materialization scaffold (the instability leaf 04 hit live). The repair is authored payload-side after the port and reaches the repo through the sync lane, proven by a fixture that reproduces the failure.
- No changes to the locked templates inside consult-issue (Breakdown Schema, SERIES.md template, Leaf Issue template, forbidden-term scan list) beyond wording the templates themselves mark as free prose — template-locked blocks are byte-frozen.
- No direct edits to repo `issues/.scripts/` (sync lane only); no edits to repo workflow scripts (leaf 04).
- Do not run `bun run issues:pull-init-payload` before the repo→payload port and the payload-side invariant fix complete: the lane has no dry-run or report mode — `pull-init-issues-payload.ts` delegates straight to `sync-payload.ts --into <repo-root>`, which copies unconditionally — so run today it would overwrite the repo's newer lifecycle scripts with the stale payload (confirmed live by leaf 04). The pre-port baseline uses read-only hash/diff commands only; no report mode is added to `sync-payload.ts` (YAGNI — an existing one-off diff covers the need).
- No `.env` contents in any parity gate, diff artifact, parity note, or issue artifact: `broadcast-issue/.env` in each mirror is operator secret state, not role-swap prose. Scratch-copy staging that touches secret files stays local-only and unreported.

## Cross-Leaf Tripwire Notes (from leaf 04, polish-workflow-scripts)

- **Live-confirmed during leaf 04 verification (2026-07-02): running `issues:pull-init-payload` in a checkout OVERWRITES that checkout's `issues/.scripts/` from the global payload.** In leaf 04's worktree it replaced `classify-merged-issue-roots.ts`, `lifecycle.ts`, and `prune-worktree.ts` with the older payload versions (repo HEAD is newer); the changes were restored via `git checkout -- issues/.scripts/`. This concretely confirms the port-repo-to-payload-first ordering: the sync lane regresses the repo if run before the port.
- `pull-init-issues-payload.ts` left byte-identical by leaf 04 (its diff was verified empty), exactly as this leaf depends on.
- `.claude/workflow/scripts/classify-merge-for-docs-review.ts` imports `type DiffEntry` from `issues/.scripts/audit-reference-index-drift.ts`; renaming or moving that export (or the file) breaks leaf-04 territory and `hooks:typecheck`.
- Leaf 04 created `.claude/workflow/scripts/shared-utils.ts` housing single copies of `assert`, `defaultRoot`, and `normalizeRepoPath` for the workflow scripts. The third `normalizeRepoPath` copy and the `splitMarkdownRow` duplicate in `issues/.scripts/audit-reference-index-drift.ts` were recorded, not touched (this leaf's territory); note that `issues/.scripts/` must stay payload-portable, so it cannot import from `.claude/workflow/scripts/`.
- **Live-confirmed lifecycle defect (2026-07-02): `createdRepresentativePath` in `lifecycle.ts` derives a leaf's `created` timestamp from the lexicographically first tracked file under the leaf folder. When a leaf's implementation later commits a file that sorts before the materialization scaffold (leaf 03's `implementation/artifacts/assertion-inventory-baseline.json`), the derived timestamp shifts and `assertSeriesMatchesPhysical` fails for EVERY transition on the series.** Leaf 04's C-ready transition was unblocked by an operator-approved patch of `state.yaml`'s `polish-hooks-tests.created` to the newly derived value; the fix is authorized by this brief's Non-Goals carve-out and executed per Workstream A2.
- No mirror divergence: every edit lands in both mirrors with only the documented Claude↔Codex role swaps differing.

## Deliverables

- Polished SKILL.md prose for all 8 skills in both mirrors; polished payload TS; reconciled init-issues mirror drift with an evidence-backed account of every drift line; the `createdRepresentativePath` invariant fix with its reproducing fixture; synced repo issues/.scripts; parity notes per file; deferred findings.

## Inputs Reviewed

Parent seed, quality-standards, the consult-issue SKILL.md mirror-contract clause ("any edit to one copy must be applied to the other so they differ only by Claude<->Codex role swaps"), package.json (issues:pull-init-payload, docs:check-merge-recipe-coverage, docs:audit-drift), lifecycle.ts function surface, sync-payload.ts internals (`PAYLOAD_FILES`, `SELF_TEST_FILES`, `--into` parsing, always-first `.codex` payload target), both planning consultant files with full rebuttal rounds.

## Findings

- This leaf edits the machinery that manages this very series' state — hence the sequential wave with no other leaf in flight (operator-locked). The series' own `state.yaml` transitions during this leaf run on the pre-sync repo scripts; sync lands as the leaf's final step with self-tests immediately after.
- `docs:check-merge-recipe-coverage` already validates both mirrors' merge-issue SKILL.md against repo fixtures — a ready-made cross-mirror acceptance instrument.
- The "106-line init-issues drift" resolves to a single `.claude`-only tooling file (`scripts/sync-payload.ts`), not shared-file divergence; the mirror SKILL.md pairs are byte-identical or role-swapped. The genuine reconciliation target is the payload-vs-repo lag: `lifecycle.ts` (repo adds the `phase` verb, `readIssuePhase`/`readSeriesLeafPhase`, the `created` state field, retirement guards, and a 5-arg `createSeriesState`; payload retains two dropped test blocks and `assertSeriesMatchesPhysical`), `prune-worktree.ts` (payload is a 24-line stub that treats `--self-test` as a worktree name, repo is a ~160-line boundary-aware dirty check with a self-test), and `classify-merged-issue-roots.ts` (payload retains dead `residualLeafFolderPresent` machinery the repo replaced with `isSeriesContainerRetirementEligible`); the other five payload files are byte-identical to repo. The repo side is the live, tested behavior this series itself runs on, so reconciliation is a meaning-preserving repo→payload catch-up. Both consultants' line-by-line inspection found no genuine behavioral fork (the repo is a superset plus dead-code removal); the implementation audit re-confirms, and any fork it does surface escalates to the operator rather than being picked silently.
- The sync lane doubles as the `.codex` payload mirroring instrument: `sync-payload.ts` invoked with no `--into` args syncs only the hard-coded `.codex` payload mirror, so `.codex` payload parity needs no manual copy — run the script once without `--into` after the payload port and origin self-tests, and once via `issues:pull-init-payload` for the repo at the end.
- `PAYLOAD_FILES` in `sync-payload.ts` is a hard-coded eight-file list: a new payload file (e.g. a `test-helpers.ts` dedup) would be silently invisible to the sync lane unless both `PAYLOAD_FILES` and `SELF_TEST_FILES` are updated and the import graph re-proven for fresh stamps. Absent that proof, duplicate helpers are aligned in place instead.
- Global folders have no version control (operator declined git init); the mirror-parity diff and the payload byte-identity check are the only cross-checks — implementation stages scratch copies before editing as the only rollback lane, excluding `.env` from any recorded artifact.
- Mirror-diff classification (role-swap-normalized, from both consultants' scans): explain/init/merge/seed pairs byte-identical; broadcast ×3 path swaps, check ×3 role swaps, implement ×1 — all legitimate; consult-issue carries many legitimate role swaps plus a deliberate Standard Review Sequence reorder (each mirror lists its own agent's pass first) and the `AskUserQuestion` (Claude) vs `request_user_input` (Codex) tool-name line — both classified as documented role-specific vocabulary to be preserved by the normalizer, not "fixed."

## Judge Synthesis

Both consultants, both rebuttals, and the operator-requested second round converge on one plan; no fork remains. The merged rulings:

1. **Reconciliation direction is repo→payload** (both positions, independently). The repo is the live, tested superset; the port is a meaning-preserving catch-up with `lifecycle --self-test` after each file.
2. **The report-mode baseline was fiction** (Codex's correction, conceded by Claude, re-verified live by both). The baseline uses read-only hash/diff commands; no report mode is added to `sync-payload.ts`.
3. **`.env` is classified secret state** (Codex's correction, accepted with Claude's addition): excluded from parity gates AND from every recorded artifact — diff outputs, parity notes, scratch-copy evidence.
4. **`createdRepresentativePath` is an authorized invariant repair** (Codex's synthesis requirement, accepted with Claude's routing refinement, then accepted back by Codex): fixture-first reproduction of "later file sorts before scaffold," fix authored payload-side after the port, delivered to the repo through the sync lane. Consequence both sides ratified: the final sync is a sanctioned propagation of repaired payload bytes proven by `assertByteIdentity`, not a byte restore of prior repo bytes.
5. **Claude's inherited disciplines stand** (accepted by Codex): scratch-copy staging before any mirror edit, the documented role-swap normalizer list, Decision 6 transition/phase benchmarks, and the `docs:check-merge-recipe-coverage` gate.
6. **Optional payload polish is gated, never a prerequisite** (Codex's tightening, accepted by Claude): a shared `test-helpers.ts` only if `PAYLOAD_FILES` + `SELF_TEST_FILES` are updated and fresh-stamp imports proven, else align duplicates in place; the `runSelfTest` structural split is polish and must not delay contract restoration.
7. **`.codex` payload mirroring uses the sync lane itself** (Claude's refinement, accepted by Codex): `sync-payload.ts` with no `--into` args, run after payload origin self-tests, never as a substitute for the read-only baseline.

## Decision

Approved plan shape: contract restoration first (Workstream A2 including the invariant fix), then mirror-paired prose polish, then gated payload polish, then the sync lane as the final delivery step with full verification. The single operator-vetoable classification — the `AskUserQuestion`/`request_user_input` line as documented role-specific vocabulary rather than drift — is the recommended reading of both consultants; if the operator vetoes it at plan approval, it becomes the one escalated drift line. Inherited operator-locked decisions are settled and not re-opened.

## Detailed Checklist

Workstream A — audit (first, read-only):
- [ ] Role-swap-normalized diff of all 8 skill pairs; classify every differing line, including the `AskUserQuestion`/`request_user_input` line and the deliberate Standard Review Sequence reorder as documented role-specific vocabulary; the normalizer encodes the documented swap list (names, tool names, pass ordering).
- [ ] Classify mirror diffs three ways: role/path swaps, source parity, excluded secret state (`.env` never enters a recorded artifact).
- [ ] Payload-vs-repo lag account for `lifecycle.ts`, `prune-worktree.ts`, `classify-merged-issue-roots.ts` with the repo→payload port proposal; line-by-line confirmation that no line encodes a behavioral fork (escalate any that does).
- [ ] Baseline: `lifecycle --self-test` (payload and repo), read-only hash/diff of payload vs repo `issues/.scripts/` (expect the three-file lag; do NOT invoke the sync lane), `docs:check-merge-recipe-coverage`, `docs:audit-drift`.
- [ ] Stage scratch copies of all 16 skill folders before any edit (no git under `~/.claude`/`~/.codex`; scratch copies are the only rollback); secret files, if copied, stay local-only and unreported.

Workstream A2 — reconciliation (contract restoration, before any polish):
- [ ] Port `lifecycle.ts`, `prune-worktree.ts`, `classify-merged-issue-roots.ts` repo→payload as a meaning-preserving catch-up; `lifecycle --self-test` green after each file.
- [ ] Add `prune-worktree.ts` to `SELF_TEST_FILES` in `sync-payload.ts`.
- [ ] Author the `createdRepresentativePath` invariant fix payload-side: first a fixture reproducing "later tracked file sorts before the materialization scaffold destabilizes `created` and fails `assertSeriesMatchesPhysical`," then the smallest fix that keeps a directory leaf's `created` stable across later commits; self-test green.
- [ ] Mirror the ported+fixed payload to `.codex` by running `sync-payload.ts` with no `--into` args (after origin self-tests); escalate any behavioral fork instead of picking it.

Workstream B — prose polish (per skill, mirror-paired):
- [ ] Part II pass on SKILL.md; frozen: phase names, state fields, locked templates (span-marked, byte-frozen), forbidden-term lists, footer/label formats agents emit, and merge-issue sentences that `docs:check-merge-recipe-coverage` fixtures match.
- [ ] Sequence: small pairs (broadcast, merge, explain) → check/implement/seed → consult-issue last; edit the `.claude` copy, apply the role-swapped edit to `.codex`, diff-verify per skill shows only documented swaps.
- [ ] Normalize the ×5 grounding boilerplate trio and the ×3 "Issue Root State" paragraph byte-identical across skills (both mirrors); refresh or drop merge-issue's stale `last_verified_at` tag with evidence; fix consult-issue's broken "Locked Text Fragments" self-reference after identifying the forbidden-term list's actual home; restructure merge-issue's ~800-word NORMALIZE bullet with the coverage gate green.

Workstream C — payload polish (gated):
- [ ] Part I pass on the 8 payload TS files (types, functions, errors, §11 free wins — lifecycle is operator-invoked but frequent); `lifecycle --self-test` green after every file.
- [ ] `test-helpers.ts` dedup ONLY if `PAYLOAD_FILES` and `SELF_TEST_FILES` are updated and the fresh-stamp import graph is proven; otherwise align duplicate helpers in place. `runSelfTest` split is optional polish, never blocking.
- [ ] Decision 6 benchmarks: transition/phase verb timings before/after with throwaway scripts.
- [ ] Payload edits mirrored to `.codex` via the no-`--into` sync run.

Workstream D — sync and verification:
- [ ] `bun run issues:pull-init-payload` as the final delivery step (sanctioned propagation of the repaired payload); built-in `assertByteIdentity` green; lifecycle self-test green on the synced repo scripts.
- [ ] Full repo gate suite green; `docs:check-merge-recipe-coverage` green against both mirrors; series state machinery proven live post-sync with a `phase` read AND the next real `transition` on this leaf; the `createdRepresentativePath` fixture passes on the synced copy.
- [ ] Parity note per changed file (never quoting `.env`); deferred findings recorded; consult-issue doc catch-up (4-arg → 5-arg `createSeriesState`, `phase` verb references) verified true for fresh stamps.

## Acceptance Criteria

lifecycle --self-test green, sync completes with `assertByteIdentity` green (after the port and invariant fix), mirror parity diff shows only documented role swaps, all repo gates green.

Individually checkable: (1) self-test exits 0 on payload and repo, pre- and post-sync; (2) post-port `issues:pull-init-payload` completes with its built-in `assertByteIdentity` green; (3) normalized mirror diff empty for all 8 pairs (documented role-swaps excepted; `.env` excluded as secret state); (4) merge-recipe coverage green on both mirrors; (5) the 106-line folder delta is accounted for as `sync-payload.ts` and the payload↔repo three-file lag is reconciled; (6) a fresh stamp exposes the `phase` verb (contract restored); (7) the `createdRepresentativePath` fixture reproduces the old failure against the pre-fix logic and passes against the fix, and a live `phase` read plus the next `transition` on this leaf succeed post-sync; (8) parity notes complete with no secret content.

## Constraints And Exclusions

Lifecycle phase names, CLI verbs, state.yaml fields, and locked skill templates frozen (the `createdRepresentativePath` invariant restoration is the sole authorized carve-out); edits land in both mirrors.

Binding operator-locked decisions: 1, 2, 4, 5, 6 (lifecycle scripts are hot-listed — benchmark transition/phase paths), 7, 8, 9, 14 (mirror contract, no git), 15 (sync lane), 16, 18 (sequential, nothing else in flight), 20 (see seed).

## Done Means

All 8 issue skills in both mirrors conform or carry justifications, mirrors are role-swap-identical, the payload and repo scripts are byte-matched and self-testing green, the `created` timestamp invariant holds under later commits, and lifecycle behavior is otherwise unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/llm-context.md`
- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`
- `package.json`
- `.claude/workflow/scripts/pull-init-issues-payload.ts`
- `~/.claude/skills/init-issues/scripts/sync-payload.ts`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The seed's "106-line init-issues mirror drift" is imprecise: verified by direct measurement, the mirror SKILL.md pairs are byte-identical or role-swapped, and the 106-line folder delta is entirely the `.claude`-only `scripts/sync-payload.ts`. The real divergence is the payload lagging repo `issues/.scripts/`; this leaf owns the repo→payload reconciliation.
- `sync-payload.ts` exists only in the `.claude` mirror — resolved at synthesis: it is the stamping/mirroring tooling of the `.claude`-side init lane, and doubles as the `.codex` payload mirroring instrument (no-`--into` invocation), so the asymmetry is by design; recorded, not reconciled. Its `SELF_TEST_FILES` omits `prune-worktree.ts`, which Workstream A2 fixes.
- The stamped payload lacks the `phase` CLI verb that the global SKILL.md files mandate, so repos freshly stamped today are broken until the port lands — a live defect this leaf's first milestone repairs.
- Global skill folders have no version control; operator declined git init — parity diffs and scratch copies are the only rollback evidence.
- The brief's original Workstream A baseline "`issues:pull-init-payload` in report mode" referenced a mode that does not exist: `.claude/workflow/scripts/pull-init-issues-payload.ts` delegates to `sync-payload.ts --into <repo-root>` with no dry-run/report flag, and `sync-payload.ts` parses only `--into` and always copies to the `.codex` payload mirror first. Discovered during the rebuttal grounding pass (2026-07-04); resolved at synthesis — the baseline is now read-only hash/diff commands and no report mode is added.
- `broadcast-issue/.env` differs across mirrors and contains secret values: classified at synthesis as operator secret state, excluded from all parity gates and recorded artifacts.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; operator scope expansion (global issue skills, "all of them"), the Phase-01 lifecycle-sources ruling, and grill rounds 1–4 bound this brief (2026-07-01).
- Cross-leaf tripwire notes delivered by leaf 04 implementation (2026-07-02).
- Brief reconciled to verified live measurements (2026-07-02): corrected SKILL.md line counts, reframed the "106-line drift" as the `.claude`-only `sync-payload.ts` plus a payload→repo lag, promoted repo→payload contract restoration to the first milestone (Workstream A2), and forbade running the sync lane before the port. Phase stays `P-draft`; Codex's independent position and both rebuttals remain pending.
- Planning synthesis (2026-07-05): merged both consultant positions plus both rebuttal rounds (including the operator-requested deeper debate). Rulings: read-only hash/diff baseline (report mode is fiction, none added), `.env` excluded as secret state from gates and artifacts, `createdRepresentativePath` authorized as invariant restoration authored payload-side and delivered via the sync lane, acceptance reworded to `assertByteIdentity` green, `.codex` payload mirrored via the no-`--into` sync invocation, optional payload polish gated behind `PAYLOAD_FILES`/`SELF_TEST_FILES` manifest proof. No operator fork remains; phase stays `P-synth` awaiting approval.
