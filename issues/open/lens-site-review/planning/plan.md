# Planning Brief

Seed: `issues/open/lens-site-review.md` (portable seed import)
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- **Requested change:** A supported framework path to run a Lens annotation round against the built, deployment-ready, root-absolute multi-page site — served on its `workers.dev` staging host with the widget injected at serve time and a review link minted at the host root — for internal-team review and a final client change-request pass before go-live.
- **Outcome sought:** The operator never has to leave the framework skills to hand-assemble a serving Worker and manually mint a review link just to get annotations on the real site; the round is a first-class orchestrated blueprint phase.
- **Why this matters now:** A real consumer project (`local-business-website`) hit this at staging: build complete, render-verify and seo-validation passed, site on a `workers.dev` staging URL — and no supported way to run the review round the client actually signs off on.
- **Constraints and exclusions:** The design-phase mockup review loop stays unchanged (subpath serving + `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` gate are load-bearing for multi-client hosting); the widget stays serve-time-injected, never in site source; no consumer-app remediation.
- **Decision trigger:** Resolved — the framework owner recorded decision (0) as **in-scope** during the planning grill (2026-07-23): post-build Lens review is a supported framework capability and a first-class blueprint phase.

## Observed Symptom

There is no supported way to run a Lens annotation round against a built multi-page site. Two independent hard failures:

1. The built-site host can never become a Lens target: `ensure-domain` registers `partner.mockupHost` unconditionally (`integrations/lens/commands/ensure-domain.ts:56`), and review-link minting fails `START_URL_NOT_ALLOWED` for any start URL off the project's allowed hosts (`integrations/lens/commands/ensure-review-link.ts:65`).
2. The publish path rejects a built site's shape: it serves review content under `/<client-slug>/` and its upload pre-validation raises `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` on single-slash root-absolute references — which a built Astro site is made of (`/_astro/…`, `/services/…`, `/images/…`; thousands in a real site).

The seeding operator had to hand-assemble a serve-at-host-root Worker plus a manual review-link mint outside the framework.

## Expected Behavior

A post-build client-review blueprint phase — placed after `analytics-apply-execute` and immediately before `deployment-go-live`, inside the operator-locked bringup→go-live window and before the real domain is added — runs a full Lens annotation loop against the built site on its `workers.dev` staging host: the staging Worker injects the widget at serve time while review mode is on, a sibling integration command registers the staging host as a Lens-allowed host, one review link is minted at the host root, annotations are pulled, fixes are applied to the Astro project with an `applied-annotations-v1` proof round appended, the site is redeployed, closures are confirmed-resolved in Lens, and the loop repeats until the operator relays done. Go-live derives the review-off state from the existing static-only configuration renderer and the untouched verified `dist/` ships.

## Scope

- A built-site Lens review capability spanning four framework surfaces, per the operator-locked decisions:
  - `integrations/lens/`: the exact-domain create-or-find primitive extracted into one shared helper; a sibling host-registration command (`ensure-site-domain --host`) built on it; `ensure-domain` keeps its zero-argument behavior and output contract unchanged; review-link minting at a host root through existing `ensure-review-link` (API-native, confirmed).
  - `dev-lens-connector`: the skill stays general; new site-review subroutines (`connectors/register-site-host`, `connectors/open-site-round`) per framework subroutine rules; `connectors/pull`, `connectors/resolve`, and `connectors/verify-closures` made subject-neutral at the parsed-session/proof boundary; a discriminated site-session review-state variant alongside untouched `lens-review-state-v1` mockup sessions; the review-link invariant rewritten to per-review-subject managed cardinality.
  - `dev-build-astro`: a site-annotation apply/proof subroutine that consumes the pulled snapshot, applies bounded Astro edits, and appends `applied-annotations-v1` proof rounds — the producer the confirmed-resolve arm requires; the annotation fingerprint recipe promoted into one shared helper.
  - `dev-cf-workers-deploy`: a typed review-mode deploy lifecycle — kit-owned injector wrapper (HTML-rewriting at serve time, widget scripts stamped only while review mode is on; non-HTML requests keep the direct static-asset path), review state persisted in `deploy.yaml`, explicit source-persistence contract for toggles, and go-live deriving the off state from the existing static-only renderer before cutover.
- A new post-build client-review blueprint node `site-client-review` in `local-business-website.md`, placed after `analytics-apply-execute` and immediately before `deployment-go-live`, shaped as a full checkpoint loop symmetric with `lens-client-review` (phase 14): annotate ⇄ pull ⇄ fix (explicit earlier-phase dispatch to Astro rework + staging redeploy) ⇄ confirmed resolve, until operator relays done. Phase index/table updated.
- The meta-pattern named by the seed — late phases (Lens review, Workers deploy) assuming design-phase artifact shapes — is **in scope**: one concise artifact-shape-boundary rule added to `.claude/docs/concepts.md` under Phase-Boundary Contract Coverage, plus blocking `## Phase Contracts` rows for the new cross-phase promises.
- Doc reconciliation: `dev-lens-connector` purpose/invariants, `domain-routing.md` scope wording, blueprint prose, and `reference-index.md` rows agree with the expanded scope.

## Non-Goals

- The existing design-phase mockup review loop (`lens-client-review`, phase index 14) — correct for mockups, must keep working unchanged, keeps its node.
- The manual workaround already executed on the seeding project (precedent evidence, not scope).
- The Lens widget runtime and the Lens API service (not framework-repo surfaces).
- Loosening the mockup publish gate to accept root-absolute refs — the fix is a separate root-serving path, not a weakened mockup path.
- Source injection of the widget into `BaseLayout.astro` — considered and rejected in the grill (approved≠shipped rebuild risk, fail-open removal, gate invalidation); the never-in-source invariant stands.
- A second Lens-connector-owned serving Worker in front of staging — rejected in the grill (parallel infrastructure, cross-skill teardown obligation at go-live).
- A new multi-domain review skill, a generalized "all review subjects" abstraction beyond the two-variant session union, or a new top-level artifact home.
- Making `connectors/publish` multi-mode — it stays mockup-only (gallery generation, upload mirroring, prefix safety, and mockup identity round-trip are one job).

## Deliverables

1. Recorded product decision: post-build Lens review is in-scope (this brief).
2. Shared exact-domain helper extracted from `ensure-domain.ts` (POST + typed `DOMAIN_EXISTS` recovery in one home); `ensure-domain` zero-argument behavior and output contract unchanged; sibling command `ensure-site-domain --host` registered in `integrations/lens/config.yaml`, `write-commands.ts`, integration docs, and command tests.
3. `dev-lens-connector` site-review surface: `connectors/register-site-host` and `connectors/open-site-round` subroutines (the latter including a widget-aware identity round-trip: fetch a known built page, confirm content and live widget injection); subject-neutral `pull`/`resolve`/`verify-closures`; discriminated site-session review-state variant (existing `lens-review-state-v1` mockup sessions stay valid unchanged); site review state homed at `/.spec/workspaces/website/deliverables/development/<project>/site-review/`; invariant text rewritten to managed per-review-subject link cardinality; new halt codes in `connector-halt-codes.ts` in lockstep with SKILL.md prose.
4. `dev-build-astro` site-annotation apply/proof subroutine producing `applied-annotations-v1` rounds against build/regression gates; annotation fingerprint recipe promoted from `design-create-mockup/scripts/verify-refine-fixtures.ts` into one pure shared helper used by both mockup verifier and site producer.
5. `dev-cf-workers-deploy` review-mode lifecycle: kit-owned injector wrapper copied byte-equal into the consumer repo with byte-equality verification (sitemap-finalizer/Check-26 precedent); `deploy_action` union and deploy schemas extended with typed review state and `deploy.yaml` evidence; explicit source-persistence contract (when the wrapper enters the repo, how toggles persist before redeploy); go-live derives the static-only off state from `wranglerGoLiveConfigFromProject`, verifies it plus a staging widget-absence probe before the first DNS/custom-domain mutation.
6. New blueprint node `site-client-review` (primary skill `dev-lens-connector`, `checkpoint: true`) after `analytics-apply-execute`, immediately before `deployment-go-live`; loop notation per the existing `4b-r ⇄ 4b-f` precedent; explicit earlier-phase dispatches (Astro apply, redeploy) carrying phase/scope discriminators; phase index/table updated; `## Phase Contracts` rows with named enforcement owners for staging review mode, site annotation proof, redeploy completion, and review-off-before-cutover.
7. Meta-pattern deliverable: one artifact-shape-boundary rule in `.claude/docs/concepts.md` under Phase-Boundary Contract Coverage.
8. Doc reconciliation across `dev-lens-connector` SKILL.md, `domain-routing.md`, blueprint prose, and `reference-index.md` rows for every touched indexed file.

## Inputs Reviewed

- Seed report: `issues/open/lens-site-review.md` (imported; all six grounding anchors re-resolved and confirmed against live surfaces).
- Configured grounding: `issues/config.yaml`, `.claude/docs/reference-index.md` (lens-relevant rows), `.claude/docs/llm-context.md`.
- Live surfaces: `dev-lens-connector` SKILL.md and subroutines, `ensure-domain.ts`, `ensure-review-link.ts`, `resolve.ts`, `closure-proof.ts`, `review-state.schema.json`, `deploy-core.ts`, deploy schemas/contracts, `local-business-website.md` blueprint, `advertising-landing-page.md` (deliverable path precedent), `domain-routing.md`, `concepts.md`.
- Operator answers from the planning grill (three rounds, 2026-07-23), recorded throughout this brief.
- Both consultant positions plus both rebuttal addendums: `planning/claude.md`, `planning/codex.md`.

## Findings

- **All seed contracts confirmed live.** Partner-host hardcode (`ensure-domain.ts:56`), `START_URL_NOT_ALLOWED` (`ensure-review-link.ts:65`), `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` halt semantics and the serve-time-widget invariant (`.claude/skills/dev-lens-connector/SKILL.md`), `lens-client-review` at phase index 14 with no post-build Lens node, and `domain-routing.md` scoping the skill to "mockup review publishing."
- **The confirmed-resolve arm has no site-side producer today.** `resolve` authorizes closure only against a parsed `applied-annotations-v1` manifest (`integrations/lens/closure-proof.ts` — `authorizeClosure`; `commands/closure-proof-input.ts`), and `dev-build-astro`'s generic `targeted/apply-change` emits affected files only — no annotation classification, fingerprint, or proof round. A dedicated site-annotation apply/proof subroutine is a required workstream, not an option.
- **Review state cannot absorb site facts additively.** The current schema hard-requires `client_slug` and `mockup_host` at session top level and the parser hard-rejects any schema id except `lens-review-state-v1` (`review-state.schema.json`; `review-state.ts` — `parseReviewSession`). A discriminated site-session variant that leaves mockup sessions valid unchanged is the only shape that avoids invalidating durable state.
- **The deployer has no Worker to toggle.** The current pipeline emits static-assets-only Wrangler config with no `main`, no asset binding, and no review state; prep writes consumer-repo config before the operator push and bring-up wires Workers Builds to the pushed repository (`deploy-core.ts` — `wranglerConfigFromProject`; `contracts.ts` — `DeployAction`). "Review mode" is therefore a typed deploy-config and lifecycle addition with an explicit source-persistence contract, and each toggle is a config-change deploy (build+deploy latency, minutes not seconds) — never a rebuild of `dist/` inputs, and never an in-memory flag.
- **The off state is derivable, not asserted.** `wranglerGoLiveConfigFromProject` already renders the static-only shape and `runGoLive` carries the confirmed-cutover gate; making that renderer the off-state authority avoids a second passthrough code path (`deploy-core.ts`).
- **One review link per subject is API-native.** `GET /projects/:id/review-links` is list-shaped and `ensure-review-link` reuses by normalized start URL else creates (`ensure-review-link.ts:31-38`; `integrations/lens/README.md:122`). The precise invariant is managed cardinality: the framework never mints a second matching link for a subject; it does not promise deletion of pre-existing external duplicates.
- **Analytics apply does not mutate the reviewed site.** The two analytics-apply phases create/publish GTM/GA4 resources through APIs and write architecture outputs; they do not edit source or `dist/` (`arch-create-analytics-config` SKILL.md; blueprint Phase 6a). Placement after analytics is justified by review completeness — the client reviews the externally activated analytics/consent runtime they will actually experience — not by a source-mutation hazard.
- **Serving-cost posture stated as verifiable shape, not billing promise.** Local code proves today's config is static-assets-only; acceptance verifies HTML-only interception routing/config shape and the absence of any off-state wrapper, and does not encode untested billing behavior.
- **Kit-owned consumer-repo runtime files have a precedent.** The sitemap finalizer ships as a kit file copied byte-equal into the consumer repo with blocking byte-equality + wiring verification (`dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js`, Check 26). The injector wrapper follows the same discipline.
- **Artifact-home convention verified at synthesis.** `deliverables/development/[project]` exists in the landing-pages blueprint; the website blueprint's deliverable paths are uniformly category-shaped (`deliverables/<category>/<type>/[project]/`) and "development" is an established category there. The site-review home is convention-conforming; it is the website blueprint's first development-category deliverable path.

## Judge Synthesis

Both consultants independently reached the same structure (single issue), the same integration shape (extracted shared domain helper + sibling command), the same publish boundary (mockup `publish` untouched), and the same deploy ownership (typed, deploy-owned review mode with go-live as off-authority). The rebuttal round then converged on the real contract gaps: Claude conceded Codex's three heaviest catches (missing closure-proof producer, discriminated session variant, artifact home outside the deployable tree), and Codex conceded Claude's placement slot and kit-injector byte-equality discipline while correcting the placement rationale (analytics apply is API-side, not a source mutation). No fork survived on divergent evidence; every resolution below is adopted on live-surface grounds, not authorship.

- **Structure:** single issue with ordered workstreams (integration → shared review state/proof → deploy review mode → blueprint loop → verification). The series bar fails: files are partly disjoint but runtime and acceptance are not independent; the meta-pattern doc rides as a workstream.
- **Closure proof:** Codex's `dev-build-astro` apply/proof subroutine adopted as a required workstream; "pull/resolve reused as-is" was wrong.
- **Review state:** discriminated site-session variant; `lens-review-state-v1` mockup sessions stay valid unchanged; round helpers shared; site `publish.json` records the verified staging deployment.
- **Artifact home:** Codex's development-deliverables path adopted; Claude's in-deliverable `_lens-review/` would nest review bookkeeping inside the tree Workers Builds deploys from. Convention verified this pass.
- **Placement:** Claude's slot adopted — after `analytics-apply-execute`, immediately before `deployment-go-live` — under Codex's corrected rationale (client reviews the live analytics/consent runtime; no post-signoff mutation claim).
- **Injector protection:** both mechanisms adopted as complementary — typed `deploy.yaml` state answers "what mode is deployed"; byte-equality answers "is the wrapper still the kit's wrapper."
- **Meta-pattern home:** Codex's `concepts.md` placement adopted; it already owns Phase-Boundary Contract Coverage, while `architecture.md` owns layout/ownership and has no phase-contract section.
- **Orchestration depth:** Claude's scope discipline adopted — planning names and owns the cross-phase contract rows in `## Phase Contracts`; the handoff fixture matrix is implementation-planning material.
- **`ensure-domain` constraint restated:** "byte-untouched" was internally contradictory with helper extraction; the binding constraint is zero-argument behavior and output contract unchanged, with one shared exact-domain primitive instead of a duplicated POST/409/GET sequence.

## Decision

Proceed as a **single issue** implementing the built-site Lens review capability across `integrations/lens/`, `dev-lens-connector`, `dev-build-astro`, and `dev-cf-workers-deploy`, plus the `site-client-review` blueprint node after `analytics-apply-execute` and immediately before `deployment-go-live`, the `concepts.md` meta-pattern rule, and full doc reconciliation — exactly as specified in Deliverables and the Detailed Checklist. All planning forks are closed; no user choice remains. Awaiting operator approval to begin implementation planning.

## Detailed Checklist

- [ ] Workstream 1 — Integration surface (`integrations/lens/`):
  - [ ] Extract the exact-domain create-or-find primitive (POST `/domains` + typed `DOMAIN_EXISTS` recovery) from `ensure-domain.ts` into one shared helper; no duplicated API sequence.
  - [ ] `ensure-domain` zero-argument behavior and output contract unchanged (regression-verified; the byte-identity constraint is retired as contradictory with extraction).
  - [ ] New `ensure-site-domain --host <host>` command on the shared helper: `mode: exact` registration on the configured project, idempotent on `DOMAIN_EXISTS`, guarded write with standard acknowledgement flags, error context on failure.
  - [ ] Declared in `integrations/lens/config.yaml` commands, `write-commands.ts` (connector-lane enforcement consumes it), integration docs, and command tests.
  - [ ] Review link at host root through existing `ensure-review-link`; confirm normalized-root start-URL reuse; add a duplicate-match fixture or typed halt for pre-existing external duplicates.
- [ ] Workstream 2 — Review state and connector subroutines (`dev-lens-connector`):
  - [ ] Discriminated site-session variant (`project_id`, `site_host`, root `start_url`, link, active round, round rows); `lens-review-state-v1` mockup sessions parse valid unchanged; shared round helpers and `round-NNN/{publish,annotations,resolve}.json`; site `publish.json` records the verified staging deployment.
  - [ ] Site review `deliverable_dir`: `/.spec/workspaces/website/deliverables/development/<project>/site-review/` with `_lens-review/` beneath.
  - [ ] New subroutines `connectors/register-site-host` (dispatches `ensure-site-domain --host`) and `connectors/open-site-round` (root review link + widget-aware identity round-trip: fetch a known built page, confirm content and live widget injection); SKILL.md subroutine table rows; handoff schema variants extended.
  - [ ] `connectors/pull`, `connectors/resolve`, `connectors/verify-closures` made subject-neutral at the parsed-session/proof boundary; mockup-producer prose in `pull.md`/`resolve.md` updated to name both producers.
  - [ ] `connectors/publish` untouched (mockup-only).
  - [ ] Invariant text rewritten: managed per-review-subject link cardinality (framework never mints a second matching link); site link at host root; mockup link unchanged under `/<client_slug>/`.
  - [ ] New halt codes in `scripts/libraries/connector-halt-codes.ts` in lockstep with SKILL.md prose; `verify-connector-fixtures.ts` and the handoff-fixture corpus extended (Lens fixture drift is blocking).
- [ ] Workstream 3 — Site annotation proof (`dev-build-astro`):
  - [ ] Site-annotation apply subroutine: consumes the pulled snapshot, applies bounded Astro edits, appends `applied-annotations-v1` proof rounds, runs build/regression gates, reports unresolved items; generic `targeted/apply-change` not overloaded.
  - [ ] Annotation fingerprint recipe promoted from `design-create-mockup/scripts/verify-refine-fixtures.ts` into one pure shared helper used by mockup verifier and site producer.
- [ ] Workstream 4 — Deploy review lifecycle (`dev-cf-workers-deploy`):
  - [ ] Kit-owned injector wrapper: HTMLRewriter, HTML-only interception (non-HTML stays on the direct asset path), each widget script injected exactly once, review mode from typed config; copied byte-equal into the consumer repo with blocking byte-equality + wiring verification (sitemap-finalizer precedent).
  - [ ] `deploy_action` union, `project-deploy.schema.json`, `deploy-handoff.schema.json`, evidence, and halt surfaces extended together with typed review on/off state persisted in `deploy.yaml`; never inferred from served HTML.
  - [ ] Explicit source-persistence contract: when the wrapper/config enters the consumer repo (prep, before operator push), how enable/disable edits persist to the connected source before redeploy, and the stated toggle latency (a Workers Builds build+deploy cycle).
  - [ ] Go-live: derive the off state from `wranglerGoLiveConfigFromProject` (static-only renderer as authority), verify structural proof plus a staging widget-absence probe before the first DNS/custom-domain mutation; halt if review mode on; failure evidence states whether review mode is still active.
- [ ] Workstream 5 — Blueprint node (`local-business-website.md`):
  - [ ] `site-client-review` node (primary skill `dev-lens-connector`, `checkpoint: true`) after `analytics-apply-execute`, immediately before `deployment-go-live`; loop notation per the `4b-r ⇄ 4b-f` precedent; operator relays done.
  - [ ] Explicit earlier-phase dispatches while the checkpoint is pending — `development-page-assembly` for site annotation application, `deployment-bringup` for rebuild/redeploy — each handoff carrying an explicit phase/scope discriminator (both skills occur multiple times in the blueprint).
  - [ ] Phase index/table, workflow diagram, and phase narratives updated; `## Phase Contracts` rows with named enforcement owners for: staging review mode on, site annotation proof produced, redeploy completed, closure confirmed, review-off-before-cutover.
  - [ ] Handoff/resolver fixture matrix deferred to implementation planning (contract named here; fixtures specified there).
- [ ] Workstream 6 — Meta-pattern and docs:
  - [ ] One artifact-shape-boundary rule in `.claude/docs/concepts.md` under Phase-Boundary Contract Coverage: a downstream phase declares the path, serving, and mutation shape it consumes rather than inheriting an earlier phase's artifact assumptions.
  - [ ] `dev-lens-connector` SKILL.md purpose and invariants match the expanded scope.
  - [ ] `domain-routing.md` routing row covers built-site review operation.
  - [ ] `reference-index.md` rows updated for every touched indexed file.
- [ ] Workstream 7 — Preservation/regression and verification:
  - [ ] Mockup publish path (subpath serving + `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`) unchanged; existing fixtures pass.
  - [ ] `lens-client-review` node and phase index 14 semantics unchanged; durable mockup review-state sessions still parse.
  - [ ] Widget never present in site source or in `dist/`; injection only at the serving layer.
  - [ ] Existing dev-cf-workers-deploy satellite/pitch deploy modes unaffected.
  - [ ] Verification suite: `bun run integrations:verify`, `bun run test:lens-connector`, deployer tests, hook resolver/checkpoint tests, `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify`.

## Acceptance Criteria

- [ ] The recorded decision (in-scope) stands in this brief.
- [ ] A supported path serves the built, root-absolute, multi-page site for a Lens round without tripping `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`, because it serves at the staging host root rather than a client subpath.
- [ ] The sibling command registers the caller-supplied staging host; `ensure-domain`'s zero-argument behavior and output contract are unchanged, backed by one shared exact-domain helper.
- [ ] The framework manages exactly one review link per review subject (never mints a second matching link): the site link starts at the staging host root; the mockup link is untouched under `/<client_slug>/`.
- [ ] The staging Worker injects `widget-runtime.js` in `<head>` and `widget.js` before `</body>` at serve time while review mode is on, each exactly once, HTML requests only; with review mode off, no wrapper is present in the deployed configuration and served bytes are identical to the verified `dist/`.
- [ ] Review mode is typed state in `deploy.yaml` with a persisted source lifecycle; toggles ride the existing pipeline as config-change deploys.
- [ ] The site round's confirmed resolve is backed by an `applied-annotations-v1` proof round produced by the `dev-build-astro` apply subroutine; closure without proof is impossible.
- [ ] Mockup sessions under `lens-review-state-v1` remain valid; the site session is a discriminated variant with review state homed under `deliverables/development/<project>/site-review/`.
- [ ] Go-live cannot complete with review mode on; the off state is derived from the static-only renderer and verified (structural proof + staging widget-absence probe) before the first DNS/custom-domain mutation.
- [ ] The `site-client-review` node sits after `analytics-apply-execute` and immediately before `deployment-go-live`, runs the full annotate→fix→redeploy→resolve loop with checkpoint semantics and explicit earlier-phase dispatches, and the phase index/table are updated.
- [ ] The existing design-phase mockup review loop (subpath serving + subpath-safety gate) is unchanged and still passes its fixtures.
- [ ] The artifact-shape-boundary rule is durably recorded in `.claude/docs/concepts.md` and the new cross-phase promises have blocking `## Phase Contracts` rows with named owners.
- [ ] Skill purpose, invariants, `domain-routing.md`, and `reference-index.md` rows agree with the shipped scope.

## Constraints And Exclusions

- Do not relax or remove `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` or subpath serving in the mockup publish path; the site path is distinct by construction (host-root serving).
- Do not delete or repurpose the design-phase `lens-client-review` node.
- Keep the "widget injected at serve time, never in source" invariant; source injection was explicitly rejected by the operator.
- `ensure-domain` keeps its zero-argument behavior and output contract unchanged; host flexibility lives only in the sibling command. (The grill's "byte-untouched" wording is restated as behavior-equivalence: the shared-helper extraction necessarily edits the file, and duplicating the API sequence to preserve bytes would violate the framework's reusable-helper posture.)
- `dev-lens-connector` stays general (no built-site fork of the skill); growth happens as subroutines per framework rules; `connectors/publish` stays mockup-only.
- Review state for site rounds never lives inside the consumer repo or any tree Workers Builds deploys from.
- No consumer-app remediation in this issue; the manual workaround is precedent, not scope.
- Acceptance never encodes untested billing behavior; serving-cost posture is verified as routing/config shape only.
- Operator-locked decisions (recorded 2026-07-23): in-scope; first-class blueprint node between bringup and go-live before the real domain (pinned at synthesis: after `analytics-apply-execute`, immediately before `deployment-go-live`); staging host is a Cloudflare `.dev` subdomain; sibling host command; one link per review subject (restated as managed cardinality); deploy-skill review-mode injection with go-live-owned off-switch; full review loop; meta-pattern in scope; series split only if it genuinely qualifies (evaluated: it does not — single issue).

## Done Means

The framework runs a full Lens annotation round on the built site at its staging host root as an orchestrated blueprint phase between analytics apply and go-live — with the widget stamped only at serve time under typed deploy state, every annotation resolved against a real applied-annotations proof or declined before launch, the mockup loop untouched, and the late-phase shape assumption durably named in `concepts.md`.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface; lens rows located skill/integration surfaces (coverage: partial — Skills section and lens-matching rows read; non-lens sections omitted as irrelevant to this issue).
- `.claude/docs/llm-context.md` — vocabulary source for blueprint/phase/skill/subroutine/checkpoint and issue-lifecycle terms; execution hierarchy and deliverables conventions.
- `.claude/docs/concepts.md` — owner of Phase-Boundary Contract Coverage; meta-pattern home.
- `.claude/skills/dev-lens-connector/SKILL.md` — purpose, halt inventory (`MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`), serve-time-widget and review-link invariants, review-state contract.
- `.claude/skills/dev-lens-connector/data/review-state.schema.json` — required `client_slug`/`mockup_host` session fields forcing the discriminated variant.
- `.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts` — `parseReviewSession` hard-rejects non-v1 schema ids.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — mockup-only shape of the publish path (gallery, upload, subpath, identity round-trip).
- `integrations/lens/commands/ensure-domain.ts` — unconditional `partner.mockupHost` registration (line 56); private `createOrFindDomain` primitive to extract.
- `integrations/lens/commands/ensure-review-link.ts` — `START_URL_NOT_ALLOWED` handling (line 65); normalized-start-URL reuse (lines 31–38).
- `integrations/lens/commands/resolve.ts` + `integrations/lens/closure-proof.ts` + `integrations/lens/commands/closure-proof-input.ts` — `applied-annotations-v1` manifest requirement and `authorizeClosure` gate on the resolve path.
- `integrations/lens/README.md` — ensure-command semantics; review links and domains are list-shaped per project (line 122).
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` — generic apply emits affected files only; no proof contract.
- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` — `annotationFingerprint` recipe to promote into a shared helper.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js` — byte-equality + wiring precedent for kit-owned consumer-repo files (Check 26).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` + `scripts/deploy-core.ts` + `scripts/libraries/contracts.ts` + `data/project-deploy.schema.json` + `data/deploy-handoff.schema.json` — static-assets-only current shape, `prep`/`bring_up`/`go_live` action union, `wranglerGoLiveConfigFromProject`/`runGoLive` off-state authority.
- `.claude/workspaces/website/blueprints/local-business-website.md` — `lens-client-review` phase index 14; deployment window phases 27–31; category-shaped deliverable paths; `## Phase Contracts` table.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — `deliverables/development/[project]` path precedent.
- `.claude/workflow/orchestrator/domain-routing.md` — `dev-lens-connector` routed for "mockup review publishing, review-link management."
- `.claude/hooks/validation/validate-phase-sequence.ts` + `.claude/hooks/tests/test-handoff-resolver.ts` — earlier-phase dispatch validity and existing Lens-loop fixture precedent.
- `.claude/skills/arch-create-analytics-config/SKILL.md` — analytics apply is API-side resource creation, not site-source mutation.

## Doc/Code Tensions

1. **Skill purpose vs enforcement scope (inherited, confirmed):** `dev-lens-connector` purpose says "the Lens review loop"; every enforcement surface scopes it to the mockup shape. Resolved term: **capability-scope gap**, not a bug. Resolution direction fixed: the capability grows to match the purpose.
2. **Blueprint vs real sign-off (inherited, confirmed):** the blueprint completes client review at the design phase while real sign-off happens on the built site. Resolved by operator decision: a post-build node is added.
3. **`domain-routing.md` vs skill purpose (inherited, confirmed):** the routing doc's "mockup review publishing" is the honest description of current behavior. Reconciles to the expanded scope when shipped.
4. **One-review-link-per-project invariant (planning pass):** a fourth enforcement of the mockup coupling not enumerated in the seed. Resolved at synthesis: rewritten to managed per-review-subject cardinality (the framework never mints a second matching link; no global-uniqueness promise over external duplicates). API-side verified compatible (list-shaped review links).
5. Index spot-check: `reference-index.md` rows for `dev-lens-connector` and `integrations/lens/*` match live surfaces; no index drift observed.
6. **Byte preservation vs shared domain logic (resolved at synthesis):** `ensure-domain.ts` owns the only idempotent exact-domain helper as a private local function; byte preservation and helper reuse are mutually exclusive. Resolution: extract the shared primitive; preserve zero-argument behavior and output contract, not bytes.
7. **Resolve reuse vs missing site proof producer (resolved at synthesis):** `resolve` requires an `applied-annotations-v1` manifest while `dev-build-astro` emits no proof today. Resolution: the site-annotation apply/proof subroutine is a required workstream (Workstream 3).
8. **Review-mode wording vs current deploy shape (resolved at synthesis):** the current deployer is static-assets-only with no Worker entrypoint or review state. "Injection layer" means a typed deploy-config and lifecycle addition with an explicit source-persistence and redeploy contract (Workstream 4), never a local toggle in an existing handler.
9. **Single-node loop vs phase ownership (resolved at synthesis):** a phase has one owning skill while the site round needs Lens, Astro, and deploy owners. Resolution: `dev-lens-connector` owns the checkpoint phase; apply and redeploy run as explicit earlier-phase dispatches with phase/scope discriminators, declared and owned in `## Phase Contracts`; fixture matrix lands in implementation planning.
10. **Analytics placement rationale vs live phase behavior (resolved at synthesis):** analytics apply creates and publishes GTM/GA4 resources through APIs and does not mutate reviewed source or `dist/`. The node's post-analytics placement is grounded in review completeness (the client reviews the externally activated analytics/consent runtime), not mutation prevention.
11. **Development deliverable path vs website blueprint (found at synthesis):** `deliverables/development/[project]` exists in the landing-pages blueprint but not yet in the website blueprint, whose paths are uniformly category-shaped with "development" an established category. The site-review home is convention-conforming — the website blueprint's first development-category deliverable path, not a parallel placement.

## Addendum Log

- 2026-07-23: Imported from portable seed `issues/open/lens-site-review.md`; all six seed anchors re-resolved and confirmed; issue created at `P-draft`.
- 2026-07-23: Planning grill round 1 — operator locked: in-scope; first-class blueprint node between bringup and go-live; skill stays general with new subroutines; meta-pattern in scope; series if it qualifies.
- 2026-07-23: Planning grill round 2 — operator locked: sibling host command; one review link per review subject (API-verified against ensure-review-link/README).
- 2026-07-23: Planning grill round 3 — operator locked: deploy-skill staging-Worker review-mode injection with go-live-owned off-switch (source injection and second-Worker options rejected); full annotate→fix→redeploy→resolve loop for the new node.
- 2026-07-23: Codex independent planning pass recorded four implementation-blocking doc/code tensions: shared domain logic, site closure-proof production, typed deploy review state, and explicit cross-skill checkpoint dispatch.
- 2026-07-24: Planning synthesis — both positions and rebuttals merged; all forks closed (single issue; proof producer; discriminated session variant; development-deliverables artifact home verified against blueprint conventions; post-analytics placement under corrected rationale; typed state + byte-equality as complementary; concepts.md meta-pattern home; contract-level orchestration depth; behavior-equivalence restatement of ensure-domain). Brief rewritten as the decision contract; awaiting operator approval.
