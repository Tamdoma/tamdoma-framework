# Planning Brief

Seed: `issues/open/lens-site-review.md` (portable seed import)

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

A post-build client-review blueprint phase, sitting exactly between `deployment-bringup` and `deployment-go-live` (before the real domain is added), runs a full Lens annotation loop against the built site on its `workers.dev` staging host: the staging Worker injects the widget at serve time while review mode is on, a sibling integration command registers the staging host as a Lens-allowed host, one review link is minted at the host root, annotations are pulled, fixes are applied to the Astro project and redeployed, closures are confirmed-resolved in Lens, and the loop repeats until the operator relays done. Go-live turns review mode off and the untouched verified `dist/` ships.

## Scope

- A built-site Lens review capability spanning three framework surfaces, per the operator-locked decisions:
  - `integrations/lens/`: a sibling host-registration command accepting a caller-supplied host (the untouched `ensure-domain` keeps its zero-argument mockup-host shape); review-link minting at a host root (API-native, confirmed).
  - `dev-lens-connector`: the skill stays general; new site-review subroutines added per framework skill/subroutine rules (host registration dispatch, root review link, pull/resolve reuse for the site round); the one-review-link-per-project invariant rewritten to one-review-link-per-review-subject.
  - `dev-cf-workers-deploy`: a review-mode injection layer on the staging Worker it already deploys (HTML-rewriting at serve time, widget scripts stamped only while review mode is on; HTML falls through to free static-asset serving when off); go-live owns and verifies the off-switch before cutover.
- A new post-build client-review blueprint node in `local-business-website.md`, placed exactly between `deployment-bringup` and `deployment-go-live`, shaped as a full checkpoint loop symmetric with `lens-client-review` (phase 14): publish ⇄ annotate ⇄ pull ⇄ fix (Astro rework + staging redeploy) ⇄ confirmed resolve, until operator relays done. Phase index/table updated.
- The meta-pattern named by the seed — late phases (Lens review, Workers deploy) assuming design-phase artifact shapes — is **in scope**: this issue also produces the durable naming of that assumption across the late-phase surfaces (operator decision, grill round 1).
- Doc reconciliation: `dev-lens-connector` purpose/invariants, `domain-routing.md` scope wording, and blueprint prose agree with the expanded scope.

## Non-Goals

- The existing design-phase mockup review loop (`lens-client-review`, phase index 14) — correct for mockups, must keep working unchanged, keeps its node.
- The manual workaround already executed on the seeding project (precedent evidence, not scope).
- The Lens widget runtime and the Lens API service (not framework-repo surfaces).
- Loosening the mockup publish gate to accept root-absolute refs — the fix is a separate root-serving path, not a weakened mockup path.
- Source injection of the widget into `BaseLayout.astro` — considered and rejected in the grill (approved≠shipped rebuild risk, fail-open removal, gate invalidation); the never-in-source invariant stands.
- A second Lens-connector-owned serving Worker in front of staging — rejected in the grill (parallel infrastructure, cross-skill teardown obligation at go-live).

## Deliverables

1. Recorded product decision: post-build Lens review is in-scope (this brief).
2. Sibling Lens integration command registering a caller-supplied host (e.g. `ensure-site-domain --host`), leaving `ensure-domain` untouched.
3. `dev-lens-connector` site-review subroutine surface (per framework subroutine rules) covering the site round: host registration dispatch, one review link at the staging host root, snapshot pulls, and confirmed resolves for site annotations; invariant text updated to one-review-link-per-review-subject.
4. `dev-cf-workers-deploy` review-mode injection: staging Worker HTML-rewriting layer stamping `widget-runtime.js` into `<head>` and `widget.js` before `</body>` while review mode is on; off-path serves static assets directly; go-live verifies review mode off before cutover.
5. New post-build client-review blueprint node between `deployment-bringup` and `deployment-go-live` in `local-business-website.md`, full-loop checkpoint shape, phase index/table updated.
6. Meta-pattern deliverable: the late-phase design-shape assumption named durably across the implicated late-phase surfaces (exact doc surface to be settled by planning consultants).
7. Doc reconciliation across `dev-lens-connector` SKILL.md, `domain-routing.md`, and blueprint prose.

## Inputs Reviewed

- Seed report: `issues/open/lens-site-review.md` (imported; all six grounding anchors re-resolved and confirmed against live surfaces).
- Configured grounding: `issues/config.yaml`, `.claude/docs/reference-index.md` (lens-relevant rows), `.claude/docs/llm-context.md`.
- Live surfaces: `dev-lens-connector` SKILL.md, `ensure-domain.ts`, `ensure-review-link.ts`, `integrations/lens/README.md` (review-link/domain command semantics), `local-business-website.md` blueprint, `domain-routing.md`.
- Operator answers from the planning grill (three rounds, 2026-07-23), recorded throughout this brief.

## Findings

- **All seed contracts confirmed live.** Partner-host hardcode (`ensure-domain.ts:56`), `START_URL_NOT_ALLOWED` (`ensure-review-link.ts:65`), `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` halt semantics and the serve-time-widget invariant (`.claude/skills/dev-lens-connector/SKILL.md`), `lens-client-review` at phase index 14 with no post-build Lens node, and `domain-routing.md` scoping the skill to "mockup review publishing."
- **A fourth enforcement the seed underweights:** the skill invariant *"One review link per project; its `start_url` lives under `/<client_slug>/`"* (`.claude/skills/dev-lens-connector/SKILL.md`, Invariants). The site round revises it to per-review-subject.
- **Multiple review links per project are API-native:** `GET /projects/:id/review-links` returns a list and `ensure-review-link` reuses by normalized start URL else creates (`integrations/lens/commands/ensure-review-link.ts:31-38`, `integrations/lens/README.md:122`) — so one-link-per-subject needs no API workaround. Same for domains: `POST /projects/:id/domains` supports multiple registered hosts.
- **Blueprint placement is concrete:** the staging URL exists from `deployment-bringup` (phase 28); `deployment-go-live` is phase 31 with two analytics phases between. The new node sits in that window, before the real domain is added.
- **Serving-cost shape:** requests served directly from Workers static assets are free; the injection layer makes only HTML requests billable Worker invocations, only while review mode is on — negligible at review-round traffic, and structurally zero when off.
- **Mockup precedent for ownership split:** the serving layer (Mockups Worker) injects; the Lens skill never touches markup. The deploy-skill review mode is the built-site analogue.

## Decision Framing

All planning forks were resolved by the operator during the grill; none remain open for planning to re-litigate:

- **Fork 0 — scope:** Resolved: in-scope, definitely (grill round 1).
- **Fork 1 — delivery shape:** Resolved: first-class blueprint phase exactly between `deployment-bringup` and `deployment-go-live`, before the real domain is added; review subject is the Cloudflare `workers.dev` staging host; `dev-lens-connector` stays general and grows subroutines per framework rules (grill round 1).
- **Fork 2 — host targeting:** Resolved: sibling command accepting a caller-supplied host; `ensure-domain` untouched (grill round 2).
- **Fork 3 — review-link cardinality:** Resolved: one review link per review subject; verified API-native (grill round 2).
- **Fork 4 — serving/injection ownership:** Resolved: `dev-cf-workers-deploy` staging Worker review mode; go-live owns the off-switch (grill round 3).
- **Fork 5 — meta-pattern:** Resolved: in scope, part of this issue (grill round 1).
- **Structure note:** the operator authorized a complex issue series *if the split qualifies* under the series bar (`files_disjoint`, `runtime_independent`, `acceptance_independent` per phase). The capability surfaces are acceptance-coupled end-to-end (the round works only with host command + link + injection + node together), which argues single-issue; the meta-pattern docs deliverable is the plausible disjoint leaf. Planning consultants should evaluate and recommend; a series upgrade requires the claims to genuinely hold, not forced.

## Detailed Checklist

- [ ] Integration surface (`integrations/lens/`):
  - [ ] Sibling command (working name `ensure-site-domain`) accepting `--host`, registering it with `mode: exact` on the configured project; idempotent on `DOMAIN_EXISTS` like `ensure-domain`; guarded write with the standard acknowledgement flags; declared in `config.yaml` commands and `write-commands.ts`.
  - [ ] `ensure-domain` byte-untouched.
  - [ ] Review link at host root minted through existing `ensure-review-link` (no change expected; confirm normalized-root start URL handling).
- [ ] Skill surface (`dev-lens-connector`):
  - [ ] Site-review subroutine(s) added under `subroutines/` per framework subroutine rules (single job, not independently requestable, listed in the SKILL.md subroutine table, handoff schema variants extended).
  - [ ] Site round reuses pull/resolve machinery and `_lens-review/`-style durable round artifacts for the site subject (exact artifact home for site rounds to be settled in planning).
  - [ ] Invariant text rewritten: one review link per review subject; site link starts at host root; mockup link unchanged under `/<client_slug>/`.
  - [ ] Halt inventory extended as needed for site-review failure modes (prose and `connector-halt-codes.ts` never diverge).
- [ ] Deploy surface (`dev-cf-workers-deploy`):
  - [ ] Staging Worker review-mode injection layer: HTML-rewriting stamping the two widget scripts; non-HTML/static requests keep the free direct-asset path; review mode is deploy-config, never a rebuild of `dist/`.
  - [ ] Go-live verifies review mode off before domain cutover; verified `dist/` bytes ship untouched.
- [ ] Blueprint surface (`local-business-website.md`):
  - [ ] New post-build client-review node between `deployment-bringup` and `deployment-go-live`; full checkpoint loop (publish ⇄ annotate ⇄ pull ⇄ fix via Astro rework + staging redeploy ⇄ confirmed resolve); operator relays done.
  - [ ] Phase index/table, workflow diagram, phase narratives, and `## Phase Contracts` updated; the fix-arm routing into rework named with its enforcement owner.
- [ ] Meta-pattern:
  - [ ] The late-phase design-shape assumption named durably (surface and form settled by planning consultants; candidate: framework docs under the configured indexed scopes).
- [ ] Docs reconciliation:
  - [ ] `dev-lens-connector` SKILL.md purpose and invariants match the expanded scope.
  - [ ] `domain-routing.md` routing row covers built-site review operation.
- [ ] Preservation/regression:
  - [ ] Mockup publish path (subpath serving + `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`) unchanged; existing fixtures pass.
  - [ ] `lens-client-review` node and phase index 14 semantics unchanged.
  - [ ] Widget never present in site source or in `dist/`; injection only at the serving layer.
  - [ ] Existing dev-cf-workers-deploy satellite/pitch deploy modes unaffected.

## Acceptance Criteria

- [ ] The recorded decision (in-scope) stands in this brief.
- [ ] A supported path publishes/serves the built, root-absolute, multi-page site for a Lens round without tripping `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`, because it serves at the staging host root rather than a client subpath.
- [ ] The sibling command registers the caller-supplied staging host; `ensure-domain` behavior is byte-identical to today.
- [ ] Exactly one review link exists per review subject: the site link starts at the staging host root; the mockup link is untouched.
- [ ] The staging Worker injects `widget-runtime.js` in `<head>` and `widget.js` before `</body>` at serve time while review mode is on; with review mode off, served bytes are identical to the verified `dist/`.
- [ ] Go-live cannot complete with review mode on; the off state is verified by the go-live step.
- [ ] The new blueprint node sits between `deployment-bringup` and `deployment-go-live`, runs the full annotate→fix→redeploy→resolve loop with checkpoint semantics, and the phase index/table are updated.
- [ ] The existing design-phase mockup review loop (subpath serving + subpath-safety gate) is unchanged and still passes its fixtures.
- [ ] The late-phase design-shape assumption is durably named in the framework's docs surfaces.
- [ ] Skill purpose, invariants, and `domain-routing.md` agree with the shipped scope.

## Constraints And Exclusions

- Do not relax or remove `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` or subpath serving in the mockup publish path; the site path is distinct by construction (host-root serving).
- Do not delete or repurpose the design-phase `lens-client-review` node.
- Keep the "widget injected at serve time, never in source" invariant; source injection was explicitly rejected by the operator.
- `ensure-domain` stays untouched; host flexibility lives only in the sibling command.
- `dev-lens-connector` stays general (no built-site fork of the skill); growth happens as subroutines per framework rules.
- No consumer-app remediation in this issue; the manual workaround is precedent, not scope.
- Operator-locked decisions (recorded 2026-07-23): in-scope; first-class blueprint node between bringup and go-live before the real domain; staging host is a Cloudflare `.dev` subdomain; sibling host command; one link per review subject; deploy-skill review-mode injection with go-live-owned off-switch; full review loop; meta-pattern in scope; series split only if it genuinely qualifies.

## Done Means

The framework runs a full Lens annotation round on the built site at its staging host root as an orchestrated blueprint phase between bringup and go-live — with the widget stamped only at serve time, every annotation resolved or declined before launch, the mockup loop untouched, and the late-phase shape assumption durably named.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface; lens rows located skill/integration surfaces (coverage: partial — Skills section and lens-matching rows read; non-lens sections omitted as irrelevant to this issue).
- `.claude/docs/llm-context.md` — vocabulary source for blueprint/phase/skill/subroutine/checkpoint and issue-lifecycle terms.
- `.claude/skills/dev-lens-connector/SKILL.md` — purpose, halt inventory (`MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`), serve-time-widget and one-review-link invariants.
- `integrations/lens/commands/ensure-domain.ts` — unconditional `partner.mockupHost` registration (line 56).
- `integrations/lens/commands/ensure-review-link.ts` — `START_URL_NOT_ALLOWED` handling (line 65); normalized-start-URL reuse (lines 31–38).
- `integrations/lens/README.md` — ensure-command semantics; review links and domains are list-shaped per project (line 122).
- `.claude/workspaces/website/blueprints/local-business-website.md` — `lens-client-review` phase index 14; deployment window phases 27–31.
- `.claude/workflow/orchestrator/domain-routing.md` — `dev-lens-connector` routed for "mockup review publishing, review-link management."

## Doc/Code Tensions

1. **Skill purpose vs enforcement scope (inherited, confirmed):** `dev-lens-connector` purpose says "the Lens review loop"; every enforcement surface scopes it to the mockup shape. Resolved term: **capability-scope gap**, not a bug. Resolution direction now fixed: the capability grows to match the purpose.
2. **Blueprint vs real sign-off (inherited, confirmed):** the blueprint completes client review at the design phase while real sign-off happens on the built site. Resolved by operator decision: a post-build node is added.
3. **`domain-routing.md` vs skill purpose (inherited, confirmed):** the routing doc's "mockup review publishing" is the honest description of current behavior. Reconciles to the expanded scope when shipped.
4. **One-review-link-per-project invariant (found this pass):** a fourth enforcement of the mockup coupling not enumerated in the seed's three code facts; rewritten to per-review-subject under this issue. API-side verified compatible (list-shaped review links).
5. Index spot-check: `reference-index.md` rows for `dev-lens-connector` and `integrations/lens/*` match live surfaces; no index drift observed.
6. **Byte preservation vs shared domain logic (Codex independent pass):** `ensure-domain.ts` owns the only idempotent exact-domain helper as a private local function. A caller-host sibling command cannot both reuse that primitive and leave `ensure-domain.ts` byte-identical. Resolution proposed for synthesis: preserve the command's zero-argument behavior and output contract while extracting the shared primitive; do not duplicate the POST/409/GET sequence.
7. **Resolve reuse vs missing site proof producer (Codex independent pass):** `connectors/resolve` and the integration require an `applied-annotations-v1` manifest, while `dev-build-astro`'s current `targeted/apply-change` emits affected files only. The implementation plan must add a site annotation application/proof producer before resolve reuse is executable.
8. **Review-mode wording vs current deploy shape (Codex independent and rebuttal passes):** the current deployer emits static-assets-only Wrangler configuration and carries no Worker entrypoint, asset binding, or review-mode state. “Injection layer” therefore means a typed deploy-config and lifecycle addition, not a local toggle inside an existing request handler. Prep writes consumer config before the operator push and bring-up wires the pushed repository, so any post-bring-up mode edit also needs an explicit source-persistence and redeploy contract.
9. **Single-node loop vs phase ownership (Codex independent pass):** a blueprint phase has one owning skill, while the requested site round needs Lens, Astro, and deploy owners. Existing phase-sequence enforcement permits explicit earlier-phase dispatches; the new checkpoint contract must name and fixture those apply/redeploy handoffs instead of implying that `dev-lens-connector` executes them.
10. **Analytics placement rationale vs live phase behavior (Codex rebuttal pass):** analytics apply creates and publishes GTM/GA4 resources through APIs and writes architecture outputs; it does not mutate the reviewed site source or `dist/`. If synthesis places site review after analytics, the grounded reason is to include the externally activated analytics runtime in client review, not to prevent an unreviewed source-code mutation.

## Addendum Log

- 2026-07-23: Imported from portable seed `issues/open/lens-site-review.md`; all six seed anchors re-resolved and confirmed; issue created at `P-draft`.
- 2026-07-23: Planning grill round 1 — operator locked: in-scope; first-class blueprint node between bringup and go-live; skill stays general with new subroutines; meta-pattern in scope; series if it qualifies.
- 2026-07-23: Planning grill round 2 — operator locked: sibling host command; one review link per review subject (API-verified against ensure-review-link/README).
- 2026-07-23: Planning grill round 3 — operator locked: deploy-skill staging-Worker review-mode injection with go-live-owned off-switch (source injection and second-Worker options rejected); full annotate→fix→redeploy→resolve loop for the new node.
- 2026-07-23: Codex independent planning pass recorded four implementation-blocking doc/code tensions: shared domain logic, site closure-proof production, typed deploy review state, and explicit cross-skill checkpoint dispatch.
