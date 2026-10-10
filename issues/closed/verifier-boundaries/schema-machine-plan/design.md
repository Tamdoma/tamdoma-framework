# Design: schema-machine-plan

## Binding decisions, verbatim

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

Split of this Taken across leaves:
- Owned here: the machine plan and producers, the shared reader, live CLI plan input and missing-route/content reporting, the noindex rule, #169 injection, finalize on built output, ID and token binding, the `SCHEMA_DOUBLE_JSONLD` and bound `@graph` packaging verdicts that stop blocking, and the end-to-end done criterion.
- Excluded, owned by verifier-function-repairs: the "Repairs (standing lens, no choice)" bullet (#166.2, #170.1, #170.2, #174.2), and the other form verdicts in the "Form verdicts that stop blocking" bullet (Check 5 strict, `SITEMAP_UNNECESSARILY_SPLIT` and flat-file exclusivity, consent regex presence, media filename heuristics, Check 6 warning).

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

Consumed, not owned: dist-root-binding owns this decision. This leaf's finalize and live verifier stages read built output only through `inputs.dist_root` and the published build record. Turning the schema-conformance gate on in the hook belongs to deferred-gates-enable.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- This leaf owns a chain. The producer (a model) and the assembly worker (a model) are model stages. Every other stage is the framework's own code and runs real in the spine.
- Model stages replay output recorded from one real run each, with source, revision or date, and capture command. Recordings are re-recorded, never hand-patched. A later change to the template, a planning subroutine, `schema-graph-rendering.md` or the injected fact shape triggers re-recording.
- This leaf changes three producer prompts, so it runs each of them once for real (criterion 3). The spine replays the planning-local recording end to end. The national and ecommerce recordings replay through the reader stage.
- Writer and checker share one rule. The plan definition, through the shared reader, is the only rule. The producer template, the worker instructions in `schema-graph-rendering.md`, injection and the verifier all import or state it. Tests keep independent expected results.
- Hand-written negative and edge inputs are allowed. Each one maps to a criterion: a plan with no marker, a planned route missing from the build under the unchanged plan, a required relationship missing from a built page under the unchanged plan (B), an unresolved required token, a noindex planned route, a missing unit fact, and double JSON-LD on a valid page.
- The finalize grep and the old fenced-example parsing are deleted with their reason. Every functional negative that still applies (schema validity, IDs, tokens, coverage) is kept.
- No merge requires a live model run.
- No auth or secret is involved. The real runs use the operator's Claude Code login through the existing headless skill launcher.

## Spine

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test lives under `.claude/hooks/tests/`, and its recordings and fixture project live beside it.

| Stage | Owner leaf | Runs as |
|---|---|---|
| producer: test-audit-technical-seo planning-local writes `schema-recommendations.md` with the marked plan | schema-machine-plan | replay of one real planning-local run recorded by this leaf (capture via the existing `launchSkillSession` headless launcher (`.claude/workflow/scripts/lib/session-trace.ts:197`) used by `.claude/workflow/scripts/run-context-acceptance.ts`, with `skipPermissions: false` (`--allowedTools Skill`, no skip-permissions flag), cwd the trusted consumer `.temp/proof-34b/consumer` with the framework's settings.json, and an effort-writing child model such as Sonnet 5.5 at a pinned effort, because a Haiku 4.5 child fails `checkChildTier` with effort-missing (B). Source, framework revision and date are saved with the recording) |
| shared reader: marked plan parsed into the typed plan | schema-machine-plan | real |
| parent injection: page-assembly prep reads the plan plus site, business and page facts and writes per-unit route schema facts into batch handoffs and context, counted in slot fit | schema-machine-plan | real |
| worker emission: dev-assemble-batch writes Astro pages with JSON-LD from injected facts | schema-machine-plan | replay of one real assembly worker run on the injected handoff, recorded by this leaf with the same launcher settings and capture fields (B) |
| build and publish: real `astro build` of the fixture project, completed-build record and `dist_root` published | schema-machine-plan (wires the stage, using dist-root-binding's merged code) | real |
| finalize: page-assembly-finalize verifies built route output | schema-machine-plan | real |
| live verifier: `verify-schema-conformance.js` with the plan and `dist_root` | schema-machine-plan | real |
| repair dispatch: a planned-route failure becomes an assembly repair handoff carrying injected facts | schema-machine-plan | real (the repair worker's output is not replayed. The criterion is the dispatched handoff) |

Rule owner: schema-machine-plan owns the plan definition, the shared reader and the injected fact shape. dist-root-binding owns the build record and `dist_root` reader, which this spine imports. No other leaf owns a stage. A later leaf that changes a stage's code adds its change to this spine.

## Leaf architecture

Owned surfaces:
- Producer side under `.claude/skills/test-audit-technical-seo/`:
  - `kit/schema-recommendations-template.md` (:18, 33-40).
  - `subroutines/planning/schema-recommendation.md`, `national-schema-recommendation.md` and `ecommerce-schema-recommendation.md`.
  - The schema producer revision, bumped as `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` requires.
- The shared plan reader: a new module under `.claude/skills/_shared/libraries/`. The plan names it.
- Assembly side:
  - `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (:9-35, 56-65).
  - `subroutines/prep/compute-batch-assignments.md`, which runs injection.
  - `libraries/schema-graph-rendering.md` (:47-59).
  - `.claude/skills/dev-assemble-batch/SKILL.md` named reads.
  - `.claude/skills/_shared/scripts/batch-size-fit.ts` (:35-46, 67-75) and the context build that carries the facts.
  - The repair handoff for assembly.
  - Any shared emitter or layout gets one parent owner before parallel dispatch.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` Step 9 (:226-233).
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` (:13, 91-97, 128-146, 151-153, 164-166, 170-172, 209, 218-230) and its self-test.
- The spine test, fixture project and recordings.

Literal interfaces:
- Plan marker: one explicitly marked machine block inside `schema-recommendations.md`. The plan fixes the marker syntax. It is the only machine-read region, and the prose explains it but is not a second authority.
- Plan content: template graphs, route bindings, declared substitution tokens, required entities, properties and relationships.
- Reader output: a typed plan, or a named input failure for a missing marker, a parse failure or an unknown scope.
- Injected unit facts: per unit, the route, bound template graph, resolved token values and required relationships. They are carried in the batch handoff and context for creation and repair.
- Verifier input: `--schema-recommendations-path` plus `dist_root`. It reports missing planned routes and missing planned content as blocking. It reports double JSON-LD and bound `@graph` packaging as review findings.

Exclusions:
- #166.2, #170.1, #170.2 and #174.2.
- The other form verdicts.
- `dist_root` and the build record (dist-root-binding).
- Hook gate enablement (deferred-gates-enable).

Dependency: dist-root-binding, for `inputs.dist_root` and the completed-build record that the finalize and live verifier stages read.
