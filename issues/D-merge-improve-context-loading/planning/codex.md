# Position

Codex's planning position is that this issue should not be framed as "load fewer libraries." That framing is too dangerous. The correct framing is: make the framework prove the minimum safe context bundle before a worker is allowed to start.

The current behavior is expensive but structurally reliable:

```text
Task spawn
  -> library-injection hook
  -> read skill frontmatter
  -> require every libraries.required[] item to have default_load: true
  -> inject all default_load libraries + force_load libraries + category principles
  -> block if any required library file is missing
```

That means the worker starts with too much context, but it almost never starts with too little context. This issue must preserve that guarantee. A conditional-loading implementation that merely says "load the subroutine's libraries" would be a regression unless it also proves that every possible callable target has a complete context contract.

The specific change should be a fail-closed context contract layered on top of the existing Task spawn envelope. The Task envelope should remain the runtime vehicle because `library-injection.ts` mutates the Task prompt through `updatedInput`, `force_load` is handed through the handoff JSON, and the current framework conventions already depend on `context: fork`. This issue should not attempt to move loading into native Claude Code Skill invocation. That is a different risk surface.

My recommended model is:

```yaml
context_loading:
  mode: legacy_full | conditional
  always:
    libraries:
      - libraries/core-methodology.md
  targets:
    full:
      libraries:
        - libraries/full-skill-methodology.md
    subroutines:
      partition/name:
        libraries:
          - libraries/target-specific-methodology.md
```

The important part is not the exact YAML spelling. The important part is the ownership rule:

- `libraries.required[]` remains the declared inventory of library files that belong to the skill.
- `context_loading` decides when each declared library is loaded.
- `force_load` stays an explicit handoff-level additive override.
- category principles stay mandatory and outside the optimization.
- unknown conditional targets block execution.
- unclassified skills block verification.
- unmigrated skills keep current full-load behavior.

This issue should be conservative. It should produce a framework contract that allows context to shrink only after a skill has complete coverage. It should not globally demote `default_load` libraries in one pass. It should not trust the orchestrator or the worker to "remember" to load missing methodology.

# Recommended Direction

Implement this in planning as a staged contract, not as a one-shot migration.

Stage 1 should preserve runtime behavior and add classification.

Every non-template skill under `.claude/skills/*/SKILL.md` should be classified as one of:

- `legacy_full`: keep today's behavior; load every required library at spawn time.
- `conditional`: use an explicit target map and block missing targets.
- `no_libraries`: no required libraries exist, but the skill is still represented in the scanner.

I would not include a long-lived `conditional_candidate` mode in runtime frontmatter. Candidate status is useful in reports, but runtime contracts should have only executable states. If a skill is not proven conditional, it is `legacy_full`. That keeps the worker mental model simple and prevents "candidate" from becoming a loophole.

Stage 2 should replace the current `default_load` scanner with a context contract scanner.

The scanner should validate all real skills, excluding `_template` and test fixtures by explicit rule. It should output a skill-by-skill matrix:

```text
skill                         mode          required libs   targets       status
dev-build-astro               legacy_full   12              n/a           PASS
meta-create-skill             legacy_full   2               n/a           PASS
some-migrated-skill           conditional   5               7             PASS
```

For `legacy_full`, the scanner should require every `libraries.required[]` entry to still be loaded by the legacy path. For `conditional`, it should require a complete target map. For `no_libraries`, it should require no required libraries and no dangling context-loading references.

Stage 3 should extend `skill-registry.ts` so hooks can read the contract without reparsing and inventing logic inside the hook.

Today `getSkillLibraries()` returns `path`, `digest`, `default_load`, and optional `content`. That is not enough for target-based loading. The registry should expose a typed context-loading view, something like:

```ts
interface SkillContextLoadingContract {
  mode: 'legacy_full' | 'conditional' | 'no_libraries';
  requiredLibraries: SkillLibraryInfo[];
  alwaysLibraries: string[];
  fullLibraries: string[];
  subroutineLibraries: Record<string, string[]>;
}
```

The exact type names can change during implementation, but the hook should consume a pre-validated contract instead of reaching into raw YAML repeatedly.

Stage 4 should update `library-injection.ts` with two explicit paths.

Path A: `legacy_full`

```text
load all current required/default libraries exactly as today
preserve current missing-library fail-closed behavior
preserve current principle injection
preserve current force_load addition
```

Path B: `conditional`

```text
target = handoff.subroutine if present, otherwise "full"
load principles
load context_loading.always
load context_loading.targets.full when target is "full"
load context_loading.targets.subroutines[target] when target is a subroutine
add handoff.libraries.force_load
block if target has no exact map
block if any referenced file is missing
block if any referenced path is outside the declared contract
emit a trace of why each library was loaded
```

There should be no broad fallback from a missing subroutine target to `full`. That would be the exact underloading bug in reverse: a targeted run would silently receive the wrong bundle and look successful.

Stage 5 should update creation surfaces in the same issue.

This is not optional. If the runtime contract changes but meta-skills still generate old-shape skills, the framework will regress the next time a user creates a skill or subroutine.

The planning contract should require updates to:

- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/_template/SKILL.md`
- any kit templates used by those meta-skills
- the schema at `.claude/schemas/skill.schema.yaml`
- verification scripts under `.claude/hooks/tests/`

`meta-create-skill` should create either a `legacy_full` skill or a fully specified `conditional` skill. It should not generate required libraries with ambiguous loading. It should also stop saying, in effect, "mark crucial methodology default_load forever" as the only safe path.

`meta-update-skill-subroutines` should require context bindings when adding a subroutine to a conditional skill. The subroutine spec should say which libraries are required for that subroutine, which always-loaded libraries it relies on, and whether any current required library remains intentionally excluded from that target.

`meta-create-blueprint` should not create phase targets that cannot be validated. If a phase names a specific `subroutine`, that target must correspond to a real subroutine file and, for conditional skills, to a real context-loading target. If the blueprint only names a skill with no subroutine, that should map to the `full` target.

Stage 6 should migrate skills slowly.

The first implementation should not convert every skill to conditional loading. That would maximize regression risk. Instead:

- add contract support;
- classify every skill;
- keep all existing library-heavy skills as `legacy_full`;
- choose one proof skill or one proof subroutine only after the scanner and runtime blocks exist;
- verify that unmigrated skills inject exactly the same libraries as before.

`dev-build-astro` is the high-value skill, but it is not automatically the first safe migration. It has many libraries, multiple subroutine paths, internal routing, and high blast radius. It should become conditional only after the framework can prove every one of its callable targets has a complete load set.

# Risks

The main risk is underloading.

Underloading means the worker starts without methodology it needed. That is worse than overloading because the worker may still produce plausible output. The bug is quiet. The framework must therefore make underloading structurally hard in three places:

- static validation before runtime;
- runtime blocking before Task spawn proceeds;
- trace output after loading so humans can audit what happened.

The second risk is creating a shadow mental model.

Users should not need to know which libraries load for a phase. The orchestrator and meta-skills can know. The user should still think in terms of skill, subroutine, blueprint phase, and handoff. Context loading should be internal plumbing, not a new user control.

The third risk is ambiguity around missing `handoff.subroutine`.

For a conditional skill, missing `handoff.subroutine` should mean the explicit `full` target. It should not mean "guess which subroutine fits." If the skill does not support whole-skill execution, it should not define a valid `full` target, and runtime should block with a clear error.

The fourth risk is stale subroutine catalogs.

Blueprints currently use `subroutines` as a catalog/allowlist in places, while targeted execution uses singular `subroutine`. The context-loading contract must not confuse these. Plural `subroutines` can describe available options. Singular `subroutine` selects the execution target. Conditional loading should key off the actual selected target, not off a catalog list.

The fifth risk is turning `force_load` into an escape hatch.

`force_load` should remain additive only. It can add a library for a special run, but it must never suppress `always` or target-required libraries. It also should not be the normal way to fix missing target contracts; if a subroutine always needs a library, that belongs in the skill's context contract.

The sixth risk is overfitting the schema.

The contract should not support expressions like "load this library when project type is ecommerce and the phase is after design." That would make the loader too smart and too hard to verify. The first version should support only exact targets: `full` and exact `partition/name` subroutine IDs. If project-specific loading is ever needed, it should be handled later as a separate issue.

# Simpler Alternative

The simplest safe alternative is to keep all current loading behavior and add only a scanner/report that shows how much context each skill injects today.

That would be useful, but it would not deliver the orchestration improvement the user asked for. It would identify waste without removing any of it.

The simplest acceptable implementation path is therefore:

```text
1. Add classification and scanner.
2. Keep every existing skill legacy_full.
3. Add conditional runtime support with tests.
4. Migrate only one proof target.
5. Require future meta-skill output to declare context-loading shape.
```

This gives the framework a real path to reduced context without asking the user to accept hidden underloading risk.

# Checklist

Planning should require the implementation plan to include all of the following.

Contract and schema:

- [ ] Add an explicit context-loading contract to `skill.schema.yaml`.
- [ ] Support `legacy_full`, `conditional`, and `no_libraries` modes.
- [ ] Keep `libraries.required[]` as the skill-owned inventory.
- [ ] Define `context_loading.always` for libraries every target needs.
- [ ] Define `context_loading.targets.full` for whole-skill execution.
- [ ] Define `context_loading.targets.subroutines[partition/name]` for targeted execution.
- [ ] Reject arbitrary condition expressions in the first version.
- [ ] Preserve `handoff.libraries.force_load[]` as additive.
- [ ] Keep category principles mandatory and separate from library optimization.

Static coverage:

- [ ] Replace or extend `scan-default-load-presence.ts` so it validates the new contract instead of only requiring `default_load: true`.
- [ ] Require every non-template skill to be represented in the scanner.
- [ ] Fail verification if any skill with libraries lacks an explicit mode.
- [ ] Fail verification if a `conditional` skill references a missing library file.
- [ ] Fail verification if a `conditional` target references a path not declared in the skill contract.
- [ ] Fail verification if a callable subroutine has no context target in a `conditional` skill.
- [ ] Fail verification if a `conditional` skill has no `full` target but is callable without `handoff.subroutine`.
- [ ] Report legacy skills without changing their runtime behavior.

Runtime behavior:

- [ ] Update `skill-registry.ts` or a nearby helper to expose typed context-loading metadata.
- [ ] Keep `legacy_full` injection behavior equivalent to the current `default_load` path.
- [ ] Update `library-injection.ts` to branch explicitly by context-loading mode.
- [ ] Resolve conditional target as exact `handoff.subroutine` or exact `full`.
- [ ] Block unknown conditional targets instead of falling back.
- [ ] Block missing conditional library files before prompt injection.
- [ ] Deduplicate libraries across `always`, target, and `force_load`.
- [ ] Keep idempotence markers unchanged.
- [ ] Keep injected principles behavior unchanged.
- [ ] Emit a structured loading trace with skill, mode, target, principles, library paths, and source.

Meta-skill enforcement:

- [ ] Update `meta-create-skill` so new skills declare context-loading mode.
- [ ] Update `meta-create-skill` so conditional skills require complete target maps before generation is considered valid.
- [ ] Update `meta-create-skill` examples that currently duplicate or over-prescribe `default_load: true`.
- [ ] Update `_template/SKILL.md` to show the new contract without making user-facing complexity larger.
- [ ] Update `meta-update-skill-subroutines` so adding a subroutine to a conditional skill also updates context-loading targets.
- [ ] Update `meta-update-skill-subroutines` spec templates to include context library bindings.
- [ ] Update `meta-create-blueprint` so selected phase subroutines must align with context-loading targets.
- [ ] Preserve the distinction between plural `subroutines` catalogs and singular `subroutine` execution targets.

Migration:

- [ ] Inventory all current skills and record their initial mode.
- [ ] Start every existing library-bearing skill as `legacy_full` unless it is deliberately migrated.
- [ ] Do not demote a library from full-load unless every target that needs it declares it.
- [ ] Pick one proof migration after scanner and runtime blocking exist.
- [ ] Treat `dev-build-astro` as high-value but high-risk; migrate it only with full target coverage.
- [ ] Record intentionally deferred migrations as explicit `legacy_full`, not as omissions.

Tests and verification:

- [ ] Update `test-library-default-load-enforcement.ts` or split it into legacy and context-loading tests.
- [ ] Add a test proving a legacy skill injects the same libraries as before.
- [ ] Add a test proving a conditional full target loads only principles, always, full, and force-load libraries.
- [ ] Add a test proving a conditional subroutine target loads only principles, always, subroutine, and force-load libraries.
- [ ] Add a test proving unknown subroutine target blocks.
- [ ] Add a test proving missing `full` target blocks when no subroutine is provided.
- [ ] Add a test proving force-load cannot suppress required context.
- [ ] Add a scanner test proving every real skill is classified.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.

Planning decision gates:

- [ ] Decide the final YAML spelling for the context-loading contract.
- [ ] Decide whether `default_load` remains only for `legacy_full` compatibility or becomes deprecated in favor of `context_loading`.
- [ ] Decide how the scanner represents skills with no libraries.
- [ ] Decide the first proof skill or proof subroutine only after implementation planning has the inventory.
- [ ] Confirm that Direct Mode remains user-simple: broad skill execution maps to `full`; targeted execution maps to explicit `subroutine`; users do not choose libraries.

## Rebuttal Addendum

Claude and Codex agree on the essential safety boundary: conditional loading is acceptable only when the framework has an explicit classification for every skill, exact target coverage for conditional skills, runtime fail-closed behavior for unknown targets, additive-only `force_load`, and meta-skill enforcement so future generated work cannot bypass the contract. That convergence is strong enough that synthesis should not reopen whether progressive loading is safe in principle. The remaining planning decisions are contract shape and rollout strictness.

The largest disagreement is schema shape.

Claude recommends keeping the discriminator under `libraries` as `libraries.load_mode: legacy | conditional`, then replacing per-library `default_load` with per-library `targets[]` in conditional mode. That is attractive because it keeps the loading decision attached to the existing library inventory and minimizes the initial migration for legacy skills. It also makes the conditional load set easy to compute as a filter over `libraries.required[]`.

I still prefer a separate `context_loading` contract for the target map. The current `libraries.required[]` list is an inventory: it says which library files belong to the skill. Loading policy is a different concern: it says when those files are injected. Putting `targets[]` on each library makes every library entry carry both ownership and routing policy, which can become hard to audit for large skills. A separate target map lets reviewers inspect the actual execution targets directly:

```yaml
context_loading:
  mode: conditional
  always: [...]
  targets:
    full: [...]
    subroutines:
      phases/component-build: [...]
```

That shape makes the underloading invariant visible from the target side: "for this target, here is the complete bundle." Claude's per-library shape makes the invariant visible from the library side: "for this library, here are the targets." Both can work, but target-first is easier to validate against `handoff.subroutine` and easier to review when the risk is a worker starting without enough context.

The synthesis should therefore choose target-first unless implementation inspection shows the existing parser/schema machinery strongly favors per-library `targets[]`. If the final plan chooses Claude's per-library shape, it should add a scanner-generated target matrix as a required artifact so reviewers still see the target-first view during verification.

The second disagreement is the `no_libraries` classification.

Claude would classify skills with no `libraries.required[]` as `no-libraries` in scanner output but not require a runtime mode. That is reasonable and may be the cleanest schema shape. My independent position included `no_libraries` as a possible mode because every non-template skill must be represented in the coverage model, including skills with no library inventory.

I accept Claude's refinement: `no_libraries` does not need to be a frontmatter runtime mode if the scanner deterministically derives it from an absent or empty `libraries.required[]`. The important invariant is not where that label is stored. The invariant is that verification reports every real skill exactly once and fails on ambiguous or partially declared library state.

The third disagreement is whether `dev-build-astro` should be named as the first conditional migration.

Claude recommends starting targeted migration with `dev-build-astro` because it has the highest leverage: many default-loaded libraries and deep subroutine partitioning. I agree it is the highest-value destination, but I do not think planning should commit it as the first proof migration. High value and high blast radius are the same fact viewed from different angles. The first migration should be chosen after the scanner can print the full inventory and target matrix. If `dev-build-astro` has complete, obvious target boundaries at that point, it can be first. If a smaller skill proves the mechanism with less risk, the plan should allow that.

The fourth disagreement is the proposed explicit `targets_empty_allowed` opt-out.

I am wary of adding an opt-out in v1. The user specifically asked to make underloading structurally impossible and not to rely on discretion. A target with no libraries may be valid, but an opt-out creates one more place where a missing binding can be made to look intentional. The safer v1 rule is: if a conditional skill advertises a callable target, that target must have an explicit load entry, even if the entry is an empty list, and the scanner must report it. That preserves the ability to represent library-free targets without inventing a special escape hatch.

The fifth disagreement is naming.

Claude's `legacy` and `conditional` names are shorter. My `legacy_full` name is noisier but clearer: legacy means full default-load behavior, not simply "old schema." I would keep `legacy_full` in the plan unless existing repository naming style strongly favors shorter enum values. This is minor compared with the target-map decision.

The final synthesis should merge both positions this way:

- Keep the two-mode rollout and do not demote any existing skill by default.
- Derive or report `no_libraries` in the scanner rather than forcing it into runtime frontmatter.
- Prefer a target-first `context_loading` map for the executable contract, or require a generated target matrix if per-library `targets[]` wins for implementation simplicity.
- Require explicit empty target entries instead of a broad empty-target opt-out.
- Do not commit `dev-build-astro` as the first migration until the inventory proves it is the safest proof target.
- Preserve Claude's excellent runtime details: block before composing `force_load`, keep idempotence markers unchanged, expose structured loading notices, and validate through `hooks:verify`, `contracts:verify`, and `framework:verify`.

## Second Rebuttal Addendum

This addendum answers Claude's rebuttal addendum because the user explicitly requested a rebuttal-of-rebuttal round. It should be treated as a closing clarification, not as a request to continue the loop.

Claude's rebuttal resolves the main design fork correctly. With Claude conceding the centralized `context_loading` block, deferred `dev-build-astro` migration, explicit `default_load` decision gate, and removal of `targets_empty_allowed`, the remaining disagreement surface is narrow. Synthesis should now treat the target-first contract as the winning shape unless direct implementation inspection exposes a hard blocker.

I accept three of Claude's preserved additions outright.

First, named block codes belong in the planning brief. `library-mode-missing`, `library-target-uncovered`, and `library-injection-missing` give the implementation plan a concrete error taxonomy and preserve the current enforcement style. The final plan should also name the existing principles read-failure behavior as a preservation constraint so the loader refactor cannot accidentally downgrade it.

Second, `_shared/subroutines/loading/kit-quickref.md` must be listed explicitly. Generic "update docs" language is too easy to satisfy while leaving the shared loading guide stale, and that file is exactly where future skill authors will inherit context-loading assumptions.

Third, the first proof migration should be selected from the scanner inventory, not guessed in planning prose. Claude's suggestion to inspect small single-library or narrow-surface skills is useful, but the synthesized plan should express it as a selection criterion: choose the smallest production-representative skill that exercises legacy classification, conditional target resolution, unknown-target blocking, and force-load additivity.

I only partially accept the committed coverage artifact requirement.

The invariant should be mandatory: verification must produce a stable, reviewable coverage matrix for every skill, and high-risk migrated skills need snapshot-style regression coverage. But the planning brief should avoid prematurely deciding whether that matrix is committed as a repository artifact, generated under a verification output path, or asserted through a test fixture. A committed artifact can be useful, but it can also become noisy churn if every skill metadata edit rewrites a broad matrix file. The final plan should require a deterministic matrix and snapshot coverage for migrated conditional skills, while letting implementation choose the least noisy storage mechanism.

The synthesis should close the phase with this merged outcome:

- Target-first `context_loading` is the selected schema direction.
- `libraries.required[]` remains inventory; `context_loading` owns load policy.
- `legacy_full` preserves current `default_load: true` behavior.
- Conditional targets require explicit entries, including empty entries when only always-loaded context applies.
- `no_libraries` is scanner-derived, not a required runtime mode.
- Runtime blocks before composing `force_load` when mode or target coverage is missing.
- Verification emits a deterministic coverage matrix and tests migrated conditional skills through snapshots or equivalent assertions.
- Documentation updates must include `_shared/subroutines/loading/kit-quickref.md`.
- The first proof migration is chosen after inventory by lowest safe blast radius, with `dev-build-astro` deferred until the mechanism has already proven itself.

## Addendum Log

- Scaffolded during issue creation.
- Rewrote Codex independent planning position to state the concrete implementation stance, underloading protections, runtime contract, scanner requirements, meta-skill enforcement, and migration gates.
- Added Codex rebuttal to Claude's independent planning position, accepting the derived `no_libraries` refinement while preserving the target-first contract preference and stricter rollout stance.
- Added a user-requested second rebuttal addendum responding to Claude's rebuttal, accepting the concrete guardrails while narrowing the coverage artifact requirement to a deterministic, reviewable verification output plus snapshot-equivalent regression coverage.
