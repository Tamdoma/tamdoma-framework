# Position

Codex's implementation position is that the current `implementation/plan.md` is not yet executable. It is still the scaffold created before planning approval and says "Pending planning approval" in the scope, deliverables, and execution structure. The inherited `planning/plan.md`, however, is fully synthesized and concrete. Implementation planning should therefore rewrite the implementation brief from the approved planning decision before any code work begins.

The approved design is specific enough to implement without reopening design forks:

- Use a target-first `context_loading` block.
- Keep `libraries.required[]` as inventory.
- Support only `legacy_full | conditional` runtime modes.
- Derive `no_libraries` in scanner output, not runtime frontmatter.
- Preserve current `default_load: true` behavior for `legacy_full`.
- Make `default_load` absent in `conditional`.
- Fail closed on missing mode, unknown target, missing file, orphan inventory, phantom contract references, invalid target tokens, and incomplete target coverage.
- Preserve additive-only `force_load`, principles injection, `principles-injection-read-error`, and existing injection markers.
- Classify every existing library-bearing skill as `legacy_full` before attempting any conditional migration.
- Update meta-skill and template surfaces in the same implementation so future skills cannot bypass the new contract.

The codebase matches the planning diagnosis. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` currently has one path: read `getSkillLibraries()`, require every declared library to have `default_load: true`, inject all default-loaded libraries, then append `handoff.libraries.force_load[]`. `.claude/hooks/infrastructure/skill-registry.ts` only exposes `LibraryInfo` with `path`, `digest`, `default_load`, and optional `content`; it has no typed context-loading view. `.claude/hooks/tests/scan-default-load-presence.ts` only enforces the old invariant. `.claude/hooks/tests/test-library-default-load-enforcement.ts` already has useful parity fixtures for `write-content` and `dev-build-astro`, so it should be reshaped rather than discarded.

The safest implementation plan is a staged patch sequence that keeps the current runtime behavior passing after each stage. The first real implementation milestone should not load less context. It should make the current full-load behavior explicit and verified. Reduced loading comes only after the framework can prove the new contract.

# Recommended Direction

Rewrite `implementation/plan.md` around six execution stages.

Stage 1: schema and parsing contract.

Add `context_loading` to `.claude/schemas/skill.schema.yaml` with the approved target-first shape:

```yaml
context_loading:
  mode: legacy_full | conditional
  always:
    libraries: []
  targets:
    full:
      libraries: []
    subroutines:
      partition/name:
        libraries: []
```

Keep `libraries.required[]` as the inventory surface. Treat `default_load` as required only for `legacy_full` skills and invalid or absent for `conditional` skills. Do not add expression targets or per-library `targets[]`.

Stage 2: registry contract.

Extend `.claude/hooks/infrastructure/skill-registry.ts` with a typed context-loading view, separate from the current `getSkillLibraries()` compatibility helper. The hook should consume one typed contract instead of parsing raw YAML itself. The shape should expose:

- skill name and path;
- classification: `legacy_full`, `conditional`, or derived `no_libraries`;
- declared library inventory;
- conditional `always`, `full`, and `subroutines` load sets;
- enough source metadata for structured notices and error fields.

Keep `getSkillLibraries()` available while tests and existing callers still use it. Remove or narrow it only if implementation proves every caller has moved safely.

Stage 3: scanner replacement.

Replace `.claude/hooks/tests/scan-default-load-presence.ts` with `scan-context-loading.ts`, then update `package.json` so `hooks:verify-libraries` points at the new scanner. The scanner is the main underloading prevention surface, so it should land before runtime conditional loading.

Required scanner checks:

- every non-template skill is classified as `legacy_full`, `conditional`, or derived `no_libraries`;
- library-bearing skills without `context_loading.mode` fail with `library-mode-missing`;
- `legacy_full` skills require `default_load: true` on every required library;
- `conditional` skills reject `default_load`;
- `conditional` inventory and target references are synchronized;
- orphan inventory fails with `library-inventory-orphan`;
- phantom contract references fail with `library-contract-phantom`;
- uncovered callable subroutines fail with `library-target-uncovered`;
- invalid target tokens fail with `library-target-token-invalid`;
- missing library paths fail with `library-path-missing`;
- the scanner writes a deterministic `context-loading-coverage.md` matrix and the verification/test suite asserts it exists and is stable.

Stage 4: mechanical classification with no runtime behavior change.

Add `context_loading.mode: legacy_full` to every non-template `SKILL.md` that already has `libraries.required[]`. Leave every `default_load: true` exactly where it is. Do not add conditional target maps in this stage.

This stage is the first big safety checkpoint. After it, the old runtime behavior should still be byte-equivalent for `legacy_full` skills, while verification now proves every skill is represented in the new classification model.

Stage 5: runtime hook refactor.

Refactor `library-injection.ts` only after the schema, registry, scanner, and classification baseline are in place.

The runtime should branch by the typed registry contract:

- `no_libraries`: inject only principles and additive force-load entries when present.
- `legacy_full`: preserve the current behavior exactly, including `library-default-load-required`, `library-injection-missing`, principles loading, force-load additivity, idempotence markers, and current prompt shape unless tests intentionally approve a narrower wording change.
- `conditional`: resolve target from `handoff.subroutine` or `full`, require a matching explicit target entry, block with `library-target-uncovered` before composing `force_load` when target coverage is absent, load `always + target`, then add `force_load` additively.

The implementation plan should be careful about one subtle point in the planning brief: it says conditional should block when the target has no matching entry and no `always` entries exist. That is too permissive for this issue's "no underloading" invariant. A conditional skill with `always` libraries but no target entry for the selected subroutine can still underload target-specific methodology. Runtime should require an explicit target entry for the selected target. Empty target entries are allowed, but absence is not allowed.

Stage 6: creation surfaces and first proof migration.

Update the framework creation surfaces in the same implementation:

- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/meta-create-skill/kit/skill-template.md`
- `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`
- `.claude/skills/meta-create-skill/kit/unit-subroutine-template.md`
- `.claude/skills/meta-create-skill/kit/contracts-template.md`
- `.claude/skills/meta-create-skill/kit/quickref-template.md`
- `.claude/skills/meta-create-skill/libraries/semantic-description-guide.md`
- `.claude/skills/meta-create-skill/libraries/skill-quickref.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/_template/SKILL.md`
- `.claude/skills/_shared/subroutines/loading/kit-quickref.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/handoff-schema.md`

Only after Stages 1-5 and the creation-surface updates are green should the implementation choose a first conditional proof migration. The proof target should be selected from the scanner matrix by lowest blast radius while still exercising `always`, one subroutine target, unknown-target blocking, missing-file blocking, and force-load additivity. Do not use `dev-build-astro` as the first proof migration.

# Risks

The main implementation risk is accidentally making the placeholder implementation brief look approved. It is not. The implementation phase should first rewrite `implementation/plan.md` into an execution-grade brief, then implement from that brief.

The second risk is underloading through a loophole in runtime target resolution. The hook must not treat `always` libraries as sufficient coverage for an unknown subroutine. `always` means "included for every known target"; it does not prove the selected target was known.

The third risk is splitting enforcement across too many readers. If the scanner, registry, and hook each parse frontmatter differently, they will drift. The registry should own the typed contract view, and scanner/runtime should share normalization rules where feasible.

The fourth risk is churn from the coverage artifact. A deterministic matrix is required, but the implementation plan should define stable ordering and stable path formatting before committing it. Otherwise every metadata edit can create noisy diffs.

The fifth risk is broad mechanical edits to every skill. The classification pass must be narrowly constrained to adding `context_loading.mode: legacy_full` on skills with `libraries.required[]`; it should not reformat skill frontmatter or rewrite library arrays.

The sixth risk is stale docs/templates. Updating only the hook and scanner would pass tests today but cause future generated skills to omit the contract. Meta-skill/template updates are part of the safety fix, not polish.

# Simpler Alternative

The smallest safe implementation path is:

```text
1. Rewrite implementation/plan.md from the approved planning decision.
2. Add schema + registry typed contract.
3. Replace the scanner and classify every existing skill as legacy_full.
4. Preserve legacy runtime behavior with parity tests.
5. Add conditional runtime support with fixture tests.
6. Update meta-skill/template surfaces.
7. Migrate one small proof skill only after verification is green.
```

Do not try to migrate `dev-build-astro` in the first implementation. That would turn the contract rollout into a high-blast-radius behavior migration.

# Checklist

Implementation plan rewrite:

- [ ] Rewrite `issues/I-draft-improve-context-loading/implementation/plan.md` from the synthesized `planning/plan.md`.
- [ ] Replace all "Pending planning approval" scaffold text with concrete execution stages.
- [ ] Preserve the inherited intent snapshot.
- [ ] Include explicit target files, tests, block codes, rollout gates, and acceptance criteria.

Schema and registry:

- [ ] Add top-level `context_loading` to `.claude/schemas/skill.schema.yaml`.
- [ ] Define `mode: legacy_full | conditional`.
- [ ] Define conditional `always.libraries[]`, `targets.full.libraries[]`, and `targets.subroutines[partition/name].libraries[]`.
- [ ] Keep `libraries.required[]` as inventory.
- [ ] Make `default_load` legacy-only in schema guidance.
- [ ] Add a typed context-loading contract view in `.claude/hooks/infrastructure/skill-registry.ts`.
- [ ] Keep existing `getSkillLibraries()` compatibility until callers are safely migrated.

Scanner:

- [ ] Replace `.claude/hooks/tests/scan-default-load-presence.ts` with `scan-context-loading.ts`.
- [ ] Update `package.json` `hooks:verify-libraries`.
- [ ] Enforce classification for every non-template skill.
- [ ] Enforce legacy default-load preservation.
- [ ] Enforce conditional inventory/contract sync.
- [ ] Enforce canonical subroutine target tokens.
- [ ] Enforce missing-file detection.
- [ ] Emit deterministic `context-loading-coverage.md`.
- [ ] Add scanner tests for every named block code.

Mechanical classification:

- [ ] Add `context_loading.mode: legacy_full` to every non-template skill with `libraries.required[]`.
- [ ] Leave every `default_load: true` unchanged.
- [ ] Avoid unrelated frontmatter formatting churn.
- [ ] Verify scanner classification output includes every skill.

Runtime:

- [ ] Refactor `library-injection.ts` to branch through the typed contract.
- [ ] Preserve legacy behavior byte-equivalently.
- [ ] Require explicit conditional target entries; do not let `always` mask unknown targets.
- [ ] Block missing mode with `library-mode-missing`.
- [ ] Block unknown target with `library-target-uncovered`.
- [ ] Preserve missing library block `library-injection-missing`.
- [ ] Preserve `principles-injection-read-error`.
- [ ] Preserve injection markers.
- [ ] Keep `force_load` additive and unable to unblock target coverage failures.
- [ ] Emit structured loading notices.

Tests and verification:

- [ ] Replace or expand `test-library-default-load-enforcement.ts` as `test-library-injection.ts`.
- [ ] Keep existing `write-content` and `dev-build-astro` legacy parity coverage.
- [ ] Add conditional fixture tests for full target, subroutine target, unknown target, missing file, missing mode, force-load additivity, and force-load cannot unblock.
- [ ] Add principles read-failure tests for both mode branches.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.

Creation surfaces and docs:

- [ ] Update `meta-create-skill` instructions, libraries, and kit templates.
- [ ] Update `meta-update-skill-subroutines` instructions and `subroutine-spec-schema.md`.
- [ ] Update `meta-create-blueprint` validation guidance.
- [ ] Update `_template/SKILL.md`.
- [ ] Update `_shared/subroutines/loading/kit-quickref.md`.
- [ ] Update `invoke-contract.md`.
- [ ] Update `handoff-schema.md`.

Proof migration:

- [ ] Choose the first conditional proof skill only after the scanner matrix exists.
- [ ] Select a low-blast-radius skill that still exercises the conditional machinery.
- [ ] Do not choose `dev-build-astro` for the first proof migration.
- [ ] Add target-specific tests and coverage-matrix assertions for the migrated proof skill.

## Rebuttal Addendum

Claude's implementation position is directionally right and improves the execution ordering. I agree with its core correction: the implementation plan should not be a generic six-stage checklist only; it should explicitly protect the two dangerous windows where this issue can regress despite "correct" design:

- the scanner/classification window, where wiring `scan-context-loading.ts` before every library-bearing skill has `context_loading.mode: legacy_full` would make verification fail across the repo;
- the hook/classification window, where a hook that starts enforcing `context_loading.mode` before existing skills are classified would block real Task spawns with `library-mode-missing`.

That means the synthesized implementation plan should adopt Claude's strongest sequencing rule: the hook refactor and the mechanical `legacy_full` classification pass must land as one atomic stage, or at minimum one inseparable verification unit. No transition fallback should be added. A fallback would violate the planning decision by making missing metadata look safe.

I also accept Claude's byte-equivalence requirement for the legacy branch. My independent position said "preserve legacy behavior byte-equivalently," but Claude made it executable: capture pre-refactor prompt snapshots for `write-content` and `dev-build-astro`, then assert the refactored `legacy_full` path produces the same injected prompt. That should be in the final implementation plan. The existing `test-library-default-load-enforcement.ts` already exercises both fixtures, so the right implementation move is to rename and extend it rather than create a parallel test suite.

I agree with Claude that `getSkillContextLoadingContract()` should coexist with `getSkillLibraries()` rather than replacing it immediately. That preserves current callers and keeps the refactor narrow. The typed contract should be the hook's new read surface, while `getSkillLibraries()` remains a compatibility helper until the codebase proves it is no longer needed.

I also agree that the scanner should explicitly reject `default_load` inside `conditional` mode. The planning brief names `default_load` as absent in conditional, but does not name the scanner code. Claude's proposed `library-default-load-in-conditional` is a useful symmetric check and should be added to the implementation plan.

There are two points where I would narrow Claude's proposal.

First, Stage A's suggested manual assertion that `getSkillContextLoadingContract('write-content')` returns `{ mode: null, ... }` is only valid before the classification pass. The final plan should describe that as a temporary Stage A sanity check, not a lasting contract. After classification, `write-content` should return `legacy_full`. This matters because the same phrasing could otherwise become a stale assertion that fights Stage C.

Second, Claude recommends `meta-update-skill-subroutines` as the first proof migration while also saying not to commit the choice until the live coverage artifact is read. The latter should win. `meta-update-skill-subroutines` is a plausible candidate, but it is not automatically low-risk: it is itself one of the creation surfaces that must learn the new contract, and migrating it in the same implementation can couple the proof migration to the generator update. The final implementation plan should list it as a candidate to inspect, not the recommended pick, unless the synthesized implementation phase intentionally accepts that coupling.

One subtle runtime correction from my independent position must stay prominent in synthesis: a conditional target is covered only when the selected target has an explicit entry. `always` libraries alone must not make an unknown target pass. Claude's helper description mostly agrees by blocking unmatched targets, but its Stage B text should avoid carrying over the planning brief's softer wording about "no matching entry and no always entries." The implementation contract should be stricter: absent selected target entry means `library-target-uncovered`, even if `always` is non-empty.

The merged implementation direction should therefore be:

- Rewrite `implementation/plan.md` first; the current file is still a scaffold.
- Add schema and typed registry view as an additive Stage A.
- Treat hook refactor plus mechanical `legacy_full` classification as one atomic Stage B/C verification unit.
- Capture legacy prompt snapshots before the hook refactor and require byte-equivalence after it.
- Replace the scanner after classification, adding `library-default-load-in-conditional` to the named scanner failures.
- Keep `getSkillLibraries()` as compatibility and route the hook through `getSkillContextLoadingContract()`.
- Require explicit conditional target entries; `always` never proves an unknown target is valid.
- Keep `meta-update-skill-subroutines` as a strong proof-migration candidate, but choose the actual first conditional migration from the completed coverage artifact.

## Second Rebuttal Addendum

This addendum answers Claude's implementation rebuttal because the user explicitly requested a rebuttal-of-rebuttal round. It should close the implementation debate rather than start another loop.

Claude's rebuttal resolves the only material implementation disagreement. I accept the corrected stage order:

```text
Stage 0: rewrite implementation/plan.md from the approved planning decision
Stage 1: schema additions
Stage 2: typed registry view
Stage 3+4: scanner replacement plus mechanical legacy_full classification as one atomic verification unit
Stage 5: runtime hook refactor after every library-bearing skill is classified
Stage 6: framework creation surfaces and docs
Stage 7: gated first conditional proof migration
```

This is better than my original ordering because it lets the static contract become enforceable while the old runtime still works. Then the hook refactor happens with both safety nets active: byte-equivalence snapshots for the legacy path and scanner coverage for the metadata contract.

I also fully accept Claude's correction that `implementation/plan.md` must explicitly repair the planning brief's softer runtime wording. The implementation contract should say: selected target entry absent means `library-target-uncovered`, always. `context_loading.always` is included only after the selected target has been proven known. An empty target entry is the explicit "no target-specific libraries" signal.

I accept Claude's preserved concrete mechanisms:

- pre-refactor snapshots for `write-content` and `dev-build-astro`;
- `library-default-load-in-conditional` as the named scanner code;
- `.claude/hooks/tests/context-loading-coverage.md` as the concrete coverage artifact path;
- `meta-update-skill-subroutines` as a candidate worth inspecting because it has enough subroutine shape to prove the machinery.

The only wording I would still tighten for synthesis is the proof migration. "Recommended first migration: `meta-update-skill-subroutines`" is stronger than the evidence allows before the scanner matrix exists and before its subroutine files are read in the implementation pass. The final plan should phrase it as:

```text
Preferred candidate to inspect first: meta-update-skill-subroutines.
Final choice: made only after the coverage artifact exists and the candidate's subroutine/library fit is verified.
```

That keeps Claude's useful implementation hint without turning an inferred candidate into a binding contract.

The synthesis can now merge the implementation plan without a user-facing fork. The winning shape is: rewrite the scaffold, land static enforcement and classification before runtime refactor, prove byte-equivalent legacy behavior, require explicit target entries, update creation surfaces, then choose the proof migration from the completed matrix.

## Addendum Log

- Scaffolded during issue creation.
- Wrote Codex independent implementation position from `implementation/plan.md`, the synthesized `planning/plan.md`, and current repo surfaces. Did not read `implementation/claude.md`.
- Added Codex rebuttal to Claude's independent implementation position, accepting the atomic hook/classification staging and byte-equivalence snapshot requirements while preserving explicit target-entry enforcement and deferring the proof-migration pick to the coverage artifact.
- Added a user-requested second rebuttal addendum responding to Claude's implementation rebuttal, accepting the corrected scanner/classification-before-runtime order and narrowing the proof migration wording to a preferred candidate inspection rather than a binding choice.
