# Position

Codex recommends a split verifier shape: keep Phase Contracts coverage inside `.claude/workflow/scripts/contracts-verify.ts`, and add a small extension-aware registry/reference verifier with its own hook test file wired through the existing `hooks:selftest` / `framework:verify` lane. `contracts-verify.ts` already owns the Phase Contracts grammar, finding kinds, evidence predicates, duplicate failure-code checks, and blueprint phase classification, so check (c) should reuse that parser instead of duplicating a second Phase Contracts implementation. `.claude/workflow/scripts/contracts-verify.ts`

Checks (a), (b), and (d) fit the browser-pack precedent better than the current contracts verifier: the browser-pack schema and blueprint-reference tests double as `framework:verify` production checks by combining unit fixtures with real repo enumeration. Extension schema validation, blueprint `extension_points[]` reference validation, and contribution subroutine resolution should follow that pattern with a dedicated `.claude/hooks/tests/test-extension-verify-gates.ts` plus a small `.claude/hooks/infrastructure/extension-registry.ts` helper. `.claude/hooks/tests/test-browser-pack-schema.ts`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`

The decisive reason to validate contribution subroutines outside pure schema validation is that the on-disk target path depends on the target blueprint phase's `skill`, not just on the extension manifest. The existing subroutine resolver maps `(skillName, subroutineId)` to `.claude/skills/<skill>/subroutines/<partition>/<name>.md`, so check (d) must validate each allowed extension in the context of the blueprint that declares the attach point. `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/workflow/orchestrator/extension-composition.md`

# Recommended Direction

Use three implementation surfaces:

1. Add `.claude/hooks/infrastructure/extension-registry.ts`.
   - Enumerate `.claude/extensions/<extension-id>/` directories.
   - Require `extension.yaml` and `extension.md`.
   - Parse `extension.yaml` with `js-yaml`.
   - Validate the manifest against `.claude/schemas/extension.schema.yaml`, including directory id equals manifest `id`.
   - Return structured errors with `extension_id`, `file`, `field`, and reason.

2. Add `.claude/hooks/tests/test-extension-verify-gates.ts`.
   - Unit fixtures cover one pass case and at least one fail case for: missing extension id, `extension_points[].after_phase` pointing at no blueprint phase, invalid manifest schema, and missing contribution subroutine.
   - Production enumeration walks every real blueprint through `listAvailableBlueprints()` and blueprint phase parsing, then validates each declared `extension_points[]` entry against the extension registry.
   - For each allowlisted extension and each contribution, resolve `target_phase` against that blueprint's phases, read the target phase `skill`, and validate every contributed subroutine with the existing resolver rule.
   - Wire the file into `hooks:selftest` so `bun run framework:verify` blocks from day one. `package.json`

3. Extend `.claude/workflow/scripts/contracts-verify.ts` only for extension Phase Contracts coverage.
   - Keep the existing blueprint coverage behavior unchanged.
   - Extract or add a generic coverage parser that can validate a supplied phase-name set and a markdown file containing `## Phase Contracts`.
   - Treat `.claude/extensions/<id>/extension.md` as the Phase Contracts source of truth for extension phases, matching the blueprint prose-doc precedent. `.claude/workspaces/global/blueprints/_template.md`; `.claude/docs/extensions.md`
   - Validate extension contracts against the extension manifest's `phases[]` and the contribution target boundaries that become cross-phase promises.
   - Emit findings that name the extension id, the markdown file, the missing or malformed contract row, and the referenced phase.

The failure-message contract should be explicit and uniform:

- Attach-point findings name the blueprint, `extension_points[index]`, `after_phase` or `extension_ids[index]`, and the extension id when present.
- Schema findings name `.claude/extensions/<id>/extension.yaml`, the manifest field, and the extension id or directory id.
- Phase Contracts findings name `.claude/extensions/<id>/extension.md`, the contract row or missing section, and the extension id.
- Subroutine findings name the blueprint, target phase, target skill, extension id, contributed `subroutines[index]`, and the resolved missing path.

# Risks

The main risk is hiding extension-specific checks inside `contracts-verify.ts` until that file becomes a mixed-purpose verifier. Its current abstractions are strong for Phase Contracts, but browser-pack-style reference resolution is already tested as a production hook test, and extension attach/reference checks have the same shape. `.claude/workflow/scripts/contracts-verify.ts`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`

The second risk is validating contribution subroutines without blueprint context. That would produce false confidence because a valid `partition/name` string is not enough; the target skill owns the actual subroutine folder. `.claude/hooks/infrastructure/subroutine-registry.ts`

The third risk is inventing a new Phase Contracts location inside `extension.yaml`. The manifest schema is already the machine declaration for phases and contributions, while `extension.md` is the human rationale doc; using `extension.md` for Phase Contracts preserves the blueprint precedent and avoids packing markdown tables into YAML. `.claude/schemas/extension.schema.yaml`; `.claude/extensions/README.md`; `.claude/workspaces/global/blueprints/_template.md`

# Simpler Alternative

Put all four checks into `contracts-verify.ts` and expand `test-contracts-verify.ts` with extension fixtures. That is simpler in file count, but it makes the contracts verifier own registry enumeration, schema validation, blueprint `extension_points[]` reference checks, and subroutine filesystem checks. Codex does not recommend it because it duplicates the browser-pack reference-check pattern less cleanly and makes future verifier maintenance harder. `.claude/hooks/tests/test-browser-pack-schema.ts`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`

# Checklist

- [ ] Create extension registry helper:
  - [ ] Enumerate `.claude/extensions/<id>/` directories.
  - [ ] Reject missing `extension.yaml`.
  - [ ] Reject missing `extension.md`.
  - [ ] Validate id pattern.
  - [ ] Validate directory id equals manifest `id`.
  - [ ] Validate required manifest fields and nested phase/contribution shapes against `.claude/schemas/extension.schema.yaml`.
  - [ ] Return structured errors instead of printing strings from helper code.

- [ ] Add extension verify-gates test:
  - [ ] Unit fixture: well-formed blueprint plus well-formed extension passes.
  - [ ] Unit fixture: blueprint `extension_points[].after_phase` names no phase and fails.
  - [ ] Unit fixture: blueprint `extension_ids[]` references no registry entry and fails.
  - [ ] Unit fixture: manifest violates schema and fails with file, field, and extension id.
  - [ ] Unit fixture: contribution subroutine is missing under the target phase skill and fails.
  - [ ] Production check: every real blueprint extension reference resolves.
  - [ ] Production check: every real registry manifest validates.
  - [ ] Production check: every real contribution subroutine resolves against each declaring blueprint's target phase skill.
  - [ ] Wire the test into `hooks:selftest` before `framework:verify` reaches downstream checks.

- [ ] Extend Phase Contracts coverage:
  - [ ] Reuse or extract the existing Phase Contracts parser rather than reimplementing table parsing.
  - [ ] Validate extension `extension.md` `## Phase Contracts` against manifest `phases[]`.
  - [ ] Include contribution target boundaries in coverage expectations when they create cross-phase promises.
  - [ ] Preserve existing blueprint coverage findings and exit behavior.
  - [ ] Add fixtures in `test-contracts-verify.ts` for missing extension Phase Contracts, unknown extension phase, malformed row, duplicate failure code, and valid coverage.

- [ ] Preserve boundaries:
  - [ ] Do not read live `issues/open/**` data from any `framework:verify` check or fixture.
  - [ ] Do not add advisory mode; every finding blocks.
  - [ ] Do not change runtime composition semantics.
  - [ ] Do not persist composed sequences into workspace state.
  - [ ] Do not mutate skill folders at runtime.

- [ ] Verification to run after implementation:
  - [ ] `bun .claude/hooks/tests/test-extension-verify-gates.ts`
  - [ ] `bun .claude/hooks/tests/test-contracts-verify.ts`
  - [ ] `bun run contracts:verify`
  - [ ] `bun run framework:verify`

## Rebuttal Addendum

Claude is right to challenge the unproven part of my initial position: `extension.md` is currently documented as a human rationale file, while the existing Phase Contracts contract is explicitly blueprint-body authored. The synthesis should not quietly promote `extension.md` into a contract surface without saying so; Open Question 2 needs a direct answer in the final plan. `.claude/docs/extensions.md`; `.claude/extensions/README.md`; `.claude/docs/framework-overview.md`

That said, Claude's caution does not require all four checks to live in one new `verify-extensions.ts`. The live browser-pack precedent puts schema and reference-resolution production checks in `hooks:selftest`, and `framework:verify` already reaches those through `hooks:verify` before `contracts:verify`; a dedicated extension hook test plus helper remains the closest fit for checks (a), (b), and (d). `.claude/hooks/tests/test-browser-pack-schema.ts`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`; `package.json`

For check (c), I would revise the recommendation rather than abandon the split: the final plan should choose the Phase Contracts source of truth first, then place the parser where that source naturally belongs. If extension phase contracts are authored in the same `## Phase Contracts` grammar used by blueprints, then extending or extracting the `contracts-verify.ts` coverage logic is still the lowest-duplication path because it already owns section discovery, row classification, finding kinds, and blocking exit behavior. `.claude/workflow/scripts/contracts-verify.ts`; `.claude/docs/framework-overview.md`

If the synthesis decides extension phase contracts travel with the extension registry instead, then Claude's single `verify-extensions.ts` owner becomes more attractive for check (c), but it should still reuse or extract the existing Phase Contracts parser rather than create a second markdown-table dialect. The key planning decision is therefore not "new script versus old script" in the abstract; it is "which authored document owns extension phase boundary promises?" Once that is fixed, implementation ownership follows.

I also accept Claude's additions to check (a): duplicate `after_phase`, empty `extension_ids`, and id-pattern enforcement are not scope creep because the blueprint schema delegates exactly those checks to `framework:verify`. Those should appear in the synthesized checklist under attach-point validation. `.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/tests/test-blueprint-extension-points.ts`

For check (d), the positions largely converge. The composition runbook says selected contribution subroutines become ordinary target-skill handoff subroutines, and mini-blueprint validation already requires non-empty selected targets to resolve on disk before handoff writing. Static verification should therefore validate both phase-level extension `subroutines` against the inserted phase skill and contributed `contributions[].subroutines` against the consumer target phase skill. `.claude/workflow/orchestrator/extension-composition.md`; `.claude/workflow/orchestrator/mini-blueprint-plan.md`; `.claude/hooks/infrastructure/subroutine-registry.ts`

### Rebuttal Of Rebuttal Addendum

Claude's rebuttal-of-rebuttal mostly converts disagreement into plan detail. I accept the five-part check (a) enumeration as mandatory, but note that my first rebuttal had already moved there: id-pattern, registry resolution, `after_phase` existence, duplicate `after_phase`, and non-empty `extension_ids` all belong in the extension verify-gates fixture matrix because the blueprint schema explicitly delegates those nested checks to `framework:verify`. `.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/tests/test-blueprint-extension-points.ts`

I also accept Claude's check (d) tightening as the final wording: validate extension phase-level `phases[].subroutines[]` against that inserted phase's own `skill`, and validate `contributions[].subroutines[]` separately for every declaring blueprint/attach-point context against the target blueprint phase's `skill`. Both paths should call the same existing resolver, `resolveSubroutinePath(skillName, subroutineId)`, rather than reimplementing path construction from the mini-blueprint prose. `.claude/schemas/extension.schema.yaml`; `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/workflow/orchestrator/mini-blueprint-plan.md`

The only material fork left is check (c). I would no longer state this as "put all extension Phase Contracts in `extension.md`" without qualification. The composition runbook derives the composed sequence at runtime and never persists it; that means some boundaries are extension-owned and some are declaring-blueprint-context-owned. `.claude/workflow/orchestrator/extension-composition.md`

The clean synthesis is: extension-authored `extension.md` may own Phase Contracts for the extension's own manifest phases and internal extension-to-extension boundaries, because those travel with the extension definition. Blueprint-authored `## Phase Contracts` must remain the owner for any boundary whose consumer or producer is a blueprint phase chosen by the declaring blueprint, including the attach/resume edge when that edge needs a blocking promise. The verifier should therefore extract the existing Phase Contracts parser and feed it two authored surfaces, rather than inventing a second markdown-table dialect or pretending one document owns all composed boundaries. `.claude/docs/extensions.md`; `.claude/extensions/README.md`; `.claude/workspaces/global/blueprints/_template.md`; `.claude/workflow/scripts/contracts-verify.ts`

Claude is also right that day-one production enumeration can pass vacuously while the extension registry is intentionally empty. That is not a reason to drop production enumeration; it is a reason to phrase acceptance correctly: unit fixtures are the day-one red/green proof for all four gates, while production enumeration is the long-lived live-registry guard that starts carrying non-vacuous evidence once `07s-fixture-extension` or later real extensions land. `.claude/extensions/README.md`; `.claude/hooks/tests/test-browser-pack-schema.ts`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Codex independent planning position added from `planning/plan.md` and grounded verifier surfaces.
- 2026-06-14: Codex rebuttal addendum added against Claude's independent planning position.
- 2026-06-14: Codex rebuttal-of-rebuttal addendum added against Claude's rebuttal addendum.
