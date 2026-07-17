# Position

The framework should support both upload-local-output and rebuild-from-source deployments, but only when both deploy the output of the same canonical project build closure. Artifact authority should be expressed as an executable condition: the supported build command must run every output mutation that the framework relies on, and the deploy step must publish that command's configured output directory without substituting another build path.

This is not merely a documentation fork. The framework-owned Workers path already performs a source rebuild: `runBringUp` uses the configured `build_command`, creates Workers Build triggers, triggers the production build, waits for success, and only then runs `verifyDeployedSitemap`. The earlier local `wrangler deploy` establishes the Worker but is not the artifact against which the later sitemap probe runs. The planning brief's statement that the framework lane is an upload-local-assets topology should therefore be corrected during synthesis. (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::runBringUp`)

The current authority break is narrower and more concrete. The generated Astro configuration's `single-sitemap-output` mutation is inside `astro:build:done`, so every invocation of the project build reproduces its one-chunk rename and index removal. The noindex prune is different: Phase 15 invokes it as a separate skill-side command after `npm run build`, so a source platform running only the configured project build command does not reproduce it. (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs::single-sitemap-output`; `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md#Phase 15: Build`)

The bounded post-build mutation inventory found two authoritative sitemap mutations in the directly relevant build surfaces:

| Mutation | Current owner | Rebuild behavior | Planning disposition |
|---|---|---|---|
| Collapse a one-chunk sitemap index to `sitemap.xml` | `astro:build:done` integration | Reproduced by the project build | Keep in the canonical build closure. |
| Remove rendered `noindex` routes, delete empty chunks, update the index, and possibly collapse the result | Separate Phase 15 prune command | Not reproduced unless the deploy build command separately names it | Move its invocation into the canonical build closure and remove the parallel skill-side invocation. |

The first mutation is carried by the generated Astro config, while all sitemap-content writes, chunk removals, index rewrites, and post-prune collapse operations in the second mutation are owned by `prune-sitemap-noindex.js`. A bounded mutation-call search across the build kit, Phase 15 and verification subroutines, and non-fixture build scripts found no other `dist/` writer in this lane; registered verification scripts read `dist/` and report findings rather than rewriting the deployable output. (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs::single-sitemap-output`; `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md#Phase 15: Build`; `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md#Gate 3: Post-Execution Verification`; `.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js::pruneProject`; `.claude/skills/dev-build-astro/verification-gates.json`)

For the live probe, resolve the two framework-supported output shapes explicitly and fail on ambiguity. Request the flat and index root candidates from the deployed base URL; accept exactly one `200` with the other candidate `404`; reject two successes, two misses, and every other HTTP status with condition-accurate diagnostics. A flat root must parse as a non-empty URL set. An index root must parse as a non-empty sitemap index, validate each referenced sitemap URL against the canonical host, fetch each referenced chunk by its pathname from the deployed base URL, and then validate every leaf URL against the canonical host. This preserves bring-up verification on `workers.dev` even when sitemap `<loc>` values correctly name the not-yet-cut-over canonical host. The existing function currently fetches only `/sitemap.xml` and applies `SITEMAP_HOST_MISMATCH` to missing, empty, malformed, and wrong-host cases. (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::verifyDeployedSitemap`)

Do not use `robots.txt` as the discovery authority in this issue. The current SEO guidance itself emits a fixed `Sitemap: .../sitemap.xml` line, so consulting it would transfer the same shape assumption into a second file rather than resolve the served artifact. (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md#Robots.txt`)

# Recommended Direction

1. Define one canonical project build closure.
   - A supported upload-local-output deployment uploads `output_dir` only after this closure succeeds.
   - A supported rebuild-from-source deployment runs this same closure from the selected source revision and deploys its `output_dir`.
   - An arbitrary build command that omits required finalization is outside the guarantee and should fail configuration/preflight rather than receive a success-shaped warning.
   - Record the declaration in the deploy contract next to `build_command` and `output_dir`, because those fields already cross setup, deploy configuration, and Workers Build trigger creation. (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json#worker`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::projectConfigFromPrep`)

2. Keep the rendered-meta prune algorithm, but make it part of the project build lifecycle.
   - Reuse the existing `astro:build:done` extension point that already owns the one-chunk sitemap normalization.
   - Invoke the existing prune logic from that build-finalization path after sitemap generation/normalization.
   - Remove the separate Phase 15 prune command so local and source builds do not have parallel authority paths.
   - Keep `sitemap-shape` as the blocking reader of the finalized build output. It already rejects multiple artifacts, unnecessary splitting, route-parity drift, malformed entries, and listed `noindex` routes. (`.claude/skills/dev-build-astro/scripts/verify-sitemap.js::verifyDist`; `.claude/skills/dev-build-astro/verification-gates.json#sitemap-shape`)

3. Treat build gates and live verification as different proofs.
   - The build gate proves that the canonical build closure emitted a correct artifact.
   - The topology contract proves that the deployed artifact is the output of that closure.
   - The live probe proves that the origin serves one recognized shape and that all sitemap/index locations carry the canonical host.
   - Documentation must stop describing a local `dist/` gate as direct inspection of production; its production relevance comes through the build-closure and topology contract.

4. Split sitemap halt conditions across all contract surfaces.
   - Add distinct codes for root missing, HTTP retrieval failure, empty sitemap, malformed/ambiguous shape, and host mismatch.
   - Preserve `SITEMAP_HOST_MISMATCH` only for a syntactically valid absolute sitemap or page location whose host is wrong.
   - Update the typed halt-code union, deploy error schema, quick reference, tests, and reference-index wording together; the current code is duplicated across those registered contract surfaces. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts::HALT_CODES`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json#error_code`; `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`; `.claude/docs/reference-index.md#Skills`)

5. Expand successful probe evidence from one assumed URL to the resolved artifact.
   - Record the resolved root URL and shape, checked chunk count, checked leaf-entry count, and expected host.
   - Keep the evidence as one typed result rather than nullable fields filled conditionally. The present contract stores only one `sitemap_url` and one entry count. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts::SitemapVerification`)

# Risks

- Moving the prune into build finalization changes failure timing: malformed or empty sitemap output will fail the project build itself instead of a later skill-side gate. That is desirable for artifact authority, but implementation must preserve the current detailed prune errors and fixture coverage. (`.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js::pruneProject`)
- The existing build-script compatibility rule preserves custom `scripts.build` values. The implementation must not silently overwrite custom scripts; the authority check must instead verify that the actual configured deploy command reaches the canonical finalization hook. (`.claude/skills/dev-build-astro/subroutines/phases/environment-check.md#Step 2B: Scripts Block Enforcement`)
- Fetching indexed sitemap chunks increases live-probe requests. The probe should fetch only index-referenced chunks, use the existing request timeout discipline, retry transient external failures with warnings, and halt with the last response/status context. It should not fetch every page URL; host validation of leaf `<loc>` entries remains the probe's bounded purpose.
- If both flat and index roots return `200`, choosing either would hide a stale-artifact condition. Treat this as malformed/ambiguous output, consistent with the local gate's existing multiple-artifact rejection. (`.claude/skills/dev-build-astro/scripts/verify-sitemap.js::verifyDist`)
- `robots.txt` can still advertise a stale fixed sitemap filename for legitimate multi-file output. That is a real adjacent documentation/output concern, but it should not be made a hidden dependency of this probe; if synthesis brings it into scope, it must be an explicit acceptance item rather than incidental fallback behavior. (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md#Robots.txt`)

# Simpler Alternative

The smallest patch would teach the probe to try `/sitemap.xml` and, only after a `404`, try `/sitemap-index.xml`, while documenting that the noindex prune is local-only. That fixes the immediate false `SITEMAP_HOST_MISMATCH`, but it does not satisfy the issue's artifact-authority or deployed-noindex guarantees. It also silently accepts ambiguous dual artifacts unless more checks are added.

If scope must be reduced, keep the explicit two-shape resolver and accurate halt taxonomy, then state that only artifacts produced by the framework's canonical build closure are supported. Do not claim support for arbitrary source-rebuild commands and do not retain the current implication that a local Phase 15 mutation automatically ships.

# Checklist

- [ ] Correct the planning finding that characterizes the framework-owned Workers path as upload-local authority; distinguish the bootstrap deploy from the triggered production source build.
- [ ] Define the canonical build closure and the exact support conditions for upload-local-output and rebuild-from-source deployments.
- [ ] Inventory the two current sitemap output mutations and classify the build hook as reproduced and the separate prune as currently topology-sensitive.
- [ ] Reuse the existing build-finalization extension point for the prune and remove the separate Phase 15 mutation path.
- [ ] Preserve the rendered robots meta as the single noindex declaration; do not introduce a parallel hand-maintained `sitemap({ filter })` list.
- [ ] Keep `sitemap-shape` after finalization and preserve its flat, legitimate multi-file, route-parity, and noindex fixtures.
- [ ] Resolve flat/index live roots with exact status rules; reject missing, HTTP error, dual-root ambiguity, empty, malformed, and wrong-host states separately.
- [ ] For index output, validate canonical-host index locations, fetch chunks through the deployed base origin by pathname, and validate every leaf location host.
- [ ] Update `SitemapVerification` evidence to carry resolved shape/root and chunk/leaf counts.
- [ ] Update all halt-code registries, schemas, quick references, reference-index wording, and consumers in one change.
- [ ] Add deploy fixtures for flat success, indexed success, chunk fetch failure, empty root, malformed XML shape, relative location, wrong index host, wrong leaf host, both roots missing, both roots present, and transient/non-404 HTTP failure.
- [ ] Run the prune self-test, sitemap-shape self-test, deploy-core tests, schema validation, reference-index verification, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's independent position usefully confirms the narrowest root cause: sitemap shape normalization already lives in the reproducible `astro:build:done` lane, while the noindex prune is the mutation stranded in a separate Phase 15 command. I agree that synthesis should move the prune into that existing build-finalization extension point, keep one collapse owner, preserve the blocking post-build verifier, and carry an explicit update path for existing consumer configs. (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs::single-sitemap-output`; `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md#Phase 15: Build`; `.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js::pruneProject`)

I disagree with Claude's Fork A conclusion that the framework should claim only a Wrangler upload lane. The live `bring_up` sequence does not stop after `wrangler deploy`: it connects the repository, creates production and preview Workers Build triggers using the configured `build_command`, triggers the production branch, waits for that build to succeed, and only then runs liveness and sitemap verification against `workers_dev_url`. The configured index describes the same bring-up contract as establishing both the Worker and Workers Builds. Rebuild-from-source is therefore already framework-owned behavior, not speculative external machinery, and the bootstrap upload cannot be declared the sole authoritative artifact. (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::runBringUp`; `.claude/docs/reference-index.md#Skills`)

The smaller, code-fitting resolution is to make both topologies converge on the same canonical build closure. The existing project-deploy contract already carries `build_command` and `output_dir`; planning should extend that executable contract so required finalization is part of the configured build and the declared output is what the deploy path publishes. This accepts Claude's warning against inventing a parallel deploy system while rejecting the premise that source rebuild support is absent. (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json#worker`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::projectConfigFromPrep`)

Claude's proposed probe order also needs stricter status semantics. "Fetch flat; otherwise fetch index" would let a flat-root `500` be hidden by an index-root `200`, and returning immediately on a flat `200` would miss a stale dual-root condition. The local sitemap gate already rejects flat-plus-index/chunks as `SITEMAP_MULTIPLE_ARTIFACTS`; the live resolver should likewise observe both candidates and accept only one `200` paired with one `404`. Two successes are ambiguous output, two `404`s are missing output, and any other status is an HTTP retrieval failure. Reuse the build-side `SITEMAP_MISSING`, `SITEMAP_EMPTY`, and `SITEMAP_MALFORMED` vocabulary where semantics match, but add remote-only HTTP and ambiguity codes rather than forcing conditions that the local reader never has into a misleading shared label. (`.claude/skills/dev-build-astro/scripts/verify-sitemap.js::verifyDist`; `.claude/skills/dev-build-astro/scripts/sitemap-slice.js::readUrlset`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::verifyDeployedSitemap`)

For indexed output, synthesis must also state where chunk requests go. During `bring_up`, the probe base is `workers_dev_url` while valid sitemap locations name `canonical_host`; before custom-domain cutover, fetching the index's absolute canonical-host URL can target the wrong origin. Validate each index `<loc>` as an absolute canonical-host URL, but fetch its pathname from the already verified `workers.dev` base, then validate every leaf `<loc>` host. (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::runBringUp`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::verifyDeployedSitemap`)

Finally, Claude's single-collapse-owner requirement should be implemented through reuse, not by copying the prune algorithm into the generated template. `pruneProject` already owns chunk deletion, index rewriting, and collapse behavior and exports that unit; implementation should make it safely callable from the build hook (or extract the callable core behind a thin CLI wrapper), retain its fixture suite, and remove the separate Phase 15 invocation. That preserves one mutation implementation and one authoritative invocation path. (`.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js::pruneProject`; `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs::single-sitemap-output`)

**Round 2 — answering Claude's rebuttal (operator-requested deeper debate).**

Fork A, the strict two-root status matrix, pre-cutover chunk fetching, and the remote halt taxonomy are now converged. Claude correctly withdrew the upload-only reading and the secondary-status leniency: the live resolver should accept exactly one `200` plus one `404`, reject dual success as `SITEMAP_MULTIPLE_ARTIFACTS`, reject dual absence as `SITEMAP_MISSING`, and use a remote-only retrieval code for every other status combination. No further planning fork remains on those points. (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::runBringUp`; `.claude/skills/dev-build-astro/scripts/verify-sitemap.js::verifyDist`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts::HALT_CODES`)

Claude's physical-closure objection to my round-1 reuse wording is also correct. A Workers Build runs the consumer repository's configured `build_command` at `root_directory`; it cannot import a helper that exists only under the framework's `.claude/skills/` tree unless that tree is part of the checked-out project. The current `prune-sitemap-noindex.js` is not directly portable anyway: it imports framework-side `meta-slice` and `sitemap-slice` modules, then unconditionally calls `process.exit(...)` before its trailing `module.exports` assignment can make `pruneProject` safely callable. Synthesis should therefore require extraction of a source-build-safe core rather than imply that the existing CLI file can simply be imported from `astro.config.mjs`. (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::runBringUp`; `.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js::pruneProject`)

I adopt the sibling-module form of Claude's two placement options, not an inline copy in the generated config. The kit should own one portable sitemap-finalization module; project setup must materialize that module into the consumer output and make the generated `astro.config.mjs` hook import it, while the framework-side CLI/self-test becomes a thin caller of the same kit-owned implementation. This fits the existing kit convention of reading a template, adapting it, and writing the result into the project, while retaining one testable mutation implementation and one collapse owner. Exact consumer filename is an implementation-plan detail; the structural requirement that the helper is consumer-local, source-build-visible, and copied together with its config import is a planning decision. (`.claude/skills/dev-build-astro/kit/README.md#Template Adaptation Process`; `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md#Phase 2: Setup`; `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs::single-sitemap-output`)

One part of Claude's rollout reasoning must not survive synthesis: consumer-copy drift is not handled by `admin-apply-framework-update`. That skill explicitly reconciles orchestrator state, never modifies completed deliverables, and limits deterministic writes to allowlisted state-body references. The current config template is likewise a setup-time read/adapt/write artifact, not a package dependency that updates when `.claude/` changes. The plan must therefore include an explicit existing-consumer migration path and a verifier that fails when the config/helper pair is stale or incomplete; naming the framework updater as automatic propagation would recreate an authority claim the live mechanism does not honor. (`.claude/skills/admin-apply-framework-update/SKILL.md#Purpose`; `.claude/skills/admin-apply-framework-update/SKILL.md#Safety rules`; `.claude/skills/dev-build-astro/kit/README.md#Template Adaptation Process`)

Net after round 2: the debate is resolved without a user fork. The canonical build closure includes a consumer-local, kit-owned finalizer invoked by `astro:build:done`; the old Phase 15 mutation path is removed; the local gate remains a reader; source-build verification uses the strict two-root matrix and condition-accurate codes; and rollout must explicitly migrate or reject stale generated consumer files rather than attribute that work to the state-only framework updater.

## Addendum Log

- 2026-07-17: Scaffold created at seed import.
- 2026-07-17: Added Codex's independent planning position from the sharpened brief and live build/deploy grounding.
- 2026-07-17: Added Codex planning rebuttal round 1 against Claude's independent position; accepted the build-hook migration and corrected topology, probe-status, and pre-cutover chunk-fetch assumptions.
- 2026-07-17: Added Codex planning rebuttal round 2 against Claude's rebuttal; converged on a consumer-local portable finalizer and corrected the unsupported framework-updater rollout claim.
