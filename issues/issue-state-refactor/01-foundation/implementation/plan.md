# Implementation Brief - state-foundation

> Phase: implementation. Canonical execution plan for series leaf `01-foundation` of `issue-state-refactor`.
> Inherited decision context: `../planning/plan.md` (planning approved 2026-05-31, Option A on `created`).
> Status: Implementation synthesized and approved 2026-05-31. Leaf advanced to `I-ready`; execution (implement-issue) is next.

## Inherited Intent Snapshot

- **Requested change:** Stand up the new lifecycle primitives with zero behavior cutover — `issues/.scripts/lifecycle.ts` as one cohesive Bun module (the eight-phase `ISSUE_PHASES` data + `IssuePhase` union, the allowed-transition table, schema parsers, the legacy `parseIssueRootName` bridge, and `branchForSlug`), this repo's concrete `issues/config.yaml`, and additive series-master `state.yaml` records for every materialized leaf — while every existing folder name, seed filename, and read/write path stays byte-unchanged.
- **Execution outcome sought:** The inert primitive exists and is populated from actual repo state; nothing imports it yet; no tracked path moves. Leaf 01 is mergeable in isolation as the load-bearing first barrier of the strictly sequential series.
- **Why this implementation matters now:** Read-cutover (leaf 02) cannot begin until `state.yaml` already holds data and the shared module exists to read it. Foundation must introduce the primitives without moving any tracked path so it can merge ahead of any behavior change.
- **Constraints and exclusions:** Additive only — no prefix parse rerouted, no rename removed, no lazy on-first-use config bootstrap, no status board, no `framework:verify`-wired import of the new module (that is leaf 02). Pre-import portable root `.md` seeds stay state-free.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: clone the idioms already in `.claude/workflow/scripts/classify-merged-issue-roots.ts` rather than inventing a new module shape.
- **Execution trigger:** Both implementation consultants converged on module shape, placement, format, the YAML boundary, populate-from-physical-shape, git-anchored `created`, and the embedded self-test. The two schema-shape questions raised (per-leaf files; stored `branch`) are resolved in `## Synthesis Decisions` below on DRY plus the inherited acceptance wording — no open fork remains.

## Implementation Scope

- `issues/.scripts/lifecycle.ts` — one cohesive Bun TypeScript module holding all lifecycle law, born inert (imported by nothing in this leaf).
- Schema parsers + shape definitions for per-issue `state.yaml`, series-master `state.yaml`, and `issues/config.yaml`, defined inside that module.
- This repo's concrete `issues/config.yaml`.
- Additive series-master `state.yaml` for `issues/issue-state-refactor/` and `issues/pr-blueprint-phasing/`, populated from each series' actual physical shape.
- An embedded `--self-test` lane proving the inert primitive matches the legacy prefix parser, the transition law, all three schema parsers, and both live series shapes.

## Non-Goals

- No prefix parse rerouted; no rename behavior removed (leaf 02/03/04).
- No worktree home relocation; only the `worktree-<slug>` branch-name derivation is centralized (leaf 05 owns the home).
- No lazy on-first-use config bootstrap / discover-propose-confirm builder (leaf 06).
- No `framework:verify`-wired script imports the new module in this leaf; the self-test is **not** registered in `package.json` (the import/adapter decision is leaf 02).
- No per-leaf `state.yaml` files under series leaf folders (see Synthesis Decision 1).
- No stored `branch` field in any `state.yaml` record (see Synthesis Decision 2).
- No status board; no restore/rewrite of the missing `issue-series-structure.md` doc.

## Deliverables

1. `issues/.scripts/lifecycle.ts` — the only new runtime code artifact.
2. Inline schema definitions + parsers for per-issue `state.yaml`, series-master `state.yaml`, `issues/config.yaml`.
3. This repo's concrete `issues/config.yaml`.
4. `issues/issue-state-refactor/state.yaml` and `issues/pr-blueprint-phasing/state.yaml` — series masters keyed by clean leaf slug.
5. The embedded `--self-test` lane with inline fixtures plus the two live-series shape checks.

## Synthesis Decisions

These are the execution-shape rulings produced by this implementation synthesis. Items 3-8 are converged across both consultants (including two points where Codex's rebuttal conceded toward Claude's independent position, and one Codex idea Claude adopted); items 1-2 are the two schema-shape questions, both resolved here without a user call.

1. **Population writes series-master records only — no per-leaf `state.yaml` files.** Codex's independent checklist asked for both the series masters *and* one `state.yaml` in every materialized leaf root; its own rebuttal then withdrew that, and Claude's rebuttal independently reached the same conclusion. The approved planning Judge Synthesis is explicit: "one master `issues/<series-slug>/state.yaml` keyed by leaf slug; acceptance = exactly one matching state **record** per materialized leaf (**not necessarily a per-leaf file**)." Per-leaf files would create a dual source of truth with no drift-winner rule, and have no clean home for `issue-state-refactor`'s flat seed-file leaves. Per-issue `state.yaml` is reserved for genuine standalone prefixed roots — of which there are currently zero. **Decided: master records only.**
2. **`branch` is derived on read, never stored in `state.yaml`.** This was the one live fork between the rebuttals: Codex retained `branch: worktree-<slug>` as a tightening point; Claude argued to drop it. Resolved for Claude on DRY: `branch` is a pure function of the slug, and the slug is already the record key, so freezing it into every record re-scatters the exact value `branchForSlug` was created to centralize — the branch would then live in the function *and* in N data files. `created` is stored because it is **not** derivable from the key (it needs git history); `branch` is fully derivable, so the schema stores `phase`/`created` and derives `branch` via `branchForSlug(slug)` on read. (Nothing reads `branch` in this inert leaf regardless.) **Decided: do not store `branch`.**
3. **Module shape clones `classify-merged-issue-roots.ts`.** `#!/usr/bin/env bun`, `fs`/`path`/`execFileSync`, exported pure functions and types, inline `runSelfTest()` gated by `--self-test`, self-executing under `if (require.main === module)`. Converged.
4. **Self-test ships runnable-on-demand but unregistered.** `bun issues/.scripts/lifecycle.ts --self-test` works, but the module is wired into no `package.json` script and no `framework:verify` chain. Inertness is enforced by non-registration, not by omitting the test. Converged.
5. **YAML goes through top-level `js-yaml`, never the `.claude/` helper.** `js-yaml@4.1.1` is a `package.json` dependency. Importing `.claude/hooks/infrastructure/frontmatter-utils.ts` would chain the portable `issues/.scripts/` module back into `.claude/`, breaking both the portability rationale and the `issues/`/`framework:verify` boundary deferred to leaf 02. Validate external YAML once at the parser boundary; trust parsed types inside. Converged.
6. **Populate from each series' actual physical shape, then assert master-vs-physical agreement.** `issue-state-refactor` phase lives on the seed-filename prefix; `pr-blueprint-phasing` phase lives on the leaf-root folder name. Master keys are the **clean** leaf slugs from `SERIES.md` (`state-foundation`, `pr-prompt-intake`); the `NN<p|s>-` execution marker is used only for physical discovery and must never leak into a master key. Converged.
7. **`created` = oldest deterministic git first-add of the current representative path; fail, do not fabricate.** `execFileSync('git', ['-C', root, 'log', '--diff-filter=A', '--follow', '--format=%aI', '--', repoPath])`, take the oldest (last) entry; an empty result throws an `Error` naming the path. Meaning is the inherited Option A: "first tracked introduction of the current representative path," documented inline in the parser. No population-date fallback. Converged.
8. **Inertness is proven by an explicit no-runtime-import check** (Codex's idea, adopted by Claude): an `rg`-based scan over `.claude/`, `package.json`, hooks, and skill scripts returning zero hits for an import of `issues/.scripts/lifecycle.ts`, plus a `git --no-pager diff --stat` review showing additions only and zero rename rows. Converged.

## Risks

- **Inertness erosion.** Any import of `lifecycle.ts` from an existing runtime surface — especially a `framework:verify`-wired script — turns this foundation leaf into a read-cutover leaf, crossing the boundary planning deferred to leaf 02. Mitigation: Synthesis Decision 8.
- **Clean-slug keying is a silent-corruption trap.** Keying a master by the marker slug (`01s-state-foundation`) instead of the clean slug (`state-foundation`) still writes successfully but breaks leaf 02's join against the `SERIES.md` Leaf column. The marker split + assert-against-`SERIES.md` step is mandatory, not optional polish.
- **Two physical layouts, one schema.** `issue-state-refactor` (flat seed-file prefix) and `pr-blueprint-phasing` (folder-name prefix, no surviving seed `.md`) must be read from their real sources separately, then converged into the same master shape. Treating both as one layout misreads phases.
- **Active `pr-blueprint-phasing` worktree.** `worktree-pr-prompt-intake` is live for a leaf of the series whose master `state.yaml` this leaf writes. Population must record the durable folder-name prefix (`pr-prompt-intake: D-merge`) from the checkout it runs in, not anything transient about the mid-merge worktree. The series-master file is additive at the series root and does not touch the worktree's leaf folder.
- **`created` is a bulk-import date, by design.** Every target resolves to the `add issues` commit, so the value is honest-but-coarse. The inline definition is the only thing preventing leaf 02 from over-trusting it; misuse downstream — not derivation failure — is the residual risk.
- **Windows CRLF.** Write `state.yaml`/`config.yaml` with `\n` line endings and a trailing newline so `git diff --stat` stays clean and matches the repo's other generated YAML.
- **Typecheck coverage gap.** `hooks:typecheck` is scoped to `tsconfig.hooks.json` and will not see `issues/.scripts/`. Bun type-checks `.ts` at run, so the self-test still catches type errors; wiring `lifecycle.ts` into a tsc project is a leaf-02 concern consistent with the deferred import decision.
- **js-yaml portability (leaf 06, not now).** When `issues/.scripts/` ships to a bare project via `init-issues`, that project must also carry `js-yaml`. Flag as a leaf-06 packaging dependency; do not solve it here.

## Schema Shapes

Per-issue `state.yaml` — standalone issue (schema defined now; zero such issues exist to populate):

```yaml
slug: <slug>
phase: I-draft                       # one of ISSUE_PHASES
created: 2026-05-31T08:17:00+00:00    # first tracked introduction of the current representative path
```

Series-master `issues/<series-slug>/state.yaml` — keyed by clean leaf slug; `branch` is NOT stored (derive via `branchForSlug(slug)`):

```yaml
series: issue-state-refactor
created: 2026-05-31T08:17:00+00:00
leaves:
  state-foundation: { phase: <read from seed-filename prefix at run time>, created: 2026-05-31T08:17:00+00:00 }
  read-cutover:     { phase: P-draft, created: 2026-05-31T08:17:00+00:00 }
  # ... one record per SERIES.md leaf row
```

`issues/config.yaml` — explicit grounding paths, no discovery behavior:

```yaml
issues_root: issues
scripts_dir: issues/.scripts
worktree_root: .claude/worktrees
branch_prefix: worktree-
```

## Framework Anchors

- `.claude/docs/reference-index.md` is the required lookup map for durable framework surfaces. This implementation keeps `issues/.scripts/lifecycle.ts` and `issues/config.yaml` visible from the Root Artifacts section because they define the project-local issue lifecycle primitive.
- `.claude/docs/framework-overview.md` defines the `.claude/`, `.spec/`, and root-output zones and states that `framework:verify`-wired scripts must not source canonical data from `issues/`; this implementation preserves that boundary by adding an inert module with no runtime import.
- `.claude/docs/validation.md` grounds the verification shape: the lifecycle self-test, no-runtime-import scan, schema parsing checks, and reference-index coverage are deterministic evidence for the leaf.
- `.claude/docs/naming-convention.md` grounds the `IssuePhase`/`ISSUE_PHASES` naming guard so issue lifecycle phase terms stay distinct from blueprint phase terms.
- `.claude/workflow/skill-shape-contract.md` grounds the current skill workflow vocabulary and canonical spawn-lane terms used around consult/implement/check/merge; this leaf changes issue lifecycle data only and does not alter skill or subroutine dispatch.
- `.claude/skills/_principles/principles-meta.md` grounds the small, pattern-matching framework-component posture: clone established script style, avoid speculative abstractions, and prove behavior with checks.
- `.claude/skills/_principles/principles-test.md` grounds the review posture used for this repair: reproduce findings, rank severity, and update checklists only for verified work.

## Doc/Code Tensions

- The lifecycle module lives under `issues/.scripts/` for tool-neutral portability, while `.claude/docs/framework-overview.md` says `framework:verify`-wired scripts must not source canonical data from `issues/`. Leaf 01 resolves this by keeping the module inert and unregistered; leaf 02 owns the import-vs-adapter decision before any framework-wired read path consumes it.
- The reference index still names `issue-series-structure.md`, which is absent from the checkout. This implementation records the drift as follow-up and does not restore or rewrite that document.

## Ordered Execution Structure

### Step 1 — Module skeleton (`issues/.scripts/lifecycle.ts`)

- [x] Create the file with the `classify-merged-issue-roots.ts` skeleton: `#!/usr/bin/env bun`, `fs`/`path`/`execFileSync` imports, `if (require.main === module)` entry.
- [x] `export const ISSUE_PHASES = ['P-draft','P-synth','I-draft','I-synth','I-ready','C-ready','C-fix','D-merge'] as const;` then `export type IssuePhase = (typeof ISSUE_PHASES)[number];` (named `ISSUE_PHASES`/`IssuePhase` per the planning naming guard so it never collides with blueprint "phases").
- [x] `allowedTransitions: Record<IssuePhase, IssuePhase[]>` + `isAllowedTransition(from, to)` encoding the prefix ladder (`P-draft→P-synth→I-draft→I-synth→I-ready→C-ready→D-merge` plus the `C-ready→C-fix→C-ready` repair cycle). Data only; wired into no runtime path.
- [x] `parseIssueRootName(name)` whose output is asserted byte-identical to `.claude/workflow/scripts/classify-merged-issue-roots.ts` in the self-test (strips `.md`, matches the prefix table, returns `{ state, slug }`).
- [x] `branchForSlug(slug: string): string` returning `` `worktree-${slug}` ``; no worktree path/home logic (leaf 05).
- [x] `createdFor(repoPath, root)` via `git log --diff-filter=A --follow --format=%aI`, oldest entry; empty result throws naming the path.

### Step 2 — Schema parsers (same module)

- [x] `parseIssueState`, `parseSeriesState`, `parseIssuesConfig`: each takes the raw file string, runs `yaml.load`, validates the shape **once** at the boundary, and returns a typed record. Inside the module, trust parsed types — no `?.`, no re-guarding. Malformed input throws an `Error` naming the file and field; no success-shaped fallback.
- [x] Document the `created` Option A definition inline in `parseIssueState`/`parseSeriesState` so leaf 02 cannot misread it as true conception.

### Step 3 — Config (`issues/config.yaml`)

- [x] Write `issues/config.yaml` with `issues_root`, `scripts_dir`, `worktree_root`, `branch_prefix`; no runtime discovery behavior.

### Step 4 — Population (additive; renames nothing)

- [x] Resolve the issues root from `issues/config.yaml` (`issues_root`), not `__dirname` arithmetic, so the path is portable for leaf 06.
- [x] `issues/issue-state-refactor/state.yaml` — master keyed by clean leaf slug; phase read from each leaf's **seed-filename** prefix at run time (currently `state-foundation` sits in the implementation phase, the other five at `P-draft`).
- [x] `issues/pr-blueprint-phasing/state.yaml` — master keyed by clean leaf slug; phase read from each leaf's **folder-name** prefix (e.g. `pr-prompt-intake: D-merge`, `pr-angle-checkpoint: P-draft`).
- [x] No per-leaf `state.yaml` and no standalone per-issue `state.yaml` (none exist beyond the two series).
- [x] Apply the marker split `^(\d{2})([ps])-(.+)$` to derive clean leaf slugs; assert each master record's `phase` equals its physical prefix and that `SERIES.md` resolves exactly one physical artifact per leaf — zero or multiple matches is a hard error naming the leaf.
- [x] Derive `created` per representative artifact via `createdFor`; halt naming the path on any non-derivable target.

## Regression Checklist (preservation / inertness)

- [x] Every existing issue folder and seed filename byte-unchanged.
- [x] Every existing skill/script still reads prefixes; no runtime path imports `lifecycle.ts`.
- [x] The self-test is NOT registered in `package.json` and is in no `framework:verify` chain.
- [x] `SERIES.md` State column unchanged by the *population* pass (the `I-draft → I-synth` row edit for this leaf is the separate lifecycle transition, not a population write).
- [x] `state.yaml`/`config.yaml` written with `\n` endings + trailing newline.
- [ ] `git --no-pager diff --stat` shows additions only — zero rename rows.

## Verification Steps

- [x] `bun issues/.scripts/lifecycle.ts --self-test` passes, covering: phase parsing, legacy `parseIssueRootName` parity, all transition edges, `branchForSlug` derivation, all three schema round-trips, and both live series shapes from fixtures.
- [x] No-runtime-import check: `rg` over `.claude/`, `package.json`, hooks, and skill scripts returns zero hits for an import of `issues/.scripts/lifecycle.ts`.
- [ ] `git --no-pager diff --stat` confirms additions only, zero renames.
- [x] Confirm no prefix-routing or rename logic was modified in this leaf.

## Review Addendum

- Last review date: 2026-05-31
- Checked by agent: Claude
- Checker LLM: Claude (Opus 4.8)
- Addendum authored by: Claude
- Issue state: D-merge-01s-state-foundation.md
- Summary: Independent second-checker contract review (after Codex's pass) confirms the leaf is merge-ready. All six acceptance criteria and all eight synthesis decisions are satisfied; the self-test passes, the no-runtime-import scan returns zero import hits, and the implementation deliverables move no tracked path. One low-severity, non-blocking observation recorded below.

### Fix Checklist
- [x] No blocking findings; leaf remains merge-ready.
  - [x] `bun issues/.scripts/lifecycle.ts --self-test` -> `issues lifecycle: self-test ok` (legacy `parseIssueRootName` parity via the real classifier, all transition edges, three schema round-trips, both live-series physical-shape + git-derived `created` checks).
  - [x] No-runtime-import scan: only `reference-index.md:329-330` (catalog entries, not imports) reference `issues/.scripts/lifecycle`; zero `import`/`require` hits across `.claude/` and `package.json`; module unregistered.
  - [x] Implementation deliverables (`lifecycle.ts`, `config.yaml`, both `state.yaml`) are additive; the sole rename in the tree is the lifecycle seed-prefix transition `P-draft-01s -> D-merge-01s`, not an implementation write.
  - [x] Issue root, `SERIES.md`, and series-master `state.yaml` agree on `D-merge`; exactly one prefixed root for the slug; no active worktree for this series.
- [x] Non-blocking observation (no repair required for merge): `createdForCurrentRepresentative`/`stagedRenameSourceFor` add porcelain-v2 staged-rename parsing beyond the brief's named `createdFor`. It is correct and load-bearing while the seed rename is staged-but-uncommitted; once leaf 01 commits, `git log --follow` traces the rename and the staged-rename branch is unreached. Acceptable as-is; flagged for leaf-02 awareness.

## Rollout Notes

- Leaf 01 merges to main before leaf 02 begins (`SERIES.md` dependency barrier). It is mergeable in isolation: the inert primitives exist and are populated from real repo state, nothing reads them, and no path moved.
- The `framework:verify` import-vs-adapter boundary is an explicit leaf-02 decision; this leaf must not bake in the assumption that framework-wired scripts import up from `issues/.scripts/`.

## Cleanup / Follow-up Notes (not leaf-01 work)

- Record the missing `issue-series-structure.md` (`reference-index.md:328`) for follow-up — restore the artifact or correct the index.
- Record the `issues/.scripts/` vs `framework:verify` source boundary as an explicit leaf-02 decision (import up vs `.claude/`-owned adapter/copy).
- Flag `js-yaml` as a leaf-06 `init-issues` packaging dependency for bare target projects.

## Acceptance Criteria

- Every materialized leaf/issue has exactly one matching state **record** whose `phase` equals its current physical prefix (not necessarily a per-leaf file).
- `issues/config.yaml` and `issues/.scripts/lifecycle.ts` exist; the module is imported by no runtime path.
- No `state.yaml` record stores a `branch` field; `branchForSlug(slug)` is the single derivation.
- `created` is derived from deterministic git history, fails loudly (path named) on any non-derivable target, and is documented inline as "first tracked introduction of the current representative path" (Option A).
- Folder names and seed filenames are byte-unchanged; `git --no-pager diff --stat` shows additions only, zero renames.
- The module's `--self-test` passes and the no-runtime-import check returns zero hits.

## Done Means

Leaf 01 is mergeable in isolation: the inert primitives exist and are populated from actual repo state, nothing reads the new surfaces yet, no path moved, the `created` semantics are fixed by Option A, and the schema stores only non-derivable identity (`phase`/`created`) while deriving `branch` from the slug key.

## Addendum Log

- 2026-05-31: Implementation brief synthesized from both consultant independent positions and both rebuttal addendums plus the inherited planning decision. Converged on module shape (clone `classify-merged-issue-roots.ts`), unregistered embedded `--self-test`, direct `js-yaml`, populate-from-physical-shape with master-vs-physical assertion and clean-slug keying, git-anchored `created` fail-don't-fabricate, and the explicit no-runtime-import check (Codex's idea, adopted). Resolved the two schema-shape questions without a user call: master records only — no per-leaf files (both rebuttals converged here against Codex's independent checklist), and `branch` derived on read rather than stored (Claude's rebuttal over Codex's retained tightening point, on DRY). Leaf advanced `I-draft -> I-synth` (synthesis complete, approval pending); no active worktree for this series, so the seed rename and `SERIES.md` row were applied in the main checkout only.
- 2026-05-31: User approved the implementation brief; leaf advanced `I-synth -> I-ready` (seed and `SERIES.md` synced in the main checkout). Execution via implement-issue is the next durable step.
- 2026-05-31: Mandatory QA reviewer pass ran after the initial implementation. Verified inert placement, unregistered self-test, clean-slug series masters, no branch fields, no per-leaf state files, LF/trailing-newline data files, and current git-derived `created` values on sampled representative artifacts. Left two repair items open: real legacy parser parity in `runSelfTest()` and exact physical-artifact plus stored-created assertions in the live-series check.
- 2026-05-31: Second mandatory QA pass verified both repair items fixed: `runSelfTest()` now asserts `parseIssueRootName` parity through the legacy classifier module, and the live-series check now resolves exactly one physical artifact per materialized state record and compares stored `created` values against git-derived representative history, including the staged rename source for the active `state-foundation` path.
- 2026-05-31: Checked by agent: Codex; Checker LLM: Codex (GPT-5); Addendum authored by: Codex. Contract review routed the leaf to `C-fix`. The implementation passed its inert self-test, but the Tamdoma review contract found missing `## Framework Anchors` captures in both active plan files and missing or undecided reference-index coverage for durable lifecycle surfaces under `issues/`.
- 2026-05-31: QA reviewer pass by agent: Codex; Checker LLM: Codex (GPT-5); Addendum authored by: Codex. Verified the C-fix repair: both active plan files now include current `## Framework Anchors`, the implementation plan records the `issues/.scripts/` versus `framework:verify` tension, `.claude/docs/reference-index.md` covers `issues/.scripts/lifecycle.ts` and `issues/config.yaml`, `bun issues/.scripts/lifecycle.ts --self-test` passes, and the import-specific no-runtime-import scan returns zero hits.
- 2026-05-31: Parent implementation agent synced the verified repair to `C-ready`: issue root, `SERIES.md`, and the series master `state.yaml` now all name `C-ready-01s-state-foundation.md`.
- 2026-05-31: Checked by agent: Codex; Checker LLM: Codex (GPT-5); Addendum authored by: Codex. Contract review found no blocking findings after the grounding repair. Verified the self-test, focused no-runtime-import scan, reference-index coverage, and issue-state sync; advanced the leaf to `D-merge`.
- 2026-05-31: Independent second-checker contract review by agent: Claude; Checker LLM: Claude (Opus 4.8). Re-ran the self-test (green), the no-runtime-import scan (zero import hits; only reference-index catalog entries), and the additions-only diff check (sole rename is the lifecycle seed-prefix transition). Verified all six acceptance criteria and all eight synthesis decisions: master-records-only, no stored `branch`, `classify-merged-issue-roots.ts` clone shape, unregistered self-test, direct `js-yaml`, clean-slug keys with marker-split + master-vs-physical assertion across both live series, git-anchored Option-A `created` with fail-loud, and the explicit no-runtime-import inertness proof. No blocking findings; leaf stays `D-merge` (merge-ready). Recorded one low-severity, non-blocking note on the staged-rename `created` resolution complexity.
