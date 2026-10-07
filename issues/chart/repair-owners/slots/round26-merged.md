# Round 26 merged (repair-routing, gate-binding, batch-or-inline)

HEAD 09f8b8047, 2026-10-06. Sources: slots/round26-A.md, slots/round26-B.md.

## Agreed facts (A,B)
- Foundation gate checks data and components but only dev-extract-batch may repair (test-verify SKILL.md:103, local-business-website.md:161-166). Component findings are unmappable by design (component-coverage.md:58-65). gate-repairs.ts:18-26 keys kinds by blueprint phase name. repairs_with is one skill and batch-lane repair takes one skill per envelope (validate-handoff-schema.ts:212, batch-lane.ts:352,407) (B).
- Gate-run binding is already safe: stale envelopes are rejected (batch-lane.ts:362, advance-phase.ts:347-388). The defect is lost evidence: findings.json/repairs.json have fixed names in the shared log folder (test-verify SKILL.md:214,231-233) (A,B).
- All 16 dev-build-astro gates declare phases ["development"] (verification-gates.json), matched exactly (skill-completion.ts:556-557). No blueprint has that phase, and direct mode passes "direct-mode" (:159), so no gate runs anywhere (A). The template resolver drops unknown args as empty (:505,719) (B). Internal fidelity and pre-page checks still HALT on form (fidelity-gate.md:55,60, pre-page-gate.md:69) (B).
- Shape discovery runs inline on the L04 sample (whole-skill-default.md:154-193). The unused batch prep partitions all scoped pages, not the sample, and falls back to all pages (compute-batch-assignments.md:104-120). The batch worker has no batch.reads and the prep omits spec_path (design-shape-extraction-batch SKILL.md:13,33,61, compute-batch-assignments.md:204-207). Indented units need #135 (A,B). Stopsol's 32-page batch worked, but it is no timing evidence for the sample (B).

## Q1 · Who fixes a failed foundation finding?
- 1a (recommended, B; A moves here): split foundation verification into a data check (repaired by dev-extract-batch) and a component check (repaired by a focused dev-build-astro apply-change repair contract). Each check keeps the existing one-owner repair machinery. A component finding carries path, identifier, missing behavior and facts. Findings with no extraction unit (script-generated pages, content-extraction-coverage.md:61) name their real producer. Cost: two gate phases or routes and blueprint updates.
- 1b (A's first view): one gate, each finding kind names its owner, the parent dispatches per owner. Cost: repairs_with, envelope schema, batch-lane admission and closure all become multi-owner (B).
- 1c: keep unmappable and a human fix. Every component finding stops the run (A).

## Q2 · When does a dev-build-astro gate run?
- 2a (recommended, A): gates bind to the skill's own route names (for example page-assembly-finalize), matched against the handoff's resolved route. The skill owns its route names, so no blueprint phase name is hardcoded, and split blueprints and direct mode get the same gates. A source-only targeted repair does not match post-build gates. Each gate lists the first route where its inputs exist. One gate list feeds both the hook and post-build-gate.md:159-196. Cost: a renamed route updates the gate list in the same folder.
- 2b (B recommended): bind to exact blueprint phase names. Cost: the skill hardcodes names from four blueprints, breaks on any rename or new blueprint, and direct mode needs a separate path (A).
- 2c: artifact or build-stage readiness. Cost: a missing input can become a silent skip, and an old populated dist can look ready (A,B).
- Any option: validate each gate's input contract before launch, no empty args. Architecture, sitemap, consent and schema gates turn on together with their Round 23 fixes. Other gates need only their own inputs. mockup-prefix is a self-test, not a consumer check (B).

## Q3 · Shape discovery
- 3a (recommended, B; A moves here): keep inline extraction on the L04 sample with one merge owner. Remove the unused batch prep route and shape-extraction batch worker, so there is one execution path. Cost: sequential extraction, heavy on sites with many CUSTOM pages.
- 3b: batch the same sample: prep runs the same resolver, workers get spec_path and named reads, finalize merges once. Cost: new phases, #135 first, read contract repair (A,B).
- 3c (A's first view): batch every completed page and merge by shape. Reverses L04. Cost: more tokens on large sites. Stopsol proved it runs.

## Plain repairs (A,B)
- Each gate run writes findings and repairs under its own declared directory, bound to handoff, phase, scope and artifact revision. Producer and both readers change together. The final verifier run owns acceptance.
- gate-repairs stops keying kinds by blueprint phase names.
- Internal fidelity and pre-page form HALTs become functional checks plus review findings (standing lens) (B).
- The prep scope fallback to all pages goes (A,B).

## Pitfalls (A,B)
- Q1: mixed data/component failure, correct owner dispatch, rejected cross-owner write, stale receipts from another gate.
- Q2: real split build, direct mode, targeted repair, resumed build, two populated builds, changed binding.
- Q3: the L04 fixture (three stems, two CUSTOM) yields exactly five samples.

## Rebuttal applied
- F1: Q2 2a binds every build-producing route (default, build-verify, page-assembly-finalize, resume), with the route resolved through existing handoff and phase resolution (context-build.ts:138-149). Composition coverage stays ordered before architecture (verify-astro-architecture.js:708-732).
- F2: alternative costs restated. 2b costs a per-blueprint phase coverage list plus a check that rejects uncovered phases. 2c costs an explicit stage/obligation mechanism. Both options reject missing inputs and stale builds.
- F3: removing the unused batch prep route and shape worker under 3a is A's addition, not B's. Cost: the public route prep, unit_execution.allowed_prep and the worker (design-create-components SKILL.md:80-88,138-144) retire, and any direct caller migrates. Reason (A): the batch prep uses a different sample set than inline, against the destination's "same sample set".
- F4: all-page batch is off route unless the operator explicitly reopens L04. Stopsol's run is kept as evidence.
- F5: gate-repairs re-keying is withdrawn from plain repairs. The foundation split adds its owner-specific mappings only. Other gates keep phase provenance.
- F6: the component check needs its own focused dispatch and acceptance: component finding kind, dev-build-astro apply-change inputs, a gate-run receipt, and a fresh verifier run as acceptance. Never through the batch builder. Both checks must pass before page assembly, satisfying the closure contract (advance-phase.ts:347-388) or migrating it.
