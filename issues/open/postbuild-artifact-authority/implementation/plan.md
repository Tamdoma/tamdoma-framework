# Implementation Brief

Seed: `issues/open/postbuild-artifact-authority.md`
Issue root: `issues/open/postbuild-artifact-authority/`
Status: D-merge approved — awaiting merge-issue.

## Inherited Intent Snapshot

Requested change: Make post-deploy verification assert against the artifact that actually shipped, and make the framework declare which artifact its post-build steps are authoritative over — executing the approved canonical-build-closure planning decision (Forks A, B, D in `planning/plan.md`).
Execution outcome sought: One consumer-local sitemap finalizer runs inside `astro:build:done` as the only sitemap mutator; the deploy contract carries a typed, preflight-proven closure declaration; the deploy probe resolves the served sitemap shape with condition-accurate halt codes; existing consumers migrate through a named lane and stale pairs fail loudly.
Why this implementation matters now: A real deploy halted `SITEMAP_HOST_MISMATCH` on a successful deployment, and the framework's own rebuild-from-source bring-up lane silently voids the noindex guarantee until the finalizer lands.
Constraints and exclusions: No hardcoded-filename swap; no 404 tolerance or silent skip; no `dist/` commit requirement; app-local remediation out of scope; no robots.txt discovery; no `sitemap({ filter })` list; `admin-apply-framework-update` is not the propagation mechanism.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — here: reuse the architecture gate's check slots, the environment-check decision seam, the kit `pattern-` materialization convention, and the existing prune CLI path instead of creating parallel gates, lanes, names, or wrappers.
Execution trigger: Operator approval of this synthesis advances the issue to `I-ready`.

## Implementation Scope

- `dev-build-astro`: new kit finalizer module, generated-config template rewire, Phase 2 materialization, Phase 15 prune removal, prune-CLI rewrap, `verify-sitemap.js` reader substitution, environment-check migration step, architecture Check 26, gate/SEO doc rewrites.
- `dev-cf-workers-deploy`: `verifyDeployedSitemap` rewrite (classifier + I/O split, strict dual-root matrix, bounded retries), halt-code registrations, typed `worker.artifact_authority` with preflight proof, expanded `SitemapVerification` evidence, schema-version bumps.
- Cross-cutting docs: authority prose beside the deploy contract fields, quickrefs, `reference-index.md` wording, topology-description corrections.

## Non-Goals

- No change to how non-sitemap meta-slice consumers extract HTML metadata; `node-html-parser` stays for them.
- No second sitemap mutator anywhere: neither the inline template collapse nor the Phase 15 CLI invocation survives.
- No probe fetching of per-page URLs; only roots and index-referenced chunks.
- No regeneration of unrecognized consumer configs; migration patches only the recognized legacy hook and halts otherwise.
- No new verification-gate registration; the stale-pair check rides the existing `architecture-compliance` gate.

## Deliverables

1. `kit/pattern-sitemap-finalizer.cjs` — dependency-free CommonJS finalizer, materialized unchanged as `sitemap-finalizer.cjs` beside the consumer's `astro.config.mjs`. Exports `finalizeSitemapOutput(distDir)` (throws on defect), the built-route indexability reader it uses internally, and a `FINALIZER_CONTRACT_VERSION` constant. No framework-path imports, no load-time work, no `process.exit`, no CLI logging; every thrown error message is prefixed `sitemap-finalize:` so a failed remote Workers Build log names the condition. Ports the prune algorithm (urlset filtering, empty-chunk deletion, index rewrite), the single-chunk collapse, and the prune's failure identifiers (`SITEMAP_EMPTY_URLSET`, `SITEMAP_EMPTY_INDEX`, `SITEMAP_MISSING`, `SITEMAP_MALFORMED`); robots-meta extraction is re-implemented with Node built-ins (bounded head-scoped scan) because `extractMetaSlice` depends on framework-only `node-html-parser`.
2. Rewired `pattern-astro-config-template.mjs` — the `astro:build:done` hook default-imports the sibling `./sitemap-finalizer.cjs` and calls it once; the inline `readdirSync`/rename collapse is deleted (one collapse owner).
3. Rewrapped `scripts/prune-sitemap-noindex.js` — retained at its existing path as a thin CJS caller (`require`) of the kit module: argv handling, exit codes, `--self-test` orchestrating the four existing fixtures plus new malformed-head and no-noindex-index-shape fixtures. Load-time `process.exit` removed.
4. Single-sourced indexability reading — `verify-sitemap.js` swaps its `extractMetaSlice`-based noindex classification for the reader exported by the kit finalizer (synchronous `require`; both files are CJS), so the local gate and the consumer build classify routes with identical semantics.
5. Named "sitemap finalizer migration" step in `environment-check.md`, gated before the Step 4 "Config exists → start at `tailwind`" skip: for an existing config carrying the recognized legacy `single-sitemap-output` hook, patch the hook to the finalizer import/call and copy the finalizer; for any unrecognized shape, halt with a specific migration diagnostic. Phase 2 setup materializes the finalizer for new projects.
6. Architecture Check 26 — `scripts/lib/architecture/sitemap-finalizer-check.js`, invoked from `verify-astro-architecture.js`: requires the sibling `sitemap-finalizer.cjs` byte-equal to the kit copy, the config import, an AST-bound call inside `astro:build:done`, and the expected contract version. Fixtures cover the current pair, missing helper/import/hook call, misplaced and comment/string-only calls, and a stale helper.
7. Typed authority declaration — required `worker.artifact_authority` object in `ProjectDeployConfig`, `project-deploy.schema.json`, and `projectConfigFromPrep`: `{ mode: "canonical_build_closure", finalizer_contract_version: <semver> }` — machine-checked fields only. Prep stamps it only after preflight proves the configured root contains the exact config/finalizer pair and the configured `build_command` resolves to a package script invoking `astro build` (custom scripts like `astro check && astro build` pass unmodified); otherwise it halts. The mutator enumeration and classification live in the authority prose beside the schema field, not as inert schema data.
8. Rewritten `verifyDeployedSitemap` — pure classifier (root-status matrix, XML container/`<loc>` extraction, absolute-URL and canonical-host validation) plus I/O coordinator: fetch `/sitemap.xml` and `/sitemap-index.xml` concurrently from `baseUrl`; one 200 + one 404 resolves; 200/200 halts `SITEMAP_MULTIPLE_ARTIFACTS`; 404/404 halts `SITEMAP_MISSING`; index chunks fetched by pathname from the deployed base (`workers_dev_url` pre-cutover) with index and leaf `<loc>` hosts validated against the canonical host; `SITEMAP_HOST_MISMATCH` only for a valid absolute URL with the wrong host. Bounded warning-emitting retries for transport errors, 429, and 5xx; root 404s are unretried topology observations. Keep the classifier in `deploy-core.ts` unless extraction yields independently tested code.
9. Halt codes registered atomically across all six surfaces (`halt-codes.ts::HALT_CODES`, `deploy-error.schema.json#error_code`, quickref, reference-index, `deploy-core.test.ts` parity, deploy-core emit sites): `SITEMAP_MISSING`, `SITEMAP_EMPTY`, `SITEMAP_MALFORMED`, `SITEMAP_MULTIPLE_ARTIFACTS`, `SITEMAP_HTTP_ERROR` (server answered with a still-unexpected status after bounded retries; both root statuses in context), `SITEMAP_FETCH_FAILED` (retrieval never completed after bounded retries; last failure context).
10. Expanded evidence — non-skipped `SitemapVerification` becomes `{ skipped: false; shape: "flat" | "index"; resolved_url; expected_host; chunk_count; leaf_entry_count; status: "ok" }` with `chunk_count: 0` for flat; no nullable shape-specific fields. TypeScript union, `deploy-log.schema.json`, dry-run branch, bring-up assertions, and fixtures change together; consumers of the old `sitemap_url` field swept.
11. Explicit schema-version migration — `_schema_version` bumps recorded across `project-deploy.schema.json`, `deploy-log.schema.json`, `deploy-error.schema.json` and their TypeScript producers/fixtures in the same change. The automated producer gate only diffs `.claude/schemas/` (`run-producer-gate.ts`), so these skill-local bumps are a manual checklist obligation.
12. Prose cleanup — Phase 15 prune block removed (same change as Check 26 landing), `SITEMAP_NOINDEX_LISTED` remediation pointed at the config/finalizer pair, `seo-structured-data.md` contract path renamed to the finalizer (filter-prohibition and bare-`noindex` declaration preserved), gate docs state what each gate proves, topology description corrected to bootstrap-deploy-then-triggered-source-build.

## Risks

- **Duplicate or zero finalizer execution (highest).** Leaving the inline collapse or Phase 15 mutation behind creates two authorities; an unmigrated consumer has none. Mitigation: Check 26 byte-equality plus removal assertions land in the same change as the Phase 15 removal, never after.
- **Portable module regression.** The finalizer must run from a consumer checkout without `.claude/` or framework dependencies. Mitigation: self-test executes the finalizer from a temporary consumer-shaped fixture directory with no framework paths on the module-resolution chain.
- **Regex/parser extraction divergence.** The dependency-free robots reader could classify a malformed head differently than `node-html-parser`. Mitigation: the reader is single-sourced — `verify-sitemap.js` consumes the same exported reader the finalizer uses — so local gate and consumer build cannot diverge; a malformed-head fixture (attribute order variants, single quotes) pins the reader's behavior.
- **Failure-timing shift.** Finalizer defects now fail the remote Workers Build, surfacing as `BUILD_POLL_FAILED` with the cause in the build log. Mitigation: `sitemap-finalize:` error prefixes make the remote log self-identifying.
- **Schema and evidence drift.** Halt codes and `SitemapVerification` are mirrored across runtime, JSON Schema, quickref, and tests; the new required `worker.artifact_authority` field invalidates every existing consumer deploy config at validation. Mitigation: atomic registration sweeps, the migration step landing in the same change, and the manual schema-version checklist (producer gate blind spot confirmed).
- **Retries masking the matrix.** Only plausibly transient failures retry; both root status observations reach the classifier unmodified.
- **Migration overreach.** Only the exact recognized legacy hook is patched; anything else halts with a diagnostic instead of being overwritten.

## Ordered Execution Structure

Order is load-bearing: the finalizer half lands before the probe half so probe fixtures measure the topology the framework will actually emit.

1. **Step 1 — Portable finalizer.** Author `kit/pattern-sitemap-finalizer.cjs` (Deliverable 1) and its consumer-shaped self-test fixtures. Rewrap `prune-sitemap-noindex.js` as the thin caller (Deliverable 3); swap `verify-sitemap.js` onto the exported reader (Deliverable 4). All prune and sitemap-shape fixtures green.
2. **Step 2 — Template and setup rewire.** Rewire `pattern-astro-config-template.mjs` (Deliverable 2); extend Phase 2 to materialize the finalizer beside the config.
3. **Step 3 — Migration lane and Check 26, with Phase 15 removal.** Add the environment-check migration step (Deliverable 5), Check 26 with its five fixtures (Deliverable 6), and remove the Phase 15 prune block plus its remediation prose in the same change (Deliverable 12's behavior-coupled parts).
4. **Step 4 — Typed authority.** Add `worker.artifact_authority` with the preflight pair/build-command proof (Deliverable 7) and its schema-version bump (Deliverable 11 for `project-deploy.schema.json`).
5. **Step 5 — Probe rework.** Rewrite `verifyDeployedSitemap` (Deliverable 8), register all six halt codes atomically (Deliverable 9), expand evidence (Deliverable 10) with the remaining schema-version bumps (Deliverable 11).
6. **Step 6 — Prose cleanup.** Remaining doc rewrites (Deliverable 12) only after behavior is green.

## Review Addendum

Independent QA found and resolved three contract defects: setup handoff prose pointed at a nonexistent `outputs.project_config_path`, the dev-build-astro reference-index update removed unrelated established routing coverage, and missing/malformed consumer `package.json` files escaped prep as raw errors instead of typed `INVALID_CONFIG` halts. The corrected paths and minimally additive index rows were re-inspected; the package boundary now preserves build-root/package-path context, writes structured failure evidence, and leaves the project config absent. No open implementation finding remains. The aggregate `framework:verify` gap is unrelated: standalone `hooks:parity` reproduces the stale `write_to_invalid_spec_path_blocked` expectation against the live advisory-ALLOW unmatched `.spec` policy, and no changed implementation surface participates in that decision.

### Review - Claude

- Last review date: 2026-07-17
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified the required replacer-function repair in commit e4173eee — `replaceContainerEntries` restores `xml.replace(container[0], () => ...)` and the new `replacement-tokens` fixture pins literal `$&` preservation — plus the wider repair pass (AST-bound Check 26 via `@babel/parser` with three new negative fixtures, strict XML well-formedness via `fast-xml-parser` declared in `package.json`, grounding refresh in both plans, and every operator-promoted advisory remedy). Suites re-run green from the worktree in this pass: `test:sitemap-finalizer` (8 architecture + 4 prune fixtures), `test:sitemap-shape`, and 94/94 deploy+setup tests. No required finding remains.

#### Fix Checklist
- [x] `kit/pattern-sitemap-finalizer.cjs::replaceContainerEntries` calls `xml.replace(container[0], \`...\`)` with a string replacement built from kept XML entries; the pre-change `prune-sitemap-noindex.js` deliberately used a replacer function (`xml.replace(container[0], () => ...)`) so `$&`, `` $` ``, `$'`, and `$$` sequences inside `<loc>`/entry content cannot corrupt the rewritten sitemap. Plan Deliverable 1 mandates porting the prune algorithm; this is a port regression. Smallest fix: restore the replacer-function form in the kit module (fixtures copy the kit file at runtime, so no fixture edits are needed; Check 26 byte-equality follows the kit copy).
  - [x] Re-run `bun run test:sitemap-finalizer` and `bun run test:sitemap-shape` green after the fix.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DEAD-CODE-01 — high — Dead code — resolved by the operator-promoted repair: the unused `prune-sitemap-noindex.js::{ selfTest }` export is removed; re-check confirmed the file now ends at the `require.main` CLI lane.
- AQ-COMPLEXITY-01 — high — Complexity/function size — reduced by the operator-promoted repair: self-test lanes are extracted into named runners dispatched through `runArchitectureSelfTest` and Check 26 reporting is isolated; `main` measures cyclomatic 111/497 lines (down from 128/581). The remainder is pre-existing monolithic CLI debt outside this issue's scope.
- AQ-COMPLEXITY-02 — medium — Complexity — resolved by the operator-promoted repair: `finalizeSitemapOutput` is now a dispatcher over `assertSitemapArtifactShape`, `finalizeFlatSitemap`, and `finalizeIndexedSitemap`, each below the 10 advisory target; re-check confirmed the split preserves the original branch logic and mutation order.
- AQ-SIGNATURE-01 — medium — Signature width — resolved by the operator-promoted repair: typed `SitemapRetryWarning`/`SitemapResourceContext`/`SitemapCanonicalContext` objects reduce `warnSitemapRetry`, `sitemapLocs`, and `canonicalSitemapUrls` to one, three, and two parameters.
- AQ-READABILITY-01 — informational — Cognitive complexity — not measured; no Sonar-compatible analyzer is installed (`eslint-plugin-sonarjs` is the smallest optional analyzer). Maximum lexical nesting observed in new code is two.
- AQ-DRY-01 — informational — Duplication/MI — jscpd density and Halstead-based MI not measured (inputs absent). Manual changed-surface review found no qualifying clone family; the reader is single-sourced and the duplicate setup config producer was deleted.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget is declared; the combined deploy+setup suites measured 1.49 s for 94 tests in this review pass, and retries/head reads are bounded.

### Review - Codex

- Last review date: 2026-07-17
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: D-merge
- Merge readiness: merge-ready, operator approved
- Summary: Re-check verified every Claude/Codex required repair, the exported-config ownership fix found by QA, and every operator-promoted high/medium quality remedy. No required finding remains, and the operator approved the issue for D-merge.

#### Fix Checklist

- [x] High — `.claude/skills/dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js::checkSitemapFinalizer` can approve a config whose only `finalizeSitemapOutput(fileURLToPath(dir))` call occurs after or outside the `astro:build:done` handler because the hook regex is unbounded across the rest of the file; the reproduced misplaced-call config returned `{ ok: true }`. Deliverables 6 and 7 require Check 26 to prove the hook call before prep stamps artifact authority. Smallest fix: bind the call check to the parsed `astro:build:done` handler body and add failing fixtures for an out-of-hook call and a comment/string-only call.
  - [x] Re-run `bun run test:sitemap-finalizer` and the deploy prep tests after the bounded hook proof lands.
- [x] High — `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::sitemapLocs` accepts malformed child structure as valid XML; `<urlset><url><loc>https://www.example.test/</loc></urlset>` reproduced a successful `{ status: "ok" }` result despite the unclosed `<url>`. Deliverables 8-10 and the regression checklist require malformed XML to halt `SITEMAP_MALFORMED`, not emit success evidence. Smallest fix: validate well-formed sitemap XML/container-entry structure before extracting `<loc>` values and add malformed root and chunk fixtures that preserve a closed outer container while breaking an entry.
  - [x] Re-run all 75 deploy tests and confirm the new malformed root/chunk cases halt `SITEMAP_MALFORMED`.
- [x] Medium — grounding capture is stale after implementation: `implementation/plan.md` still says architecture checks end at Check 25 and `planning/plan.md` still describes the removed inline hook/Phase 15 prune as live with "repair planned" tensions. The check-issue grounding contract requires current `## Grounding Anchors` and `## Doc/Code Tensions`. Smallest fix: refresh both plans to describe the post-implementation live surfaces and resolve the historical repair wording without removing the decision history.
- [x] Operator-promoted AQ-DEAD-CODE-01 — remove the unused `prune-sitemap-noindex.js::{ selfTest }` export while retaining the CLI self-test lane.
- [x] Operator-promoted AQ-COMPLEXITY-01 — extract the existing architecture self-test dispatcher and Check 26 reporting from `main`; measured `main` falls from cyclomatic 128/581 lines to 111/497 without expanding into the pre-existing check sequence.
- [x] Operator-promoted AQ-COMPLEXITY-02 — split artifact classification, flat finalization, and indexed finalization so each finalizer path is below cyclomatic 10.
- [x] Operator-promoted AQ-FUNCTION-SIZE-01 — move the static authority project on disk and reduce `createFixture` from 90 to 10 physical lines.
- [x] Operator-promoted AQ-SIGNATURE-01 — replace four-parameter sitemap probe helpers with typed contexts; measured widths are one, three, and two.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — high — Complexity/function size — after the operator-promoted extraction, `verify-astro-architecture.js::main` measures cyclomatic 111 and 497 physical lines versus the 15/50 bands (down from 128/581). The remaining sequential check body predates this issue; the issue-added self-test and Check 26 branches are isolated, so no further scope expansion is required for this contract.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget is declared. The final verification measured 75 deploy tests plus 19 setup tests passing; retry counts and head reads are bounded, and the hot-loop scan found no unbounded nested recomputation.
- AQ-READABILITY-01 — informational — Cognitive complexity — not measured because no compatible Sonar analyzer is installed; `eslint-plugin-sonarjs` is the smallest optional analyzer.
- AQ-DRY-01 — informational — Duplication density and Maintainability Index were not measured because `jscpd` and Halstead inputs are absent. Manual review found no qualifying clone family, unused changed export/dependency, or newly re-inlined authority logic.

### QA Repair Review

- Last review date: 2026-07-17
- Checked by agent: Codex QA reviewer
- Issue state: C-fix
- Merge readiness: repair pass QA-cleared; ready for C-ready lifecycle advance
- Summary: The replacement callback, strict XML validation, grounding refresh, every operator-promoted high/medium advisory remedy, and the exported-config ownership repair are independently verified. Check 26 accepts the representative `defineConfig` integration and rejects the decoy hook outside the exported config authority path.

#### Fix Checklist

- [x] High — `sitemap-finalizer-check.js::analyzeConfig` previously treated any string-keyed `"astro:build:done"` function in the module as authoritative. The repair binds accepted hooks to the exported config root or its named `sitemap-finalizer` integration; the representative positive fixture passes and the decoy-object fixture with an empty exported `hooks` object fails.
  - [x] Re-run `bun run test:sitemap-finalizer` and the deploy prep tests after the exported-config binding lands.

## Regression Checklist

- [x] Finalizer self-test: `flat-prune`, `flat-noop`, `multifile-prune`, `multifile-collapse`, replacement-token preservation, malformed-head, no-noindex-index-shape — all passing against the kit module from a consumer-shaped fixture without `.claude/`.
- [x] `verify-sitemap.js` self-test (`test:sitemap-shape`) green using the single-sourced reader; flat-plus-index ambiguity still rejected.
- [x] Check 26 fixtures: current pair passes; missing helper, missing import, missing hook call, stale helper, misplaced out-of-hook call, and comment/string-only call each fail; the exported-config binding rejects a decoy-object hook.
- [x] Probe tests: flat success, indexed success with chunks, 404/404, 200/200, 500/200 (halts `SITEMAP_HTTP_ERROR` after bounded retries), exhausted transport failure (`SITEMAP_FETCH_FAILED`), empty urlset, malformed XML including malformed root and malformed chunk cases, relative `<loc>`, wrong index host, wrong leaf host, missing/failing chunk; retry never fires on 404.
- [x] Halt-code parity test covers all six new codes; no undocumented code and no orphaned schema entry.
- [x] Evidence fixtures validate against the bumped `deploy-log.schema.json`; no consumer still reads `sitemap_url`.
- [ ] `bun run framework:verify` green end to end; Workers deploy test suite green. Workers deploy is green (75/75); aggregate verification remains red only at the unrelated stale hook-parity fixture documented in the Review Addendum.
- [x] Genuine host mismatch still halts `SITEMAP_HOST_MISMATCH`; absent sitemap halts loudly in every probed shape.
- [x] Custom `scripts.build` values (e.g. `astro check && astro build`) pass preflight unmodified (environment-check Step 2B preserved).
- [x] Final diff contains no second sitemap mutator, no hardcoded single-root success path, and no claim that `admin-apply-framework-update` migrates consumer deliverables.

## Rollout Notes

- The new required `worker.artifact_authority` field is intentionally loud: existing consumer deploy configs fail schema validation until the migration step runs. The migration step, Check 26, and the schema change must therefore ship in one framework change, and the migration diagnostic must name the fix.
- Between framework update and a consumer's next build-skill session, the stale consumer is caught twice: deploy preflight halts on the missing authority declaration, and Check 26 halts the next build verification. Neither path silently degrades the noindex guarantee.
- Unrecognized (project-authored) config shapes are never overwritten; the migration halt tells the operator what the recognized shape is and what the config must come to contain.

## Done Means

The consumer build itself finalizes the sitemap through one kit-materialized module; the deploy contract carries a typed, preflight-proven canonical-build-closure declaration; the probe verifies whichever shape the origin serves and names the real condition when it halts; and an unmigrated consumer fails loudly at both preflight and the architecture gate instead of silently shipping an unpruned sitemap.

## Grounding Anchors

- `.claude/skills/dev-build-astro/kit/` - directory listing: `pattern-` prefix is the kit's runtime-file materialization convention (`pattern-motion-observer.js`); no unprefixed runtime JS exists.
- `.claude/skills/dev-build-astro/kit/README.md` - Template Adaptation Process wording (read/adapt pattern templates); tension with copy-unchanged recorded below.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` - CJS module (`require` of `meta-slice` and `sitemap-slice`); grounds the synchronous single-sourced-reader substitution and the `.cjs` format pick.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` - live checks 1-26, with extracted self-test dispatch and a focused Check 26 report path.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/` - existing per-area check-module home for `sitemap-finalizer-check.js`.
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` - Step 4 decision table ("Config exists | Start at `tailwind`"): the seam the migration step gates.
- `.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts` - all three git scans filter on `.claude/schemas/`; skill-local `data/*.schema.json` bumps are manual.
- `package.json` - `"type": "commonjs"`; framework-side callers `require` synchronously.
- Inherited from `planning/plan.md` Grounding Anchors (re-confirmed during the implementation consultant passes): `deploy-core.ts` (`runBringUp`, `verifyDeployedSitemap`, `projectConfigFromPrep`), `prune-sitemap-noindex.js`, `pattern-astro-config-template.mjs`, `halt-codes.ts`, `contracts.ts`, `deploy-error.schema.json`, `project-deploy.schema.json`, `deploy-log.schema.json`, `whole-skill-default.md` (Phase 2, Phase 5 step 6, Phase 15), `verification-gates.md`, `verification-gates.json`, `seo-structured-data.md`, `_shared/libraries/meta-slice/index.js`.

## Doc/Code Tensions

- Implementation grounding found a second live `deploy.yaml` producer in `dev-cf-workers-setup::projectConfigFromProject`, although the synthesized brief named only deploy-side `projectConfigFromPrep`. Allowing setup to stamp the required authority object would bypass the approved preflight proof. Resolution: setup emits the prep/bring-up handoffs and reserves the config path, while `dev-cf-workers-deploy::runPrep` becomes the single config producer after proving the finalizer pair and build script.
- Inherited-wording correction: planning's Fork D said the probe keeps "existing timeout/retry discipline", but live `verifyDeployedSitemap` performs one timed fetch with no retry path — there was no retry discipline to preserve. This brief specifies the bounded-retry behavior explicitly instead.
- `kit/README.md` describes `pattern-*` assets as read/adapt/write templates, while `pattern-sitemap-finalizer.cjs` (like `pattern-motion-observer.js`) must be copied byte-unchanged — Check 26 enforces byte equality. The kit precedent already uses the prefix for copy-unchanged runtime files, so the naming follows the convention and the module's header comment states the copy-unchanged contract.
- The automated schema-version producer gate scans only `.claude/schemas/` (`run-producer-gate.ts` git filters), so the `_schema_version` bumps in the deploy skill's `data/*.schema.json` files are not machine-enforced; this brief carries them as explicit checklist items.
- The framework-side `sitemap-shape` gate is a local development gate and does not execute inside a remote Workers Build; it is therefore not a backstop for consumer-build extraction divergence — the single-sourced reader closes that class instead.
- Review divergence resolved: Check 26 binds the only finalizer call to the parsed `astro:build:done` handler, and deployed root/chunk bodies pass strict XML well-formedness validation before `<loc>` extraction.
- Review index coverage classification: confirmed partial — the `dev-build-astro`, finalizer fixture, `dev-cf-workers-deploy`, `dev-cf-workers-setup`, and `package.json` rows were consulted and updated where behavior changed; unrelated catalog areas were omitted.

### Quality Self-Check

Assessed inventory: the changed build runtime/config/gates (`pattern-sitemap-finalizer.cjs`, `pattern-astro-config-template.mjs`, `prune-sitemap-noindex.js`, `verify-sitemap.js`, `verify-astro-architecture.js`, `sitemap-finalizer-check.js`), their sitemap and Check 26 fixture groups, deploy runtime/contracts/schemas/tests, setup runtime/contracts/tests, changed skill/phase/quickref/SEO prose, the prompt snapshot, reference index, and `package.json`. JavaScript/TypeScript used the Tier 1 code bands; Markdown/JSON used the Agent Markdown and schema-contract bands. A TypeScript-AST decision-point scan over every changed/new JS/TS function measured cyclomatic complexity, physical function lines, nesting, and parameter count; `git diff --check`, reference searches, the focused suites, and the relevant framework scanners supplied the remaining evidence.

- AQ-COMPLEXITY-01 — high remedy applied — `verify-astro-architecture.js` now extracts all existing self-test lanes into named runners, dispatches them through `runArchitectureSelfTest`, and isolates Check 26 reporting. The same Babel-AST scan measures `main` at cyclomatic 111 and 497 physical lines, down from 128/581; the remaining monolithic check sequence predates this issue and no issue-added self-test or Check 26 branch remains inside it.
- AQ-COMPLEXITY-02 — medium resolved — artifact-shape assertion, flat finalization, and indexed finalization are separate functions. `finalizeSitemapOutput` is now a 10-line dispatcher, and each extracted path is below cyclomatic 10.
- AQ-FUNCTION-SIZE-01 — medium resolved — static consumer authority files live in `test/fixtures/artifact-authority-project/`, contract-specific writers own each handoff, and `createFixture` measures 10 physical lines (down from 90).
- AQ-SIGNATURE-01 — medium resolved — typed retry/resource/canonical context objects reduce `warnSitemapRetry`, `sitemapLocs`, and `canonicalSitemapUrls` to one, three, and two parameters respectively.
- AQ-READABILITY-01 — informational — Cognitive complexity — not measured because no compatible Sonar cognitive-complexity analyzer is installed; `eslint-plugin-sonarjs` is the smallest optional analyzer. Maximum measured lexical nesting in new finalizer/probe code is two, below the depth-four threshold.
- AQ-DRY-01 — informational — Duplication/maintainability — duplicate-line density and Visual Studio MI were not measured because `jscpd`/Halstead inputs are not present. Manual changed-surface review found no qualifying 100-token/10-line clone: the finalizer reader is imported by the local verifier, Check 26 is reused by deploy prep, and the duplicate setup project-config producer was deleted. `jscpd` plus a Halstead-capable analyzer are the smallest optional measurements.
- AQ-DEAD-CODE-01 — high resolved — the unreferenced `prune-sitemap-noindex.js::{ selfTest }` export is removed; the self-test remains reachable only through the intentional `--self-test` CLI lane.
- AQ-AGENT-MARKDOWN-01 — informational — Agent Markdown — changed skill bodies remain below 500 lines, headings remain ordered, identifiers and machine-parsed catalog rows are preserved, and the always-loaded SEO snapshot was updated byte-for-byte with its source. No new always-loaded file or contradictory contract was introduced; the longer pre-existing references were not expanded materially.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget is declared. Focused verification completed in about two seconds (75 deploy tests in 1.04 s and 19 setup tests in 0.43 s); the finalizer bounds each HTML head read to 256 KiB, the probe bounds retries to three attempts, and the hot-loop scan found no unbounded nested recomputation.

Verification result: all implementation-focused suites, hook typecheck/self-tests, skill/docs/schema scanners, and `git diff --check` pass. The aggregate `framework:verify` command reaches an unrelated stale hook-parity fixture after its self-test chain: `write_to_invalid_spec_path_blocked` expects the former BLOCK result while the live unmatched `.spec` policy returns the current advisory ALLOW result. The same parity failure reproduces standalone and no changed implementation surface participates in that decision.

## Addendum Log

- 2026-07-17: Scaffold created at seed import.
- 2026-07-17: Implementation synthesis from both consultant positions and rebuttals: `.cjs` finalizer format (Codex) under the kit `pattern-` naming convention (Claude); single-sourced indexability reader replacing the gate-as-backstop posture; environment-check migration step plus architecture Check 26; typed `worker.artifact_authority` limited to machine-checked fields with preflight proof; strict dual-root probe with bounded retries and the six-code split; finalizer-before-probe ordering; retained `prune-sitemap-noindex.js` path as the thin CLI.
- 2026-07-17: Implementation completed with the portable finalizer, Check 26, prep-owned authority proof, strict served-sitemap taxonomy/evidence, setup producer removal, documentation/index alignment, focused verification, and advisory quality measurements; aggregate verification retains the unrelated stale unmatched-`.spec` parity expectation noted above.
- 2026-07-17: Contract review by Claude (Claude Fable 5): one required fix (finalizer `replaceContainerEntries` dropped the ported replacer-function guard against `$`-substitution corruption), seven advisory items (one new: unused `selfTest` export), suites re-verified green from the worktree; issue moved C-ready -> C-fix.
- 2026-07-17: Contract review by Codex (GPT-5 Codex session): three required fixes added (unbounded Check 26 hook proof, malformed-XML false success, stale grounding capture); eight advisory items recorded, with cognitive complexity, duplicate density, and maintainability index not measured; composed issue state held at C-fix.
- 2026-07-17: Review repair pass implemented all Claude/Codex required findings and every operator-promoted high/medium advisory: replacer callback plus literal-token regression, AST-bound Check 26 proof and negative fixtures, strict root/chunk XML validation, current grounding capture, unused-export removal, self-test/Check 26 extraction, finalizer path split, typed probe contexts, and on-disk authority fixtures. Focused finalizer, sitemap-shape, and 75-case deploy suites pass; independent QA remains pending.
- 2026-07-17: Independent QA cleared every required repair and promoted high/medium remedy; finalizer, sitemap-shape, and 75/75 deploy tests pass, including representative `defineConfig` integration acceptance and decoy exported-config rejection. Aggregate `framework:verify` remains unchecked only for the documented unrelated stale `write_to_invalid_spec_path_blocked` hook-parity expectation; ready for C-ready lifecycle advance.
- 2026-07-17: Re-check by Codex (GPT-5 Codex session) found no required findings and marked the issue merge-ready at C-ready; four advisory disclosures remain (residual pre-existing main complexity, no timing budget, cognitive complexity not measured, and duplication/MI not measured).
- 2026-07-17: Re-check by Claude (Claude Fable 5): verified the replacer-function repair and the full e4173eee repair pass against the diff (AST-bound Check 26, strict XML validation, grounding refresh, promoted advisory remedies); re-ran finalizer/sitemap-shape self-tests and 94/94 deploy+setup tests green from the worktree. No required finding remains; three advisory items resolved, one reduced; merge-ready recorded at C-ready with no transition.
- 2026-07-17: Confirmation review by Claude (Claude Fable 5): no peer writes since the prior re-check; spot-verified the kit replacer form live and re-ran finalizer self-tests plus 94/94 deploy+setup tests green. Merge-ready verdict stands at C-ready; no transition; four advisory disclosures remain open.
- 2026-07-17: D-merge approved by the operator; Codex terminal approval preserved the clean review verdict and queued lifecycle advancement without merging, pushing, rebasing, or cleanup.
