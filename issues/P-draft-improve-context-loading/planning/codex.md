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

Pending rebuttal until the peer planning position exists.

## Addendum Log

- Scaffolded during issue creation.
- Rewrote Codex independent planning position to state the concrete implementation stance, underloading protections, runtime contract, scanner requirements, meta-skill enforcement, and migration gates.
