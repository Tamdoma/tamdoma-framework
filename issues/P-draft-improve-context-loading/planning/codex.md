# Position

Codex recommends a staged, fail-closed context-loading contract. The change should not begin by making library loading smarter. It should begin by making library loading more explicit.

The current model is safe because every `libraries.required[]` entry must declare `default_load: true`, and the hook injects all of them before the worker starts. That is blunt, but it prevents underloading. The replacement must preserve that property: a worker must never start unless the framework can prove the target load set.

The core contract should be:

```text
legacy_full:
  current behavior; inject every default_load required library

conditional:
  inject principles + always libraries + target libraries + force_load
  block if target is unknown or coverage is incomplete
```

Every skill must be classified. "Not migrated yet" is acceptable only when it is explicit and keeps current full-load behavior. "Not represented in the scanner" is not acceptable.

The safest schema shape is a dedicated context-loading contract instead of overloading `default_load` with too many meanings:

```yaml
context_loading:
  mode: legacy_full | conditional
  always:
    libraries:
      - libraries/shared-safety-or-core.md
  targets:
    full:
      libraries:
        - libraries/full-skill-methodology.md
    subroutines:
      targeted/apply-change:
        libraries:
          - libraries/content-separation-patterns.md
          - libraries/testing-setup.md
```

`libraries.required[]` can remain the inventory of library files owned by the skill. `context_loading` decides when those files load. The validator should cross-check that every context-loaded path exists in `libraries.required[]` or in an explicitly allowed shared-library source such as handoff `force_load`.

Do not demote a current default-loaded library just because a target map exists. Demotion should require a per-skill migration proof:

- every execution target is enumerated;
- every current default-loaded library is assigned to one or more targets, `always`, or an explicit retired/unused list;
- runtime tests prove target selection;
- at least one real or fixture handoff proves the loaded trace;
- verification confirms legacy behavior is unchanged for all unconverted skills.

# Recommended Direction

Use a three-phase rollout.

Phase 1: Inventory and Observe

- Add context-loading metadata support without changing loaded libraries.
- Add a scanner that classifies every non-template skill as `legacy_full`, `conditional_candidate`, `conditional`, or `no_libraries`.
- Make the scanner fail if any skill is unclassified.
- Emit a proposed load trace for candidate skills while still injecting the current full default-load set.
- Add coverage reporting that shows which libraries would be always-loaded, target-loaded, force-loaded, or unassigned.

Phase 2: Enforce The Contract

- Extend `library-injection` so `legacy_full` keeps exact current behavior.
- For `conditional` skills, derive the target from `handoff.subroutine` or `full`.
- Inject only category principles, `context_loading.always`, the target load set, and `handoff.libraries.force_load`.
- Block on unknown target, missing target map, missing library file, library path not declared in the skill contract, or unassigned required library.
- Record a structured trace in the injection notice and injected prompt block.

Phase 3: Migrate Skills Deliberately

- Start with one low-risk or obvious subroutine target.
- Keep `dev-build-astro` as a high-value candidate, but do not migrate all of it first unless the target map is complete.
- Convert each large skill only after its subroutines have explicit load coverage.
- Keep all other skills in `legacy_full`.
- Require `framework:verify` to prove the global classification and per-skill contract status.

The meta-skill surfaces must be updated in the same issue, not deferred:

- `meta-create-skill` should scaffold `context_loading.mode` and explain when to choose `legacy_full` versus `conditional`.
- `meta-create-skill` templates should stop implying every crucial library must always become globally default-loaded.
- `meta-update-skill-subroutines` should require `context_libraries` or equivalent context bindings in the subroutine spec when the target skill is conditional.
- `meta-create-blueprint` should treat a phase/subroutine reference without a valid context-loading target as a framework readiness issue.
- Phase creation guidance should not introduce callable subroutine targets that the context scanner cannot resolve.

# Risks

1. Underloading required methodology.

This is the central risk. Static metadata can prove coverage shape, but it cannot fully prove that humans assigned the right library to the right target. The mitigation is conservative migration: no behavior change for legacy skills, no conditional execution without target coverage, and no library demotion without explicit per-target migration review.

2. Building a second contract that meta-skills forget to maintain.

If `meta-create-skill` and `meta-update-skill-subroutines` are not updated, the framework will drift immediately. Context loading must become part of skill creation, subroutine creation, and blueprint/phase readiness checks.

3. Conditional schema gets too flexible.

If conditions support arbitrary expressions, the hook becomes hard to reason about. Keep target selection boring: `full` or exact `handoff.subroutine`. Treat blueprint/phase-specific context as a later extension unless planning proves it is necessary.

4. False confidence from coverage scans.

A scanner can prove every subroutine has some library assignment. It cannot prove the assignment is semantically perfect. The implementation plan should include golden traces and selected real-task verification for migrated skills, not just schema checks.

5. Losing existing `force_load` behavior.

`force_load` is important for one-off methodology such as HTML fidelity. It must remain additive and must never suppress always/target-required libraries.

# Simpler Alternative

The simpler alternative is to keep all current `default_load` behavior and add only a context trace plus inventory report. That would reduce no context, but it would make the true loading cost visible and prepare a safer later migration.

Codex does not recommend stopping there, because the user asked for the actual orchestration improvement. But the implementation should include this as Phase 1. Observation-first is the safety ramp.

# Checklist

- [ ] Require every non-template skill to have an explicit context-loading classification.
- [ ] Preserve current full-load injection for `legacy_full` skills.
- [ ] Add conditional loading only for skills with complete target maps.
- [ ] Use only exact target keys: `full` and exact `handoff.subroutine` values.
- [ ] Keep principles mandatory and outside optimization.
- [ ] Keep `force_load` additive.
- [ ] Block runtime on unknown conditional target.
- [ ] Block runtime on missing conditional library file.
- [ ] Block verification when any current required library is unassigned for a conditional skill.
- [ ] Add a context trace showing skill, mode, target, principles, libraries, and source.
- [ ] Add tests for legacy parity.
- [ ] Add tests for conditional target loading.
- [ ] Add tests for unknown target blocking.
- [ ] Add tests for unclassified skill detection.
- [ ] Add tests for all real skills in the coverage scan.
- [ ] Update `scan-default-load-presence.ts` or replace it with a context contract scanner.
- [ ] Update `test-library-default-load-enforcement.ts` for both legacy and conditional behavior.
- [ ] Update `skill.schema.yaml`.
- [ ] Update `skill-registry.ts` to expose context-loading metadata.
- [ ] Update `library-injection.ts`.
- [ ] Update `_template/SKILL.md`.
- [ ] Update `meta-create-skill` and its kit templates.
- [ ] Update `meta-update-skill-subroutines` and its spec template.
- [ ] Update `meta-create-blueprint` and subroutine scanning/gap analysis guidance.
- [ ] Update workflow docs that say all crucial methodology must always be `default_load: true`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Pending rebuttal until the peer planning position exists.

## Addendum Log

- Scaffolded during issue creation.
- Added Codex independent planning position from the phase brief and live framework context.
