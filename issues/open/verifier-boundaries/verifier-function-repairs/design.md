# Design: verifier-function-repairs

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
- Owned here: the "Repairs (standing lens, no choice)" bullet (#166.2, #170.1, #170.2, #174.2), and the form verdicts in the "Form verdicts that stop blocking" bullet other than the schema ones: Check 5 strict, `SITEMAP_UNNECESSARILY_SPLIT` and flat-file exclusivity, consent regex presence, media filename heuristics, Check 6 staying warning-only, and the list of functions that keep blocking.
- Excluded, owned by schema-machine-plan: the machine plan, shared reader, #169 injection, finalize, ID and token binding, `SCHEMA_DOUBLE_JSONLD` and bound `@graph` packaging, and the end-to-end producer criterion.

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

Consumed, not owned: dist-root-binding owns this decision. Every verifier this leaf repairs reads built output only through `inputs.dist_root`.

### Video as a supported asset (mockup-delivery chart fork video), applicable part

Taken:

Operator 2026-10-06: Round 7 "1a - ... in general videos should be allowed, not just the videos without sound | 2 - ... really good automated process. Same as like images ... | 3 - This depends on what type of video. | 4a |", Round 7b "02 | q2 2a | q3 a |".

Reason (operator): video is a normal site asset, shrunk automatically at intake like photos, with quality kept good for viewing.

- Intake step inside info-gathering, same approval rule as photos. Originals untouched. Managed pool media/web/videos/ with map binding use id, source hash, role, audio tracks, recipe version, output hash, poster, captions and text alternative. Project-local ffmpeg/ffprobe declared in package.json and proven, no system fallback.

Foreclosed: decorative-only video; system ffmpeg fallback; trimming or quality reduction to fit limits; 10 MiB bound (O1); external media origin (O3); burned-in captions (2b); speech-to-text drafts (3b); agent judging sound meaning without an audio input route.

Exclusions: every other bullet of this Taken (recipes, size, captions, embedded subtitles, missing captions, silent video alternative, revisions, playback, proof) belongs to the mockup-delivery and media-delivery leaves. This leaf applies only the media kind and binding (poster, video src, source[src]) when checking built `<video>` markup. That kind is the typed video group, never `images[]` (video.md:18).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Each of #166.2, #170.1, #170.2 and #174.2 is a bug fix. Each shows its verifier's own fixture failing before the change and passing after, at the real boundary (the verifier CLI on a built fixture folder).
- A verdict that stops blocking keeps the function it protected. A functional negative for content survival, sitemap coverage and URL consistency stays in each verifier's fixtures.
- Old expectations that asserted the form verdicts as failures are deleted with their reason.
- Writer and checker share one rule. The file-to-route projection is one module that the sitemap verifier and meta-slice import. The video media kind is the one the mockup-delivery video Taken defines (a typed video group, never `images[]`), read from the same classifier.
- No model stage, outside call, auth or secret is involved. No chain stage is owned here.

## Leaf architecture

Owned surfaces:
- #166.2: `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` (:15-64, 107-124, 186-194, 224-240) and `.claude/skills/_shared/libraries/meta-slice/index.js:43-47`, plus the new shared projection module.
- #170.1: `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`. The string matches at :59-62 and the pattern at :9 become detection of real loader and consent operations.
- #170.2 and Check 5: `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js:211-225` and `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js:616-623`.
- Consent regex presence: `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts:147-151`. `[data-consent-accept]` stays a real binding.
- #174.2 and media filename heuristics, under `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/`:
  - `rendered-images.ts:14-49`.
  - `classifier.ts:31-85`.
  - `src-resolution.ts:16-62`.
- The self-tests and fixtures of each verifier above.

Literal interfaces:
- Projection: `(builtFile, buildFormat, urlPolicy) -> url`, one function shared by both callers.
- Video coverage: media kind `video` with poster, src and source bindings.
- Findings that stop blocking keep their codes and move to review findings, with a non-blocking exit.

Exclusions:
- Schema verifier changes (schema-machine-plan).
- The `dist_root` reader (dist-root-binding).
- Hook gate enablement for architecture, sitemap and consent (deferred-gates-enable).
- The mockup-side video intake and delivery (mockup-delivery leaves).

Dependency: dist-root-binding, for `inputs.dist_root`, which every repaired verifier reads. There is no dependency on the video leaves, because #174.2 checks built `<video>` and poster markup.
