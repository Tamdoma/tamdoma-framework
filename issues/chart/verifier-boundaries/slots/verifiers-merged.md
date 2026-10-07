# verifiers merged (Round 23)

HEAD 09f8b8047, 2026-10-06. Sources: slots/verifiers-A.md, slots/verifiers-B.md.

## Agreed facts (A,B)
- Producer writes schema-recommendations.md with JSON examples (schema-recommendations-template.md:18,33-40). The verifier JSON.parses the whole file, discards the value and its live CLI passes no planned descriptors (verify-schema-conformance.js:39-40,55-58,295-296,372-376), so planned content is never checked on real runs (B). A's "read fenced blocks" only fixes the read error (B; A agrees).
- #169: schema-graph-rendering.md:5,11,30,36-57 owns emission and is already injected into the worker (dev-assemble-batch SKILL.md:14-25). The missing piece is delivery: batch handoffs carry no schema facts (batch-size-fit.ts:35-46,67-75) (A,B). Sharp enough to decide now (A,B).
- dist: test-verify declares dist_root (SKILL.md:39-41), paragraph coverage reads dist_path then falls back to the project root (handoff.ts:48-58), image coverage accepts both then guesses and may rebuild (:151,207-227), build verifiers default to <project>/dist (dist-dir.js:5-15). Consent passes on a missing folder (verify-consent-lifecycle.js:37-38,207-229) (B).

## Q1 · Schema plan and emission
- 1a (recommended, A,B): schema-recommendations.md stays the one artifact and carries one explicitly marked machine plan (template graphs, route bindings, token bindings, required entities/properties/relationships). Prose explains it and is not a second authority. One shared reader feeds assembly and the verifier. The live CLI receives the plan, reports missing planned routes and missing planned content, and the noindex skip (:209) does not override a planned route. Producer templates for every supported business scope change. Saved Markdown without the plan needs migration or a new producer revision.
- 1b: a separate JSON file is the machine authority, Markdown explains. Two artifacts must travel together.
- 1c: free Markdown stays, the parent agent interprets it into a per-build plan. Recurring interpretation step, and an incomplete interpretation passes both consumers.
- #169 for any option (A,B): the assembly parent reads the plan and the site/business/page facts before dispatch and injects each unit's route schema facts into the batch handoff and context (creation and repair, counted in slot fit; page-assembly.md:9-35,56-65 input contract). Workers stay within named reads. A missing expected binding is an input failure. Any shared emitter or layout has one parent owner before parallel dispatch. Finalize verifies built route output (replaces the src/pages grep at page-assembly-finalize.md:226-233) and never writes a graph.

## Q2 · Build folder
- 2a (recommended, A,B): inputs.dist_root everywhere built output is read. The build owner publishes the actual built root (pattern-build-origin.cjs:19-21) after the build finishes; the parent passes that exact path. project_path stays for source/config reads. dist-dir.js stops joining it under the project (:13-15), and gate calls pass it (post-build-gate.md:178,193,196). Missing, nonexistent, wrong type or empty build is a named input/build error. No fallback to deliverable_dir, previous phase or silent rebuild (css-output-coverage.md:42 included). Old direct CLI calls and fixtures migrate together.
- 2b: inputs.dist_path everywhere, test-verify renamed. No permanent alias in either option.

## Q3 · Repairs and form checks (no choice, standing lens)
- Plain fixes (A,B): #166.2 one shared file-to-route projection from build format and the deployment URL policy (verify-sitemap.js:107-124,186-194, meta-slice index.js:43-47; build-origin records the facts). #170.1 detect actual loader/consent operations, not strings (thank-you.astro:31 negative, the dynamic kit loader positive). #170.2 script/style bodies and comments are not copy. #174.2 poster, video src and source[src] covered with their own media kind and binding (rendered-images.ts:14-49, classifier.ts:31-85), per mockup-delivery video Taken.
- Form verdicts that stop blocking (B; A agrees, A had only Check 5): Check 5 strict failure retires (structure-checks.js:211-225, verify-astro-architecture.js:616-623), content-survival stays in render coverage. Schema SCHEMA_DOUBLE_JSONLD and "bound @graph" packaging failures retire; content, validity, ids and tokens stay (verify-schema-conformance.js:91-97,218-230). Sitemap SITEMAP_UNNECESSARILY_SPLIT and flat-file exclusivity retire (verify-sitemap.js:15-64,224-240); coverage and URL consistency stay. Consent regex presence stops proving behavior; [data-consent-accept] stays as a real binding (verify-offer-tracking.ts:147-151). Check 6 stays warning-only. Media filename heuristics ("stock", "generic") stop blocking (src-resolution.ts:16-62). Form judgments go to the rendered review (composition-contract surfaces 2a).

## Pitfalls (A,B)
- One real producer artifact runs through prep, injection, assembly, build and the live verifier, including repair dispatch (LESSONS 101,104). Functional negatives stay after form gates go.
- Empty-TMPDIR stays off route.

## Rebuttal applied
- F1: 1b's two files come from the same saved plan with bound revisions. 1c includes an independent review of the interpretation against the Markdown, with its recurring cost.
- F2: id checks bind to the plan's required relationships and local definitions (not every untyped @id, verify-schema-conformance.js:128-146,164-166). Token checks bind to the plan's declared substitution tokens (not any bracketed text, :13,151-153,170-172). Required tokens still may not stay unresolved (schema-graph-rendering.md:47-59).
- F3: 2a ties consumption to the completed build. The build owner publishes the root with a completed-build identity and expected route inventory (build-origin saves only site/base today, pattern-build-origin.cjs:15-21). Consumers reject a populated folder that is not that build. Negative cases: project root with unrelated HTML, two populated builds.
