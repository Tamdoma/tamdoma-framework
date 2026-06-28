# Position

The approved planning decision reduces to **two real code edits plus three confirmations, run in one strict order**. Everything risky here is sequencing and YAML shape, not logic — the gate adds no new behavior, it only needs the blueprint data completed.

Grounded facts that fix the execution shape:

- The three consuming phases (`development-data-extraction`, `development-component-build`, `development-page-assembly`) carry **no `inputs:` block today** in any of the three blueprints (`.claude/workspaces/website/blueprints/local-business-website.md:113,118,130`). The only structured `inputs:` precedent in-file is the fixture's `inputs:` map shape, two-space-nested under the phase item (`.claude/hooks/tests/test-producer-consumer-bindings.ts:155-162`).
- The live gate checks **key presence only** — `inputExists` is `Object.prototype.hasOwnProperty.call(inputs, input)`, and a missing key emits `BLUEPRINT_KEY_MISSING` (`.claude/hooks/validation/validate-producer-consumer-bindings.ts:57-59,76-86`). So the fix-forward clears the gate as soon as the two keys exist in the structured map; the *value* is not gate-checked. The value should still be the path string already in each blueprint's prose handoff so no new routing semantics are introduced (`.claude/workspaces/website/blueprints/local-business-website.md:1094-1095`).
- `scanLiveProducerConsumerBindings()` takes no arguments, returns `{ violations }`, and reads the three hardcoded `LIVE_BLUEPRINTS` plus the skill registry — it does not depend on the active workspace/root state (`.claude/hooks/validation/validate-producer-consumer-bindings.ts:5-9,114-140`).
- The producer-consumer test currently imports only `checkProducerConsumerBindings` and `parseBlueprintPhases`, and exercises a synthetic workspace that is torn down at `restoreState()` (line 218). A live-scan assertion must run **after** that teardown so it reads the real repo with caches reset (`.claude/hooks/tests/test-producer-consumer-bindings.ts:5-8,63-84,218`).

# Recommended Direction

Execute strictly in this order; never invert steps 1 and 3.

**1. Blueprint fix-forward — the only data edit (3 blueprints × 3 phases × 2 keys).**
Add an `inputs:` block to each of `development-data-extraction`, `development-component-build`, and `development-page-assembly` in `local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md`. Shape (nested under the phase list item, matching the fixture's `      key: value` indentation under `    inputs:`):

```yaml
  - name: development-data-extraction
    skill: dev-build-astro
    checkpoint: false
    scope: data-extraction
    parallelizable: true
    inputs:
      schema_recommendations_path: <existing prose-handoff value for this blueprint>
      meta_mapping_path: <existing prose-handoff value for this blueprint>
```

Copy the path string verbatim from each blueprint's own "Context to pass" prose handoff (`local-business-website.md:1094-1095`, and the equivalent lines in the national/e-commerce files). Do not invent or normalize values; do not touch any other phase or any other line.

**2. Dry-run before wiring.** Run an inline check (no new file): `bun -e "import('./.claude/hooks/validation/validate-producer-consumer-bindings.ts').then(m => console.log(m.scanLiveProducerConsumerBindings().violations.length))"`. It must print `0` (it prints `18` today). If non-zero, dump the violations and fix the YAML indentation/keys before proceeding.

**3. Wire the blocking live scan into the existing selftest.** In `.claude/hooks/tests/test-producer-consumer-bindings.ts`:
- Add `scanLiveProducerConsumerBindings` to the existing import from `../validation/validate-producer-consumer-bindings` (line 5/8).
- Add one `test()` **after** `restoreState()` (line 218) and before the results print, asserting `scanLiveProducerConsumerBindings().violations.length === 0`, with the violations JSON in the failure message.
- Add no new `test:*` script — this file already runs in `hooks:selftest` → `hooks:verify` → `framework:verify` (`package.json`).

**4. Confirm cross-scope conformance (no code).** `bun run test:schema-conformance` — local, national, e-commerce, and negative fixtures pass.

**5. Confirm meta non-regression (no code).** `meta_mapping_path` still a typed input on `dev-build-astro` (`.claude/skills/dev-build-astro/SKILL.md`); still a prose key in all three blueprints; Step 2.7 meta-lookup generation unchanged (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). The fix-forward additionally binds meta structurally — confirm that is the only change to its surface.

**6. Aggregate.** `bun run framework:verify` green end-to-end with the new blocking scan; `bun run hooks:typecheck` clean.

# Risks

Severity-ordered:

1. **Inverting steps 1 and 3 breaks `framework:verify` (high).** Wiring the blocking assertion while the 18 violations remain turns the whole aggregate red. Mitigation is the strict order above plus the step-2 dry-run gate: the assertion is added only after the dry-run prints `0`. Verification: dry-run returns `0` before the test edit lands.
2. **Structured-inputs value semantics (medium).** Adding `inputs:` to a phase makes those keys part of the phase's machine-readable routing surface that `phase-actor` resolves, not just gate-visible data. The blueprints' prose paths are templated (`[workspace]`/`[project]`), so the structured value must be the same template string the prose already carries — anything else would assert a new runtime path contract this leaf is not authorized to introduce. Mitigation: copy the prose value verbatim; run no real build (this leaf is framework-only verification). Verification: only the two keys per phase change; dry-run green; `framework:verify` green.
3. **Live-scan test placement and cache hygiene (medium).** The assertion must sit after `restoreState()` so the synthetic-workspace state and workspace cache are cleared and the real `LIVE_BLUEPRINTS` are read. Although `scanLiveProducerConsumerBindings()` reads the three blueprints independent of active workspace, `parseBlueprintPhases` is cached, so post-restore placement (after `resetWorkspaceCache()`) avoids a stale read. Verification: the new test passes in a full `bun .claude/hooks/tests/test-producer-consumer-bindings.ts` run, not just in isolation.
4. **The blocking scan permanently guards all producers (low, intended).** `scanLiveProducerConsumerBindings()` enumerates every registry `produces[]` entry with consumers; today that is only `test-audit-technical-seo` → `dev-build-astro` (the 18). After this lands, any future `produces.consumers` declaration must ship its structured blueprint binding in the same change or it reddens `framework:verify`. This is the gate's purpose; record it in the rollout notes rather than soften it.
5. **YAML indentation drift (low).** A mis-nested `inputs:` block parses as a sibling phase key or is dropped silently, leaving the gate red for a non-obvious reason. Verification: the step-2 dry-run is the indentation oracle — `0` means all nine phases parsed the keys.

# Simpler Alternative

The planning Simpler Alternative (verification-only, no fix-forward) is foreclosed by the operator's approval. Within the approved scope there is no lighter variant that still clears the gate, because the gate requires the structured keys to be present — prose cannot satisfy it by design (`.claude/hooks/infrastructure/phase-actor.ts:137-139`; `.claude/hooks/tests/test-producer-consumer-bindings.ts:184-187`). The one simplicity guard worth holding: use an inline `bun -e` for the pre-wiring dry-run and the existing selftest for the durable assertion — do not add a standalone dry-run script, CLI, or `test:*` entry.

# Checklist

### 0. Pre-flight (carried from planning grounding)
- [ ] Confirm signatures unchanged: `scanLiveProducerConsumerBindings()` no-arg `{violations}`; key-presence check (`validate-producer-consumer-bindings.ts:57-59,114-140`).

### 1. Blueprint fix-forward
- [ ] `local-business-website.md`: add `inputs:` with `schema_recommendations_path` + `meta_mapping_path` to phases at lines 113, 118, 130, using the prose values at 1094-1095.
- [ ] `national-brand-website.md`: same two keys on its three `dev-build-astro` phases, using that file's own prose-handoff values.
- [ ] `ecommerce-website.md`: same two keys on its three `dev-build-astro` phases, using that file's own prose-handoff values.
- [ ] No other line changed in any blueprint; no producer, gate, or renderer file touched.

### 2. Dry-run gate
- [ ] Inline `bun -e` dry-run of `scanLiveProducerConsumerBindings()` prints `0` (was `18`).

### 3. Wire blocking live scan
- [ ] Import `scanLiveProducerConsumerBindings` in `test-producer-consumer-bindings.ts`.
- [ ] Append a live-scan `test()` after `restoreState()` asserting `violations.length === 0` with violations in the failure message.
- [ ] No new `test:*` script added.

### 4. Cross-scope conformance
- [ ] `bun run test:schema-conformance` passes (local/national/e-commerce + negatives).
- [ ] `verification-gates.json` `schema-conformance` registration unchanged, still consumes `${schema_recommendations_path}`.

### 5. Meta non-regression
- [ ] `meta_mapping_path` typed input on `dev-build-astro` SKILL.md unchanged.
- [ ] Prose key still present in all three blueprints (now beside the structured binding).
- [ ] Step 2.7 (`content-extraction.md`) meta-lookup generation + override unchanged.

### 6. Aggregate
- [ ] `bun run framework:verify` green including the new blocking scan.
- [ ] `bun run hooks:typecheck` clean.

### Preservation constraints
- [ ] Gate codes (`CONSUMER_INPUT_UNDECLARED`, `BLUEPRINT_KEY_MISSING`), pure checker, and `parseBlueprintPhases` routing source unchanged.
- [ ] Renderer (`schema-graph-rendering.md`) and schema-conformance fixtures unchanged.
- [ ] Producer (`test-audit-technical-seo`) unchanged.

## Rebuttal Addendum

Responding to Codex's independent implementation position (not its rebuttal, which is still pending). We converge on the mechanism and the strict two-edit ordering; the live disagreements are narrow, and one of them resolves in Codex's favor after I went to verify it.

**Where we agree (no fork).** Codex's two-edit, strictly-ordered plan — structured blueprint binding first, blocking live-scan assertion only after a zero-violation dry-run — is the same plan this position carries. We also agree the scaffold `implementation/plan.md` must be synthesized into an execution-grade contract before `implement-issue` runs (it is still placeholder text), that no new `test:*` script is warranted because the selftest already flows through `hooks:selftest → hooks:verify → framework:verify` (`package.json`), and that an *unrelated* `framework:verify` failure is a verification blocker to report, not license to broaden this leaf.

**Concession — Codex's hardcoded path-pair is correct across all three blueprints (I checked).** Codex's checklist item 3 lists one literal value pair to apply to all three files; my own position said "copy each blueprint's own prose value verbatim," implying the values might differ per file. I grepped all three: the templated values are identical — `meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md` and `schema_recommendations_path: …/schema-recommendations.md` — at `local-business-website.md:1094-1095`, `national-brand-website.md:1157-1158`, and `ecommerce-website.md:1123-1124`. So Codex's literal pair is safe; "per-blueprint verbatim" and "use these exact values" converge because the values coincide. The standing guard is still copy-from-prose, not retype-from-memory, because the gate is key-presence only and would not catch a typo'd value (`.claude/hooks/validation/validate-producer-consumer-bindings.ts:57-59`).

**Refinement 1 (load-bearing) — Codex fixes the assertion's content but not its placement.** Codex specifies the new `test()` asserts `result.violations.length === 0` with violations serialized, but says nothing about *where* in the file it lands. Placement is not cosmetic: the file builds a synthetic workspace and tears it down at `restoreState()` (`.claude/hooks/tests/test-producer-consumer-bindings.ts:218`), and `parseBlueprintPhases` is cached, so an assertion inserted among the synthetic-workspace tests can read a stale parse of the real blueprints. The live-scan `test()` must sit **after** `restoreState()` so the cache is reset and `scanLiveProducerConsumerBindings()` reads the real `LIVE_BLUEPRINTS` (`.claude/hooks/validation/validate-producer-consumer-bindings.ts:5-9,114-140`). My position holds this placement as a binding execution constraint; Codex's position is silent on it, and the silence is the gap.

**Refinement 2 (minor) — Codex's "alter prose if mechanically required" escape clause describes an interaction that cannot occur.** Codex permits touching the prose handoff "if formatting is mechanically required by the structured insert." The structured `inputs:` block goes into the frontmatter phase list at the top of each blueprint; the prose handoff sits ~1000 lines down (`local-business-website.md:1094`, `national-brand-website.md:1157`, `ecommerce-website.md:1123`). The two regions are disjoint, so no insert can mechanically force a prose edit. The stricter discipline — additive frontmatter only, touch nothing else — stands without exception.

Net: adopt Codex's plan as written, with the test-placement constraint pinned (after `restoreState()`) and the prose-edit escape clause struck.

## Addendum Log

- Scaffold created during series materialization from parent seed `issues/open/fix-upgrade-schema.md`.
- Initial independent implementation position. Grounded in the operator-approved planning decision (in-`05s` two-key structured-binding fix-forward) plus live reads of `validate-producer-consumer-bindings.ts` (`scanLiveProducerConsumerBindings` no-arg signature + key-presence check), `test-producer-consumer-bindings.ts` (wiring point after `restoreState()`), and `local-business-website.md` frontmatter (the three `dev-build-astro` phases carry no `inputs:` block today). Reduced execution to two edits plus three confirmations in one strict order; flagged step-ordering and structured-value semantics as the load-bearing risks.
- Rebuttal addendum against Codex's independent implementation position. Confirmed convergence on the two-edit strict ordering and no-new-script wiring. Verified (grep) that Codex's hardcoded path-pair is byte-identical across all three blueprints (`national-brand-website.md:1157-1158`, `ecommerce-website.md:1123-1124`, `local-business-website.md:1094-1095`) and conceded the point. Pressed one load-bearing gap — Codex specifies the live-scan assertion's content but not its placement; pinned it after `restoreState()` for cache hygiene — and struck Codex's phantom "alter prose if mechanically required" escape clause as a non-occurring interaction.
