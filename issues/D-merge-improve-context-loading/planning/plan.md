# Planning Brief

## User Intent Snapshot

**Requested change:** Improve context loading for skill workers so large skills do not inject every library on every run, while making underloading structurally impossible.

**Outcome sought:** A framework-level plan for progressive, enforceable context loading that covers every existing skill and future framework-generated skills, subroutines, blueprints, and phase definitions.

**Why this matters now:** The current `default_load: true` model is reliable but heavy. Large skills such as `dev-build-astro` inject 12 libraries even for narrow subroutine work. The user wants the orchestration gain without regressing quality by starving workers of required methodology.

**Constraints and exclusions:** Do not increase user mental model. Do not rely on agent discretion to decide what to read. Do not make required methodology optional. Do not silently guess. Do not underload. Preserve fail-closed behavior.

**Decision trigger:** Planning is complete when the contract shape, enforcement strategy, migration path, and meta-skill enforcement are decided concretely enough that the implementation phase has no remaining design decisions.

## Scope

Framework-owned context-loading behavior for Tamdoma skill execution:

- The `library-injection` hook and supporting skill-registry contract surfaces.
- Skill frontmatter/schema for library loading metadata.
- Existing skill manifests and library declarations.
- Subroutine-aware loading for skills that dispatch by `handoff.subroutine`.
- Verification and scan scripts that prove every skill is classified and every conditional skill has complete target coverage.
- Meta-skills and templates that create or update skills, subroutines, blueprints, and phase definitions.
- Documentation and runbooks that describe the new context-loading guarantees.

## Non-Goals

- Do not remove the Task-based injectable spawn envelope.
- Do not make users choose libraries.
- Do not migrate every skill to conditional loading in one step.
- Do not replace hook enforcement with instructions inside SKILL.md.
- Do not use confidence scoring, semantic guessing, or "best effort" loading.
- Do not allow a conditional-loading skill to run if the target load set is unknown.
- Do not introduce conditional-expression target syntax in v1 (e.g., "load when project_type is ecommerce"). Targets are exact identifiers only.
- Do not conflate plural `subroutines` catalogs (available options advertised by a skill or blueprint) with singular `subroutine` execution targets (the exact selected target in a handoff). The load contract keys off the selected target only.

## Deliverables

- A decided context-loading contract that supports both legacy full-load and explicit conditional-load modes, with target-first shape.
- A required classification of every current non-template skill.
- A concrete meta-skill enforcement requirement for `meta-create-skill`, `meta-update-skill-subroutines`, `meta-create-blueprint`, `_template/SKILL.md`, and related kit templates.
- A static+runtime verification strategy that blocks underloading before runtime and blocks unknown load sets at runtime, with named block codes.
- A staged migration strategy that preserves current behavior until a skill has explicit target coverage and tests, with the first conditional proof migration gated on the scanner landing first.

## Inputs Reviewed

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`
- `.claude/hooks/infrastructure/skill-registry.ts`
- `.claude/hooks/tests/scan-default-load-presence.ts`
- `.claude/hooks/tests/test-library-default-load-enforcement.ts`
- `.claude/schemas/skill.schema.yaml`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/skills/_template/SKILL.md`
- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/_shared/subroutines/loading/kit-quickref.md`
- `.claude/skills/dev-build-astro/SKILL.md` and its `subroutines/` tree
- Claude's independent position, rebuttal, and rebuttal-of-rebuttal in `planning/claude.md`
- Codex's independent position and rebuttal in `planning/codex.md`

## Findings

- The current injection rule is intentionally reliable: it injects all `libraries.required[]` entries marked `default_load: true` into the Task prompt and fails closed when a required library file cannot be read.
- The current scanner (`scan-default-load-presence.ts`) enforces that every `libraries.required[]` entry declares `default_load: true`.
- The current skill schema describes libraries as deep references and `default_load` as sticky methodology, but does not support target-specific load contracts.
- Several large or partitioned skills carry multiple default-loaded libraries. `dev-build-astro` currently has 12 default-load libraries plus 11 subroutine files across six partitions plus `parallel_mode: internal`.
- Existing meta-skill instructions still tell new skills and subroutines to mark crucial methodology with `default_load: true`.
- `_shared/subroutines/loading/kit-quickref.md` currently teaches kit-based skill authors the `default_load: true` model and must be updated alongside the runbooks.
- `handoff.subroutine` is already carried through the invoke contract (`invoke-contract.md` Step 5 / Unit-Execution Skill Spawning) and is already the routing key for partitioned skills. It is the natural target key.
- The current hook also injects `principles-[prefix].md` from `_principles/` and blocks with `principles-injection-read-error` on a non-ENOENT read failure. Principles loading is orthogonal to library loading and must stay orthogonal.
- `handoff.libraries.force_load[]` is already additive-only and already carried through the handoff schema.

## Judge Synthesis

Both consultants converge on the safety boundary: three-way classification, fail-closed on unknown targets, additive-only `force_load`, orthogonal principles, meta-skill enforcement, and "classify every existing skill first, migrate later." The real forks are resolved as follows.

**Fork 1 — Schema shape: per-library `targets[]` vs. centralized `context_loading` block. Resolved to Codex (centralized).** Claude's inline per-library shape keeps the loading decision attached to the inventory and avoids a new sync rule, but it scales badly for large skills (e.g., twelve `targets[...]` arrays on `dev-build-astro`), and it mixes ownership with routing. Codex's target-first `context_loading` block matches the rest of the framework's declaration/enforcement separation pattern, answers "what loads for subroutine X?" at a single read-site, and makes the underloading invariant visible from the target side. Claude conceded this in its first rebuttal.

**Fork 2 — First conditional migration target: `dev-build-astro` vs. small proof skill. Resolved to "small proof skill first, chosen after the scanner lands."** Claude's original pick of `dev-build-astro` optimized for biggest context win; Codex correctly observed that highest-leverage and safest-first-proof are opposite criteria. Codex's rebuttal softened to "could be `dev-build-astro` if target boundaries are obvious at matrix time"; Claude's rebuttal-of-rebuttal reinforced that clean boundaries are necessary but not sufficient, because the first migration's job is exercising the contract plumbing, not capturing the biggest win. The fair reading takes Codex's original stance as correct and Codex's own softening as a regression: first proof is small-and-boring; `dev-build-astro` migrates later. Final candidate set is determined after the classification scanner prints actual inventory; do not pre-commit the candidate in the planning brief.

**Fork 3 — `default_load` deprecation. Resolved to: required in `legacy_full`, absent in `conditional`.** Claude's original position forbade `default_load` in conditional; Codex flagged this as a decision gate. The resolution is Codex's framing with Claude's answer: `default_load: true` remains required per library in `legacy_full` mode (preserving current scanner behavior), and is absent in `conditional` mode because the centralized `context_loading` block supersedes it.

**Fork 4 — `targets_empty_allowed` opt-out. Resolved to Codex (no opt-out).** Claude's original position added a skill-level escape hatch for subroutines needing no libraries beyond `always`. That reintroduces the soft failure mode the issue exists to eliminate. Codex's rule is cleaner: a librariless subroutine declares its target entry anyway, with an empty library list under it. Claude conceded.

**Fork 5 — `no_libraries` classification. Resolved to Claude (derived from scanner).** Codex's original position carried `no_libraries` as a runtime frontmatter mode; Claude's rebuttal noted the scanner can derive it from absent or empty `libraries.required[]`. Codex accepted in its rebuttal. The mode enum becomes `legacy_full | conditional` only; the scanner reports `no_libraries` as a derived classification.

**Fork 6 — Mode naming: `legacy` vs. `legacy_full`. Resolved to Codex (`legacy_full`).** Claude used `legacy`; Codex argued `legacy_full` is clearer because "legacy" alone reads as "old schema" rather than "loads every declared library every spawn." Claude conceded in the rebuttal-of-rebuttal. Mode values are `legacy_full | conditional`.

**Fork 7 — Concrete block codes. Resolved to Claude (adopt).** Claude proposed `library-mode-missing`, `library-target-uncovered`, and `library-injection-missing` as distinct hook block codes, consistent with existing codes (`library-default-load-required`, `library-already-injected`). Codex was silent in its rebuttal. Naming them in planning prevents implementation drift.

**Fork 8 — Inventory-contract sync invariant. Resolved to Claude (adopt, as a gap the target-first shape opens).** With the target map separated from `libraries.required[]`, two new error states appear: orphan inventory (library in `libraries.required[]` but referenced by no target) and phantom reference (library referenced under a target but missing from the inventory). Per-library `targets[]` made both states impossible by construction; centralized target-first introduces them and requires explicit scanner rules. Claude identified these in the rebuttal-of-rebuttal; Codex did not discuss but did not contradict. Adopt the sync rule plus two new scanner block codes: `library-inventory-orphan` and `library-contract-phantom`.

**Fork 9 — Subroutine-token canonical form. Resolved to Claude (adopt).** The centralized target map keys directly off `handoff.subroutine`. The current hook reads the subroutine string as written; without a canonical form, typos become silent underloads or overloads. Canonical form is `partition/name`: lowercase, no leading/trailing slash, forward slashes only, no file extension. The scanner validates every target key against this pattern and against an existing file under `subroutines/[key].md`.

**Fork 10 — Coverage matrix artifact. Resolved to Claude (disk artifact).** Both sides agree the scanner emits a skill-by-skill matrix. Claude's version writes it to disk under `hooks:verify` output so regressions on high-library skills appear as file diffs in future PRs. Codex's original wording implied stdout-only; Codex's rebuttal accepted disk-artifact under the per-library-shape branch of the fork. With target-first chosen, the disk artifact is still the right regression-visibility mechanism and is adopted.

**Fork 11 — `_shared/subroutines/loading/kit-quickref.md` update. Resolved to Claude (explicit, not "runbooks generally").** The doc currently teaches every kit-based skill author the `default_load: true` model; leaving it stale is how the next skill author rebuilds the current problem.

**Fork 12 — Principles read-failure regression coverage. Resolved to Claude (explicit test case in both mode branches).** The current hook blocks with `principles-injection-read-error` on a non-ENOENT read. Both branches of the refactor must preserve this; the test suite must exercise it.

**Fork 13 — Typed `SkillContextLoadingContract` surface. Resolved to Codex (adopt, aligned with Claude's "extend `getSkillLibraries`").** The registry exposes a typed view of the contract (mode plus always + full + subroutines library sets) so the hook consumes pre-validated data instead of re-parsing frontmatter. Consistent with Codex's proposed interface and with Claude's request that the registry expose the mode and parsed targets. One surface, one mental model.

## Decision

Adopt the following concrete design.

### Schema (new section added to `skill.schema.yaml`)

```yaml
libraries:
  required:            # inventory — unchanged shape
    - path: libraries/<name>.md
      digest: <sha256>   # optional
      # default_load: true  — required only in legacy_full mode; absent in conditional mode

context_loading:
  mode: legacy_full | conditional    # required when libraries.required[] is non-empty
  always:                            # conditional-only; libraries loaded for every target
    libraries:
      - libraries/<always-name>.md
  targets:                           # conditional-only
    full:                            # load set for invocations without handoff.subroutine
      libraries:
        - libraries/<full-name>.md
    subroutines:                     # keyed by canonical partition/name
      phases/component-build:
        libraries:
          - libraries/<target-specific>.md
      phases/mockup-analysis:
        libraries: []                # explicit empty entry is allowed
```

Rules:

- `libraries.required[]` is the skill's owned inventory. No shape change beyond `default_load` becoming legacy-only.
- `context_loading.mode` is `legacy_full` or `conditional`. Required when `libraries.required[]` is non-empty. Absent for skills with no libraries (scanner derives `no_libraries` classification).
- In `legacy_full` mode, `context_loading.always`, `targets.full`, and `targets.subroutines` are absent and ignored. Every library in `libraries.required[]` must declare `default_load: true`. Runtime behavior is unchanged.
- In `conditional` mode, `default_load` must be absent on every library. The `context_loading` block is authoritative for loading.
- Every library path referenced under `context_loading.*` must appear in `libraries.required[]` (no phantom references). In conditional mode, every library in `libraries.required[]` must be referenced by at least one `context_loading` entry (no orphan inventory).
- Target keys under `subroutines` must match the canonical form (lowercase, `partition/name`, no slashes/extension/case variance) and must correspond to an existing file at `subroutines/[key].md`.
- Conditional skills that can be invoked without a subroutine must declare `targets.full`. Conditional skills that cannot be invoked without a subroutine must omit `targets.full`; a handoff with no subroutine to such a skill is a runtime block.
- No expression-based targets. Exact keys only.

### Runtime behavior (`library-injection.ts` refactor)

- Read `context_loading.mode` via an extended `skill-registry` typed view (one source of truth, no re-parsing inside the hook).
- If the mode is missing on a skill with libraries, block with `library-mode-missing`.
- If `legacy_full`:
  - Load every `libraries.required[]` entry (current behavior; the library-set computation, file-read fail-closed, `force_load` addition, principles injection, idempotence marker, and notice format are all unchanged).
- If `conditional`:
  - Resolve target: `handoff.subroutine` if present, else `"full"`.
  - If the target has no matching entry under `context_loading.targets` and no `context_loading.always` entries exist, block with `library-target-uncovered`, carrying skill name and resolved target.
  - Otherwise build the load set as the union of `context_loading.always.libraries[]` plus `context_loading.targets[target].libraries[]`.
  - Continue through the existing fail-closed file-read path. Missing files block with `library-injection-missing`.
  - Append `handoff.libraries.force_load[]` as strictly additive. `force_load` cannot unblock a `library-target-uncovered` block and cannot suppress required libraries.
- Principles loading and `principles-injection-read-error` blocking are unchanged in both branches.
- Idempotence markers (`BEGIN INJECTED LIBRARIES` / `END INJECTED LIBRARIES`) are unchanged.
- The hook emits one structured notice per invocation: `{ skill, mode, target, always_loaded[], target_loaded[], force_loaded[], principles }`.

### Static coverage (replace `scan-default-load-presence.ts` with `scan-context-loading.ts`)

Scanner block codes:

- `library-mode-missing` — non-template skill with libraries lacks `context_loading.mode`.
- `library-default-load-required` — `legacy_full` skill has a library without `default_load: true`.
- `library-inventory-orphan` — conditional skill has a library in `libraries.required[]` with no `context_loading` reference.
- `library-contract-phantom` — any `context_loading` reference not present in `libraries.required[]`.
- `library-target-uncovered` — conditional skill has a callable subroutine file under `subroutines/` with no entry under `context_loading.targets.subroutines`.
- `library-target-token-invalid` — target key does not match canonical `partition/name` form or references a non-existent subroutine file.
- `library-path-missing` — any referenced library path does not exist on disk.

Scanner outputs, at `hooks:verify` run time:

- Console summary of failures.
- A disk artifact (`<verify-output-dir>/context-loading-coverage.md`) with a skill-by-skill classification (`legacy_full` / `conditional` / `no_libraries`), inventory size, target count for conditional skills, and a per-skill coverage matrix (subroutine → libraries). This artifact is committed to the repo as a verification snapshot so changes surface as diffs in future PRs.
- Wired into `hooks:verify`, `contracts:verify`, and `framework:verify`.

### Classify every existing skill (Stage 1 — no behavior change)

A single mechanical migration:

- Add `context_loading.mode: legacy_full` to every non-template SKILL.md that has `libraries.required[]`.
- Leave every existing `default_load: true` entry intact.
- Do not add `context_loading.always`, `targets.full`, or `targets.subroutines` blocks in this stage.
- The scanner then requires classification on every non-template skill. Any future skill without `context_loading.mode` (when libraries exist) fails verification.

This step delivers total classification with zero behavioral change.

### Framework creation surfaces (Stage 2, in the same implementation)

- `meta-create-skill`:
  - Emit `context_loading.mode` on every generated skill. When the generator does not emit per-subroutine target bindings, mode is `legacy_full` with `default_load: true` on each library. When the caller supplies subroutines at creation time, mode is `conditional` with explicit `context_loading.always` and `targets` blocks.
  - Remove guidance that says "mark crucial methodology with `default_load: true`" without qualifying it as the `legacy_full` path.
  - Update `libraries/semantic-description-guide.md` and `libraries/skill-quickref.md` and the kit templates `skill-template.md`, `partitioned-skill-template.md`, `unit-subroutine-template.md`, `contracts-template.md`, and `quickref-template.md` to reflect the new contract.
- `meta-update-skill-subroutines`:
  - When the target skill is `conditional`, require the incoming subroutine spec to declare context bindings: either the subroutine depends only on `context_loading.always`, or it declares which libraries must be added to its `context_loading.targets.subroutines.<partition/name>` entry. Halt with a specific error if the new subroutine would be uncovered.
  - When the target skill is `legacy_full`, the subroutine addition is unchanged.
  - Update `libraries/subroutine-spec-schema.md` with a `context_targets` section.
- `meta-create-blueprint`:
  - Validate that every subroutine referenced by any blueprint phase catalog entry exists under the target skill's `subroutines/` tree AND is covered by the skill's `context_loading.targets.subroutines` map (read via scanner output; do not duplicate the check).
  - Halt blueprint creation if a phase references an uncovered subroutine target.
- `_template/SKILL.md`:
  - Replace the current `libraries: required: []` placeholder with a commented example showing both `legacy_full` and `conditional` shapes.
- `_shared/subroutines/loading/kit-quickref.md`:
  - Update to describe the new two-mode contract and remove the stale `default_load: true` guidance.
- `invoke-contract.md` and `handoff-schema.md`:
  - Document the new contract, the runtime target resolution order, and the three runtime block codes.

### First conditional proof migration (Stage 3, gated)

- The first conditional proof migration is NOT `dev-build-astro`.
- The candidate is chosen after Stage 1 + Stage 2 land and the scanner prints the real inventory. Selection criterion: smallest library inventory plus narrowest subroutine set that still exercises `always` + at least one `subroutines.<name>` target + the `library-target-uncovered` block + the `library-injection-missing` fail-closed path. Candidates to inspect include `write-content` (single default-load library), `meta-create-skill` (2 libraries), and `meta-update-skill-subroutines` (2 libraries, 4 subroutines).
- Migration ships with: explicit `context_loading.always`, `targets.full`, and `targets.subroutines.*` entries; a coverage-matrix diff vs. the `legacy_full` baseline; and per-target runtime tests.
- `dev-build-astro` migrates in a later, separately-scoped issue.

### Verification tests (replace `test-library-default-load-enforcement.ts`)

New or expanded test cases:

- Legacy skill: loads every `default_load: true` library (byte-equivalent to current behavior) — uses `write-content` and `dev-build-astro` as fixtures.
- Conditional skill with `always` only: loads the always set regardless of subroutine.
- Conditional skill with subroutine target: loads `always` + the subroutine's target set, nothing else.
- Conditional skill with full-skill invocation (no subroutine): loads `always` + `targets.full`; block when `targets.full` is absent.
- Conditional skill with unknown subroutine: block with `library-target-uncovered`.
- Conditional skill with a missing library file: block with `library-injection-missing`.
- `force_load` additivity test.
- `force_load` cannot override a `library-target-uncovered` block.
- `context_loading.mode` missing: block with `library-mode-missing`.
- Principles read-failure (non-ENOENT) blocks with `principles-injection-read-error` in both `legacy_full` and `conditional` branches.
- Scanner: every non-template skill is classified; no skill without `context_loading.mode` on a library-bearing skill passes.
- Scanner: orphan-inventory and phantom-reference each produce the correct block code.
- Scanner: invalid target-token form produces `library-target-token-invalid`.
- Coverage matrix artifact is written and contains an entry per skill.

## Detailed Checklist

### Workstream 1: Schema and Contract

- [ ] Add `context_loading` top-level to `skill.schema.yaml`:
  - [ ] `mode` enum: `legacy_full | conditional`; required when `libraries.required[]` is non-empty.
  - [ ] `always.libraries[]` (conditional-only).
  - [ ] `targets.full.libraries[]` (conditional-only).
  - [ ] `targets.subroutines[partition/name].libraries[]` (conditional-only).
- [ ] Retain `libraries.required[]` shape. Mark `default_load` as `legacy_full`-only (required there, absent in `conditional`).
- [ ] Document target-token canonical form (lowercase, `partition/name`, no slashes/extension/case variance).
- [ ] Keep `handoff.libraries.force_load[]` strictly additive across both modes.
- [ ] Keep category principles (`principles-[prefix].md`) orthogonal to the contract.
- [ ] Forbid expression-based targets in v1.

### Workstream 2: Static Coverage — Scanner

- [ ] Replace `scan-default-load-presence.ts` with `scan-context-loading.ts`.
- [ ] Implement classification: every non-template skill resolves to `legacy_full`, `conditional`, or `no_libraries`.
- [ ] Enforce `legacy_full` rule: every library declares `default_load: true`.
- [ ] Enforce `conditional` inventory-contract sync: no orphans, no phantoms.
- [ ] Enforce target coverage: every file under `subroutines/` for a conditional skill is covered by an entry under `context_loading.targets.subroutines` (or an explicit empty-library entry).
- [ ] Enforce target-token canonical form and real-file backing.
- [ ] Emit `library-mode-missing`, `library-default-load-required`, `library-inventory-orphan`, `library-contract-phantom`, `library-target-uncovered`, `library-target-token-invalid`, `library-path-missing` as distinct scanner block codes.
- [ ] Write a disk artifact `context-loading-coverage.md` containing a skill-by-skill classification plus the per-conditional-skill coverage matrix.
- [ ] Wire the scanner into `hooks:verify`, `contracts:verify`, and `framework:verify`.

### Workstream 3: Runtime — Hook and Registry

- [ ] Extend `skill-registry.ts` with a typed `SkillContextLoadingContract` view returning `mode` plus parsed `always`, `full`, and `subroutines` library sets. The hook must not re-parse frontmatter.
- [ ] `library-injection.ts`: block with `library-mode-missing` when a library-bearing skill has no `context_loading.mode`.
- [ ] Legacy branch: inject every `libraries.required[]` entry exactly as today. Fail-closed missing-file path unchanged.
- [ ] Conditional branch: resolve target as `handoff.subroutine` or `"full"`.
- [ ] Conditional branch: block with `library-target-uncovered` when no target entry matches and no `always` entries exist.
- [ ] Conditional branch: load the union of `always` + matched target libraries.
- [ ] Conditional branch: fail-closed missing-file blocks with `library-injection-missing`.
- [ ] Both branches: additive `force_load`; cannot bypass a `library-target-uncovered` block.
- [ ] Both branches: preserve `principles-injection-read-error` blocking for non-ENOENT principles read failures.
- [ ] Preserve idempotence markers byte-for-byte.
- [ ] Emit one structured notice per invocation with `{ skill, mode, target, always_loaded[], target_loaded[], force_loaded[], principles }`.

### Workstream 4: Classify Every Existing Skill (Stage 1)

- [ ] Add `context_loading.mode: legacy_full` to every non-template SKILL.md that has `libraries.required[]`.
- [ ] Leave every existing `default_load: true` entry intact.
- [ ] Do not add `context_loading.always`, `targets.full`, or `targets.subroutines` blocks for any skill in this stage.
- [ ] Run `bun run hooks:verify` and confirm every non-template skill is classified (every library-bearing skill as `legacy_full`; every other skill as `no_libraries`).
- [ ] Confirm parity: `dev-build-astro`, `write-content`, and every other `legacy_full` skill inject byte-equivalent libraries (via `test-library-injection.ts` parity cases).
- [ ] Commit the coverage artifact as a baseline.

### Workstream 5: Framework Creation Surfaces (Stage 2)

- [ ] `meta-create-skill`: emit `context_loading.mode` on every generated skill.
- [ ] `meta-create-skill`: generate `legacy_full` by default and `conditional` when subroutines are provided at creation.
- [ ] `meta-create-skill`: update `libraries/semantic-description-guide.md`, `libraries/skill-quickref.md`, and the kit templates (`skill-template.md`, `partitioned-skill-template.md`, `unit-subroutine-template.md`, `contracts-template.md`, `quickref-template.md`).
- [ ] `meta-update-skill-subroutines`: require `context_targets` on new subroutine specs when the target skill is `conditional`; halt if the new subroutine would be uncovered.
- [ ] `meta-update-skill-subroutines`: update `libraries/subroutine-spec-schema.md` with the `context_targets` section.
- [ ] `meta-create-blueprint`: validate that every referenced subroutine exists and is covered by the target skill's `context_loading.targets.subroutines` map. Halt otherwise.
- [ ] `_template/SKILL.md`: show both mode shapes as commented examples.
- [ ] `_shared/subroutines/loading/kit-quickref.md`: replace stale `default_load: true` guidance with the new two-mode contract description.
- [ ] `invoke-contract.md`: document the runtime target-resolution order and the three runtime block codes.
- [ ] `handoff-schema.md`: document the updated relationship between `handoff.subroutine` and `context_loading.targets.subroutines`.

### Workstream 6: First Conditional Proof Migration (Stage 3 — gated)

- [ ] Wait until Workstreams 1–5 pass verification.
- [ ] Read the coverage artifact and pick the smallest library inventory plus narrowest subroutine set that still exercises `always` + at least one `subroutines.<name>` target + the `library-target-uncovered` block + the `library-injection-missing` fail-closed path.
- [ ] Candidates to inspect: `write-content`, `meta-create-skill`, `meta-update-skill-subroutines`. Do not pre-commit the choice; the scanner artifact drives selection.
- [ ] Do not select `dev-build-astro` as the first proof migration.
- [ ] Author the chosen skill's `context_loading` block (always + full + subroutines entries).
- [ ] Add per-target runtime tests.
- [ ] Capture the before/after coverage-matrix diff in the PR.

### Workstream 7: Verification Tests

- [ ] Replace `test-library-default-load-enforcement.ts` with `test-library-injection.ts`. Keep or migrate every existing assertion.
- [ ] Legacy-parity test using `write-content` and `dev-build-astro`.
- [ ] Conditional-always-only test (fixture skill).
- [ ] Conditional-subroutine-target test (fixture skill).
- [ ] Conditional-full-target test when no subroutine present.
- [ ] Conditional-full-missing block test when subroutine absent and `targets.full` absent.
- [ ] Unknown-subroutine-target block test.
- [ ] Missing-library-file block test.
- [ ] `force_load` additivity test.
- [ ] `force_load` cannot override `library-target-uncovered` test.
- [ ] `context_loading.mode` missing block test.
- [ ] Principles read-failure block test in both branches.
- [ ] Scanner: classification-exhaustive test (every non-template skill classified).
- [ ] Scanner: orphan / phantom / invalid-token / missing-file / uncovered-subroutine block tests.
- [ ] Coverage-matrix artifact is produced and committed; snapshot test for format stability.
- [ ] Full `bun run hooks:verify`, `bun run contracts:verify`, `bun run framework:verify` green.

## Acceptance Criteria

- Every non-template skill is classified by the context-loading scanner as `legacy_full`, `conditional`, or `no_libraries`; missing classification is a scanner failure.
- `legacy_full` skills inject byte-equivalent libraries to current behavior.
- `conditional` skills cannot execute an unknown target; `library-target-uncovered` blocks the spawn.
- `conditional` skills cannot omit a required library unless that library has been explicitly retired from `libraries.required[]` and removed from every `context_loading` reference.
- No orphan inventory or phantom reference passes the scanner.
- Target keys under `context_loading.targets.subroutines` match canonical `partition/name` form and correspond to real files under `subroutines/`.
- The hook emits a structured trace of mode, target, loaded libraries, sources, and principles on every spawn.
- `force_load` remains additive and cannot unblock an uncovered-target block.
- Principles read-failure blocking (`principles-injection-read-error`) survives the refactor in both branches.
- `meta-create-skill`, `meta-update-skill-subroutines`, `meta-create-blueprint`, `_template/SKILL.md`, and `_shared/subroutines/loading/kit-quickref.md` all emit or describe the new contract.
- Blueprint/phase creation cannot introduce callable subroutine targets without context-loading coverage.
- `hooks:verify`, `contracts:verify`, and `framework:verify` are green, and the coverage artifact is present on disk.

## Done Means

Planning is complete. The contract shape is decided (target-first `context_loading` block with `legacy_full | conditional` modes). The migration path is decided (Stage 1 mechanical classification, Stage 2 framework surfaces, Stage 3 one small proof migration after the scanner lands, `dev-build-astro` deferred). The static and runtime enforcement block codes are named. The inventory-contract sync rules and the subroutine-token canonical form are spelled out. The documentation update list is explicit (including `_shared/subroutines/loading/kit-quickref.md`). The implementation phase can be drafted from this brief without reopening any design fork.

## Addendum Log

- Created from user request to plan improvement #3 as a consult issue with Codex's independent position, full skill coverage, no underloading, and meta-skill enforcement.
- Issue root renamed from `P-draft-improve-context-loading` to `P-synth-improve-context-loading` after both consultants completed substantive independent positions and rebuttal addendums.
- Planning synthesis: rewrote `plan.md` from Claude's independent position plus rebuttal plus rebuttal-of-rebuttal, and Codex's independent position plus rebuttal. Thirteen forks resolved: target-first schema shape (Codex); small-proof-first migration (Codex's original stance, reinforced against Codex's own softening); `default_load` legacy-only (merged); no opt-out for empty targets (Codex); `no_libraries` derived in scanner (Claude); `legacy_full | conditional` mode naming (Codex); named runtime block codes (Claude); inventory-contract sync rules with orphan/phantom scanner codes (Claude); canonical subroutine-token form (Claude); coverage matrix on disk (Claude); `_shared/subroutines/loading/kit-quickref.md` doc update (Claude); principles read-failure regression in both branches (Claude); typed `SkillContextLoadingContract` surface (Codex, aligned with Claude). No user-facing fork remains.
