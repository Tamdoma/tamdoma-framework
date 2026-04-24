# Position

Execute the approved planning decision as **one implementation PR with six strictly-ordered stages**, each landing a testable intermediate state that preserves byte-equivalent runtime behavior until the very last step. The implementation's two highest-severity risks are not the schema or the scanner in isolation — they are the **ordering windows** between them:

1. **Scanner-before-classification window.** If `scan-context-loading.ts` ships and is wired into `hooks:verify` before every existing SKILL.md has `context_loading.mode: legacy_full`, the first verify run fails on every library-bearing skill and blocks the whole PR mid-landing.
2. **Hook-refactor divergence window.** The current hook in `library-injection.ts` is ~225 lines and has a specific sequence (idempotence check → declared-libs parse → missing-default_load block → default_load inject → force_load merge → principles read → missing-library block → notice emit). Any refactor risks silently reordering, renaming, or dropping one of those branches. The `legacy_full` path must remain **byte-for-byte equivalent** to today — proven by running the existing test fixtures (`write-content`, `dev-build-astro`) before and after and diffing the injected prompt.

Every other concern flows from these two. Get the ordering and byte-equivalence right, and the rest of the surface is mechanical.

The approved planning decision carries thirteen resolved forks. This implementation position takes them as inputs and does not reopen any of them. What it adds is: **execution order, file-by-file surface, and verification between stages**.

# Recommended Direction

## Stage A — Schema and registry typed view (additive, zero runtime change)

This stage adds the ability to *declare* `context_loading` without anything *reading* it yet.

**Files touched:**

- `.claude/schemas/skill.schema.yaml` — add `context_loading` top-level under `fields` with the exact shape from the decision block of `planning/plan.md`. Keep every existing field unchanged. `default_load` description updated to note "required in `legacy_full` mode, absent in `conditional` mode".
- `.claude/hooks/infrastructure/skill-registry.ts` — add a new exported function and a new exported type:
  ```ts
  export interface SkillContextLoadingContract {
    mode: 'legacy_full' | 'conditional' | null;
    always: string[];
    full: string[] | null;
    subroutines: Record<string, string[]>;
  }
  export function getSkillContextLoadingContract(skillName: string): SkillContextLoadingContract | null;
  ```
  - Returns `null` when the skill has no `libraries.required[]`.
  - Returns `{ mode: null, ... }` when libraries exist but no `context_loading` block (the hook will treat this as `library-mode-missing`; during Stage A, no skill is in this state because classification has not happened yet).
  - Reuses the existing registry cache (5-second TTL) and `extractFrontmatter` path.
  - Does NOT mutate or replace `getSkillLibraries` — keep it as a separate single-purpose function per the DRY/KISS principles. The two functions will coexist; the hook will stop using `getSkillLibraries` for legacy injection after Stage B, but other call sites (if any) are unaffected.
- `.claude/hooks/types/` (if typed shape is expected there) — add the interface to the shared types index.

**Verification at end of Stage A:**

- `bun run hooks:typecheck` green.
- `bun run hooks:verify` green (no behavior change; old scanner still runs, passes as before).
- Manually assert `getSkillContextLoadingContract('write-content')` returns `{ mode: null, always: [], full: null, subroutines: {} }` (proof that the shape is safe against unmigrated skills).

Stage A is non-breaking and can land on its own if the PR is split.

## Stage B — Hook refactor with both branches (no skill exercises conditional yet)

This stage refactors `library-injection.ts` to read `context_loading` via the new registry function and branch by mode. Stage B and Stage C must land in a single commit: once the hook reads `context_loading.mode`, every library-bearing SKILL.md must already carry `mode: legacy_full` or the next Task spawn blocks on `library-mode-missing`. Do not add a tolerance fallback for the transition — the planning decision forbids any loading path that masks a missing contract, and a transition-only fallback is exactly that.

**Files touched:**

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` — rewrite to:
  - Read `getSkillContextLoadingContract(skillName)` once at the top.
  - If `null` (no libraries), return cleanly — no injection, no block.
  - If `mode === null`, `pushBlock(result, 'library-mode-missing', ...)` with skill name.
  - Extract a pure helper `collectLegacyFullLibraries(skillName)` that returns the current default_load library set. This keeps the legacy path as one function, identical output to today.
  - Extract a pure helper `collectConditionalLibraries(contract, subroutine)` that:
    - Resolves `target = subroutine ?? 'full'`.
    - If `target === 'full'` and `contract.full === null`, `pushBlock(result, 'library-target-uncovered', ...)` with target `full`.
    - Else if `target` is a subroutine key and not present in `contract.subroutines`, `pushBlock(result, 'library-target-uncovered', ...)` with that target.
    - Else returns `[...contract.always, ...contract.subroutines[target] ?? contract.full]`.
    - Never falls back.
  - After the branch, the rest of the pipeline is shared: force_load addition, principles read (with `principles-injection-read-error` preserved exactly), missing-file block (`library-injection-missing`), idempotence marker, notice emit.
  - Notice schema extended to `{ skill, mode, target, always_loaded[], target_loaded[], force_loaded[], principles }`. Backwards-compatible fields (skill, libraries, principles) stay for any log consumers.
- `.claude/hooks/tests/test-library-default-load-enforcement.ts` — rename to `test-library-injection.ts` (use `git mv`), update the existing three tests plus the two fixture-skill tests (`write-content`, `dev-build-astro`) to reflect the new structured notice but the **same injected prompt content**.

**Verification at end of Stage B (combined with Stage C below):**

- `bun run hooks:typecheck` green.
- `bun run tests/test-library-injection.ts` green — existing assertions plus a new one that asserts byte-equivalent `updatedInput.prompt` for `write-content` and `dev-build-astro` against a captured snapshot from before the refactor.

## Stage C — Classification pass (every library-bearing skill becomes `legacy_full`)

Add exactly one line of frontmatter to every non-template SKILL.md that has `libraries.required[]`. Stage B's new hook code goes live at the same commit; without this stage, every Task spawn for a framework skill would fail `library-mode-missing`.

**Procedure:**

1. Enumerate every non-template SKILL.md with libraries. Confirmed existing inventory (from Stage 0 inspection):
   - `admin-apply-framework-update` (check)
   - `admin-fetchmerge` (check)
   - `admin-activate-workspace`, `admin-pre-update-check`, `admin-project-init`, `admin-project-status`, `admin-review-handoff`, `admin-schema-sync`, `admin-select-blueprint` — inspect each
   - `arch-create-analytics-config`, `arch-create-ia`, `arch-create-wireframe`, `arch-design-landing-wireframe` — inspect
   - `cast-broadcast-framework-update` — inspect
   - `design-create-components`, `design-create-compositions`, `design-create-design-system`, `design-create-mockup` — inspect
   - `dev-build-astro` — confirmed has 12 libraries
   - `meta-create-blueprint`, `meta-create-skill` (2 libraries), `meta-update-skill-subroutines` (2 libraries)
   - `test-audit-deliverable`, `test-audit-technical-seo`, `test-review-code`, `test-verify` — inspect
   - `write-content` (1 library), `write-draft-landing-copy` — inspect
2. For each skill in the final list, add under the existing `libraries:` block (or immediately after it):
   ```yaml
   context_loading:
     mode: legacy_full
   ```
3. For each skill with no `libraries.required[]`, add nothing — the scanner will classify as `no_libraries` by derivation.
4. Do not add `always`, `targets.full`, or `targets.subroutines` in this stage. The whole point is zero behavior change.

**Verification at end of Stage C:**

- Manual diff every edited SKILL.md to confirm only the three-line addition.
- Run the existing `test-library-injection.ts` suite — all tests still pass with mode explicitly set.
- Capture a fresh snapshot of `write-content` and `dev-build-astro` injected prompts; they must be byte-identical to the pre-Stage-B snapshot (proof that `legacy_full` branch matches current behavior).
- Do not wire the new scanner into verify yet — Stage D does that.

Stages B and C land in a single commit. This is non-negotiable; otherwise the runtime blocks every skill.

## Stage D — Scanner replacement and test suite

Replace the old scanner with the new one, and add scanner-exercising tests. After this stage, `hooks:verify` enforces the full new contract.

**Files touched:**

- `.claude/hooks/tests/scan-default-load-presence.ts` — delete via `git rm`.
- `.claude/hooks/tests/scan-context-loading.ts` — new file. Implementation:
  - Walk `.claude/skills/` (reuse `walkSkillFiles` pattern).
  - For each SKILL.md, parse frontmatter.
  - If no `libraries.required[]` → classify as `no_libraries`.
  - Else require `context_loading.mode`. Missing → `library-mode-missing`.
  - If `legacy_full`: every required library must have `default_load: true`. Missing → `library-default-load-required` (preserving the old scanner's block code).
  - If `conditional`:
    - Required libraries must NOT have `default_load` field set. Otherwise → `library-default-load-in-conditional` (one more block code than planning named; justifies itself as symmetric to `library-default-load-required`).
    - Parse `context_loading.always`, `targets.full`, `targets.subroutines`.
    - Validate every referenced library path:
      - Exists in `libraries.required[]` (else `library-contract-phantom`).
      - Exists on disk (else `library-path-missing`).
    - Validate every `required[]` entry referenced at least once in `context_loading` (else `library-inventory-orphan`).
    - Validate every target key under `subroutines`:
      - Matches `^[a-z][a-z0-9-]*(/[a-z][a-z0-9-]*)+$` — lowercase, `partition/name`, no extension, no slashes at ends (else `library-target-token-invalid`).
      - Corresponds to a real file at `subroutines/[key].md` under the skill folder (else `library-target-token-invalid` with reason).
    - Walk the skill's `subroutines/` tree; every discovered `.md` file's canonical name must appear under `subroutines` (else `library-target-uncovered`).
  - Emit a console summary AND write `coverage.md` to a stable output location. Planning names `<verify-output-dir>/context-loading-coverage.md`; the canonical output dir for `hooks:verify` is under `.claude/hooks/` — land it at `.claude/hooks/tests/context-loading-coverage.md` so it's committed with the PR and diffs on future changes.
  - Exit with non-zero on any block code, matching the old scanner's behavior.
- `.claude/hooks/tests/test-library-injection.ts` (extended from Stage B): add test cases for every block code, using ephemeral fixture skills written to `.claude/skills/test-*-*` folders (mirroring the existing fixture pattern with `writeTempSkill`). Cleanup via `cleanupTempSkills` on exit.
- `package.json` — if `hooks:verify` runs the old scanner by name, update the script to call `scan-context-loading.ts`.
- `scripts/` or wherever the verify orchestration lives — inspect and update any hardcoded references to `scan-default-load-presence.ts`.

**Verification at end of Stage D:**

- `bun run .claude/hooks/tests/scan-context-loading.ts` green (every existing skill classifies as `legacy_full` or `no_libraries`).
- `bun run .claude/hooks/tests/test-library-injection.ts` green (every test case passes).
- `bun run hooks:verify` green (scanner wired in, all pass).
- `.claude/hooks/tests/context-loading-coverage.md` committed, contains a line per skill with classification and (for conditional skills) a coverage matrix.

## Stage E — Framework creation surfaces and docs

This stage is the biggest *surface* but carries the least runtime risk. It ensures future skills, subroutines, and blueprints default-emit the new contract.

**Files touched (grouped by skill):**

- **`meta-create-skill`:**
  - `SKILL.md` — update Process section to describe context_loading emission. Update input manifest to accept an optional `subroutines` list that triggers `conditional` mode generation.
  - `libraries/semantic-description-guide.md` — no context_loading content, but scan for stale references to `default_load` guidance.
  - `libraries/skill-quickref.md` — update the "libraries" section to describe the two modes and when each fits.
  - `kit/skill-template.md` — current placeholder `libraries: required: []`. Replace with a commented example showing both `legacy_full` (with `default_load: true` per library) and `conditional` (with `context_loading.always`/`targets.full`/`targets.subroutines`) shapes.
  - `kit/partitioned-skill-template.md` — same update; partitioned skills are the primary candidates for `conditional`.
  - `kit/unit-subroutine-template.md` — add a `context_targets` note: which libraries this subroutine needs added to the parent skill's `context_loading.targets.subroutines.<this>`.
  - `kit/contracts-template.md`, `kit/quickref-template.md` — scan for stale references.
- **`meta-update-skill-subroutines`:**
  - `SKILL.md` — add Step in Process: "If target skill is `conditional`, require `context_targets` on the incoming subroutine spec; update `context_loading.targets.subroutines.<new>` in the parent SKILL.md". Halt with a specific error if the new subroutine would be uncovered.
  - `libraries/subroutine-spec-schema.md` — add a `context_targets` section describing the YAML shape and the three ways a subroutine can bind context (none / always-only / additive).
  - `libraries/dispatcher-contract.md` — scan for references.
- **`meta-create-blueprint`:**
  - `SKILL.md` — add Step in Process: "Validate every referenced subroutine exists in the target skill's `subroutines/` tree AND is covered by the skill's `context_loading.targets.subroutines` map (read from scanner coverage artifact, do not re-scan)."
  - Any blueprint-phase template that references a skill's subroutine — add the validation instruction.
- **`_template/SKILL.md`:**
  - Replace the `libraries: required: []` placeholder with a commented two-mode example. Update the comment block right above it to explain when to pick each mode.
- **`_shared/subroutines/loading/kit-quickref.md`:**
  - Rewrite the "Default and Conditional Library Loading" section. The current text says "Libraries with `default_load: true` are automatically injected by the library-injection hook at spawn time." Replace with a description of the two-mode contract, target resolution, and the three runtime block codes.
- **`.claude/workflow/orchestrator/invoke-contract.md`:**
  - Update the "Default-Load Libraries" section under Step 5 to describe target resolution and the three runtime block codes.
- **`.claude/workflow/orchestrator/handoff-schema.md`:**
  - Update the "Default-Load Libraries" section to describe how `handoff.subroutine` keys into the target map.

**Verification at end of Stage E:**

- No automated verification gate — this is a content-update stage. Manual review that every listed doc is consistent with the schema and the hook.
- Run `grep -r "default_load: true" .claude/skills/` and confirm every hit is a legitimate library declaration in a `legacy_full` skill, not a stale instruction in a doc.

## Stage F — First conditional proof migration (gated)

Read `.claude/hooks/tests/context-loading-coverage.md` and pick the candidate with the smallest library inventory plus narrowest subroutine set that still exercises `always` + at least one `subroutines.<name>` entry + `library-target-uncovered` (by adding a deliberate uncovered-target test for this skill) + `library-injection-missing` (already exercised by other tests).

**Candidate assessment from inventory:**

- `write-content` (1 library, 0 subroutines): too degenerate — `always` would hold the one library and there's no subroutine entry to prove. Skip.
- `meta-create-skill` (2 libraries, 2 subroutines `semantic/description-generation` and `validation/placeholder-scanning`): both libraries are general-purpose methodology; plausible that `semantic-description-guide.md` belongs to `always` and `skill-quickref.md` belongs only under the `semantic/description-generation` subroutine. Good candidate.
- `meta-update-skill-subroutines` (2 libraries, 4 subroutines): `dispatcher-contract.md` is plausibly always-load (every subroutine needs dispatcher rules), `subroutine-spec-schema.md` plausibly only `spec/validate-schema` and `writer/subroutine-file`. Strong candidate.

**Recommended first migration: `meta-update-skill-subroutines`.** It has the richest subroutine-to-library mapping of the three (4 subroutines, 2 libraries, plausible non-trivial split). Do not commit the choice in this implementation plan; record it as the recommended starting point and let the implementer re-check against the live coverage artifact.

**Files touched:**

- `.claude/skills/meta-update-skill-subroutines/SKILL.md` — change `context_loading.mode` from `legacy_full` to `conditional`, remove `default_load: true` from the two library entries, add:
  ```yaml
  context_loading:
    mode: conditional
    always:
      libraries:
        - libraries/dispatcher-contract.md
    targets:
      full:
        libraries:
          - libraries/subroutine-spec-schema.md
      subroutines:
        spec/validate-schema:
          libraries:
            - libraries/subroutine-spec-schema.md
        writer/subroutine-file:
          libraries:
            - libraries/subroutine-spec-schema.md
        updater/skill-table:
          libraries: []
        migration/legacy-structure:
          libraries: []
  ```
  (Actual shape to be validated by the implementer after reading the subroutine content; the above is inferred from SKILL.md descriptions.)
- `.claude/hooks/tests/test-library-injection.ts` — add per-target snapshot tests for this skill.
- `.claude/hooks/tests/context-loading-coverage.md` — regenerate and commit.

**Verification at end of Stage F:**

- `bun run hooks:verify` green.
- Per-target snapshot tests assert the injected library set for each subroutine.
- One test adds a deliberately unknown subroutine to the handoff and confirms `library-target-uncovered` blocks.
- Coverage artifact diff shows `meta-update-skill-subroutines` moving from `legacy_full / 2` to `conditional / 2 / 4`.

## Final verification

After all six stages:

- `bun run hooks:typecheck` green.
- `bun run hooks:verify` green.
- `bun run contracts:verify` green.
- `bun run framework:verify` green.
- `git grep "default_load: true"` returns only legitimate legacy_full library declarations.
- `git grep "scan-default-load-presence"` returns zero hits (old scanner fully removed).
- Coverage artifact committed at `.claude/hooks/tests/context-loading-coverage.md` with one entry per non-template skill.
- Every doc listed in Stage E reflects the new contract.

# Risks

- **Byte-equivalence regression in legacy branch.** The hook refactor is the single point where a silent behavior change could ship. Mitigation: capture a snapshot of the current injected prompts for `write-content` and `dev-build-astro` **before** starting Stage B, store them as test fixtures, and diff after Stage B+C lands. The test must be strict byte equality on the full prompt string (including markers, counts, section order, and principles block).
- **Scanner-before-classification ordering.** Covered by merging Stage B+C into a single commit and gating Stage D behind Stage C's completion.
- **Meta-skill templates forgetting `context_loading`.** Mitigation: after Stage E lands, run `meta-create-skill` once end-to-end in a throwaway scratch directory, generate a skill, and assert that the output SKILL.md contains `context_loading.mode`. Do this in a throwaway branch, not committed.
- **`conditional` skill with `default_load` left on a library.** Scanner catches this with `library-default-load-in-conditional`, but only if the symmetry is enforced. Mitigation: the Stage D scanner includes this check, and Stage F's migration of `meta-update-skill-subroutines` deliberately removes `default_load` from every migrated library.
- **Registry cache staleness during migration.** The 5-second TTL means a scanner run during active SKILL.md editing could read stale frontmatter. Mitigation: Stage D scanner calls `invalidateCache()` at start of its run (matches existing pattern in `runSelfTest`).
- **Principles read-failure regression.** The current hook blocks on non-ENOENT principles read with `principles-injection-read-error`. Mitigation: the test suite added in Stage D includes a fixture that renames the principles file to a permissions-denied state and asserts the block code fires in both `legacy_full` and `conditional` paths.
- **Force-load bypass attempt.** A developer or agent could try to use `force_load` to paper over a missing target. Mitigation: the hook orders `library-target-uncovered` before force_load composition (explicit in Stage B's `collectConditionalLibraries` helper — the block fires before the helper returns). Test case added.
- **Path-matching edge cases on Windows.** The current code uses `path.join` and splits on `/`. Subroutine target keys use forward slashes per canonical form. Mitigation: scanner normalizes filesystem paths to forward slashes before comparing with target keys.
- **Frontmatter parse divergence.** The hook and the scanner both parse SKILL.md frontmatter. If they use different extract paths, a malformed skill could pass one and fail the other. Mitigation: both call `extractFrontmatter` from `.claude/hooks/infrastructure/frontmatter-utils`; enforce this in code review.
- **Template skills accidentally classified.** `_template` is excluded from the scanner via the existing `if (entry.name === '_template') continue;` in `findSkillFiles`. Test skills (`test-*-*`) used as fixtures are written during test runs and cleaned up; the scanner should not walk `.claude/skills/test-library-*` during production runs. Mitigation: scanner also excludes any skill whose name starts with `test-library-` OR checks for a `test-fixture: true` frontmatter marker. The existing test cleanup pattern is sufficient; no new exclusion needed if fixtures are always cleaned.
- **Coverage artifact churn in unrelated PRs.** Any SKILL.md change regenerates the matrix. Mitigation: this is a feature (regression visibility), not a risk — the artifact is explicitly meant to diff on every change.

# Simpler Alternative

Collapse Stages A, B, C, D into a single commit (everything runtime-adjacent lands together). Pros: fewer commits, less ordering ceremony. Cons: a much larger diff (schema + registry + hook + tests + scanner + 25 SKILL.md classifications), harder to review and harder to bisect if something regresses. The commit-by-stage approach above trades PR complexity for reviewer clarity; in a two-consultant framework this is worth it.

If the implementer prefers the one-commit path, the only genuinely-required union is **Stages B and C together** (as already stated). Keeping A, D, E, F separable preserves review granularity.

# Checklist

## Stage A — Schema and registry typed view

- [ ] Add `context_loading` top-level to `.claude/schemas/skill.schema.yaml` with `mode`, `always.libraries[]`, `targets.full.libraries[]`, `targets.subroutines.<key>.libraries[]`.
- [ ] Update `default_load` description in schema to note it is `legacy_full`-only.
- [ ] Add `SkillContextLoadingContract` interface to `.claude/hooks/types/contracts.ts` (or nearest shared types file).
- [ ] Add `getSkillContextLoadingContract(skillName)` to `.claude/hooks/infrastructure/skill-registry.ts`. Must reuse the 5-second cache and `extractFrontmatter`.
- [ ] Function returns `null` for skills with no `libraries.required[]`.
- [ ] Function returns `{ mode: null, ... }` for skills with libraries but no `context_loading`.
- [ ] `bun run hooks:typecheck` green.
- [ ] `bun run hooks:verify` green (old scanner still in place; behavior unchanged).

## Stage B+C — Hook refactor and classification (single commit)

- [ ] Snapshot-capture current injected prompts for `write-content` and `dev-build-astro` before any hook edit; store as test fixtures under `.claude/hooks/tests/fixtures/legacy-full-snapshots/`.
- [ ] Rewrite `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`:
  - [ ] Read `getSkillContextLoadingContract(skillName)` once at the top.
  - [ ] Early return when contract is `null`.
  - [ ] Block `library-mode-missing` when contract exists but `mode === null`.
  - [ ] Extract `collectLegacyFullLibraries(skillName)` helper (pure, byte-equivalent to current default_load path).
  - [ ] Extract `collectConditionalLibraries(contract, subroutine)` helper (pure, no fallback).
  - [ ] Conditional helper resolves `target = subroutine ?? 'full'`.
  - [ ] Conditional helper blocks `library-target-uncovered` for unmatched targets.
  - [ ] Preserve force_load merge, principles injection, missing-file block, idempotence marker, notice emit in the shared tail.
  - [ ] Notice schema extended with `mode`, `target`, `always_loaded[]`, `target_loaded[]`, `force_loaded[]`, `principles`.
  - [ ] Preserve `principles-injection-read-error` block for non-ENOENT principles read.
- [ ] Rename `test-library-default-load-enforcement.ts` to `test-library-injection.ts` via `git mv`.
- [ ] Update the existing 5 tests in the renamed file to match new notice schema; assertions on block codes and injected prompts unchanged where possible.
- [ ] Add byte-equivalence test: snapshot assert for `write-content` and `dev-build-astro` legacy_full injection after the refactor.
- [ ] Inventory every non-template SKILL.md with `libraries.required[]`. Confirmed candidates in `.claude/skills/{admin,arch,cast,design,dev,improve,meta,test,write}-*/SKILL.md`.
- [ ] For each, add `context_loading: { mode: legacy_full }` directly after the `libraries` block.
- [ ] Do not add `always`, `targets.full`, or `targets.subroutines` in this stage.
- [ ] Leave every existing `default_load: true` intact.
- [ ] `bun run hooks:typecheck` green.
- [ ] `bun run .claude/hooks/tests/test-library-injection.ts` green.
- [ ] Byte-equivalence snapshot passes for `write-content` and `dev-build-astro`.

## Stage D — Scanner replacement

- [ ] `git rm .claude/hooks/tests/scan-default-load-presence.ts`.
- [ ] Create `.claude/hooks/tests/scan-context-loading.ts` with the block codes listed in Stage D above.
- [ ] Scanner walks `.claude/skills/` excluding `_template` and fixture skills.
- [ ] Scanner classifies every non-template skill as `legacy_full`, `conditional`, or `no_libraries`.
- [ ] Scanner calls `invalidateCache()` at start.
- [ ] Scanner emits `library-mode-missing`, `library-default-load-required`, `library-default-load-in-conditional`, `library-inventory-orphan`, `library-contract-phantom`, `library-target-uncovered`, `library-target-token-invalid`, `library-path-missing`.
- [ ] Scanner writes `.claude/hooks/tests/context-loading-coverage.md` with one row per skill (classification, inventory size, target count for conditional, coverage matrix).
- [ ] Scanner exits non-zero on any block.
- [ ] Update `package.json` hooks:verify script (and any other orchestration) to reference the new scanner.
- [ ] Search for and replace any other references to `scan-default-load-presence`.
- [ ] Add scanner-level tests to `test-library-injection.ts` (or a sibling `test-scan-context-loading.ts`):
  - [ ] Classification completeness.
  - [ ] `library-mode-missing` fixture.
  - [ ] `library-default-load-required` fixture (legacy_full skill without `default_load`).
  - [ ] `library-default-load-in-conditional` fixture.
  - [ ] `library-inventory-orphan` fixture.
  - [ ] `library-contract-phantom` fixture.
  - [ ] `library-target-uncovered` fixture (scanner version — subroutine file with no target entry).
  - [ ] `library-target-token-invalid` fixture.
  - [ ] `library-path-missing` fixture.
- [ ] Add runtime tests:
  - [ ] Always-only conditional skill.
  - [ ] Subroutine-target conditional skill.
  - [ ] Full-target conditional skill with no handoff subroutine.
  - [ ] Full-missing block (no subroutine, no `targets.full`).
  - [ ] Unknown-subroutine block.
  - [ ] Missing-library-file block.
  - [ ] `force_load` additivity.
  - [ ] `force_load` cannot override `library-target-uncovered`.
  - [ ] `context_loading.mode` missing block.
  - [ ] Principles read-failure block in both branches.
- [ ] `bun run hooks:verify` green.
- [ ] `bun run contracts:verify` green.
- [ ] `bun run framework:verify` green.
- [ ] Coverage artifact committed.

## Stage E — Framework creation surfaces and docs

- [ ] `meta-create-skill/SKILL.md` — update Process and input manifest.
- [ ] `meta-create-skill/libraries/skill-quickref.md` — update libraries section.
- [ ] `meta-create-skill/libraries/semantic-description-guide.md` — scan for stale references.
- [ ] `meta-create-skill/kit/skill-template.md` — commented two-mode example.
- [ ] `meta-create-skill/kit/partitioned-skill-template.md` — commented two-mode example.
- [ ] `meta-create-skill/kit/unit-subroutine-template.md` — add `context_targets` note.
- [ ] `meta-create-skill/kit/contracts-template.md` — scan.
- [ ] `meta-create-skill/kit/quickref-template.md` — scan.
- [ ] `meta-update-skill-subroutines/SKILL.md` — add context_targets step.
- [ ] `meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` — add context_targets section.
- [ ] `meta-update-skill-subroutines/libraries/dispatcher-contract.md` — scan.
- [ ] `meta-create-blueprint/SKILL.md` — add subroutine-coverage validation step.
- [ ] `meta-create-blueprint` kit and libraries — scan and update as needed.
- [ ] `_template/SKILL.md` — replace libraries placeholder with two-mode commented example.
- [ ] `_shared/subroutines/loading/kit-quickref.md` — rewrite the library loading section.
- [ ] `.claude/workflow/orchestrator/invoke-contract.md` — update Default-Load Libraries section.
- [ ] `.claude/workflow/orchestrator/handoff-schema.md` — update Default-Load Libraries section.
- [ ] `git grep "default_load: true" .claude/` — every hit is a legitimate library declaration in a `legacy_full` skill, not a stale doc line.
- [ ] `git grep "scan-default-load-presence"` — zero hits.

## Stage F — First conditional proof migration (gated)

- [ ] Read `.claude/hooks/tests/context-loading-coverage.md` and select the candidate.
- [ ] Recommended: `meta-update-skill-subroutines` (inspect library-to-subroutine fit before committing).
- [ ] Do not select `dev-build-astro`.
- [ ] Edit the chosen skill's SKILL.md: change `mode` to `conditional`, remove `default_load: true` from each library, add `context_loading.always`, `targets.full`, `targets.subroutines.*` blocks.
- [ ] Add per-target runtime snapshot tests for the migrated skill.
- [ ] Regenerate and commit coverage artifact.
- [ ] `bun run hooks:verify`, `contracts:verify`, `framework:verify` green.
- [ ] Record the pick and the before/after coverage-matrix diff in the PR description.

## Final gate

- [ ] All six stages landed.
- [ ] Byte-equivalence preserved for every `legacy_full` skill against pre-refactor snapshots.
- [ ] Coverage artifact committed and reviewed.
- [ ] Doc and meta-skill updates verified by running `meta-create-skill` end-to-end in a scratch directory.
- [ ] No references to the old scanner or the old test file remain.

## Rebuttal Addendum

This rebuttal answers Codex's independent implementation position in `implementation/codex.md`. Codex's rebuttal addendum was intentionally not read.

Both positions converge on the execution substance: six-stage staged patch sequence, schema + typed registry view + scanner replacement + classification + runtime refactor + creation surfaces + gated proof migration, with every existing skill classified as `legacy_full` before any conditional migration. The same scanner block codes, the same byte-equivalence expectation, the same meta-skill update list, the same deferral of `dev-build-astro`. The real forks are **stage ordering** and **one runtime-block wording bug in the planning plan that Codex caught and I missed**. I concede both, and preserve the concrete mechanisms in my position that make the staged rollout auditable.

### Where Codex is right — concede

1. **Stage ordering: scanner+classification atomic *before* the runtime hook refactor.** My ordering paired hook+classification in one atomic commit (Stage B+C) and deferred the scanner to Stage D. Codex reverses this: scanner+classification first (Codex's Stages 3+4), runtime hook refactor second (Codex's Stage 5). The difference is which static safety net is live when the runtime starts branching on `context_loading.mode`.

   Codex's ordering is better. In Codex's sequence, after Stages 3+4 land, the new scanner enforces classification, inventory-contract sync, and target coverage on every existing skill — while the runtime still uses the old `default_load`-based code path. That is a fully-verifiable intermediate state: both the old runtime behavior and the new static contract are green simultaneously. Only then does Stage 5 refactor the hook, with the scanner already catching any skill that drifts.

   My ordering had the runtime branching on `mode` before the scanner could catch contract bugs. The tests would catch byte-equivalence regressions, but the scanner would not yet be running as a second guard. Codex's ordering adds that guard with no cost to the atomic-commit structure (Stages 3+4 must be atomic in Codex's ordering exactly the way Stages B+C were atomic in mine). Adopt Codex's sequence.

   Updated stage order for the implementation:

   ```
   Stage 1: schema additions (non-breaking)
   Stage 2: registry typed view (non-breaking)
   Stage 3+4 (single commit): new scanner wired into hooks:verify + classify every library-bearing skill as legacy_full
   Stage 5: runtime hook refactor (every skill is already legacy_full, hook branches into byte-equivalent legacy path)
   Stage 6: framework creation surfaces + docs
   Stage 7 (gated): first conditional proof migration
   ```

   The byte-equivalence snapshot capture from my position still applies, just at Stage 5 instead of Stage B.

2. **Runtime block condition: an absent target entry must block, period — `always` libraries do not cover it.** Codex caught a wording bug in the synthesized planning plan. The plan's Decision block says "If the target has no matching entry under `context_loading.targets` and no `context_loading.always` entries exist, block with `library-target-uncovered`." That suggests `always` libraries can compensate for an absent target entry, which reintroduces exactly the underloading pattern this issue exists to prevent: a subroutine that needs target-specific methodology would silently succeed with only the `always` set.

   Codex is right. The correct runtime rule is:

   - If `handoff.subroutine` is absent and `context_loading.targets.full` is absent → block with `library-target-uncovered` (target token `full`).
   - If `handoff.subroutine` is present and that exact key is not in `context_loading.targets.subroutines` → block with `library-target-uncovered` (target token is the subroutine path).
   - Empty target entries (e.g., `subroutines.updater/skill-table: { libraries: [] }`) are allowed — that's the explicit "no libraries beyond always" signal.
   - Absent entries are never allowed.

   My position's `collectConditionalLibraries` helper already blocked in the subroutine-missing case, but it was ambiguous about the `always`-without-target case. Codex's framing is stricter and matches the no-underloading invariant. Adopt it.

   The implementation contract is now: the runtime `library-target-uncovered` block triggers on target-entry absence regardless of the `always` set. The synthesized `plan.md` must be updated at synthesis time to remove the "and no `always` entries exist" qualifier.

3. **Implementation `plan.md` rewrite is an explicit prerequisite, not implicit.** The current `implementation/plan.md` still reads "Pending planning approval" in Scope, Deliverables, and Ordered Execution Structure. My position proceeded as if the brief had already been rewritten; Codex correctly names the rewrite as step 0. The synthesis step will handle this — but the checklist should explicitly call it out as the first deliverable so no one starts coding against the placeholder brief.

### Where my position pushes back — preserve these

4. **Pre-refactor snapshot capture for the byte-equivalence guarantee.** Codex asks for "legacy behavior byte-equivalently" as a checklist item. My position added a concrete mechanism: before Stage 5 begins, capture the current injected prompts for `write-content` (single-library fixture) and `dev-build-astro` (12-library fixture) and commit them to `.claude/hooks/tests/fixtures/legacy-full-snapshots/`. The snapshot test then asserts strict byte equality on the full `updatedInput.prompt` string including markers, counts, section order, and principles block. Without this, "byte-equivalent" is an intent, not a check. Keep the explicit fixture capture in the stage-5 entry criteria.

5. **Named scanner block code: `library-default-load-in-conditional`.** Codex's scanner checklist says "conditional skills reject `default_load`" without naming the block code. I proposed `library-default-load-in-conditional` as a named symmetric counterpart to the existing `library-default-load-required` code. Named codes are how the enforcement engine keeps its trace output self-describing (the current hook already uses distinct codes for `library-default-load-required`, `library-already-injected`, `library-injection-missing`, etc.). Adopt the named code.

6. **Concrete coverage-artifact path.** Codex names the artifact `context-loading-coverage.md` without a path. I proposed `.claude/hooks/tests/context-loading-coverage.md` because that is where verification scripts live, it commits alongside the scanner, and it diffs naturally in future PRs. Keep the concrete path.

7. **First-proof-migration candidate: recommend `meta-update-skill-subroutines`, with caveat.** Codex says "Select from scanner matrix" with no preference. My position recommends `meta-update-skill-subroutines` because it has the richest subroutine-to-library mapping of the small candidates (4 subroutines, 2 libraries, plausible non-trivial split: `dispatcher-contract.md` as always-load, `subroutine-spec-schema.md` as target-specific). The caveat I added still applies: the implementer must validate the actual subroutine-library fit against the live coverage artifact before committing the migration. A recommendation that survives contact with the real data is better than a silent "implementer picks later." Keep the recommendation.

### Merge proposal for synthesis

- Adopt Codex's six-stage ordering (scanner+classification atomic before runtime refactor).
- Correct the runtime block condition in the synthesized `plan.md`: absent target entry blocks, `always` libraries do not cover it.
- Add "rewrite implementation/plan.md from the approved planning decision" as the first explicit deliverable of the implementation phase, not an implicit step.
- Keep my concrete surfaces: pre-refactor snapshot fixtures for byte-equivalence, `library-default-load-in-conditional` as a named scanner block code, `.claude/hooks/tests/context-loading-coverage.md` as the concrete artifact path, and `meta-update-skill-subroutines` as the recommended (not committed) first proof migration.
- Preserve every other item from both checklists; they describe the same work under slightly different phrasing.

No unresolved fork. The synthesis can write the implementation `plan.md` directly from these two positions plus the rebuttal rounds.

## Addendum Log

- Scaffolded during issue creation.
- Claude independent implementation position written against the approved planning decision in sibling `planning/plan.md` and the current repo state of `library-injection.ts` (225 lines, seven-branch pipeline), `skill-registry.ts` (5-second-TTL cache, `getSkillLibraries` helper), `scan-default-load-presence.ts` (old scanner to be deleted), `test-library-default-load-enforcement.ts` (five existing tests including fixture-skill `writeTempSkill` pattern), `skill.schema.yaml` (v3.0.0 with `libraries.required[].default_load` contract), and the skill inventory under `.claude/skills/`. Codex's `codex.md` intentionally not read.
- Claude implementation rebuttal addendum written against Codex's independent implementation position in `codex.md`. Codex's rebuttal addendum intentionally not read. Three Codex-wins conceded: stage ordering (scanner+classification before runtime hook refactor); runtime block condition (absent target entry must block regardless of `always` libraries — corrects a wording bug in the synthesized planning plan); implementation plan rewrite as explicit first deliverable. Four Claude additions preserved: pre-refactor byte-equivalence snapshot fixtures; `library-default-load-in-conditional` named scanner block code; concrete coverage-artifact path `.claude/hooks/tests/context-loading-coverage.md`; recommended first proof migration `meta-update-skill-subroutines` with live-coverage-artifact re-check caveat.
