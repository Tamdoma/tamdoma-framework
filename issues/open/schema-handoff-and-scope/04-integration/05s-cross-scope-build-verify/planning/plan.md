# Planning Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `04-integration`
Issue root: `issues/open/schema-handoff-and-scope/04-integration/05s-cross-scope-build-verify/`

## User Intent Snapshot

End-to-end: prove a delivered schema spec survives to rendered output across all three scopes, prove the unconsumed-deliverable gate fires and clears, and confirm the `meta_mapping` edge is un-regressed.

- **Requested change:** Run the full chain across local, national, and e-commerce; verify rendered `@graph`/`@id` and per-scope entities; prove the binding gate fires on a deliberately unbound artifact and passes once bound; confirm the `meta_mapping_path` edge still flows.
- **Outcome sought:** One integration pass that demonstrates the systemic fix holds together: binding → renderer → scope conformance → gate, with no regression to the existing meta edge.
- **Why this matters now:** No end-to-end check exists today that a delivered schema spec reaches rendered output across scopes; the integration leaf closes the loop the series opened.
- **Constraints and exclusions:** Verification and integration only; no new feature work introduced here. Framework-only.
- **Decision trigger:** Requires all prior leaves (binding, gate, renderer, multi-scope conformance) to have landed.

## Observed Symptom

No end-to-end check that a delivered schema spec survives to the rendered output across scopes, that the gate actually fires, or that the meta edge is preserved.

## Expected Behavior

All three scopes render spec-conformant schema; the gate fires on a deliberately unbound artifact and clears once bound; meta-mapping still flows.

Full observable end state:
- The schema-conformance gate (leaf `04s`) passes for local, national, and e-commerce in one integration run.
- The unconsumed-deliverable gate (leaf `02p`) is demonstrated against the *live* repo: it would have fired before leaf `01p` landed, and now passes because the `schema_recommendations_path` binding exists. (This is the live-repo proof deferred from leaf `02p`.)
- The `meta_mapping_path` edge (`local-business-website.md:1094` → `dev-build-astro/SKILL.md` → content-extraction Step 2.7) is verified intact and unchanged.

Scope honesty: "rendered output" here is proven at **fixture/self-test fidelity**, not via a real Astro `dist/` build. No three-scope Astro build harness exists in this repo, so the live end-to-end guarantee is "schema rendering proven by the local/national/e-commerce conformance fixtures + the structured binding declared and regression-guarded," not "real client `dist/` JSON-LD rendered." See `## Decision` and `## Doc/Code Tensions`.

## Scope Of The Leaf

Cross-scope build verification plus gate-fires proof and meta-mapping regression check.

Named-surface inventory:
- The schema-conformance gate and fixtures from leaf `04s` (run across all three scopes via `test:schema-conformance --self-test`).
- The unconsumed-deliverable gate and its live wrapper `scanLiveProducerConsumerBindings()` from leaf `02p` (run against the live, now-bound repo to prove it clears, then wired as a blocking selftest).
- The `meta_mapping_path` edge across `dev-build-astro/SKILL.md`, `content-extraction.md` Step 2.7, and the three website blueprints (regression check + structured-binding parity).
- The three website blueprints' structured frontmatter phase `inputs:` maps for the consuming `dev-build-astro` phases (the surgical fix-forward; see `## Decision`).
- `bun run hooks:verify` / `framework:verify` as the integrating verification entrypoint.

## Non-Goals

- No new schema features, renderer logic, scope coverage, or gate logic — those are owned by leaves `01p`–`04s`. The fix-forward in `## Decision` adds no gate/renderer/schema logic; it only completes `01p`'s binding in machine-readable form.
- No producer (`test-audit-technical-seo`) changes.
- No change to the gate violation codes (`CONSUMER_INPUT_UNDECLARED`, `BLUEPRINT_KEY_MISSING`), the pure checker `checkProducerConsumerBindings()`, the routing source `parseBlueprintPhases`, or `02p`'s locked fixtures.
- No real client website rebuild beyond what the verification path requires; conformance remains fixture/gate-driven. The optional "smoke render" from the original brief is dropped (see `## Decision`).

## Deliverables

- An integration verification pass (the wired `framework:verify` chain) covering all three scopes' schema conformance.
- A demonstrated firing-then-clearing of the unconsumed-deliverable gate against the live repo, made durable as a blocking live-scan assertion in `test-producer-consumer-bindings.ts`.
- A `meta_mapping_path` non-regression check across the skill input, the three blueprint bindings, and content-extraction Step 2.7.
- The surgical structured-binding fix-forward in the three blueprints that makes the live gate clear (pending operator authorization — see `## Decision`).

## Inputs Reviewed

- Sibling `planning/plan.md` files of leaves `01p`, `02p`, `03s`, `04s` (the contracts this leaf integrates).
- Parent seed `issues/open/fix-upgrade-schema.md`.
- Operator-locked decisions: framework-only; verifier-gate + fixtures; gate live-bound proof deferred here.
- Live dry-run of `scanLiveProducerConsumerBindings()` against the current repo (18 `BLUEPRINT_KEY_MISSING` violations — see `## Findings`).
- Both consultant positions, both rebuttal addendums, and the operator-requested second rebuttal round.

## Findings

- **The series acceptance is only fully provable at integration.** Leaf `02p` proves the gate FIRES (fixture); only after leaf `01p` lands can the gate be shown to PASS against the live repo. That conjunction lives here.
- **`framework:verify` is the existing aggregate entrypoint.** This leaf composes the new gates into it rather than building a parallel harness. The live producer-consumer test already runs in `hooks:selftest` → `hooks:verify` → `framework:verify`, and `test:schema-conformance --self-test` already runs in `framework:verify` (`package.json`). No new `test:*` script is needed.
- **The live gate does not currently clear — it finds 18 violations.** A dry-run of `scanLiveProducerConsumerBindings()` returns **18 `BLUEPRINT_KEY_MISSING` violations**: both `schema_recommendations_path` and `meta_mapping_path`, across all three blueprints, across all three `dev-build-astro` phases. Cause: leaf `01p` landed both keys as typed inputs on the `dev-build-astro` manifest **and** in the blueprints' bottom-of-file prose "Context to pass" handoff sections (`local-business-website.md:1094-1095`), but it did **not** add them to the structured frontmatter phase `inputs:` maps.
- **The routing source reads structured `inputs:` only.** `parseBlueprintPhases` resolves `phase.inputs` and falls back to `{}`; the prose body is never consulted (`.claude/hooks/infrastructure/phase-actor.ts:137-139`). So a prose-only binding reads as unbound — exactly the case `02p`'s fixture encodes as "prose-only schema recommendations still fires `BLUEPRINT_KEY_MISSING`" (`.claude/hooks/tests/test-producer-consumer-bindings.ts`).
- **This is the integration phase doing its job.** It surfaced that `01p`'s binding is real at the manifest layer (so the renderer can read the path) but absent at the machine-checkable blueprint layer the `02p` gate enforces. The series' end-to-end claim is therefore currently fixture-grade only; the live wiring would fail today until the structured binding lands.

## Judge Synthesis

Both consultants independently surfaced the identical live tension (18 `BLUEPRINT_KEY_MISSING` violations) and converged on the verification spine: compose the existing `schema-conformance` gate and `framework:verify`, treat `meta_mapping_path` as a first-class non-regression check, and make the live producer-consumer scan the load-bearing new evidence. Two forks were debated; after the operator-requested second round, both collapsed on evidence, leaving one process question.

- **Fork 1 — bind the blueprints, or re-teach the scanner to read prose? RESOLVED: bind the blueprints.** Codex's independent position read the violations as a "scanner-surface defect" that "false-fails the `meta_mapping_path` positive control" and proposed correcting the scan's routing source to read prose. Claude refuted this with `02p`'s merged contract: the routing source reads `phase.inputs` only (`phase-actor.ts:137-139`), and the locked fixture deliberately asserts that a prose-only binding *must* fire `BLUEPRINT_KEY_MISSING` (`test-producer-consumer-bindings.ts`). Re-teaching the scanner to honor prose would delete the gate's reason to exist and break a `D-merge` fixture. The "positive control" claim inverts: `meta_mapping_path` is known-good at the *manifest/content-extraction* layer, not at the *structured-blueprint* layer the gate guards, so the gate flagging it is correct, not a false-fail. In its second-round addendum Codex explicitly conceded this ("the validator intentionally reads structured blueprint `phase.inputs` … remove 'fix the scanner to read prose' from the viable option space") and adopted Claude's mechanism. No daylight remains between the consultants on *what to do*.
- **Fork 2 — real Astro build or fixture path? RESOLVED: fixture/self-test path.** No three-scope Astro build harness exists; the conformance gate runs against `dist/**/*.html` only with a real `project_path`, and in `framework:verify` it runs as `test:schema-conformance --self-test` over the bundled fixtures (`package.json`). Both consultants agree: drop the optional smoke render, scope acceptance to fixture/self-test fidelity, and state that honestly in the brief.
- **Residual — may synthesis self-authorize the fix-forward, or must the operator ratify it?** This is the one open item and it is process, not mechanism (see `## Decision`). Both consultants recommend the *same* edit; they differ only on whether the operator must say yes first. The codebase evidence settles the technical question but cannot settle whether this leaf is *permitted* to cross its own operator-locked non-goals — that turns on operator intent.

Agreed technical path (both consultants, after two rounds):
1. **Fix-forward (the only new edit):** add `schema_recommendations_path` and `meta_mapping_path` to the structured frontmatter phase `inputs:` map of the three consuming `dev-build-astro` phases in `local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md`, using the path values already present in each blueprint's prose handoff. Match the existing `inputs:` shape (the analytics `mode: apply` phases are the in-file pattern). No gate, renderer, producer, or schema-feature change.
2. **Wire the blocking live scan** only after a zero-violation dry-run: append one `test()` to `.claude/hooks/tests/test-producer-consumer-bindings.ts` calling `scanLiveProducerConsumerBindings()` and asserting `violations.length === 0`. That file is already in `hooks:selftest` → `framework:verify`; no new script.
3. **Confirm cross-scope conformance** via `bun run test:schema-conformance` (no code).
4. **Confirm the meta non-regression** (skill input + three blueprint bindings + Step 2.7 consumption unchanged; the fix-forward *strengthens* this edge by binding meta structurally too).
5. **Aggregate** via `bun run framework:verify` with the new blocking live scan included.

Strict ordering matters: step 1 → dry-run green → steps 2–5. Wiring the blocking live scan (step 2) before the fix-forward (step 1) would make `framework:verify` fail immediately on the 18 violations.

## Decision

**Settled (operator-locked, unchanged):** Integration is verification-only and framework-only; it proves binding + renderer + conformance + gate together and preserves the meta edge.

**Settled by synthesis (evidence-resolved):**
- Resolve the live violations by **binding the blueprints structurally**, not by relaxing the scanner. Scanner-relaxation is removed from the option space (`phase-actor.ts:137-139`; `test-producer-consumer-bindings.ts`).
- Cross-scope conformance runs the **fixture/self-test path**; the optional smoke render is dropped.
- The live scan becomes a **blocking selftest** in the existing `test-producer-consumer-bindings.ts`, wired only after a zero-violation dry-run.

**Resolved (operator authorization granted, 2026-06-28):**
> The brief's acceptance criterion requires "the unconsumed-deliverable gate … passes against the live bound repo." The only way to satisfy it is the two-key structured-binding fix-forward — which edits the three blueprints, files the brief's Non-Goals reserve for leaf `01p` ("binding owned by leaves `01p`–`04s`") under an operator-locked "verification and integration only; no new feature work" constraint. Acceptance and non-goals pointed in opposite directions; both consultants recommended authorizing the fix-forward inside `05s`. The operator authorized it: `05s` completes `01p`'s binding in structured form, bounded to the two already-declared keys on the three consuming `dev-build-astro` phases — no `01p` re-open, no producer/gate/renderer change.

`Decision: APPROVED. Operator authorized the in-05s two-key structured-binding fix-forward (2026-06-28). Planning is approved; the leaf advances to implementation planning. The authorized edit is bounded to adding schema_recommendations_path and meta_mapping_path to the structured inputs: map of the three consuming dev-build-astro phases in all three blueprints, then wiring the blocking live scan once the dry-run is green.`

## Dependencies

- Leaves `01p` (binding), `02p` (gate + exported live wrapper), `03s` (renderer), `04s` (multi-scope conformance) are all landed/merged; this leaf integrates their contracts.
- `02p`'s implementation plan explicitly hands the live blocking scan to `05s` ("exported but not registered in `framework:verify` — `05s` wires it as the blocking live scan").

## Detailed Checklist

### Pre-implementation gate (operator decision required)
- [ ] Operator authorizes the in-`05s` structured-binding fix-forward (step A), or directs that `01p`'s binding be completed elsewhere. Steps A and B are blocked on this.

### A. Close the structured-binding gap (only if operator authorizes fix-forward in `05s`)
- [ ] Add `schema_recommendations_path` to the `inputs:` map of `development-data-extraction`, `development-component-build`, and `development-page-assembly` in `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`.
- [ ] Add `meta_mapping_path` to the same phases in all three blueprints.
- [ ] Use the path value already present in each blueprint's prose handoff (`local-business-website.md:1094-1095`); do not invent new values.
- [ ] Match the existing frontmatter `inputs:` shape (the analytics `mode: apply` phases are the in-file pattern reference).
- [ ] Make no other blueprint edit; do not touch `02p`'s gate logic or `03s`'s renderer.

### B. Wire the blocking live scan
- [ ] Dry-run `scanLiveProducerConsumerBindings()`; confirm `violations.length === 0` after A.
- [ ] Append one live-scan `test()` to `.claude/hooks/tests/test-producer-consumer-bindings.ts` asserting zero live violations.
- [ ] Confirm it executes via `hooks:selftest` (already in `framework:verify`); add no new `test:*` script.

### C. Cross-scope conformance confirmation
- [ ] `bun run test:schema-conformance` passes (local, national, e-commerce self-test fixtures plus the negative/no-binding/malformed-binding cases).
- [ ] Confirm the `schema-conformance` gate registration in `verification-gates.json` is unchanged and still consumes `${schema_recommendations_path}`.

### D. Meta-mapping non-regression confirmation
- [ ] `meta_mapping_path` remains a typed input on `dev-build-astro` (`SKILL.md`).
- [ ] `meta_mapping_path` is a key in all three blueprints (prose + now structured).
- [ ] Step 2.7 (`content-extraction.md`) meta-lookup generation + override behavior unchanged.

### E. Aggregate verification
- [ ] `bun run framework:verify` passes end-to-end including the new blocking live scan.
- [ ] `bun run hooks:typecheck` clean (no type drift from the test edit).

### Preservation constraints
- [ ] No change to gate violation codes (`CONSUMER_INPUT_UNDECLARED`, `BLUEPRINT_KEY_MISSING`) or the pure checker.
- [ ] No change to the renderer (`schema-graph-rendering.md`) or the schema-conformance fixtures.
- [ ] No producer (`test-audit-technical-seo`) changes.
- [ ] No change to the routing source `parseBlueprintPhases`.

## Acceptance Criteria

All scopes pass rendered-schema conformance (fixture-grade); the gate is proven to fire and clear; the `meta_mapping_path` edge is intact.

Individually checkable:
- [ ] Local, national, and e-commerce schema-conformance gates pass in one integration run.
- [ ] The unconsumed-deliverable gate fires on the unbound fixture and passes against the live bound repo (now a blocking selftest).
- [ ] `meta_mapping_path` input + three blueprint edges (prose + structured) + downstream Step 2.7 consumption are unchanged.
- [ ] Aggregate `framework:verify` passes with the blocking live scan included.

## Done Means

One integration pass demonstrates that a delivered schema spec reaches spec-conformant rendered output for every scope (fixture-grade), that the framework now refuses — as a durable blocking guard — to silently drop a development-feeding deliverable, and that the existing meta edge is preserved.

## Grounding Anchors

- .claude/skills/dev-build-astro/SKILL.md
- .claude/skills/dev-build-astro/verification-gates.json
- .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js
- .claude/skills/dev-build-astro/subroutines/phases/content-extraction.md
- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/workspaces/website/blueprints/national-brand-website.md
- .claude/workspaces/website/blueprints/ecommerce-website.md
- .claude/hooks/validation/validate-producer-consumer-bindings.ts
- .claude/hooks/infrastructure/phase-actor.ts
- .claude/hooks/tests/test-producer-consumer-bindings.ts
- .claude/workflow/orchestrator/parallel.md
- package.json
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Gate anchor corrected (diverged → resolved).** The materialized brief's `## Grounding Anchors` named `.claude/hooks/validation/validate-skill-deps.ts` as the gate surface. That file self-describes as the "SKILL DEPENDENCIES REGISTRY VALIDATOR" for `skill-dependencies.yaml` and is **not** the unconsumed-deliverable gate. The real gate is `.claude/hooks/validation/validate-producer-consumer-bindings.ts` (pure `checkProducerConsumerBindings()` + live `scanLiveProducerConsumerBindings()`). Anchor corrected above.
- **Meta-edge line reference corrected (diverged → resolved).** The brief's Expected-Behavior cited `local-business-website.md:1088`. The live `meta_mapping_path` prose key is at line **1094** (`schema_recommendations_path` at 1095). Corrected in Expected Behavior.
- **Acceptance-vs-non-goals contradiction (surfaced, operator-gated).** The acceptance criterion "the gate passes against the live bound repo" cannot hold with `01p` merged unless `05s` adds the structured binding, which the Non-Goals reserve for `01p`. Recorded here and routed to `## Decision` as the one operator authorization.
- **Prose vs structured binding (confirmed contract).** `parseBlueprintPhases` reads `phase.inputs` only (`phase-actor.ts:137-139`); `02p`'s fixture asserts prose-only fires `BLUEPRINT_KEY_MISSING`. The structured frontmatter `inputs:` map is the binding surface; prose handoff text is not. Confirmed live.
- **Conformance is fixture-grade, not real-build-grade (scoping honesty).** No three-scope Astro `dist/` build harness exists; `framework:verify` proves schema rendering via self-test fixtures plus the structured binding, not real client `dist/` JSON-LD. Stated in Expected Behavior and `## Decision`.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level; this integration leaf carries the live-bound proof of the unconsumed-deliverable gate deferred from leaf `02p`.
- Planning synthesis. Folded both independent positions and both rebuttal rounds (including the operator-requested second round). Resolved two forks on evidence: bind the blueprints (not relax the scanner), and use the fixture/self-test path (drop smoke render). Promoted three doc/code divergences (wrong gate anchor `validate-skill-deps.ts` → `validate-producer-consumer-bindings.ts`; meta-edge line 1088 → 1094; fixture-grade scoping) into `## Doc/Code Tensions` and corrected the anchor. One operator authorization remained open in `## Decision`: approve the in-`05s` two-key structured-binding fix-forward (recommended yes).
- Operator authorized the in-`05s` two-key structured-binding fix-forward (2026-06-28). `## Decision` finalized; planning approved. Transitioned `P-synth` → `I-draft`; implementation planning begins.
