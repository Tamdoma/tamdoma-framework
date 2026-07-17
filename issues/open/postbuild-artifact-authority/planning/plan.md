# Planning Brief

Seed: `issues/open/postbuild-artifact-authority.md`
Issue root: `issues/open/postbuild-artifact-authority/`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

Requested change: Make post-deploy verification assert against the artifact that actually shipped, and make the framework declare which artifact its post-build steps are authoritative over.
Outcome sought: The deploy skill's sitemap liveness check passes on both legitimate emitted sitemap shapes by resolving the served shape, fails with a diagnostic naming the real condition, and the build skill's post-build gates either cover the deployed artifact or state that they do not.
Why this matters now: A real deployment halted with `SITEMAP_HOST_MISMATCH` on a successful deploy because the probe hardcodes the post-prune flat filename that a rebuild-from-source platform can never serve; the same authority hole silently voids the noindex-exclusion guarantee on such deployments.
Constraints and exclusions: No hardcoded-filename swap; no 404 tolerance or silent skip; no requirement to commit `dist/`; app-local remediation out of scope.
Decision trigger: Planning settled artifact authority first (canonical build closure), then specified the probe and gate fixes downstream of it. All forks are resolved; the trigger to advance is operator approval of this synthesis.

## Observed Symptom

The deploy skill's `verifyDeployedSitemap` requests a hardcoded `/sitemap.xml` against the deployed origin and halts `SITEMAP_HOST_MISMATCH` on any non-200 (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:314-320`). On a deployment whose platform rebuilds from source, the served sitemap has the index shape (`/sitemap-index.xml` + `/sitemap-0.xml`), `/sitemap.xml` is 404, and the halt names host mismatch for a filename mismatch. The probed flat name is produced by two mechanisms: the `single-sitemap-output` `astro:build:done` hook in the generated config (rebuild-safe) and the noindex prune's single-chunk collapse (`.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js:121-125`) — the latter a local `dist/` mutation a source rebuild discards.

## Expected Behavior

Post-deploy verification resolves the served sitemap shape (flat or index) from the deployed origin and verifies the URLs it actually references, without hardcoding either filename. A failing check reports the condition that actually failed. The framework declares artifact authority as an executable condition — the canonical build closure — and every post-build `dist/` mutation is either inside that closure or explicitly stated as outside it.

## Violated Intent

A deploy liveness check exists to prove that what is live is correct; this one proves the live artifact matches a local-only post-processing shape the deploy path may structurally not preserve. The build skill's `SITEMAP_NOINDEX_LISTED` gate carries the same defect with higher stakes: it verifies the pruned local `dist/`, which on rebuild-from-source deployments is not what ships, so the documented noindex-exclusion guarantee (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md:239-249`) and the enforced one cover different artifacts.

## Broken Systemic Contract

There is no shared contract for which artifact is authoritative between the skill that builds and post-processes and the skill that verifies what is live. The build skill treats local `dist/` as the artifact and mutates it post-build; the deploy skill treats the remote origin as the artifact but asserts the local post-mutation shape against it. The framework's own primary deploy lane is rebuild-from-source (`runBringUp` triggers a Workers Build from the consumer repo and verifies its output), so the stranded post-build prune is inert on the framework's own path, not only on hypothetical external platforms. Because the emitted shape is conditional (flat after a collapse, index otherwise), no single hardcoded probe name is correct — swapping names relocates the failure instead of removing it.

## Scope

- The deploy skill's hardcoded sitemap path in `verifyDeployedSitemap` and its use of `SITEMAP_HOST_MISMATCH` for non-host conditions (missing file, empty sitemap, malformed entry, retrieval failure, dual-artifact ambiguity).
- The build skill's post-build `dist/` mutations (the noindex prune, including its single-chunk collapse) and their absence from the canonical build closure.
- The build skill's post-build verification gates (`SITEMAP_NOINDEX_LISTED`, `sitemap-shape`) and the proof each actually provides.
- The artifact-authority declaration: the canonical build closure recorded in the deploy contract next to `build_command` and `output_dir`.
- Operator-locked width: the authority declaration covers every post-build `dist/` mutation in the build skill lane, enumerated and classified — not only the sitemap prune.
- Rollout for existing consumers whose generated `astro.config.mjs` predates the finalizer migration.

## Non-Goals

- No hardcoded swap of `/sitemap.xml` for `/sitemap-index.xml` — correct only for one topology, breaks the other.
- No probe tolerance of 404, no skip-on-missing, no silent fallback — the check must still fail loudly, just for the right reason.
- No requirement that consumers commit `dist/` — a consumer deployment choice, not a framework contract.
- App-local remediation, including any one consumer's build-platform choice, is out of scope.
- No robots.txt-based sitemap discovery — the SEO guidance emits a fixed `Sitemap: .../sitemap.xml` line, so consulting it would import the same shape assumption into a second file (`seo-structured-data.md`, Robots.txt section).
- No parallel hand-maintained `sitemap({ filter })` exclusion list — rendered robots meta stays the single noindex declaration.
- No automatic consumer-config propagation via `admin-apply-framework-update` — that skill reconciles orchestrator state only and never modifies completed deliverables (`admin-apply-framework-update/SKILL.md`, Purpose).

## Deliverables

- The canonical-build-closure authority contract, declared in the deploy contract surfaces next to `build_command` / `output_dir`, with the post-build mutator enumeration and classification.
- A kit-owned, consumer-local sitemap-finalization module (noindex prune + single collapse owner) invoked from the generated config's `astro:build:done` hook; the Phase 15 skill-side prune invocation removed; the skill-side CLI/self-test rewrapped around the same implementation.
- A shape-resolving deploy sitemap probe with the strict two-candidate status matrix and condition-accurate halt codes registered across all deploy contract surfaces.
- Expanded `SitemapVerification` evidence carrying resolved shape/root, chunk count, leaf-entry count, and expected host as one typed result.
- Reconciled documentation: `seo-structured-data.md` names the finalizer as the contract path; gate docs state what each gate proves; the corrected topology description.
- An explicit existing-consumer migration path with a verifier that fails when the config/finalizer pair is stale or incomplete.

## Inputs Reviewed

- Seed report: `issues/open/postbuild-artifact-authority.md` (imported; path recorded as lifecycle `seed_path`).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`): independent positions plus two rebuttal rounds (round 2 operator-requested).
- Live surfaces: `deploy-core.ts` (`runBringUp`, `verifyDeployedSitemap`), `prune-sitemap-noindex.js`, `verify-sitemap.js`, `pattern-astro-config-template.mjs`, `halt-codes.ts`, `contracts.ts`, `deploy-error.schema.json`, `verification-gates.md`, `seo-structured-data.md`, `whole-skill-default.md` Phase 15, `admin-apply-framework-update/SKILL.md`, `package.json` verification chain.
- Configured grounding: `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`.

## Findings

- Probe contract confirmed live: hardcoded `/sitemap.xml`, all four failure branches halt `SITEMAP_HOST_MISMATCH` including plain non-200 (`deploy-core.ts:314-345`).
- The framework's own deploy lane is rebuild-from-source: `runBringUp`'s local `wrangler deploy` (`deploy-core.ts:517`) is a bootstrap that establishes the Worker; the lane then creates Workers Build triggers with `config.worker.build_command` (`deploy-core.ts:527-539`), triggers the production build, polls it to success (halting `BUILD_POLL_FAILED` otherwise, `deploy-core.ts:558-561`), and only then runs `verifyDeployedSitemap` (`deploy-core.ts:563`). The artifact the probe verifies is the triggered source rebuild's output. This corrects the pre-synthesis Finding that described the lane as upload-local-dist.
- Sitemap shape is not topology-sensitive by itself: the `single-sitemap-output` integration collapses a one-chunk sitemap at `astro:build:done` inside the generated config (`pattern-astro-config-template.mjs:56-69`), so any rebuild reproduces it. Only the noindex prune is stranded: Phase 15 invokes it as a separate skill-side command after `npm run build` (`whole-skill-default.md:1327-1334`).
- Post-build `dist/` mutator inventory (operator-locked full enumeration): (1) `single-sitemap-output` hook — build-time, rebuild-safe, keep; (2) noindex prune (route removal, empty-chunk deletion, index rewrite, single-chunk collapse) — post-build CLI, topology-sensitive, migrate. Bounded search across the build kit, Phase 15/verification subroutines, and non-fixture build scripts found no other `dist/` writer; registered verification scripts read `dist/` without mutating it.
- Prune collapse confirmed live: single remaining chunk renamed to `sitemap.xml`, index deleted, unconditionally (`prune-sitemap-noindex.js:121-125`); its fixtures model both shapes.
- The prune script is not importable as-is from a consumer config: it requires framework-side `../../_shared/libraries/meta-slice` and `./sitemap-slice` and unconditionally calls `process.exit(...)` at module load (`prune-sitemap-noindex.js:189-194`), and the framework's `.claude/skills/` tree is not part of a consumer checkout during a Workers Build. A source-build-safe core must be extracted.
- Local gate vocabulary already models the two-shape reality and the ambiguity condition: `verify-sitemap.js` rejects flat-plus-index as `SITEMAP_MULTIPLE_ARTIFACTS` (`verify-sitemap.js:82-83`); `sitemap-slice.js` carries `SITEMAP_MISSING` / `SITEMAP_EMPTY` / `SITEMAP_MALFORMED`.
- The deploy halt-code contract is registered across multiple surfaces that must change together: `halt-codes.ts::HALT_CODES` typed union, `deploy-error.schema.json`, the quickref, reference-index wording, and tests. Successful-probe evidence is currently one `sitemap_url` plus an entry count (`contracts.ts::SitemapVerification`).
- `admin-apply-framework-update` reconciles orchestrator state with allowlisted body-only repairs and never modifies completed deliverables (`admin-apply-framework-update/SKILL.md`), so it cannot propagate the finalizer to existing consumers; the generated config is a setup-time read/adapt/write artifact (`dev-build-astro/kit/README.md`, Template Adaptation Process).
- `package.json` registers `test:sitemap-shape` in `framework:verify`, so the framework's own verification chain already models the two-shape reality the probe ignores.

## Judge Synthesis

Both consultants converged after two rebuttal rounds; the synthesis adopts each side where the live code favored it. Codex's canonical-build-closure framing won Fork A outright — Claude's wrangler-lane-only posture rested on a misread of `runBringUp` and was withdrawn once the triggered-source-build sequence was verified. Codex's strict two-candidate probe matrix won Fork D — Claude's flat-first ordering and later secondary-status leniency both admitted masking failures, and the strictness is safe because Workers static assets 404 deterministically. Claude's physical-closure requirement won the load-bearing detail of Fork B — Codex's "reuse `pruneProject` from the hook" was not executable because the module is not in the consumer checkout and not importable (framework-side requires, `process.exit` at load); Codex then adopted the sibling-module materialization form and contributed the extraction requirement plus the rollout correction (no automatic propagation via the framework updater). Neither position survived intact; the merged plan is stronger than either.

## Decision

All planning forks are resolved; none requires a user choice.

- **Fork A — Topology posture: canonical build closure (Codex's framing, adopted by both).** Artifact authority is an executable condition, not a topology whitelist: the supported build command must run every relied-upon output mutation, and the deploy publishes that command's `output_dir`. Upload-local-output and rebuild-from-source both qualify iff they deploy the closure's output; a build command that omits required finalization fails configuration/preflight rather than receiving a success-shaped warning. The declaration lives in the deploy contract next to `build_command` and `output_dir` (`project-deploy.schema.json#worker`, `deploy-core.ts::projectConfigFromPrep`), where both skills' docs can cite it.
- **Fork B — Prune fate: migrate into the build closure via a kit-owned, consumer-local finalizer module.** Extract a source-build-safe core from `prune-sitemap-noindex.js` (no framework-side imports, no load-time `process.exit`) into one kit-owned sitemap-finalization module. Setup materializes it into the consumer project alongside the generated `astro.config.mjs` (per the kit's read/adapt/write convention), and the config's `astro:build:done` hook imports it — replacing and absorbing the existing `single-sitemap-output` collapse so there is exactly one collapse owner. The separate Phase 15 prune invocation is removed. The skill-side CLI wrapper and its fixture suite (`flat-prune`, `flat-noop`, `multifile-prune`, `multifile-collapse`) become thin callers of the same implementation — one algorithm, one authoritative invocation path. Rendered robots meta remains the single noindex declaration. `sitemap-shape` and `SITEMAP_NOINDEX_LISTED` remain blocking readers of the finalized output; their remediation prose points at the finalizer/config, not a manual re-run. The exact consumer filename is an implementation-phase detail; the structural requirement (consumer-local, source-build-visible, copied together with its config import) is settled here.
- **Fork D — Probe mechanics: strict two-candidate resolution with condition-accurate codes.** The probe observes both root candidates (`/sitemap.xml`, `/sitemap-index.xml`) from the deployed base URL. Exactly one `200` paired with one `404` resolves the shape. Two `200`s halt `SITEMAP_MULTIPLE_ARTIFACTS` (name shared with the local gate). Two `404`s halt `SITEMAP_MISSING`. Any other status combination halts with a remote-only HTTP-retrieval code carrying the response context. A resolved flat root must parse as a non-empty urlset; a resolved index must parse as a non-empty sitemap index. For index output: validate each index `<loc>` as an absolute canonical-host URL, fetch each chunk by its pathname from the already-verified deployed base (`workers_dev_url` during bring-up, preserving pre-cutover correctness), and validate every leaf `<loc>` host. `SITEMAP_HOST_MISMATCH` is reserved for a syntactically valid absolute location whose host is genuinely wrong. Shared build-side names (`SITEMAP_MISSING`, `SITEMAP_EMPTY`, `SITEMAP_MALFORMED`, `SITEMAP_MULTIPLE_ARTIFACTS`) are reused where semantics match; remote-only codes are added where the local reader has no equivalent condition. The probe fetches only the roots and index-referenced chunks — never per-page URLs — with existing timeout/retry discipline.
- **Operator-locked (inherited, unchanged):** halt-code split into distinct condition-accurate codes across all registered contract surfaces; full post-build mutator enumeration (recorded in Findings).
- **Rollout:** existing consumers are migrated explicitly — a named migration step regenerates or patches the config/finalizer pair, and a verifier fails loudly when the pair is stale or incomplete. `admin-apply-framework-update` is not the propagation mechanism.

## Detailed Checklist

- [ ] Workstream 1 — Artifact authority contract
  - [ ] Author the canonical-build-closure declaration in the deploy contract surfaces next to `build_command` / `output_dir` (`project-deploy.schema.json#worker`; wording cited from both skills' docs).
  - [ ] Record the support conditions: upload-local-output deploys the closure's `output_dir` post-closure; rebuild-from-source runs the same closure from source; a build command omitting required finalization fails preflight/configuration.
  - [ ] Record the mutator enumeration and classification (finalizer hook: in-closure; legacy prune CLI: removed/rewrapped) in the authority declaration.
  - [ ] Correct the topology description wherever the docs describe the deploy lane as upload-local (bootstrap deploy vs. triggered production source build).
- [ ] Workstream 2 — Finalizer migration (Fork B)
  - [ ] Extract the source-build-safe prune core from `prune-sitemap-noindex.js`: no `../../_shared` imports, no load-time `process.exit`, pure callable unit.
  - [ ] Create the kit-owned finalization module; wire setup (Phase 2) to materialize it into the consumer project with the generated `astro.config.mjs`.
  - [ ] Replace the `single-sitemap-output` hook body in `pattern-astro-config-template.mjs` with an import of the finalizer; exactly one collapse owner.
  - [ ] Remove the Phase 15 prune invocation from `whole-skill-default.md:1327-1334`; rewrap the skill-side CLI/self-test as a thin caller of the same core; keep all four prune fixtures passing against it.
  - [ ] Rewrite `seo-structured-data.md:239-249` so the documented contract path names the finalizer; keep the `sitemap({ filter })` hand-edit prohibition and rendered robots meta as the single noindex source.
  - [ ] Update `verification-gates.md` remediation rows (`:335`) to point at the finalizer/config; state what `sitemap-shape` and `SITEMAP_NOINDEX_LISTED` prove (closure output, not production directly).
- [ ] Workstream 3 — Deploy probe fix (Fork D)
  - [ ] Rework `verifyDeployedSitemap` (`deploy-core.ts:313`): observe both root candidates; strict status matrix (one 200 + one 404 resolves; 200+200 → `SITEMAP_MULTIPLE_ARTIFACTS`; 404+404 → `SITEMAP_MISSING`; other statuses → remote-only retrieval code with response context).
  - [ ] Index path: validate index `<loc>` hosts against canonical host; fetch chunks by pathname from the deployed base URL; validate every leaf `<loc>` host; `SITEMAP_HOST_MISMATCH` only for true host mismatches.
  - [ ] Register new codes across all surfaces in one change: `halt-codes.ts::HALT_CODES`, `deploy-error.schema.json#error_code`, quickref, reference-index wording, tests; sweep for `SITEMAP_HOST_MISMATCH` consumers keying on non-host conditions.
  - [ ] Expand `contracts.ts::SitemapVerification` to one typed result: resolved shape, resolved root URL, chunk count, leaf-entry count, expected host — no conditionally-null fields.
- [ ] Workstream 4 — Rollout and migration
  - [ ] Define the explicit existing-consumer migration step for the config/finalizer pair (regenerate or patch; named lane, not the framework updater).
  - [ ] Add/extend a verifier that fails when a consumer's config/finalizer pair is stale or incomplete, so unmigrated consumers halt loudly instead of silently losing the noindex guarantee.
- [ ] Verification and regression
  - [ ] Probe fixtures: flat success, indexed success with chunks, both roots 404 (missing), both roots 200 (multiple artifacts), non-404 HTTP failure, empty urlset, malformed XML, relative `<loc>`, wrong index host, wrong leaf host, chunk fetch failure.
  - [ ] Prune/finalizer fixtures (`flat-prune`, `flat-noop`, `multifile-prune`, `multifile-collapse`) pass against the extracted core.
  - [ ] `sitemap-shape` gate expectations stay consistent with the finalized shape contract; `bun run framework:verify` green including `test:sitemap-shape`.
- [ ] Preservation constraints
  - [ ] The framework's own bring-up lane (triggered Workers Build → probe) keeps passing after the fix.
  - [ ] Genuine host mismatch still halts; loud failure on absent sitemap in every probed shape is preserved.
  - [ ] Custom `scripts.build` values are not silently overwritten (`environment-check.md`, Step 2B); the authority check verifies the configured command reaches the finalization hook instead.

## Acceptance Criteria

- [ ] Deploy liveness verification passes against both emitted sitemap shapes without hardcoding either filename, resolving the served shape from the deployed origin.
- [ ] A failing sitemap check halts with a distinct condition-accurate code for the condition that actually failed; a missing file is never reported as a host mismatch (operator-locked: split codes, not detail fields).
- [ ] Dual-root ambiguity (both shapes served) halts `SITEMAP_MULTIPLE_ARTIFACTS`; dual absence halts `SITEMAP_MISSING`; other HTTP statuses halt with a remote retrieval code carrying response context.
- [ ] The canonical build closure is declared in the deploy contract, with every post-build `dist/` mutation in the build skill lane enumerated and classified (operator-locked: full enumeration).
- [ ] The noindex-exclusion guarantee holds for the deployed sitemap on any deployment of the closure's output — including the framework's own triggered source build — because the finalizer runs inside `astro:build:done` in the consumer project.
- [ ] No post-build gate claims assurance about an artifact it does not inspect; gate docs state what each gate proves.
- [ ] Successful probe evidence records resolved shape, root, chunk count, leaf count, and expected host as one typed result.
- [ ] Existing consumers have a named migration path, and a stale config/finalizer pair fails verification loudly.

## Constraints And Exclusions

- Do not fix by swapping the hardcoded `/sitemap.xml` for a hardcoded `/sitemap-index.xml`; consumers carrying that swap as a local patch are working around the symptom and it must not be adopted upstream.
- Do not make the probe tolerate a 404, skip on missing sitemap, or fall back silently.
- Do not resolve by requiring `dist/` to be committed.
- App-local remediation is out of scope.
- Do not use robots.txt as sitemap discovery authority.
- Do not introduce a hand-maintained `sitemap({ filter })` list; rendered robots meta remains the single noindex declaration.
- Do not attribute consumer-config propagation to `admin-apply-framework-update`.

## Done Means

The deploy sitemap probe verifies whatever sitemap shape the origin actually serves and names the real failure when it halts; artifact authority is an executable canonical-build-closure condition declared in the deploy contract; the noindex prune runs inside that closure in the consumer project so any supported deployment ships it; and no post-build gate claims assurance about an artifact it does not inspect.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; consulted for build/deploy skill rows (partial: rows matching the two skills and sitemap surfaces; unrelated skill rows omitted).
- `.claude/docs/llm-context.md` - vocabulary source for skill scoping, zones, and issue lifecycle terms.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - live probe contract (`verifyDeployedSitemap`), the bring-up sequence (`runBringUp`: bootstrap deploy, build triggers, triggered production build, poll, probe), and `projectConfigFromPrep`.
- `.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js` - live prune mutation, single-chunk collapse, framework-side requires and load-time `process.exit` (non-importability evidence), two-shape fixture model.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` - local gate's `SITEMAP_MULTIPLE_ARTIFACTS` ambiguity rejection (`verifyDist`).
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` - the `single-sitemap-output` `astro:build:done` hook, the rebuild-safe mutation lane the finalizer joins.
- `.claude/skills/dev-build-astro/kit/README.md` - template adaptation (read/adapt/write) convention the finalizer materialization follows.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` - Phase 15 prune invocation being removed; Phase 2 setup lane for materialization.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` - post-build gate registration and `SITEMAP_NOINDEX_LISTED` remediation lane.
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` - Step 2B custom-`scripts.build` preservation rule constraining the authority check.
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` - documented noindex-exclusion contract, `sitemap({ filter })` prohibition, fixed robots.txt `Sitemap:` line.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - typed `HALT_CODES` union receiving the split.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - `SitemapVerification` evidence contract being expanded.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - `error_code` schema surface for the split.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - `worker.build_command` / `output_dir` contract home for the closure declaration.
- `.claude/skills/admin-apply-framework-update/SKILL.md` - state-only reconciliation scope disqualifying it as the rollout mechanism.
- `package.json` - `test:sitemap-shape` registration in the `framework:verify` chain.

## Doc/Code Tensions

- Resolved at synthesis: the pre-synthesis Finding "the deploy skill's own lane ships via `npx wrangler deploy` of the local project" misread `runBringUp` — the local deploy at `deploy-core.ts:517` is a bootstrap; the verified artifact is the triggered Workers Build's output (`deploy-core.ts:527-563`, confirmed by both consultants). The brief now records the lane as rebuild-from-source.
- Resolved at synthesis: the seed's "framework supports both topologies" and the import-time counter-reading are both superseded by the canonical-build-closure decision — support is an executable condition, not a topology list.
- Confirmed, repair planned: the deploy probe hardcodes one shape while the prune script and `sitemap-shape` self-test model two (`deploy-core.ts:314` confirmed; `prune-sitemap-noindex.js:121-125` confirmed) — closed by Fork D.
- Confirmed, repair planned: `seo-structured-data.md:239-249` documents a noindex guarantee whose enforcing mutation is outside the build closure; the doc's designation of `prune-sitemap-noindex.js` as the contract path (`:243-247`) is rewritten by Fork B to name the finalizer, preserving the `sitemap({ filter })` hand-edit prohibition.
- Newly confirmed at synthesis: `prune-sitemap-noindex.js` cannot be imported from a consumer config as-is — framework-side requires plus unconditional `process.exit` at load (`prune-sitemap-noindex.js:189-194`); the extraction requirement in Fork B is grounded, not stylistic.
- Newly confirmed at synthesis: `admin-apply-framework-update` never modifies completed deliverables (state-only reconciliation), so consumer-config rollout needs its own migration lane; naming the updater would have been an ungrounded authority claim.
- Terminology resolved per seed grounding: the defect is post-build artifact authority, not "the wrong sitemap URL".

## Addendum Log

- 2026-07-17: Imported from portable seed `issues/open/postbuild-artifact-authority.md`; single-issue import (workstreams are acceptance-coupled through the Fork A authority decision, so no series split).
- 2026-07-17: Planning grill round 1 — operator locked the halt-code split and full post-build enumeration, and deferred topology posture and prune fate to the consultants.
- 2026-07-17: Planning synthesis after two rebuttal rounds (round 2 operator-requested): Fork A settled as canonical build closure; Fork B settled as kit-owned consumer-local finalizer in `astro:build:done` with the Phase 15 invocation removed; Fork D settled as strict two-candidate probe resolution with condition-accurate halt codes; rollout assigned to an explicit migration lane, not the framework updater.
