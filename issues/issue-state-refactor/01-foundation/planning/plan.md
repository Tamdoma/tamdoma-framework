# Planning Brief - state-foundation

> Phase: planning. Canonical decision brief for series leaf `01-foundation` of `issue-state-refactor`.
> Leaf seed: `issues/issue-state-refactor/01-foundation/I-draft-01s-state-foundation.md`
> Parent seed: `issues/P-draft-refactor-issues.md`
> Status: Planning approved and synthesized. Leaf advanced to `I-draft`; implementation drafting is next.

## User Intent Snapshot

- **Requested change:** Stand up the new lifecycle primitives with zero behavior cutover — the eight-phase set as data, the per-issue `state.yaml` and series-master `state.yaml` schemas, the `issues/config.yaml` schema, the `consult-issue`-owned phase/transition definition plus one shared TS module in the new project-local `issues/.scripts/`, the state-free seed naming, this repo's own `issues/config.yaml`, and an additive `state.yaml` seeded onto every existing materialized issue.
- **Outcome sought:** Every materialized issue carries an authoritative `state.yaml`; the repo carries one `issues/config.yaml` and a project-local `issues/.scripts/` holding the lifecycle module; one definition expresses the lifecycle — while all existing folder names and all current read/write behavior remain byte-unchanged.
- **Why this matters now:** This is the load-bearing first barrier of the strictly sequential series. Read-cutover (leaf 02) cannot begin until `state.yaml` already holds data and the shared module exists to read it. Foundation must introduce the primitives without moving any tracked path, so it can merge ahead of any behavior change.
- **Constraints and exclusions:** Additive only — no prefix parse rerouted, no rename removed, no lazy on-first-use config bootstrap built (that lands in leaf 06). The status board is excluded. Pre-import portable root `.md` seeds stay state-free.
- **Decision trigger:** Both consultants converged on every module-shape and placement question except the meaning of the `created` field; the user resolved that fork (keep `created`, defined as "first tracked introduction of the current representative path"), so the brief is fully decided.

## Observed Symptom

There is no per-issue state field, no project grounding config, and no project-local plumbing home; state and grounding both live in folder/seed names and duplicate skill copies.

## Expected Behavior

Every materialized issue carries an authoritative `state.yaml`, the repo carries one `issues/config.yaml` and a project-local `issues/.scripts/` holding the lifecycle module, and one definition expresses the lifecycle — while all existing folder names and all current read/write behavior remain unchanged.

## Scope Of The Leaf

`state.yaml` schema and series-master `state.yaml` schema; `issues/config.yaml` schema; the `consult-issue`-owned phase/transition definition; one TS module created in project-local `issues/.scripts/` (the new plumbing home) intended for the five framework scripts and three skill-local scripts; this repo's concrete `issues/config.yaml`; additive `state.yaml` population for existing materialized issues with folder names untouched.

## Non-Goals

- No prefix parse rerouted; no rename behavior removed (leaf 02/03/04).
- No worktree home relocation; only the `worktree-<slug>` branch-name derivation is centralized (leaf 05 owns the home).
- No lazy on-first-use config bootstrap / discover-propose-confirm builder (leaf 06).
- No `framework:verify`-wired script imports the new module in this leaf (that import/adapter decision is leaf 02).
- No status board.
- No restore or rewrite of the missing `issue-series-structure.md` doc.

## Deliverables

1. `issues/.scripts/lifecycle.ts` — one cohesive module, born inert (imported by nothing in this leaf).
2. `state.yaml` schema (per-issue) and series-master `state.yaml` schema, defined in the module.
3. `issues/config.yaml` schema, defined in the module.
4. This repo's concrete `issues/config.yaml`.
5. Additive `state.yaml` records for every materialized issue/leaf and each series master.
6. Colocated self-test/fixtures proving the inert primitive matches the legacy prefix parser, transition law, config parser, and both live series shapes.

## Inputs Reviewed

- Leaf seed `issues/issue-state-refactor/01-foundation/I-draft-01s-state-foundation.md`
- Parent seed `issues/P-draft-refactor-issues.md`
- `.claude/workflow/scripts/classify-merged-issue-roots.ts` (existing `ISSUE_STATE_PREFIXES`, `parseIssueRootName`, `IssueRootName{state,slug}`, `worktree-${slug}` at line 187)
- `.claude/workflow/scripts/audit-reference-index-drift.ts` (`WORKTREE_BRANCH_PREFIX` line 232; `worktree-<slug>` asserted lines 404-405)
- `merge-issue/scripts/resolve-worktree.ts` (`.claude/worktrees/` resolution, branch parse)
- `.claude/docs/framework-overview.md:519` (verbatim: `framework:verify`-wired scripts "must not source canonical data from `issues/`"; `issues/` is "the working surface … licensed to mutate or delete its own folders")
- `.claude/docs/reference-index.md:328` (lists `issue-series-structure.md`, which `git ls-files` confirms is absent)
- `CLAUDE.md` (TS-under-`.claude/` convention; "State files: YAML frontmatter + markdown"; Bun runs `.ts`, edit `.ts` never `.js`)
- `git ls-files` on both series + `git log --diff-filter=A` on representative artifacts (layout divergence + `created` evidence; see Findings)

## Framework Anchors

- `.claude/docs/reference-index.md` is the lookup map for framework-owned surfaces touched by this leaf. The durable issue lifecycle surfaces added under `issues/` are tracked from the Root Artifacts section.
- `.claude/docs/framework-overview.md` defines `issues/` as mutable lifecycle working surface and forbids `framework:verify`-wired scripts from sourcing canonical data from `issues/`; this leaf keeps the lifecycle module inert and leaves the framework-wired import decision to leaf 02.
- `.claude/docs/validation.md` grounds the deterministic verification posture: the self-test, no-runtime-import scan, and reference-index drift repair are concrete checks, not prose-only assurances.
- `.claude/docs/naming-convention.md` grounds stable, searchable names. This leaf uses `IssuePhase` and `ISSUE_PHASES` for issue lifecycle state so it does not blur into blueprint phase terminology.
- `.claude/workflow/skill-shape-contract.md` grounds the skill lifecycle vocabulary and canonical spawn-lane terms used by the consult/implement/check/merge workflow; this leaf does not change skill or subroutine dispatch contracts.
- `.claude/skills/_principles/principles-meta.md` grounds the conservative framework-component posture: follow existing patterns, keep the new surface small, and prefer hard verification over memory.
- `.claude/skills/_principles/principles-test.md` grounds review behavior for this leaf: findings must be specific, severity-ranked, and reproduced before being recorded.

## Doc/Code Tensions

- `issues/.scripts/lifecycle.ts` is intentionally project-local and tool-neutral so it can later ship with issue lifecycle support outside `.claude/`. That location is in tension with `.claude/docs/framework-overview.md`, which says `framework:verify`-wired scripts must not source canonical data from `issues/`; leaf 01 resolves the tension by keeping the module unimported and unregistered, while leaf 02 must choose an import-vs-adapter boundary before any framework-wired read path uses the data.
- `.claude/docs/reference-index.md` still lists `issue-series-structure.md`, but the file is absent in this checkout. That drift is real and recorded as follow-up; this leaf does not restore or rewrite the missing document.

## Findings

- **The two materialized series have genuinely different physical layouts.** `issue-state-refactor/01-foundation/` is a flat phase folder: the current phase lives on the **seed filename** prefix (`P-draft-01s-state-foundation.md`), with `planning/` + `implementation/` as siblings. `pr-blueprint-phasing/02-chatgpt-prompt-flow/` instead holds **prefixed leaf-root folders** (`D-merge-04s-pr-prompt-intake/`, `P-draft-05s-pr-angle-checkpoint/`, …) where the phase lives on the **folder name** and there is **no surviving leaf-seed `.md`** (consumed at materialization). Population must read each leaf's current phase from whichever physical source that series actually uses, and assert master-vs-physical agreement at write time.
- **The `issues/.scripts/` → `framework:verify` import direction is a documented tension.** `framework-overview.md:519` states framework-verify-wired scripts must not source canonical data from `issues/`, which is licensed to mutate/delete its own folders. The module's *location* is justified (tool-neutral + portable; no `.claude/` primitive covers a tool-neutral, init-shippable home), but a framework-verify-wired script importing up from `issues/.scripts/` is exactly the dependency the docs caution against. It does not fire in leaf 01 (the module is inert), so leaf 01 is not blocked — but the import-vs-adapter decision belongs to leaf 02 and must not be silently baked in here.
- **`worktree-<slug>` is derived/asserted across three framework surfaces** (`classify-merged-issue-roots.ts:187`, `audit-reference-index-drift.ts:232` and `:404-405`), plus `resolve-worktree.ts`. This both justifies centralizing `branchForSlug` and makes the framework-verify boundary more load-bearing.
- **`created` evidence.** Every tracked target returns a deterministic `git log --diff-filter=A` timestamp, so a "fail if not derivable" rule never fires on this checkout. But the value is a bulk `add issues` commit (`2026-05-31` for the still-`P-draft` `issue-state-refactor` leaf seed; `2026-05-30` for the consumed-seed `pr-prompt-intake` folder, unchanged under `--follow`). The timestamp means "first bulk-committed at the current representative path," which is neither issue conception nor reliably a phase-rename. Mechanism is settled; field *semantics* are the open fork.
- **`issue-series-structure.md` drift is real but out of leaf-01 scope.** `reference-index.md:328` lists it; `git ls-files` matches no such file, and that row's description ("flat `P-draft-<leaf-slug>.md` leaf seeds") only fits `issue-state-refactor`'s shape. Record for the implementation plan / follow-up; do not expand leaf 01.

## Judge Synthesis

Both consultants converge on the architecture and all but one decision. Resolved by synthesis:

- **Module placement — `issues/.scripts/lifecycle.ts`.** A justified new location: the module must be tool-neutral (invoked by both Claude and Codex, so not under `.claude/`) and portable (ships via `init-issues` in leaf 06 to projects with no `.claude/workflow/scripts/`). No existing primitive covers a tool-neutral, init-shippable home; absence-of-primitive justification recorded.
- **Granularity — one cohesive module.** Phase law (the eight-value, order-significant `ISSUE_PHASES` array + `IssuePhase` union), the allowed-transition table, schema parsers for per-issue `state.yaml` / series-master `state.yaml` / `issues/config.yaml`, `parseIssueRootName` as a legacy bridge, and `branchForSlug(slug)`. Mirrors the existing colocation in `classify-merged-issue-roots.ts`; splitting is premature (YAGNI).
- **Format — pure YAML data files.** `state.yaml` and `config.yaml` are machine state read by a parser, not human narrative; frontmatter+markdown would add parse burden for no reader. Human prose stays in `plan.md` / `SERIES.md`. Validate external YAML once at the read boundary; trust parsed types inside.
- **`branchForSlug` — included now.** Folds the duplicated `worktree-${slug}` derivation into one source; worktree *home* relocation stays out of scope (leaf 05).
- **Population scope — materialized, tracked artifacts only.** Pre-import portable root `.md` seeds stay state-free (the parent seed keeps them lightweight until import births the issue folder). Codex withdrew its broader "populate root seeds" checklist item.
- **Populate from actual physical shape.** Read each leaf's phase from its real source (seed-filename prefix vs folder-name prefix), and assert master-vs-physical agreement — not merely "a file exists."
- **Series-master shape.** One master `issues/<series-slug>/state.yaml` keyed by leaf slug; acceptance = exactly one matching state record per materialized leaf (not necessarily a per-leaf file).
- **`framework:verify` boundary — explicit deferred decision.** Leaf 01 creates the inert module; leaf 02 decides whether framework-verify-wired scripts may import up from `issues/.scripts/` or need a thin `.claude/`-owned adapter/copy. Not silently normalized here.
- **`IssuePhase` naming guard.** Name the type/docs `IssuePhase` / `ISSUE_PHASES` so the lifecycle "phase" never collides with blueprint "phases."
- **`created` mechanism — fail, do not fabricate.** Derive from deterministic git first-add for the representative tracked artifact; if a target has no determinable add, halt with the path named — no success-shaped population-date fallback. (Claude withdrew the fallback; converged.)
- **Verification artifact framing.** "One new *runtime* artifact plus its colocated self-test/fixtures" — proving the inert primitive matches the legacy parser/transition law/config parser/both series shapes is not behavior cutover.

The lone unresolved fork is what the `created` field is allowed to *mean* — see `## Decision`.

## Dependencies

- **Downstream:** leaf 02 (read-cutover) consumes the populated `state.yaml` files and the shared module, and owns the `framework:verify` import-vs-adapter decision. Leaf 04 migrates from actual repo state (relies on both legacy shapes being populated). Leaf 05 reuses `branchForSlug`. Leaf 06 ships `issues/.scripts/` via `init-issues`.
- **Barrier:** `01-foundation` must merge to main before leaf 02 begins (per `SERIES.md`).

## Decision

Adopt the synthesized direction above in full. The one open gate is now resolved.

- **`created` field semantics — RESOLVED (user choice, Option A).** Keep the field named `created`, defined precisely as "first tracked introduction of the current representative path," derived from deterministic `git log --diff-filter=A` first-add. The population step fails loudly (path named) on any target whose value cannot be derived — no success-shaped fallback. The schema documents this definition inline so leaf 02 and later readers do not misread `created` as true conception; issues born after foundation stamp `created` authoritatively at birth.

The planning brief is fully synthesized with no open forks. Approved 2026-05-31; the leaf has advanced to `I-draft` and implementation drafting is next.

## Detailed Checklist

### Module — `issues/.scripts/lifecycle.ts`

- [ ] Define the issue lifecycle phase list exactly once: ordered `ISSUE_PHASES = [P-draft, P-synth, I-draft, I-synth, I-ready, C-ready, C-fix, D-merge]`.
- [ ] Export an `IssuePhase` union derived from that list (named to avoid colliding with blueprint "phases").
- [ ] Export the allowed-transition table matching current consult/implement/check/merge semantics.
- [ ] Export schema parsers for per-issue `state.yaml`, series-master `state.yaml`, and `issues/config.yaml`; validate external YAML once at the read boundary, trust parsed types inside.
- [ ] Export `parseIssueRootName(name)` as a legacy bridge, behavior matching `classify-merged-issue-roots.ts`.
- [ ] Export `branchForSlug(slug)` returning `worktree-${slug}`; keep worktree path/home logic out of this leaf.
- [ ] Keep it one file (Bun-run `.ts`, no build step); no helper-module folder.

### Config

- [ ] Create this repo's concrete `issues/config.yaml` with explicit Tamdoma grounding paths and no runtime discovery behavior.

### Population (additive; renames nothing)

- [ ] Write `issues/issue-state-refactor/state.yaml` — master keyed by leaf slug; phase read from each leaf's **seed-filename** prefix; all six leaves at `P-draft`.
- [ ] Write `issues/pr-blueprint-phasing/state.yaml` — master keyed by leaf slug; phase read from each leaf's **folder-name** prefix (e.g. `pr-prompt-intake: D-merge`, `pr-angle-checkpoint: P-draft`).
- [ ] Write a per-issue `state.yaml` for any standalone prefixed root (none exist in the current tree beyond the two series).
- [ ] Read each leaf's phase from its actual physical source; assert master record == physical prefix per leaf at write time.
- [ ] Derive `created` from deterministic `git log --diff-filter=A` first-add for each representative artifact; halt with the path named if a target's value cannot be derived — no population-date fallback.
- [ ] Apply the resolved `created` definition (Option A: field stays `created`, meaning "first tracked introduction of the current representative path") uniformly across the schema and all populated records; document the definition inline in the schema parser.

### Preservation / inertness

- [ ] Preserve every existing issue folder and seed filename byte-for-byte.
- [ ] Keep every existing skill/script reading prefixes; import the new module into no runtime path in this leaf.
- [ ] `SERIES.md` State column untouched in this leaf.
- [ ] `git diff --stat` shows only additions — zero renames.

### Verification

- [ ] Colocated self-tests for: phase parsing, legacy prefix parsing, transition validity, branch derivation, config parsing, standalone state parsing, and both series shapes.
- [ ] Confirm no prefix-routing or rename logic is modified in this leaf.

### Recorded tensions (not leaf-01 work)

- [ ] Record the missing `issue-series-structure.md` (`reference-index.md:328`) for the implementation plan / follow-up — restore the artifact or correct the index.
- [ ] Record the `issues/.scripts/` vs `framework:verify` source boundary as an explicit leaf-02 decision (import up vs `.claude/`-owned adapter/copy).

## Acceptance Criteria

- Every materialized leaf/issue has exactly one matching state record whose `phase` equals its current physical prefix.
- `issues/config.yaml` and `issues/.scripts/lifecycle.ts` exist; the module is imported by no runtime path.
- `created` is derived from deterministic git history, fails loudly (path named) on any non-derivable target, and is documented in the schema as "first tracked introduction of the current representative path" (resolved Option A).
- Folder names and seed filenames are byte-unchanged; `git diff --stat` shows additions only, zero renames.
- The module's self-tests pass.

## Done Means

Leaf 01 is mergeable in isolation: the inert primitives exist and are populated from actual repo state, nothing reads the new surfaces yet, no path moved, and the `created`-semantics gate is resolved so the schema is unambiguous for leaf 02.

## Addendum Log

- Imported from leaf seed; planning consult opened. Claude independent position written.
- 2026-05-31: Both consultants wrote independent positions and owned rebuttal addendums; an operator-requested deeper round followed (Claude Round 2 vs Codex's rebuttal). Synthesis folded both rounds into this brief: converged on placement (`issues/.scripts/lifecycle.ts`), one cohesive module, pure-YAML, `branchForSlug`, populate-from-actual-shape with master-vs-physical assertion, series-master exactly-one-record acceptance, root-seeds-state-free, `framework:verify` boundary as an explicit leaf-02 decision, `IssuePhase` naming guard, git-anchored `created` with fail-don't-fabricate, and tests-allowed. One gate left open for the user: `created` field semantics (keep-and-define vs rename to `tracked_since`/`first_seen`).
- 2026-05-31: User resolved the `created`-semantics gate to Option A — field stays `created`, defined as "first tracked introduction of the current representative path." `## Decision` finalized with no open forks; leaf advanced `P-draft -> P-synth` (synthesis complete, approval pending). No active worktree for this series, so the rename was applied in the main checkout only.
- 2026-05-31: User approved the planning brief; leaf advanced `P-synth -> I-draft` (seed and `SERIES.md` synced in the main checkout). Implementation drafting is the next durable step.
