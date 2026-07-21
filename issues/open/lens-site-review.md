# Seeded Issue

**Ownership:** framework-owned · **Nature:** capability gap (enhancement), not a defect · **Seeded from:** a `local-business-website` consumer project that finished the build and reached staging, then wanted a Lens annotation round on the *built site* (internal-team review + final client change-requests) before deployment-go-live.

## User Intent Snapshot

The operator completed the build (`dev-build-astro`), passed render-verify and seo-validation, and deployed the real site to a `workers.dev` staging URL. Before go-live they wanted what Lens already gives them for mockups — one shareable link where annotations are dropped in place — but pointed at the **built, deployment-ready website**, for two audiences: their **internal team** reviewing the real site and the **client** requesting final changes. They expected Lens to extend from "review the mockups" to "review the built site."

## Observed Symptom

There is no supported way to run a Lens annotation round against a built multi-page site. Attempting it through the existing surfaces fails in two independent places:

1. The built-site host can never become a Lens target: domain registration only ever registers the partner mockup host, and review-link minting refuses any start URL not on a project-allowed host.
2. The publish path rejects a built site's shape: it serves review content under a `/<client-slug>/` subpath and its upload pre-validation rejects single-slash root-absolute references — of which a built Astro site is *made* (shared `/_astro/…` bundles, `/services/…` nav, `/images/…`; thousands in a real site).

The operator had to leave the framework skills entirely and hand-assemble a serve-at-host-root Worker plus a manual review-link mint to give their team a link.

## Expected Behavior

A skill built to "operate the Lens review loop" for a client should extend to the artifact the client ultimately signs off on — the built site — not only the mockups. Concretely: a supported path to publish/serve a **built, root-absolute, multi-page site** for a Lens annotation round and mint a review link against it, invokable both for internal-team review and for a final client change-request pass before go-live.

## Violated Intent

`dev-lens-connector`'s stated scope is the Lens *review loop* for a client, but the implementation silently narrows "the review loop" to one artifact shape: a self-contained mockup variant on the partner mockup host under a client subpath. That narrowing is invisible in the purpose statement and surfaces only as two hard rejections when a differently-shaped-but-legitimate review subject (the built site) arrives. The blueprint encodes the narrow reading — Lens lives at a single **design-phase** node and there is no post-build client-annotation node before deployment. Whether that narrowing is *correct* is the open product question; either way, intent and implementation should agree explicitly rather than collide at an upload gate.

## Why This Is Systemic

Every implicated surface is framework-owned — the review skill and its publish contract, the Lens integration commands that hardcode the mockup-host coupling, the blueprint that places Lens only in the design phase, and the routing doc that scopes the skill to "mockup review publishing." None are consumer-authored. The gap reproduces for **every consumer that builds a multi-page site and wants a review round on the built result before launch** — it is not specific to this site, host, or account.

## Broken Systemic Contract

**The Lens review capability is contractually bound to the mockup-artifact shape (self-contained files, partner mockup host, `/<client-slug>/` subpath serving, prefix-safe relative references), so it cannot accept the built site — the very artifact the client approves for launch — as a review subject.**

Three code facts make this structural, not incidental:

1. **Host targeting is hardcoded to the partner mockup host.** `ensure-domain` resolves the host to register from `partner.mockupHost` unconditionally; no caller-supplied host is honored. So a host serving the built site cannot be registered, and review-link minting then fails `START_URL_NOT_ALLOWED` for any start URL off the allowed set.
2. **Publish is subpath-only and prefix-safe-only.** The publish subroutine mints against `https://<mockup-host>/<client-slug>/` and its upload gate raises `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` on any single-slash root-absolute reference — correct for content that must coexist with other clients under one host, and fatal for a site that resolves its assets from the root.
3. **Widget injection is delegated to the Mockups Worker, by invariant.** The skill *"never injects widget markup … the Mockups Worker injects at serve time."* A built site deployed anywhere else carries no widget unless something outside the skill injects it.

Together these encode one decision — *"the review subject is a mockup on the mockup host"* — in three enforced places, with no seam for *"the review subject is a built site at its own root."*

## Scope Of The Problem

In scope: the absence of a supported path to run a Lens annotation round against a built, root-absolute, multi-page site and mint a review link for it; the mockup-host / subpath / prefix-safe coupling insofar as it *excludes* the built-site shape; and the blueprint question of whether a **post-build client-review node** (before deployment-go-live) should exist and where it sits relative to the deployment checkpoint.

Out of scope: the existing design-phase mockup review loop (correct for mockups, must keep working unchanged); the specific manual workaround already executed on the seeding project (precedent evidence, not scope); and the widget's own runtime and the Lens API service (not framework-repo surfaces).

## Recommended Direction

A **product decision plus, if approved, a bounded capability addition** — the manual workaround already proves the mechanism.

**(0) Decide the product question first.** Should the framework support a client/team Lens review of the *built* site before go-live, or is client sign-off intentionally mockup-only (built site validated by the automated render-verify/seo phases plus the operator deployment checkpoint)? The rest applies only if the answer is "yes." "Mockup-only sign-off" is a defensible outcome that closes this issue with no code.

**(a) Add a site-review path that serves at a host root — immediate, matches proven precedent.** A supported mode (a new `dev-lens-connector` subroutine, e.g. `connectors/site-review`, or an on-demand operator-invoked path) that: serves the built site at a **host root** (not a `/<client-slug>/` subpath) so root-absolute refs resolve and the subpath-safety gate is *bypassed by construction*; allows a caller-supplied host to be registered/targeted (relaxing the `ensure-domain` partner-host hardcode for this path, or adding a sibling command that accepts a host); injects the widget at serve time (`widget-runtime.js` in `<head>`, `widget.js` before `</body>`) via an HTML-rewriting Worker; and mints one review link against the host root.

**(b) Add a blueprint node — durable integration.** If post-build review is in-scope, add a **post-build client-review** phase between build/verification and `deployment-go-live` (or an optional excursion) so the round is orchestrated and gated like every other phase.

**Recommended: (0), then (a); (b) if the round should be a first-class orchestrated phase.** Do **not** solve this by loosening the *mockup* publish gate to accept root-absolute refs — that gate is load-bearing for multi-client subpath hosting. The fix is a **separate root-serving path**, not a weakened mockup path.

*Meta-pattern:* this seed and its sibling (`P-draft-deploy-descriptor-path-typing`) surfaced at the same seam — the framework's *late* phases (Lens review, Workers deploy) assume *design-phase artifact shapes* (self-contained mockups; dedicated-repo layout) and strain against *post-build reality* (root-absolute multi-page site; monorepo). Naming that assumption across the late phases may be the more durable win.

## Acceptance Criteria

- [ ] The framework owner records an explicit decision on whether post-build Lens review is in-scope.
- [ ] If in-scope: a supported path publishes/serves a built, root-absolute, multi-page site for a Lens round **without** tripping `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`, because it serves at a host root rather than a client subpath.
- [ ] That path can register/target the host actually serving the built site (a caller-supplied host), not only the partner mockup host.
- [ ] That path mints exactly one review link against the built-site host root and injects the Lens widget at serve time.
- [ ] The existing design-phase mockup review loop (subpath serving + the subpath-safety gate) is unchanged and still passes its fixtures.
- [ ] If a blueprint node is added, it sits before `deployment-go-live` with a defined relationship to the deployment checkpoint, and the phase index/table are updated.

## Constraints And Exclusions

- Do not relax or remove the `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` gate or the subpath serving in the *mockup* publish path; add a distinct root-serving path instead.
- Do not delete or repurpose the design-phase `lens-client-review` node; the mockup review loop remains.
- Keep the "widget injected at serve time, never in source" invariant — the built site's own source stays widget-free; injection belongs to the serving layer.
- No consumer-app remediation belongs in this issue; the manual workaround is precedent, not scope.
- Do not treat this as proven-needed: the product decision (0) genuinely gates the rest.

## Sanitized Evidence Summary

- `dev-lens-connector`'s scope is the Lens *review loop*, but the blueprint places Lens only at a **design-phase** node (`lens-client-review`, phase index 14, a mockup review⇄refine loop); there is no post-build client-annotation node before deployment.
- Host registration is hardcoded to the partner mockup host, and review-link minting refuses off-allowed-host start URLs — so a built-site host cannot be targeted.
- Publish serves under a `/<client-slug>/` subpath and rejects single-slash root-absolute references; a built multi-page site is root-absolute by construction (thousands of such references), so it cannot pass the mockup upload gate.
- Widget injection is delegated to the Mockups Worker by skill invariant; a built site served elsewhere carries no widget unless an out-of-skill serving layer injects it.
- Working precedent (out of scope, evidence only): serving the built output at the root of an already-registered host with a Worker that injects the two widget scripts, then reusing the project's existing review link, produced a functioning annotation link on the built site — demonstrating the root-serving mechanism is viable.

## Grounding Anchors

- `.claude/skills/dev-lens-connector/SKILL.md` — review-loop purpose; serve-time-widget invariant; `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` / `START_URL_NOT_ALLOWED` halt semantics
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — subpath serving + subpath-safety upload gate
- `integrations/lens/commands/ensure-domain.ts` — registers `partner.mockupHost` unconditionally (line 56); no caller host honored
- `integrations/lens/commands/ensure-review-link.ts` — `START_URL_NOT_ALLOWED` off allowed hosts (line 65)
- `.claude/workspaces/website/blueprints/local-business-website.md` — `lens-client-review` at phase index 14 (design-phase mockup loop); no post-build Lens node; deployment gated by automated verification + operator checkpoint
- `.claude/workflow/orchestrator/domain-routing.md` — routes `dev-lens-connector` for "mockup review publishing, review-link management"

## Doc/Code Tensions

1. **`dev-lens-connector` purpose says "operate the Lens review loop," but every enforcement surface scopes "review" to mockups.** The prose reads artifact-agnostic; the code (partner-host registration, subpath serving, subpath-safety gate, serve-time widget by the Mockups Worker) binds it to the mockup shape. Resolved term: a **capability-scope gap** (review coupled to mockup-artifact shape), not a bug — each mockup-side behavior is correct for its subject.
2. **The blueprint treats client review as complete at the design phase, while the operator's real sign-off happens on the built site.** Whether a **post-build client-review node** belongs in the blueprint is an open product decision, recorded here rather than assumed.
3. **`domain-routing.md` names the skill's scope as "mockup review publishing," narrower than the skill's own "review loop" purpose.** The routing doc is the more honest description of current behavior; the purpose is aspirational relative to it. No code change resolves this until decision (0) is made — the docs should reconcile to whichever scope is chosen.

---
`Grounding: issues/config.yaml (read), .claude/skills/dev-lens-connector/SKILL.md (confirmed), .claude/skills/dev-lens-connector/subroutines/connectors/publish.md (confirmed), integrations/lens/commands/ensure-domain.ts (confirmed: partner.mockupHost line 56, post-merge), integrations/lens/commands/ensure-review-link.ts (confirmed: START_URL_NOT_ALLOWED line 65, post-merge), .claude/workspaces/website/blueprints/local-business-website.md (confirmed: lens-client-review phase index 14, unchanged by merge), .claude/workflow/orchestrator/domain-routing.md (confirmed: dev-lens-connector scoped to mockup review publishing, re-verified post-merge)`
