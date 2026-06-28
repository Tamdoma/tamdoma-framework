# Implementation Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `04-integration`
Issue root: `issues/open/schema-handoff-and-scope/04-integration/05s-cross-scope-build-verify/`

## Inherited Intent Snapshot

Requested change: Complete leaf `01p`'s schema/meta binding in machine-readable form so the live unconsumed-deliverable gate clears, then make that gate a durable blocking guard and confirm cross-scope schema conformance plus the meta-mapping edge are intact.
Execution outcome sought: `scanLiveProducerConsumerBindings()` returns zero violations against the real repo, that zero is enforced by a blocking selftest inside `framework:verify`, and the three-scope schema-conformance + `meta_mapping_path` edges still pass.
Why this implementation matters now: This integration leaf closes the loop the series opened — it is the only place the gate can be proven to both fire (fixture) and clear (live repo) once `01p` has landed.
Constraints and exclusions: Verification and integration only; framework-only. The single authorized code change beyond the test wiring is the operator-approved (2026-06-28) two-key structured-binding fix-forward, bounded to the three consuming `dev-build-astro` phases in the three website blueprints. No `01p` re-open, no producer/gate/renderer/schema-fixture change.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means two additive edits — structured blueprint `inputs:` data plus one assertion in the existing selftest — and zero new scripts, harnesses, or abstractions.
Execution trigger: Operator approval to run `implement-issue` against this brief.

## Implementation Scope

Two edits, run in strict order, then a confirmation-only verification chain.

- **Edit 1 (data):** Add a structured `inputs:` map carrying `schema_recommendations_path` and `meta_mapping_path` to the three consuming `dev-build-astro` phases (`development-data-extraction`, `development-component-build`, `development-page-assembly`) in all three website blueprints.
- **Edit 2 (test):** After a zero-violation dry-run, wire `scanLiveProducerConsumerBindings()` into the existing `test-producer-consumer-bindings.ts` selftest as a blocking assertion, placed after the synthetic-workspace teardown.
- **Confirmations (no code):** cross-scope schema conformance, meta-mapping non-regression, aggregate `framework:verify` + `hooks:typecheck`.

## Non-Goals

- No new schema features, renderer logic, scope coverage, or gate logic (owned by leaves `01p`–`04s`).
- No change to the gate violation codes (`CONSUMER_INPUT_UNDECLARED`, `BLUEPRINT_KEY_MISSING`), the pure checker `checkProducerConsumerBindings()`, or the routing source `parseBlueprintPhases`.
- No producer (`test-audit-technical-seo`) change; no `dev-build-astro` SKILL.md input change; no schema-conformance fixture change; no renderer (`schema-graph-rendering.md`) change.
- No new `test:*` script, CLI, standalone dry-run script, or test harness.
- No real Astro `dist/` build; conformance stays fixture/self-test grade.
- No edit to any blueprint line other than the additive `inputs:` block on the three named phases; the prose "Context to pass" handoff sections are not touched (they sit ~1000 lines away from the frontmatter and cannot be mechanically affected by the insert).

## Deliverables

- Structured `inputs:` bindings (`schema_recommendations_path` + `meta_mapping_path`) on nine phase entries (3 blueprints × 3 phases).
- One blocking live-scan `test()` in `.claude/hooks/tests/test-producer-consumer-bindings.ts` asserting `scanLiveProducerConsumerBindings().violations.length === 0`.
- A green `framework:verify` run (with the new blocking scan) plus a clean `hooks:typecheck`, demonstrating: three-scope schema conformance, gate fires-then-clears, meta edge intact.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Both edits are additive and reuse existing primitives (the in-file analytics `inputs:` shape; the already-exported live scan; the existing selftest in `hooks:selftest`).

## Risks

Severity-ordered, each with its mitigation and verification:

1. **Inverting Edit 1 and Edit 2 reddens `framework:verify` (high).** Wiring the blocking assertion while the 18 live violations remain turns the whole aggregate red. Mitigation: strict order — blueprints first, then the step-2 dry-run gate must print `0`, only then the test edit. Verification: dry-run returns `0` before the test edit lands.
2. **Structured-inputs value semantics (medium).** Adding `inputs:` makes those keys part of the phase's machine-readable routing surface that `phase-actor` resolves, not just gate-visible data. The prose paths are templated (`[workspace]`/`[project]`), so the structured value must be the exact template string the prose already carries — anything else asserts a new runtime path contract this leaf is not authorized to introduce. Mitigation: copy each blueprint's own prose value verbatim; run no real build. Verification: only the two keys per phase change; dry-run `0`; `framework:verify` green.
3. **Live-scan test placement / cache hygiene (medium).** The file mutates a synthetic workspace and tears it down at `restoreState()`/`resetWorkspaceCache()`; `parseBlueprintPhases` is cached. An assertion placed before that teardown can read a stale parse. Mitigation: place the live-scan `test()` after `restoreState()` (line 218) so it reads the real `LIVE_BLUEPRINTS` with caches reset. Verification: the new test passes in a full `bun .claude/hooks/tests/test-producer-consumer-bindings.ts` run, not just in isolation.
4. **Repetition error across nine phase entries (medium).** Adding only one of the two keys in one scope, or a misspelled key, leaves the gate red for a non-obvious reason. Mitigation: same two keys on all nine phases; the step-2 dry-run is the completeness oracle. Verification: dry-run `0` means all nine phases parsed both keys.
5. **YAML indentation drift (low).** A mis-nested `inputs:` block parses as a sibling phase key or is silently dropped. Mitigation: match the in-file analytics shape exactly — `inputs:` at the 4-space phase-key level, the two keys at 6-space. Verification: the step-2 dry-run is the indentation oracle.
6. **`framework:verify` may surface unrelated pre-existing failures (low).** Mitigation: report any such failure as a verification blocker; do not broaden this leaf into unrelated repair.

## Ordered Execution Structure

Strict order. Edit 1 → dry-run green → Edit 2 → confirmations. Never wire the blocking scan (Edit 2) before the blueprints are bound (Edit 1).

### Step 1 — Blueprint fix-forward (the only data edit: 3 blueprints × 3 phases × 2 keys)

Target files:
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

Target phases in each (locate by `name:`, not by line number, since national/e-commerce differ): `development-data-extraction`, `development-component-build`, `development-page-assembly`. In `local-business-website.md` these are at lines 113, 118, 130 and carry no `inputs:` block today.

Shape — copy the in-file analytics `inputs:` precedent (`local-business-website.md:167-168,175-176`): `inputs:` at the 4-space phase-key indent (sibling of `skill:`/`checkpoint:`/`scope:`), keys at 6-space. Example for `development-data-extraction`:

```yaml
  - name: development-data-extraction
    skill: dev-build-astro
    checkpoint: false
    scope: data-extraction
    parallelizable: true
    inputs:
      schema_recommendations_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md
      meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md
```

Values — copy each blueprint's own prose-handoff value verbatim. They are identical across all three files (confirmed): prose handoff at `local-business-website.md:1094-1095`, `national-brand-website.md:1157-1158`, `ecommerce-website.md:1123-1124`:
- `schema_recommendations_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md`
- `meta_mapping_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md`

Do not invent or normalize values; do not touch any other phase, any other line, or the prose handoff sections.

### Step 2 — Dry-run gate (must pass before Edit 2)

Run the inline check (no new file):

```
bun -e "import('./.claude/hooks/validation/validate-producer-consumer-bindings.ts').then(m => console.log(m.scanLiveProducerConsumerBindings().violations.length))"
```

It must print `0` (it prints `18` today). If non-zero, dump the violations and fix the YAML keys/indentation before proceeding. Do not start Step 3 until this prints `0`.

### Step 3 — Wire the blocking live scan into the existing selftest

In `.claude/hooks/tests/test-producer-consumer-bindings.ts`:
- Add `scanLiveProducerConsumerBindings` to the existing import from `../validation/validate-producer-consumer-bindings`.
- Add exactly one `test()` **after** `restoreState()` (line 218) and before the results print, asserting `scanLiveProducerConsumerBindings().violations.length === 0`, with the violations JSON serialized in the failure message.
- Add no new `test:*` script — this file already runs in `hooks:selftest` → `hooks:verify` → `framework:verify`.

### Step 4 — Cross-scope conformance confirmation (no code)

- `bun run test:schema-conformance` passes (local, national, e-commerce self-test fixtures plus negative/no-binding/malformed-binding cases).
- Confirm the `schema-conformance` gate registration in `verification-gates.json` is unchanged and still consumes `${schema_recommendations_path}`.

### Step 5 — Meta-mapping non-regression confirmation (no code)

- `meta_mapping_path` remains a typed input on `dev-build-astro` (`.claude/skills/dev-build-astro/SKILL.md`).
- `meta_mapping_path` is present in all three blueprints (prose handoff + now the structured binding).
- Step 2.7 meta-lookup generation + override behavior in `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` is unchanged. The fix-forward additionally binds meta structurally — confirm that is the only change to its surface.

### Step 6 — Aggregate verification

- `bun .claude/hooks/tests/test-producer-consumer-bindings.ts` passes including the new live-scan test (full-file run, not isolated).
- `bun run framework:verify` green end-to-end with the new blocking scan.
- `bun run hooks:typecheck` clean (no type drift from the test edit).

## Review Addendum

### Review - Codex

- Last review date: 2026-06-28
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: I-ready (canonical series state at review time; lifecycle transition was outside this pass's write scope)
- Merge readiness: implementation review clean; lifecycle still awaits authorized review-state bookkeeping
- Summary: No implementation contract findings. Verified the worktree diff is limited to the three website blueprints plus the producer-consumer selftest, with the requested nine additive structured input bindings and one live-scan assertion after `restoreState()`.

#### Fix Checklist
- [x] No required implementation fixes found.
- [x] Fresh QA verification completed: live scan printed `0`; producer-consumer selftest passed `6 passed, 0 failed`; `test:schema-conformance`, `hooks:typecheck`, and `framework:verify` exited `0`.
- [x] Worktree dirt reviewed: implementation diff is scoped to authorized files; `.claude/hooks/tests/context-loading-coverage.md` appeared in status after verification with no content diff and was left untouched as no-content/line-ending dirt.

## Regression Checklist

- [x] Gate violation codes (`CONSUMER_INPUT_UNDECLARED`, `BLUEPRINT_KEY_MISSING`) and the pure checker `checkProducerConsumerBindings()` unchanged.
- [x] Routing source `parseBlueprintPhases` unchanged (still reads `phase.inputs` only).
- [x] Renderer (`schema-graph-rendering.md`) and schema-conformance fixtures unchanged.
- [x] Producer (`test-audit-technical-seo`) unchanged.
- [x] `dev-build-astro` SKILL.md `meta_mapping_path` / `schema_recommendations_path` typed inputs unchanged.
- [x] Content-extraction Step 2.7 meta-lookup generation + override unchanged.
- [x] Each of the nine edited phases changed by exactly the additive two-key `inputs:` block — no other blueprint line touched.
- [x] No new `test:*` script; the live scan runs via the existing `hooks:selftest` path.

## Rollout Notes

Once this lands, `scanLiveProducerConsumerBindings()` is a permanent blocking guard over every registry `produces[]` entry that declares consumers (today only `test-audit-technical-seo` → `dev-build-astro`, the 18). Any future `produces.consumers` declaration must ship its structured blueprint binding in the same change or it reddens `framework:verify`. That is the gate's intended purpose — record it, do not soften it. No data migration or feature-flag staging is required; the change is additive frontmatter data plus one assertion.

## Done Means

`framework:verify` passes with a blocking live-scan that proves the unconsumed-deliverable gate clears against the real repo, all three scopes pass schema conformance at fixture grade, and the `meta_mapping_path` edge is verified intact — one integration pass demonstrating the framework now refuses, durably, to silently drop a development-feeding deliverable.

## Grounding Anchors

- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/workspaces/website/blueprints/national-brand-website.md
- .claude/workspaces/website/blueprints/ecommerce-website.md
- .claude/hooks/validation/validate-producer-consumer-bindings.ts
- .claude/hooks/infrastructure/phase-actor.ts
- .claude/hooks/tests/test-producer-consumer-bindings.ts
- .claude/skills/dev-build-astro/SKILL.md
- .claude/skills/dev-build-astro/verification-gates.json
- .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js
- .claude/skills/dev-build-astro/subroutines/phases/content-extraction.md
- package.json

## Doc/Code Tensions

- **In-file `inputs:` precedent confirmed (consultant divergence resolved).** Claude's independent position asserted the synthetic fixture helper (`test-producer-consumer-bindings.ts`) was the *only* in-file structured-`inputs:` precedent. The live blueprint frontmatter carries real `inputs:` blocks on the analytics apply phases (`local-business-website.md:167-168` and `175-176`, `inputs:` → `mode: apply`). Codex's rebuttal and the planning brief are correct: the in-file analytics shape is the better style precedent for the edit; the fixture merely confirms the parser accepts it. Resolved in favor of the in-file shape.
- **Cross-blueprint path values are identical (verified).** The two prose-handoff values match byte-for-byte across `local-business-website.md:1094-1095`, `national-brand-website.md:1157-1158`, and `ecommerce-website.md:1123-1124`, so a single literal pair is correct for all three. The standing instruction remains copy-from-prose (the gate is key-presence only — `validate-producer-consumer-bindings.ts:57-59` — so it would not catch a typo'd value).
- **Routing source reads structured `inputs:` only (confirmed contract, inherited).** `parseBlueprintPhases` resolves `phase.inputs` and falls back to `{}`; prose handoff text is never consulted (`phase-actor.ts:137-139`). A prose-only binding reads as unbound — exactly the case `02p`'s fixture encodes. The structured `inputs:` map is the binding surface.
- **Conformance is fixture-grade, not real-build-grade (inherited scoping honesty).** No three-scope Astro `dist/` build harness exists; `framework:verify` proves schema rendering via self-test fixtures plus the structured binding, not real client `dist/` JSON-LD.

## Addendum Log

- Scaffold created during series materialization from parent seed `issues/open/fix-upgrade-schema.md`.
- Implementation synthesis. Folded both independent implementation positions and both rebuttal addendums into this execution brief. Both consultants converged on the two-edit strict order (bind blueprints → zero-violation dry-run → wire blocking live scan after `restoreState()`), no new script, then the verify chain; no decision fork remained. Resolved one factual divergence against the live surface: the blueprint analytics phases (`local-business-website.md:167-168,175-176`) are real in-file `inputs:` precedent, so the plan points the implementer at that shape rather than the synthetic fixture helper. Confirmed the cross-blueprint path values are identical. Transitioned `I-draft` → `I-synth`; awaiting operator approval to execute.
- 2026-06-28 Codex review (GPT-5 Codex session). Implementation review found no contract issues. Verified exact nine additive two-key blueprint input blocks, exactly one live-scan test after `restoreState()`, scoped implementation diff, live scan `0`, producer-consumer selftest `6 passed, 0 failed`, `test:schema-conformance`, `hooks:typecheck`, and `framework:verify` all exited `0`. Noted no-content/line-ending worktree status on `.claude/hooks/tests/context-loading-coverage.md` after verification and left it untouched.
