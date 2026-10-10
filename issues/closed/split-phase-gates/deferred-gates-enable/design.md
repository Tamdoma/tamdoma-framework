# Design: deferred-gates-enable

## Binding decisions, verbatim

### Gate phase binding (split-phase-gates chart fork gate-binding)

Carries:
- Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L03.

Taken:

Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 26 Q2: 2a.

Reason (operator, recommended option): gates follow the skill's own steps, so they run in every blueprint and in direct mode with nothing hardcoded.

- verification-gates.json binds each gate to dev-build-astro route names instead of phases ["development"] (skill-completion.ts:556-557). The route is resolved through existing handoff and phase resolution (context-build.ts:138-149).
- Every build-producing route is covered: default, build-verify, page-assembly-finalize and resume. Source-only routes (apply-change and repairs) do not match post-build gates, and their following build runs them.
- Each gate's input contract is validated before launch, with no empty arguments (skill-completion.ts:505,719). Composition coverage stays ordered before architecture (verify-astro-architecture.js:708-732).
- One gate list feeds the hook and post-build-gate.md:159-196.
- Architecture, sitemap, consent and schema gates turn on together with their verifier-boundaries Round 23 fixes. Other gates need only their own inputs. mockup-prefix is a self-test, not a consumer check.
- Internal fidelity and pre-page form HALTs (fidelity-gate.md:55,60, pre-page-gate.md:69) become functional checks plus review findings.
- Done criteria: real split build, direct mode, targeted repair, resumed build, two populated builds, renamed route.

Foreclosed: exact blueprint phase names (2b); artifact or stage readiness (2c); development-* family match.

L03 is the route split lock (closed issue fork-context-size/route-required brief (lines 16)).

Split of this Taken across leaves:
- Owned here: "Architecture, sitemap, consent and schema gates turn on together with their verifier-boundaries Round 23 fixes", and the "two populated builds" done criterion.
- Excluded:
  - gate-route-binding owns route binding, coverage, input validation, ordering, the one list, the other gates and the remaining done criteria.
  - internal-gate-function owns the internal HALTs.

### Canonical dist root (verifier-boundaries chart fork dist-root)

Carries:
- Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

Taken:

Operator 2026-10-06: Round 23 "1a | 2a".

Reason (operator, recommended option): one input names the built site, tied to the build that produced it, and a missing or wrong folder is a named error instead of a guess.

- inputs.dist_root everywhere built output is read. project_path stays for source and config reads.
- The build owner publishes the actual built root with a completed-build identity and expected route inventory after the build finishes (pattern-build-origin.cjs:15-21 saves only site/base today). The parent passes that exact path.
- dist-dir.js stops joining under the project (:13-15). Gate calls pass it (post-build-gate.md:178,193,196). Paragraph coverage (handoff.ts:48-58), image coverage (:151,207-227) and consent (verify-consent-lifecycle.js:37-38,207-229) read only dist_root.
- Missing, nonexistent, wrong type, empty, or a populated folder that is not the published build is a named input or build error. No fallback to project root, deliverable_dir or a previous phase, and no silent rebuild (css-output-coverage.md:42 included).
- Old direct CLI calls and fixtures migrate together. No alias.
- Negative cases: missing folder, empty folder, project root with unrelated HTML, two populated builds.

Foreclosed: dist_path name (2b); permanent alias; directory fallback; verifier-triggered rebuild.

Consumed, not owned: dist-root-binding owns this decision. The four gates pass `inputs.dist_root`.

### Schema recommendation format (verifier-boundaries chart fork schema-format)

Carries:
- Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

Taken:

Operator 2026-10-06: Round 23 "1a | 2a | Give me the next rounds batched if they're 3 or less questions so I don't waste more time."

Reason (operator, recommended option): one schema plan that assembly and the verifier read the same way, so planned schema is emitted while building and checked on real runs.

- schema-recommendations.md stays the one artifact and carries one explicitly marked machine plan: template graphs, route bindings, declared substitution tokens, required entities, properties and relationships. Prose explains it and is not a second authority. Producer templates for every supported business scope change (schema-recommendations-template.md:18,33-40). Saved Markdown without the plan needs migration or a new producer revision.
- One shared reader feeds assembly and the verifier. The live CLI receives the plan and reports missing planned routes and missing planned content. The noindex skip (verify-schema-conformance.js:209) does not override a planned route.
- #169: the assembly parent reads the plan plus site, business and page facts before dispatch and injects each unit's route schema facts into the batch handoff and context, for creation and repair, counted in slot fit (batch-size-fit.ts:35-46,67-75, page-assembly.md:9-35,56-65). Workers stay within named reads. A missing expected binding is an input failure. Any shared emitter or layout has one parent owner before parallel dispatch. Finalize verifies built route output, replacing the src/pages grep (page-assembly-finalize.md:226-233), and never writes a graph.
- ID checks bind to the plan's required relationships and local definitions (verify-schema-conformance.js:128-146,164-166). Token checks bind to declared tokens (:13,151-153,170-172). Required tokens may not stay unresolved (schema-graph-rendering.md:47-59).
- Repairs (standing lens, no choice): #166.2 one shared file-to-route projection from build format and the deployment URL policy (verify-sitemap.js:107-124,186-194, meta-slice index.js:43-47). #170.1 detect real loader and consent operations, not strings (thank-you.astro:31 negative, the dynamic kit loader positive). #170.2 script and style bodies and comments are not copy. #174.2 poster, video src and source[src] covered with their own media kind and binding (rendered-images.ts:14-49, classifier.ts:31-85), per mockup-delivery video Taken.
- Form verdicts that stop blocking and go to the rendered review: Check 5 strict failure (structure-checks.js:211-225, verify-astro-architecture.js:616-623), SCHEMA_DOUBLE_JSONLD and bound @graph packaging (verify-schema-conformance.js:91-97,218-230), SITEMAP_UNNECESSARILY_SPLIT and flat-file exclusivity (verify-sitemap.js:15-64,224-240), consent regex presence (verify-offer-tracking.ts:147-151, [data-consent-accept] stays as a real binding), media filename heuristics (src-resolution.ts:16-62). Check 6 stays warning-only. Content survival, schema validity, ids, tokens, sitemap coverage and URL consistency keep blocking.
- Done criteria: one real producer artifact runs through prep, injection, assembly, build and the live verifier, including repair dispatch (LESSONS 101,104). Functional negatives stay after the form gates go.

Foreclosed: whole-file JSON.parse of the Markdown; reading fenced examples as the plan; a separate JSON authority (1b); per-build agent interpretation (1c); finalize writing graphs; workers reading the plan outside named inputs.

Consumed, not owned: schema-machine-plan and verifier-function-repairs own this decision. This leaf relies on its rule for which verdicts block: content survival, schema validity, ids, tokens, sitemap coverage and URL consistency keep blocking, and the listed form verdicts do not.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- New behavior. One deliberate break per gate (criterion 2) turns that gate red, and the correct fixture build stays green.
- The real boundary is the skill-completion hook and `post-build-gate.md` running the real verifier scripts on a real built fixture project. The fixture build reuses the existing dev-build-astro fixture build pattern (`test/mpa-navigation`), with no mocked verifier.
- The two-populated-builds negative proves criterion 3.
- This leaf adds no new rule. It enables gates whose rules live in their prerequisite leaves.
- No model stage, outside call, auth or secret is involved. This leaf changes only gate list data, no model-read prompt (A,B). No chain stage is owned here. The schema spine belongs to schema-machine-plan.

## Leaf architecture

Owned surfaces:
- The enabled marker and any remaining arguments of the `architecture-compliance`, `sitemap-shape`, `consent-lifecycle` and `schema-conformance` entries in `.claude/skills/dev-build-astro/verification-gates.json`.
- `post-build-gate.md` is not edited (A,B). After gate-route-binding it reads the one gate list, so enabling an entry changes what it runs without a prompt change.
- Their hook-level tests and fixture builds.

Literal interfaces: none new. This leaf uses gate-route-binding's entry fields, dist-root-binding's `inputs.dist_root`, and schema-machine-plan's `--schema-recommendations-path` plan input.

Exclusions:
- Verifier internals.
- Route binding mechanics.
- Other gates.
- The schema chain spine.

Dependencies:
- gate-route-binding: route-bound list and input validation.
- dist-root-binding: `inputs.dist_root` and the build record.
- schema-machine-plan: plan-aware schema verifier.
- verifier-function-repairs: architecture, sitemap and consent verifiers with form verdicts non-blocking.
