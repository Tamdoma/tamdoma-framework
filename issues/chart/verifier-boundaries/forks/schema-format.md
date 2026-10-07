# Schema recommendation format

## Question
Q1: How does the schema verifier read the planned schema, and who emits JSON-LD during assembly (#169)?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

## Findings
- B C20-Q1 recommends consuming the declared Markdown artifact; A: fenced json vs tagged machine block.
- Round 23 exchange (2026-10-06, taken together with the sibling fork and Fog #169): A view slots/verifiers-A.md, B blind round slots/verifiers-B.md, merged slots/verifiers-merged.md (B rebuttal F1-F3 applied), rebuttal slots/verifiers-rebuttal-B.md. Recommend 1a machine plan inside schema-recommendations.md with parent-injected schema facts for #169, 2a inputs.dist_root bound to the completed build, Q3 plain repairs plus form verdicts that stop blocking (A,B).

## Taken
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

## Door proofs (2026-10-06)
- launcher: passed. Record: slots/launcher-proof-2.1.292.md. This replaces the reuse of the 2.1.289 proof, and the G3 model-run done-criteria cite it too.
  - Call: `launchSkillSession` (session-trace.ts) ran `claude -p --output-format json --model <m> --effort low <prompt> --allowedTools Skill` on Claude Code 2.1.292 in the trusted consumer .temp/proof-34b/consumer, with the local Claude Code login and no skip-permissions flag.
  - Result with a Sonnet 5.5 child: exit 0, one dispatch with its child transcript, and `checkChildTier` passed (session fbbabdbb-0cc2-4c17-b561-a62d6c706bec, 6.2 s).
  - Result with a Haiku 4.5 child: it ran, but `checkChildTier` failed with effort-missing because Haiku writes no effort field. Recording and tier checks must use a child model that supports effort.
  - Cleanup: the probe skill and hook captures were removed and their absence read back. The consumer's own hook-state file was rewritten by the framework hooks and left in place.
  - Limits: positional probe only, print mode only, and the consumer's hooks are from its 2026-10-05 build.
