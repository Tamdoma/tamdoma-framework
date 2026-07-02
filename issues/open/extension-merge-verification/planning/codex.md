# Position

The planning brief is pointing at the right repair surface: extend the existing extension verifier instead of adding a new verification mechanism, schema field, hook, or runtime mode. The current verifier already owns registry discovery, blueprint attach-point validation, extension schema validation, Phase Contracts coverage, contribution target lookup, and contribution subroutine path validation, so merge-conflict detection should be another collector inside that same test file and finding model. `.claude/hooks/tests/test-extension-verify-gates.ts`

The live gap matches the brief. `BlueprintPhase` currently retains only `name` and `skill`, while live blueprints can declare phase-level `inputs` and `subroutines`; that means the verifier cannot yet compare target-phase handoff material against extension contributions. `.claude/hooks/tests/test-extension-verify-gates.ts` `.claude/workspaces/website/blueprints/local-business-website.md`

The runtime and authoring docs currently say input key collisions halt unconditionally, while the operator-locked planning decision changes that rule to identical-value dedupe plus differing-value halt. That doc/code tension should be closed by editing both runtime-contract docs and adding matching verifier behavior in the same implementation. `.claude/workflow/orchestrator/extension-composition.md` `.claude/docs/extensions.md`

My recommended planning decisions are:

- Use one new `ExtensionVerifyCheck` value, `merge-conflict`, rather than splitting inputs and subroutines into separate check ids.
- Define identical input values as deep structural equality over YAML-parsed values.
- Add a dedicated green fixture for identical-value input dedupe instead of hiding that proof in the existing `pass` fixture.

# Recommended Direction

Add one merge-conflict collector to `test-extension-verify-gates.ts` after registry/schema/attach-point data is available and before the final sorted findings return. The collector should use the existing `BlueprintInfo` plus the registered `ExtensionDefinition[]`, not a new registry reader or separate script. `.claude/hooks/tests/test-extension-verify-gates.ts`

Extend `BlueprintPhase` to preserve `inputs?: Record<string, unknown>` and `subroutines?: string[]` from frontmatter. This is the smallest parser change needed because `extension-registry.ts` already exposes contribution `inputs` and `subroutines` in the same shape. `.claude/hooks/tests/test-extension-verify-gates.ts` `.claude/hooks/infrastructure/extension-registry.ts`

Use one `merge-conflict` check id and put the precise conflict class in `field`, `reason`, `blueprint`, `phase`, `extension_id`, and either the colliding input key or subroutine entry. This fits the current model: `subroutine` already covers both phase-level and contribution-level subroutine failures, with the field and reason carrying the exact case. `.claude/hooks/tests/test-extension-verify-gates.ts`

For input equality, implement a small deterministic deep-equality helper for parsed YAML values instead of comparing serialized strings. Object key order should not change equality, arrays should stay order-sensitive, and scalar equality should remain exact. This matches the phrase "identical value" without making the rule scalar-only or letting object key order create false conflicts. `.claude/hooks/infrastructure/extension-registry.ts`

For static pair scope, treat every extension id offered anywhere in a blueprint as potentially selected together unless a future schema explicitly represents mutual exclusion. The composition runbook has selected extensions merged by target phase, and there is no current conditional/per-host contribution model to narrow that set. `.claude/workflow/orchestrator/extension-composition.md` `.claude/docs/extensions.md`

Create red fixtures for each blocking class and a separate green fixture for identical-value input dedupe. A separate fixture makes the relaxed rule auditable and keeps the existing `pass` fixture as the broad "nothing unusual" smoke case. `.claude/hooks/tests/fixtures/extension-verify-gates/`

Update `extension-composition.md` and `extensions.md` in lockstep: identical contributed input keys dedupe only when the parsed values are deeply identical; differing values halt; exact duplicate final subroutine strings still halt. `.claude/workflow/orchestrator/extension-composition.md` `.claude/docs/extensions.md`

# Risks

The largest implementation risk is accidentally creating a static rule that does not match the runtime prose. The implementation should mirror the documented merge order: target phase material first, then selected extensions in insertion order, then each extension's contributions in manifest order. `.claude/workflow/orchestrator/extension-composition.md`

The second risk is equality drift. If implementation uses raw YAML text or plain `JSON.stringify`, object key order can become a false difference. A recursive equality helper keeps the rule stable against formatting while still preserving array order. `.claude/hooks/infrastructure/extension-registry.ts`

The third risk is over-splitting the finding taxonomy. Separate `inputs-merge-conflict` and `subroutine-merge-conflict` ids would work, but they add branching without improving enforcement; the existing renderer already carries structured detail in `field`, `reason`, `blueprint`, `phase`, `skill`, and `subroutine`. `.claude/hooks/tests/test-extension-verify-gates.ts`

The fourth risk is fixture ambiguity. If identical-value dedupe is only embedded in the broad `pass` fixture, a later maintainer could remove the collision case while the fixture still passes for unrelated reasons. A named green fixture prevents that. `.claude/hooks/tests/fixtures/extension-verify-gates/`

# Simpler Alternative

A smaller alternative is to implement only extension-vs-extension checks and leave phase-vs-extension collisions out until the runtime docs are changed. I do not recommend that path because target phases already carry `inputs` and `subroutines`, and the runbook starts the merge from the target phase's own material. Leaving phase-vs-extension checks out would preserve a known mid-walk halt class. `.claude/workflow/orchestrator/extension-composition.md` `.claude/workspaces/website/blueprints/local-business-website.md`

Another smaller alternative is scalar-only input dedupe. I do not recommend it because the registry already types contributed inputs as `Record<string, unknown>`, and the planning brief explicitly notes nested objects as possible values. `.claude/hooks/infrastructure/extension-registry.ts`

# Checklist

- [ ] Extend `BlueprintPhase` and `readBlueprint` in `.claude/hooks/tests/test-extension-verify-gates.ts` to parse phase-level `inputs` and `subroutines`.
- [ ] Add one `merge-conflict` value to `ExtensionVerifyCheck`.
- [ ] Add a deterministic deep-equality helper for YAML-parsed input values.
- [ ] Build a per-blueprint offered-extension set from all `extension_points[].extension_ids`, preserving enough order to simulate documented merge order.
- [ ] Compare each target phase's own `inputs` and `subroutines` against each relevant contribution for that phase.
- [ ] Compare contributions within the same extension for the same target phase.
- [ ] Compare contributions across every blueprint-wide offered extension pair for the same target phase.
- [ ] Emit blocking `merge-conflict` findings that name the extension id, blueprint, phase, colliding field, and reason.
- [ ] Keep identical-value input collisions finding-free.
- [ ] Keep exact duplicate subroutine strings blocking, with no path-resolution equivalence.
- [ ] Add red fixtures for phase-vs-extension input, extension-vs-extension input, self input, phase-vs-extension subroutine, extension-vs-extension subroutine, and self subroutine conflicts.
- [ ] Add a dedicated green fixture for identical-value input dedupe.
- [ ] Update `.claude/workflow/orchestrator/extension-composition.md` and `.claude/docs/extensions.md` with the same input-dedupe wording.
- [ ] Run `bun .claude/hooks/tests/test-extension-verify-gates.ts`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`.
- [ ] Review the diff to confirm no schema, hook, manifest-field, activation-mode, merge-order, or splice-order change slipped in.

## Rebuttal Addendum

Claude's independent position is directionally sound and improves one part of my initial recommendation: the implementation should be framed as a single merge simulation with provenance, not merely a collector that happens to cover several pair classes. That fits the runtime contract better because `extension-composition.md` defines one ordered merge, and the six findings are different failure emissions from that one walk. `.claude/workflow/orchestrator/extension-composition.md`

I agree with Claude on the three planning forks:

- One `merge-conflict` check id is the right taxonomy. Inputs and subroutine conflicts are both static merge-simulation failures, and the existing finding model already uses `field`, `reason`, `blueprint`, `phase`, `skill`, `subroutine`, and `resolved_path` to carry specific context. `.claude/hooks/tests/test-extension-verify-gates.ts`
- Deep structural equality over parsed YAML values is the right dedupe predicate. The registry and blueprint readers both operate on parsed frontmatter/YAML values, so the comparison should happen after parsing, not on raw text. `.claude/hooks/infrastructure/extension-registry.ts`
- A dedicated green fixture for identical-value input dedupe is better than expanding the broad `pass` fixture. The existing fixture corpus is behavior-oriented, and a named green case makes the operator-approved relaxation hard to lose accidentally. `.claude/hooks/tests/fixtures/extension-verify-gates/`

Two implementation details need tightening before synthesis:

1. Claude says to use the codebase's existing deep-equal usage if one exists, else `Bun.deepEquals`. I found no local extension-verifier deep-equality primitive in the relevant hook surfaces, and `Bun.deepEquals` is available at runtime, but the implementation plan should phrase this as "use `Bun.deepEquals` only if `hooks:typecheck` accepts the global type; otherwise use a small local recursive helper." That keeps the plan tied to the existing verification command instead of assuming runtime availability is enough. `.claude/hooks/tests/test-extension-verify-gates.ts` `package.json`
2. Claude's "docs-last" sequencing is fine as an edit order, but synthesis should not imply the verifier invents the semantic rule and docs merely transcribe it. The operator-locked rule is the authority: docs and verifier must land together, with the verifier encoding the decidable behavior and the two docs stating the same behavior. `.claude/workflow/orchestrator/extension-composition.md` `.claude/docs/extensions.md`

I also agree with Claude's provenance point, with one small constraint: provenance should improve the `reason` text, but it should not require new finding fields unless synthesis chooses that explicitly. The current `ExtensionVerifyFinding` shape is already enough for acceptance if `reason` names the prior owner and current contributor; keeping the shape stable reduces blast radius. `.claude/hooks/tests/test-extension-verify-gates.ts`

Net: Claude's single-simulation framing should be carried into synthesis, my dedicated-fixture and one-check taxonomy recommendations still stand, and the merged plan should leave implementation latitude between `Bun.deepEquals` and a local helper as long as `hooks:typecheck` and the new fixtures pin the behavior.

## Addendum Log

- 2026-07-02: Placeholder file created during issue import.
- 2026-07-02: Codex independent planning position written from `planning/plan.md` and grounded live repo context.
- 2026-07-02: Codex rebuttal addendum written against Claude's independent planning position.
