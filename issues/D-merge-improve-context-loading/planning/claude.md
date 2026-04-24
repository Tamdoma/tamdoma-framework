# Position

Conditional context loading is the right direction, but the only way to keep the current reliability guarantee is to make *classification* the framework-level contract and *target coverage* the enforceable invariant. Every skill must declare a load mode, every conditional skill must declare a total mapping from execution target to library set, and the runtime must fail closed on any target it cannot resolve to a concrete load set. Anything softer — inference, "best effort" subroutine detection, implicit fallbacks to the full bundle — rebuilds the underloading risk the issue is trying to eliminate.

The existing surfaces support this cleanly:

- `library-injection.ts` already reads `handoff.skill`, already pulls frontmatter through `skill-registry.getSkillLibraries`, already composes an additive set with `handoff.libraries.force_load`, and already fails closed when a declared library file cannot be read. The hook is the natural enforcement point.
- `handoff.subroutine` is already carried through the invoke contract (`invoke-contract.md` Step 5 / Unit-Execution Skill Spawning) and is already the routing key for partitioned skills such as `dev-build-astro`.
- `scan-default-load-presence.ts` already walks every `SKILL.md`; it just needs to evolve from "every required library must be default_load" to "every skill must be classified and every conditional skill must fully cover its targets".

The two structural mistakes to avoid are: (1) demoting libraries without a per-target contract that proves every subroutine still gets what it needs, and (2) letting `force_load` silently paper over a missing contract. Both preserve a soft failure mode that the current `default_load: true` regime explicitly rejects.

# Recommended Direction

## 1. Context-loading contract

Introduce a single required top-level discriminator on `libraries`:

```yaml
libraries:
  load_mode: legacy | conditional
```

`load_mode` is required whenever `libraries.required[]` is non-empty. Skills with no `libraries.required[]` are classified as `no-libraries` by the scanner and neither mode applies.

### Legacy mode (bit-for-bit current behavior)

- Every `libraries.required[]` entry must declare `default_load: true`.
- The injector loads every default-load library on every spawn.
- `handoff.libraries.force_load[]` remains strictly additive.
- This is the default target for the migration step. It is explicitly not deprecated; unmigrated skills live here indefinitely and safely.

### Conditional mode (the new capability)

- `default_load` is replaced per library by a required non-empty `targets: [...]` array.
- Each target token names an execution target the skill can be invoked under:
  - `"*"` — always loaded for this skill, regardless of subroutine.
  - `"__skill__"` — full-skill invocation, i.e., handoff has no `subroutine`.
  - `"subroutines/phases/component-build"` etc. — exact subroutine path matching `handoff.subroutine`.
- The runtime resolves target from the handoff in this exact order:
  1. If `handoff.subroutine` is present, the target token is the normalized subroutine path.
  2. Otherwise the target token is `__skill__`.
- The effective load set for a conditional invocation is the union of: every library whose `targets` contains `"*"` plus every library whose `targets` contains the resolved target. No fallback, no inference.
- A conditional skill with an unresolved target (no `*` libraries *and* no library whose `targets` contains the resolved token) is a hard block, not a permissive pass. This is the only way to prevent underloading.

This preserves `handoff.libraries.force_load[]` as purely additive for both modes, matching the current `handoff-schema.md` contract.

## 2. Coverage enforcement (static and runtime, both required)

Static coverage (replaces `scan-default-load-presence.ts`):

- Every non-template SKILL.md with libraries must declare `libraries.load_mode`. Missing `load_mode` is a scanner failure, not a warning.
- In legacy mode: every `libraries.required[]` entry must declare `default_load: true` (keeps the current invariant exactly).
- In conditional mode:
  - Every library must declare a non-empty `targets[]`.
  - Every subroutine file discovered under the skill's `subroutines/` tree (recursive) must be covered by at least one library target OR by an explicit `targets_empty_allowed` opt-out declared at the skill level for genuinely librariless subroutines (rare, e.g., environment checks).
  - If the skill advertises `unit_execution`, every `batch/*`, `prep/*`, and `units/*` subroutine file must be covered.
  - If the skill advertises being invokable without a subroutine, `"__skill__"` must be covered.
  - Every referenced library path must exist on disk.
  - No library may mix `"*"` with a specific target token (clarity rule; `"*"` already implies coverage).
- Every non-template skill must resolve to exactly one of: `legacy`, `conditional`, `no-libraries`. The scanner writes a coverage artifact listing the classification of every skill.

Runtime coverage (extends `library-injection.ts`):

- Read `libraries.load_mode` via `skill-registry.getSkillLibraries` (extend the helper to return the mode plus the parsed target list — do not re-parse frontmatter inside the hook).
- If `load_mode` is missing, block with a specific code (`library-mode-missing`).
- If `legacy`, execute the existing injection path unchanged.
- If `conditional`:
  - Resolve target as defined above.
  - If the resolved target is not covered by any library's `targets[]` and there are no `"*"` libraries, block with `library-target-uncovered` carrying the skill name and resolved target.
  - Otherwise build the load set, then continue the existing fail-closed file-read path. Missing files still block with `library-injection-missing`.
- Preserve `force_load` additivity, idempotence markers, and `principles-[prefix].md` injection exactly as they work today.
- Emit a structured notice per invocation: `{ skill, mode, target, always_loaded[], target_loaded[], force_loaded[], principles }`. This is the debugging surface the issue calls for.

## 3. Cover every existing skill at once, without migrating any

The safest first step is to classify every existing non-template skill as `legacy` in a single mechanical pass. That single edit set:

- Adds `libraries.load_mode: legacy` to every skill with `libraries.required[]`.
- Leaves every existing `default_load: true` entry intact.
- Flips the scanner to require classification everywhere, so any new skill without `load_mode` fails verification.

This delivers all three: total classification, zero behavioral change, and an immovable contract for all future work. No skill actually moves to conditional mode in this step.

Conditional migration then happens one skill at a time, starting with `dev-build-astro` (12 default-load libraries plus deep subroutine partitioning is the highest-leverage target). Each migration ships with:

- Explicit per-library `targets[]`.
- Scanner output showing every subroutine covered.
- Tests proving (a) each subroutine target resolves to the expected load set, (b) unknown targets block instead of falling back, and (c) `force_load` remains purely additive.

Nothing is automatic. Nothing demotes a library without explicit target coverage.

## 4. Lock the framework creation surfaces

The classification must be structurally impossible to forget on new work, or the long tail of future skills will silently rebuild the current problem.

- `meta-create-skill`:
  - Update `libraries/skill-quickref.md` and the kit `skill-template.md` so generated skills include `libraries.load_mode` explicitly (default `legacy` when the generator does not emit per-library targets).
  - Remove any language that says "mark crucial methodology with `default_load: true`" without also teaching `load_mode: legacy` or the conditional contract.
  - When the caller provides subroutines at creation time, emit `load_mode: conditional` plus `targets` per library and require explicit subroutine/target binding in the input manifest.
- `meta-update-skill-subroutines`:
  - When the target skill is `conditional`, require the incoming subroutine spec to declare which libraries it needs (additive) or to confirm it inherits only `"*"` libraries. Halt with a specific error if the new subroutine would be uncovered.
  - When the target skill is `legacy`, adding a subroutine is allowed unchanged; the library contract is unaffected.
  - Update the subroutine spec YAML schema (`libraries/subroutine-spec-schema.md`) to include a `context_targets` section and to describe how the writer updates `libraries.required[].targets[]` in the parent SKILL.md.
- `meta-create-blueprint`:
  - Validate that every subroutine referenced by any blueprint phase catalog entry exists in the target skill's subroutine tree and is covered by that skill's context-loading contract (via scanner output, not by duplicating the check).
  - Halt blueprint creation if a phase references an uncovered subroutine target.
- Framework docs: update `loading/kit-quickref.md`, `invoke-contract.md`, `handoff-schema.md`, and any runbooks that describe the default-load model. The runtime guarantee is now: every spawn loads exactly the libraries the target-resolved contract declares, plus principles, plus `force_load`, and blocks if the contract is absent or incomplete.

## 5. Verification strategy

- Rename/replace `scan-default-load-presence.ts` with `scan-context-loading.ts` covering both modes and the three-classification invariant.
- Update `test-library-default-load-enforcement.ts` into a broader `test-library-injection.ts` adding:
  - Legacy skill: loads every `default_load: true` library (current behavior preserved).
  - Conditional skill with `*` only: loads the always set regardless of subroutine.
  - Conditional skill with subroutine target: loads `*` + target-specific set, nothing else.
  - Conditional skill with full-skill invocation (no subroutine): loads `*` + `__skill__` set.
  - Conditional skill with unknown subroutine: block with `library-target-uncovered`.
  - Conditional skill with uncovered `__skill__`: block when no subroutine is present.
  - `force_load` remains additive; it cannot suppress required context and cannot unblock an uncovered target.
  - Fail-closed on missing file still blocks with `library-injection-missing`.
- Wire the new scanner into `hooks:verify`, `contracts:verify`, and `framework:verify` so unclassified or under-covered skills break CI.
- Add an e2e snapshot test against `dev-build-astro` that captures the loaded library set for each subroutine target so regressions in target coverage are obvious.

# Risks

- **Target drift.** `subroutines/` files are authored independently of `SKILL.md`. A new subroutine can land without updating `libraries.required[].targets[]`. Mitigation: the scanner walks the filesystem and fails closed when a subroutine file has no target coverage. Meta-skill enforcement prevents this from being the default path for new work.
- **Full-skill invocations.** Skills can be invoked without `subroutine`; that case must be a first-class target (`__skill__`), not an implicit fallback. Mitigation: the runtime resolution step is deterministic and explicit, and the scanner requires `__skill__` coverage whenever the skill is invoked without a subroutine in any known blueprint phase or direct-mode invocation.
- **`force_load` used to mask missing contracts.** Adopting `force_load` as a rescue valve would defeat the classification contract. Mitigation: the runtime blocks on uncovered target *before* composing the force-load set. `force_load` is additive only and cannot supply a missing contract.
- **Principles tangling with libraries.** Category principles come from `_principles/principles-[prefix].md` and are orthogonal. Mitigation: keep principles injection untouched in both modes. They load for every spawn regardless of target.
- **Long-target skills become hard to audit.** A skill with 12 libraries and 10 subroutines produces 120 possible cells. Mitigation: the scanner emits a per-skill coverage matrix (subroutine → libraries) as an artifact under `hooks:verify` output. Reviewers audit the matrix, not the frontmatter.
- **Legacy skills silently stale.** If legacy is the permanent parking spot for every untouched skill, the "classification" goal becomes cosmetic. Mitigation: the classification artifact tracks how many skills are in each mode, and conditional migration is scoped issue-by-issue with explicit tests, so "stuck on legacy" is a visible, tracked state rather than an invisible default.
- **Schema churn for consumers.** Any repo using the current schema will see the new `load_mode` field. Mitigation: `load_mode` is required only when `libraries.required[]` is present, the legacy branch preserves every existing field unchanged, and the bulk-migration edit set is mechanical.
- **Idempotence marker format changes.** Changing injection markers would break mid-spawn idempotence checks. Mitigation: keep `BEGIN INJECTED LIBRARIES` / `END INJECTED LIBRARIES` exactly as today; only the set of injected files changes.
- **Runtime cost of scanning subroutine trees.** The scanner walks every skill's `subroutines/` folder. Mitigation: this runs once per verification, not per spawn; the runtime hook reads precomputed frontmatter through the existing registry cache.

# Simpler Alternative

Drop the two-mode model and require `targets[]` on every library, with a universal `"*"` target that reproduces current behavior. Every legacy skill's single-step migration would be "replace `default_load: true` with `targets: ["*"]` on every library". This collapses the hook into one code path.

Tradeoffs:

- Pros: one injection path, one scanner branch, one mental model.
- Cons: every existing skill must be touched in the initial rollout — a large surface-area edit across the full skill tree in one change. Risk of churn and collateral regressions during migration is real. Two-mode is mechanically smaller: one new field per skill, zero edits to existing libraries. The conditional logic is also genuinely small (roughly a dozen lines of branching in `library-injection.ts`).

Recommend staying with the two-mode model. The conditional-only world is the end state; the two-mode world is the safest path there.

# Checklist

### Contract

- [ ] Add `libraries.load_mode: legacy | conditional` to the skill schema; required when `libraries.required[]` is non-empty.
- [ ] Add per-library `targets: [string]` to the conditional-mode branch of the schema.
- [ ] Define target tokens: `"*"`, `"__skill__"`, and normalized subroutine paths.
- [ ] Document `default_load: true` as legacy-only and forbidden in conditional mode.
- [ ] Keep `handoff.libraries.force_load[]` strictly additive; forbid it from unblocking an uncovered target.
- [ ] Keep principles injection (`principles-[prefix].md`) orthogonal to the mode.

### Coverage — static

- [ ] Replace `scan-default-load-presence.ts` with `scan-context-loading.ts`.
- [ ] Scanner fails when a non-template skill with libraries is missing `load_mode`.
- [ ] Scanner enforces legacy-mode: every library declares `default_load: true`.
- [ ] Scanner enforces conditional-mode: every library declares non-empty `targets[]`.
- [ ] Scanner walks the skill's `subroutines/` tree and fails when a subroutine file is uncovered by any library target or explicit opt-out.
- [ ] Scanner enforces `__skill__` coverage for skills that can be invoked without a subroutine.
- [ ] Scanner verifies every referenced library path exists.
- [ ] Scanner emits a per-skill classification and coverage-matrix artifact.
- [ ] Wire scanner into `hooks:verify`, `contracts:verify`, and `framework:verify`.

### Coverage — runtime

- [ ] Extend `skill-registry.getSkillLibraries` to expose `load_mode` and parsed targets without re-parsing frontmatter inside the hook.
- [ ] `library-injection.ts` blocks with `library-mode-missing` when `load_mode` is absent.
- [ ] Legacy branch of `library-injection.ts` preserves current behavior exactly (default-load injection + fail-closed file reads).
- [ ] Conditional branch resolves target as `handoff.subroutine` or `__skill__`.
- [ ] Conditional branch blocks with `library-target-uncovered` when the target has no matching `*` or target-specific library.
- [ ] Conditional branch loads `*` libraries plus target-specific libraries; no fallback, no inference.
- [ ] Fail-closed file-read path remains (`library-injection-missing`).
- [ ] `force_load` remains additive and cannot override a target-uncovered block.
- [ ] Structured notice includes `{ skill, mode, target, always_loaded, target_loaded, force_loaded, principles }`.
- [ ] Idempotence markers unchanged.

### Classify every existing skill

- [ ] Add `libraries.load_mode: legacy` to every non-template SKILL.md with `libraries.required[]`.
- [ ] Leave every existing `default_load: true` entry unchanged.
- [ ] Verify `hooks:verify` passes with every skill classified as `legacy` and no skill in `conditional` yet.
- [ ] Record classification artifact in verification output.

### Framework creation surfaces

- [ ] Update `meta-create-skill` kit (`kit/skill-template.md`, `libraries/skill-quickref.md`) to emit `libraries.load_mode` on every generated skill.
- [ ] Remove stale "mark methodology with `default_load: true`" guidance or retarget it to legacy mode.
- [ ] Generate conditional-mode scaffolding when the caller provides subroutines at creation time.
- [ ] Update `meta-update-skill-subroutines` to require `context_targets` on new subroutine specs when the target skill is conditional.
- [ ] Update `libraries/subroutine-spec-schema.md` with the `context_targets` section.
- [ ] Update `meta-create-blueprint` to validate that every referenced subroutine is covered by the target skill's context-loading contract.
- [ ] Update `invoke-contract.md`, `handoff-schema.md`, and `_shared/subroutines/loading/kit-quickref.md` to describe the new contract.

### Targeted migration

- [ ] Define the first conditional migration: `dev-build-astro` (12 libraries across 11 subroutines).
- [ ] Author per-library `targets[]` for `dev-build-astro`.
- [ ] Add scanner snapshot of the `dev-build-astro` coverage matrix.
- [ ] Add runtime tests for each subroutine target (expected library set).
- [ ] Add runtime test for unknown subroutine target blocking.
- [ ] Keep every other skill on legacy until a migration issue lands with matching tests.

### Verification tests

- [ ] Legacy-skill injection parity test (library set matches current behavior).
- [ ] Conditional-skill always-load-only test.
- [ ] Conditional-skill subroutine-target test.
- [ ] Conditional-skill `__skill__` target test.
- [ ] Conditional-skill unknown-target block test.
- [ ] Conditional-skill missing-file block test.
- [ ] `force_load` additivity test.
- [ ] `force_load` cannot override uncovered-target block test.
- [ ] `load_mode` missing block test.
- [ ] Full `hooks:verify`, `contracts:verify`, `framework:verify` green.

## Rebuttal Addendum

This rebuttal answers Codex's independent position in `planning/codex.md`. Codex's rebuttal addendum was intentionally not read.

Overall: Codex and I converge on the structural contract. Both positions require three-way classification (`legacy` / `conditional` / `no-libraries`), both fail closed on unknown targets, both keep `force_load` strictly additive, both keep principles orthogonal, both demand meta-skill and blueprint enforcement, and both stage the rollout as "classify every existing skill first, migrate later." The real forks are contract *shape* and migration *target*. Codex is right on three of those forks. I concede them below and push back only where my version still adds real coverage Codex did not propose.

### Where Codex is right — concede

1. **Centralize the contract; keep the inventory separate.** My version put `targets: [...]` inline on each `libraries.required[]` entry. Codex's version keeps `libraries.required[]` as the skill's owned *inventory* and puts loading *policy* under a separate top-level `context_loading` block. Codex wins this on two counts. First, it matches how the rest of the framework already separates declaration from enforcement (`inputs.required[]` declares fields; validation enforces them elsewhere). Second, auditability: when a reviewer asks "what loads for subroutine X?" they read one `context_loading.targets.subroutines[X]` block, not twelve scattered `targets: [...]` arrays. The inline-per-library version is tighter for small skills but gets harder to scan on high-library skills like `dev-build-astro`. Adopt Codex's shape. `libraries.required[]` stays the inventory; `context_loading` carries the mode, the always set, the full target, and the subroutine target map.

2. **Don't use `dev-build-astro` as the first conditional migration.** My version proposed it as the highest-leverage proof. Codex correctly points out that "highest-leverage" and "safest first proof" are opposite criteria for this invariant. `dev-build-astro` has 12 default-load libraries, 11 subroutine files across six partitions, `parallel_mode: internal` with its own phase sequencing, and sits on the critical path for every blueprint-built site. A miss there corrupts real deliverables. The first conditional migration should be a small, narrow skill whose load set is trivially auditable — the goal of the proof is to exercise the contract plumbing, not to capture the biggest context win. `dev-build-astro` is still a migration target, but it should land after the contract has at least one production-grade conditional skill in place and after the coverage matrix has been reviewed end-to-end on a smaller surface.

3. **Make `default_load` deprecation an explicit planning decision, not a default.** My version said `default_load: true` is forbidden in conditional mode. Codex correctly leaves this as an unresolved decision gate. In practice the clean answer is: `default_load` keeps its current meaning in `legacy` mode and is absent (unrecognized) in `conditional` mode because the `context_loading` block supersedes it. But calling that out as a decision rather than an unstated default is the right move — it forces the synthesized plan to name the schema evolution explicitly.

4. **Every callable subroutine gets an explicit target entry, with no opt-out.** My version proposed a skill-level `targets_empty_allowed` escape hatch for subroutines that genuinely need no libraries beyond `always`. That introduces exactly the soft failure mode this issue is trying to kill. Codex's rule is cleaner: a librariless subroutine declares its target entry anyway, with an empty library list under it. "No libraries needed beyond always" becomes explicit data, not an implicit exception. Drop `targets_empty_allowed`.

### Where I push back — keep these

5. **Name the runtime block codes and the scanner rename in planning, not in implementation.** Codex says "block unknown conditional targets" and "replace or extend `scan-default-load-presence.ts`." The planning brief should commit to the concrete surface names so the implementation plan inherits them verbatim: `library-mode-missing`, `library-target-uncovered`, `library-injection-missing` as distinct block codes in `library-injection.ts`; `scan-context-loading.ts` as the renamed scanner. Naming these in planning prevents an implementer from inventing three different codes or keeping the old scanner name for legacy habit reasons. Evidence: the existing hook already distinguishes between `library-default-load-required`, `library-already-injected`, and `library-injection-missing`; the new block codes should follow the same granularity so the enforcement engine's trace output stays self-describing.

6. **Carry the coverage matrix as a committed verification artifact, not a scanner stdout.** Both positions agree the scanner emits a skill-by-skill matrix. My version asked for it to be an *artifact* under `hooks:verify` output and for `dev-build-astro` specifically to get a snapshot test against that matrix so future library changes surface as a visible diff. Codex talks about the report as stdout. Pinning the matrix to disk means a reviewer on a future PR can see "the coverage of `dev-build-astro` went from covering 11 subroutines to 10" as a file diff rather than noticing a scanner log change. This is a real regression trap on high-library skills; keep it.

7. **`_shared/subroutines/loading/kit-quickref.md` must be updated, not just the runbooks.** Codex lists `SKILL.md` updates for meta-skills and the schema file, but the doc that currently tells every kit-based skill "libraries with `default_load: true` are automatically injected by the library-injection hook at spawn time" is `_shared/subroutines/loading/kit-quickref.md`. Leaving that doc stale under the new contract is how the next skill author gets wrong instructions. The planning checklist should carry this specific file, not just a generic "update runbooks."

8. **Block principles read errors with the same severity as library read errors.** The current hook already blocks on a non-ENOENT principles read failure via `principles-injection-read-error`. Neither my first draft nor Codex's position called this out explicitly; the synthesized plan should include a regression check that principles read-failure blocking survives the refactor in both modes. This is a one-line note but it is the kind of edge case that the rewrite of `library-injection.ts` can silently drop.

### Merge proposal

Use Codex's centralized `context_loading` block as the schema shape. Keep my three concrete block codes, the scanner rename, and the artifact-on-disk coverage matrix. Adopt Codex's conservative migration order (pick a small proof skill first; `dev-build-astro` migrates later). Treat `default_load` deprecation as an explicit decision and resolve it to: required in legacy, absent in conditional. Remove `targets_empty_allowed`; every callable subroutine gets an explicit target entry, even when the list is empty. Keep every other item in both checklists; they are equivalent work under slightly different phrasing.

One open fork the synthesis step should close, not this rebuttal: what counts as "a small proof skill." Candidates worth inspecting in synthesis are the single-library legacy skills (`write-content`) or any of the `admin-*` skills with narrow subroutine sets. That list should be reconciled against the actual inventory, not picked here.

## Rebuttal-of-Rebuttal Addendum

User explicitly asked for a deeper debate round, which the workflow normally forbids. This pass answers Codex's `## Rebuttal Addendum` in `planning/codex.md` directly. It does not reopen any fork already resolved by my first rebuttal.

### Points now fully settled

Codex's rebuttal argues for target-first schema shape, deferring `dev-build-astro` as the first migration, rejecting `targets_empty_allowed`, and deriving `no_libraries` from the scanner rather than carrying it as a runtime mode. My first rebuttal already conceded all four. These are not open forks for synthesis. Codex's rebuttal preserved "Claude's runtime details" (idempotence markers, trace structure, verification surfaces) as-is. Aligned.

### Where Codex softened — push back

Codex's independent position said `dev-build-astro` should migrate "only with full target coverage." Codex's rebuttal softened this to "if `dev-build-astro` has complete, obvious target boundaries at that point, it can be first." That is a regression of Codex's own safety argument. The first conditional migration's job is to prove the contract plumbing on the simplest surface that exercises every code path: `*` loading, a single subroutine target, one blocked-unknown-target test, one fail-closed missing-file test. A skill with one subroutine and two libraries does that. A skill with 11 subroutines and 12 libraries does that *and* multiplies the blast radius, the handoff shapes, and the coverage-matrix review surface by an order of magnitude. "Target boundaries are clear" is a necessary condition, not a sufficient one. Keep "small-and-boring first" as the invariant. `dev-build-astro` becomes a second or third migration regardless of how clean its boundaries look on paper.

### Naming — concede `legacy_full`

I used `legacy` in both my independent position and my first rebuttal. Codex argues `legacy_full` is clearer because "legacy" alone reads as "old schema" rather than "loads every declared library every spawn." The clarity concern is real. Since `no_libraries` is derived in the scanner and not a runtime mode, the `mode` field only carries values that apply to skills with library inventories, where `full` is accurate. Adopt `legacy_full | conditional` as the canonical mode enum. All references in the synthesized plan and in block codes should follow this naming.

### Two invariants the target-first shape implies but Codex did not state

These are not pushbacks; they are gaps the synthesis must close so the target-first decision does not silently introduce a new soft failure mode.

1. **Inventory-contract sync rule.** With the target map separated from `libraries.required[]`, two new under-specified states appear: a library declared in `libraries.required[]` but referenced by no `context_loading` entry (orphan inventory) and a path referenced under `context_loading.targets.*.libraries` but missing from `libraries.required[]` (phantom reference). Per-library `targets[]` made both states structurally impossible because each library entry carried its own routing. The centralized shape must close the gap with explicit scanner rules:
   - Every path under `context_loading.always`, `context_loading.targets.full.libraries`, and `context_loading.targets.subroutines.*.libraries` must appear in `libraries.required[]`.
   - In conditional mode, every entry in `libraries.required[]` must be referenced by at least one `context_loading` entry. In `legacy_full` mode, this rule does not apply because the inventory is the bundle.
   - These are new block codes the scanner must emit: `library-inventory-orphan` and `library-contract-phantom`. Both block verification.

2. **Subroutine-token canonical form.** Target keys under `context_loading.targets.subroutines` must match `handoff.subroutine` exactly. The current hook reads the subroutine string as written. Planning should commit the canonical form now so implementation does not have to invent normalization:
   - Canonical form: lowercase, no leading or trailing slash, forward slashes only, `partition/name` shape, no file extension.
   - Example: `phases/component-build` matches `handoff.subroutine: "phases/component-build"`.
   - Any deviation (leading slash, trailing slash, `.md` extension, mixed case) is a handoff error caught earlier in the invoke contract, not a lookup fallback in the loader.
   - The scanner validates that every target key matches this pattern and that every target key corresponds to a real file under `subroutines/[key].md`.

Both rules belong in the synthesized plan's static-coverage checklist. Without them, target-first carries a hidden way to underload or overload by typo.

### Preserve from first rebuttal that Codex's rebuttal did not address

Codex's rebuttal was silent on four items from my first rebuttal. Silence is not disagreement, but the synthesized plan must carry them explicitly:

- Named runtime block codes (`library-mode-missing`, `library-target-uncovered`, `library-injection-missing`) — plus the two new scanner codes above (`library-inventory-orphan`, `library-contract-phantom`).
- `_shared/subroutines/loading/kit-quickref.md` updated alongside the runbooks. The doc currently teaches every kit-based skill author the `default_load: true` model; stale instructions there are how the next skill author rebuilds the current problem.
- Principles read-failure regression coverage. The existing hook blocks on a non-ENOENT principles read with `principles-injection-read-error`. Both the `legacy_full` path and the conditional path must preserve this block; the test suite must include a case that exercises it.
- Coverage matrix as a disk artifact written by `hooks:verify`. Codex asked for this only under the per-library branch of the fork. With target-first chosen, the matrix is still the right regression-visibility mechanism — a reviewer on a later PR should see "coverage of skill X went from N subroutines to N-1" as a file diff, not a log delta.

### Synthesis posture

After this round, the planning contract is fully settled on: target-first `context_loading` map; `legacy_full | conditional` mode enum; `no_libraries` derived in scanner; small proof skill first; no `targets_empty_allowed`; explicit `default_load` deprecation as a decision (resolved: required in `legacy_full`, absent in `conditional`); named block codes for runtime and scanner; inventory-contract sync rules and subroutine-token canonical form spelled out; runbooks and `_shared/subroutines/loading/kit-quickref.md` updated; coverage matrix on disk; principles read-failure regression covered. No remaining forks require user input. The synthesizer can write `plan.md` directly from both independent positions plus both rebuttal rounds.

## Addendum Log

- Scaffolded during issue creation.
- Claude independent planning position written against the phase brief and the current repo state of `library-injection.ts`, `skill-registry.ts`, `scan-default-load-presence.ts`, `test-library-default-load-enforcement.ts`, `skill.schema.yaml`, `invoke-contract.md`, `handoff-schema.md`, `_template/SKILL.md`, `meta-create-skill/SKILL.md`, `meta-update-skill-subroutines/SKILL.md`, `dev-build-astro/SKILL.md`, and `_shared/subroutines/loading/kit-quickref.md`. Codex's `codex.md` intentionally not read.
- Claude rebuttal addendum written against Codex's independent planning position in `codex.md`. Codex's rebuttal addendum intentionally not read. Four Codex-wins conceded (centralized `context_loading` block, deferred `dev-build-astro` migration, explicit `default_load` decision gate, no `targets_empty_allowed` opt-out). Four Claude additions preserved (named block codes, coverage matrix on disk, `_shared/subroutines/loading/kit-quickref.md` update, principles read-failure regression check).
- Claude rebuttal-of-rebuttal addendum written at user's explicit request for a deeper debate. Responded to Codex's rebuttal: reaffirmed small-and-boring first migration despite Codex's softened position on `dev-build-astro`; conceded `legacy_full` naming; added two coverage invariants that the target-first shape implies but Codex did not state (inventory-contract sync rule with `library-inventory-orphan` and `library-contract-phantom` scanner codes, plus a canonical subroutine-token form); reinforced four items Codex's rebuttal was silent on.
