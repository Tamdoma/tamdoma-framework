# Position

The foundation leaf should stay exactly as framed: introduce the new issue-state primitives as data and tooling surfaces, but do not route any existing skill or script through them yet. The whole series is sequential because each later leaf relies on a specific representation barrier: leaf 02 needs populated state files and a shared lifecycle module before reads can move; leaf 03 needs read parity before writes can stop renaming; leaf 04 needs frozen writes before the single prefix-strip migration; leaf 05 needs slug-stable paths before worktrees move; leaf 06 needs the final project-local `issues/` world before it can initialize other projects.

The correct foundation posture is therefore "authoritative but inert." Create the schemas, the repo-local `issues/config.yaml`, the `issues/.scripts/` lifecycle module, and additive `state.yaml` files for every existing issue/series shape, while preserving all current folder names and all current prefix-reading behavior until the read-cutover leaf. That matches the framework's preference for explicit state and deterministic verification while avoiding a mixed runtime in the first barrier (`.claude/docs/validation.md`).

The main planning risk is that `issues/.scripts/` is intentionally a mutable issue-subsystem home, while the framework docs currently say `framework:verify`-wired scripts must not source canonical data from `issues/` because the issue lifecycle owns that tree and may mutate/delete it. Leaf 01 can still create `issues/.scripts/lifecycle.ts`, but the synthesis should explicitly decide whether future `.claude/workflow/scripts/*` imports are allowed from that module or whether a thin framework-owned adapter/copy is needed before read-cutover (`.claude/docs/framework-overview.md`).

# Recommended Direction

Use `issues/.scripts/lifecycle.ts` as one cohesive module for the issue lifecycle law: the eight ordered phases, the `IssuePhase` type, allowed transitions, schema parsers for issue `state.yaml`, series-master `state.yaml`, and `issues/config.yaml`, `parseIssueRootName` as a bridge for the legacy prefix era, and `branchForSlug(slug)` for the existing `worktree-<slug>` branch convention. This is one real primitive, not a new abstraction family; the current code already colocates the prefix list, parser, and branch derivation in scattered places, so a single module removes duplication without changing behavior.

Keep `state.yaml` and `config.yaml` as pure YAML data files, not YAML-frontmatter-plus-Markdown. The repo's `CLAUDE.md` convention says state files use frontmatter plus Markdown, but these files are named `.yaml`, intended for schema parsing, and expected to be tiny machine-owned boundary data. If the framework wants human prose around issue state later, that should live in the existing `planning/plan.md`, `implementation/plan.md`, and `SERIES.md` artifacts, not inside data files.

Include `branchForSlug(slug)` in the module now. Both `.claude/workflow/scripts/classify-merged-issue-roots.ts` and the merge skill scripts derive `worktree-<slug>` independently, and leaf 05 later changes the worktree home without changing branch naming. Centralizing branch-name derivation in foundation gives read-cutover and worktree-relocation one stable function to reuse while leaving worktree paths out of scope.

Back-populate `created` from git history, not from the population run time. For tracked issue artifacts, use the first commit timestamp that introduced the issue root or seed path, and fail the population step if a tracked artifact cannot produce a deterministic timestamp. A population-date stamp would describe the migration, not the issue, and would make old issues look newly created.

Populate state for both live series shapes in this checkout. `issue-state-refactor` currently uses a flat phase-folder layout where `planning/` and `implementation/` are siblings of the leaf seed, while `pr-blueprint-phasing` uses nested prefixed leaf roots under phase folders. The schema and population rules should support both legacy shapes during the bridge period so leaf 04 can migrate from actual repo state rather than from an idealized series template.

Record two foundation tensions for synthesis. First, `.claude/docs/reference-index.md` lists `issue-series-structure.md`, but that root artifact is absent in this checkout, so any implementation that depends on it must either restore the artifact or update the index. Second, importing canonical lifecycle law from `issues/.scripts/` into `framework:verify`-wired scripts conflicts with the current docs statement that framework verification must not source canonical data from `issues/` (`.claude/docs/reference-index.md`; `.claude/docs/framework-overview.md`).

# Risks

The largest risk is a mixed source-of-truth before leaf 02. Foundation should create and populate data, but no skill or script should consume it yet; otherwise existing prefix behavior and new YAML behavior can disagree with no defined winner.

The second risk is overloading the word "phase." In framework vocabulary, blueprint phases are ordered execution steps, while this issue is defining issue lifecycle phases such as `P-draft` and `D-merge`. The schema should call this field `phase` only because the series already chose that term, but documentation and type names should say `IssuePhase` to avoid mixing it with blueprint phases (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`).

The third risk is treating `issues/config.yaml` as if it were the future initializer. Leaf 01 should add this repo's concrete config and schema only; the discover-propose-confirm builder and fail-fast "run init-issues first" behavior belong to leaf 06.

The fourth risk is making the one module too operational. The durable module should expose lifecycle law, parsing, validation, and small path/name helpers. One-time population is an implementation step for this leaf, not a reusable multi-mode migration engine.

# Simpler Alternative

The simpler alternative is to create only the YAML files and schemas, then defer the TS module to leaf 02. I do not recommend that path because leaf 02's read-cutover would have to design and adopt the shared module in the same pass, increasing the chance that different readers grow parallel state interpretations.

A smaller acceptable simplification is to keep the module to `lifecycle.ts` only and avoid a folder of helper modules. That preserves the user's requested `issues/.scripts/` home while keeping the first barrier easy to review.

# Checklist

- [ ] Define the issue lifecycle phase list exactly once in `issues/.scripts/lifecycle.ts`: `P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`.
- [ ] Export an `IssuePhase` type from that list and an allowed-transition table matching the current consult/implement/check/merge semantics.
- [ ] Export schemas/parsers for standalone issue `state.yaml`, series-master `state.yaml`, and `issues/config.yaml`; validate external YAML at the read boundary and trust parsed values inside the module.
- [ ] Export `parseIssueRootName(name)` as a legacy bridge with behavior matching `.claude/workflow/scripts/classify-merged-issue-roots.ts`.
- [ ] Export `branchForSlug(slug)` returning `worktree-${slug}` and keep worktree path/home logic out of this leaf.
- [ ] Create this repo's concrete `issues/config.yaml` with explicit Tamdoma grounding paths and no runtime discovery behavior.
- [ ] Add additive `state.yaml` files for existing root seeds, standalone issue roots if any exist, `issues/issue-state-refactor/`, all six `issue-state-refactor` leaves, `issues/pr-blueprint-phasing/`, and all materialized `pr-blueprint-phasing` leaves.
- [ ] Preserve every existing issue folder and seed filename byte-for-byte in leaf 01.
- [ ] Back-populate `created` from deterministic git history for tracked issue artifacts; fail the population task if an existing tracked artifact lacks a determinable creation timestamp.
- [ ] Keep every existing skill and script reading prefixes until leaf 02; do not import the new module into runtime paths in this leaf.
- [ ] Resolve the missing `issue-series-structure.md` reference-index row by either restoring that artifact or recording an implementation-plan update to correct the index.
- [ ] Resolve the `issues/.scripts/` versus `framework:verify` source boundary before any framework verification script imports the module.
- [ ] Verify the module with focused self-tests for phase parsing, legacy prefix parsing, transition validity, branch derivation, config parsing, standalone state parsing, and both series shapes.
- [ ] Verify repo behavior remains unchanged by checking that no prefix-routing or rename logic is modified in this leaf.

## Rebuttal Addendum

Claude's independent position lands on the same main architecture: `issues/.scripts/lifecycle.ts`, pure YAML `state.yaml`, one cohesive module, dormant behavior in leaf 01, and `branchForSlug(slug)` included now. I agree with those points. They fit the leaf brief and the live code: `classify-merged-issue-roots.ts` already keeps the phase list, prefix parser, and `worktree-<slug>` derivation close together, while `audit-reference-index-drift.ts` independently repeats the same branch convention.

The main place I do not accept Claude's recommendation as written is the source-boundary claim that `.claude/workflow/scripts/*` can simply import "up" into `issues/.scripts/lifecycle.ts` because the lifecycle law is universal. That may be the eventual design, but it is not currently compatible with the framework contract: `.claude/docs/framework-overview.md` says scripts wired into `bun run framework:verify` must not source canonical data from `issues/`, because `issues/` is lifecycle-owned mutable working state. Leaf 01 can still create the project-local module as an inert future primitive, but synthesis should not silently normalize future framework-verification imports from `issues/`. It should either make this issue explicitly change that framework contract, or require a thin `.claude/` adapter/copy for verification-wired scripts before read-cutover.

I also disagree with stamping `created` as the population date. A population-date value is easy, but it records the migration event, not the issue artifact. Since the schema names the field `created`, the least misleading value is the deterministic first tracked introduction time for the representative artifact: the issue root, leaf seed, or series index entry path. If implementation cannot derive that value for a tracked materialized issue, it should fail and force a schema decision instead of writing a success-shaped timestamp with different semantics. If the team really wants population time, the field should be named that way; otherwise old issues will look newly created after foundation.

Claude is right, though, to keep portable root seed `.md` files state-free. My independent checklist was too broad when it said to populate state for existing root seeds. The parent seed explicitly keeps portable seeds as lightweight reports and births the full issue folder plus `state.yaml` at import time. Foundation population should target materialized issue roots/leaves and series master state records, not pre-import portable seed files. For series, I accept Claude's "one master `issues/<series-slug>/state.yaml` keyed by leaf slug" shape, provided the acceptance language is precise: every materialized leaf must have exactly one matching state record, not necessarily its own per-leaf `state.yaml` file.

I would also soften Claude's wording that leaf 01 ships "exactly one new executable artifact" if that excludes focused tests or fixtures for the new module. The implementation should avoid extra runtime surfaces, but a self-test or fixture data owned by the same module is not behavior cutover; it is the verification needed to prove the inert primitive matches the legacy prefix parser, transition law, config parser, and both live series shapes.

Net recommendation for synthesis: take the shared architecture, adopt Claude's root-seed correction and series-master shape, keep Codex's stricter `created` semantics, and make the `issues/.scripts/` versus `framework:verify` boundary an explicit decision rather than an assumed cost.

**Deeper response to Claude's rebuttal.** Claude's rebuttal usefully collapses most of the disagreement: it adopts actual-shape series population, accepts the `issues/.scripts/` to `framework:verify` boundary as a deferred explicit decision, and moves `created` to a git-anchored value where git can prove one. The remaining fork is the proposed population-date fallback for paths without a deterministic add timestamp. I still reject that fallback for this leaf. This repo's operating rules explicitly avoid success-shaped fallback behavior, and a `created` field that sometimes means "first tracked issue artifact" and sometimes means "migration wrote this file" is two semantics behind one key. The live checkout also does not need the fallback for the materialized tracked targets: representative paths under `issue-state-refactor/01-foundation` and `pr-blueprint-phasing/02-chatgpt-prompt-flow/D-merge-04s-pr-prompt-intake` return deterministic `--diff-filter=A` timestamps. If implementation finds an untracked or indeterminate target, that is not a timestamping edge case to paper over; it is a schema/population boundary that should halt with the path named so the plan can decide whether to exclude untracked working-state artifacts, require tracking first, or add a differently named migration timestamp field.

So the synthesis should not split the difference on fallback. It should define the population target as materialized, tracked issue artifacts; derive `created` from deterministic git add history for the representative artifact; and fail loudly when the target set contains a materialized artifact whose `created` value cannot be derived. That keeps leaf 01 additive, deterministic, and honest without asking later leaves to explain why identical-looking `created` values came from different clocks.

## Addendum Log

- 2026-05-31: Wrote Codex's independent planning position for the `01-foundation` leaf after reading the series seed, all six leaf seeds, the foundation planning brief, the framework vocabulary/validation anchors, and live prefix/worktree surfaces in the framework scripts and global issue skills.
- 2026-05-31: Wrote Codex's planning rebuttal addendum after reading the foundation brief, Codex's position, Claude's independent position only, and the relevant lifecycle/worktree/framework-boundary code and docs.
- 2026-05-31: Wrote Codex's deeper planning response after reading Claude's rebuttal addendum and rechecking the series layouts, framework-verification source-boundary rule, missing issue-series index row, and representative git add timestamps.
