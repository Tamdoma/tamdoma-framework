# Planning Brief: csp-contract-drift

## User Intent Snapshot

`Requested change`
Make the Lens review-mode embed work on consumer pages with restrictive Content-Security-Policy without those consumers widening their shipped production policy, and repair the published CSP contract and the review-mode gate so the same divergence cannot recur silently.

`Outcome sought`
Three framework-owned surfaces stop lying about, or stop ignoring, the review widget's real runtime origin requirements: the deploy-owned review wrapper reconciles the served policy additively, the published embed contract enumerates the true origin set and every directive the runtime exercises, and the review-mode gate proves function rather than script presence.

`Why this matters now`
A client review link on a fully deployed site rendered nothing. Every deployment gate passed, including the live probe that confirms both review scripts injected exactly once. The consumer satisfied the published contract exactly and the widget still could not paint, because the blocked resource was an external stylesheet from an origin the contract never names. The failure is inversely correlated with consumer security posture: the stricter the consumer's policy, the more certainly review mode fails.

`Constraints and exclusions`
- Excluded: the local remediation already applied in the consuming project (its wrapper fix and regression test) — that is local resolution, not systemic scope.
- Excluded: widening any consumer's production policy. That path was considered and rejected; it inverts the dependency and creates a go-live cleanup obligation that will be forgotten.
- Policy extension must remain additive and review-scoped. Removing or replacing the consumer's policy during review would make the review stop exercising the real posture, converting this defect into a worse one: a site that passes review and breaks in production.
- The origin set is product infrastructure, not consumer infrastructure; it must not be sourced from consumer configuration.

`Decision trigger`
Planning is decided when the brief names, for each of the three broken contracts, exactly which framework-owned surface changes, where the canonical review-tooling origin set is declared, and what evidence the strengthened gate accepts as proof of function.

## Scope

Three framework-owned contracts failed together and this issue owns all three:

1. **Wrapper policy reconciliation.** `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` injects two third-party script tags into every HTML response while review mode is on, and touches no response header. Injecting a third-party asset loader without reconciling the page policy that governs what the loader may fetch is an incomplete injection contract.
2. **Published contract correction.** `integrations/lens/README.md` `## CSP Requirements` states requirements that no longer match the shipped runtime, in vocabulary structurally incapable of expressing the true requirement — a set of origins, not one.
3. **Gate strengthening.** `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 3 and the `dev-cf-workers-deploy` review probe prove script presence and position. Presence and function are different claims and only the weaker one is checked.

The canonical declaration of the review-tooling origin set is a cross-cutting deliverable all three consume.

## Non-Goals

- No change to Lens-team-owned widget runtime behavior. Phases 2, 3, and 4 in `integrations/lens/CSP-REMEDIATION.md` are assigned to the Lens team and remain theirs.
- No change to any consumer project's shipped CSP.
- No change to the wrapper's existing non-HTML passthrough or exactly-once injection behavior.
- Not a rewrite of the Lens integration command surface (`integrations/lens/commands/`).

## Deliverables

To be settled during planning. Provisionally:

- A canonical, framework-owned declaration of the review-tooling origin set and the directives each origin serves.
- An additive CSP reconciliation path in the review wrapper kit.
- A corrected `## CSP Requirements` section in `integrations/lens/README.md` derived from that declaration rather than hand-asserted.
- A function-proving assertion in the review-mode gate.
- Reference-index rows updated for every changed surface.

## Inputs Reviewed

- Imported seed report: `issues/open/csp-contract-drift.md`
- `integrations/lens/README.md` `## CSP Requirements`
- `integrations/lens/CSP-REMEDIATION.md`
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`
- `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md`
- `.claude/docs/reference-index.md` (lens rows)

## Findings

Pending planning consultant positions.

## Judge Synthesis

Pending planning synthesis.

## Decision

Pending planning synthesis.

## Dependencies

- The concrete origin values the widget runtime fetches are an external (Lens-team) fact. Every deliverable here is blocked on having that set enumerated and pinned.
- `integrations/lens/CSP-REMEDIATION.md` Phase 2 (external stylesheet extraction) is asserted upstream as shipped; this repository cannot verify it directly.

## Detailed Checklist

To be written by planning synthesis against active decision IDs.

## Acceptance Criteria

- A consumer page with a restrictive policy that names none of the review tooling's origins runs the review widget successfully, with no change to the consumer's own shipped policy.
- The consumer's original policy values survive the review-mode transformation intact; directives without a fallback are unmodified.
- The published contract enumerates the full origin set and every directive the runtime exercises, and is verified against the runtime rather than asserted.
- The review-mode gate fails when the injected tooling is present but cannot function under the served policy.

## Done Means

All four acceptance criteria hold, the reference index describes each changed surface accurately, and no consumer-facing document still names a singular "widget origin".

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the lens wrapper, connector, and integration rows this issue changes
- `integrations/lens/README.md` - the published consumer-facing embed CSP contract that diverged
- `integrations/lens/CSP-REMEDIATION.md` - records the delivery change that invalidated the contract, and the Lens-team ownership boundary
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` - the review wrapper whose injection contract is incomplete
- `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` - the review-mode gate whose success definition is script presence
- `issues/config.yaml` - grounding and orchestrator configuration for this lifecycle

## Doc/Code Tensions

- **Published embed contract vs shipped runtime (diverged).** `integrations/lens/README.md` `## CSP Requirements` states `script-src <widget-origin>; style-src 'unsafe-inline';` and adds that strict-CSP compatibility "is not supported yet". `integrations/lens/CSP-REMEDIATION.md` Phase 2 documents moving static widget CSS to an external asset served from the widget origin, with the stated CSP outcome `style-src <widget-origin>` replacing `'unsafe-inline'`. The README was never updated to match, so it directs consumers to allow inline styles for a delivery path that no longer uses them and omits the origin that replaced it.
- **Contract vocabulary vs actual requirement (diverged).** `integrations/lens/README.md` names a single `<widget-origin>` placeholder. The seed reports the runtime exercising three distinct origins. The singular placeholder cannot express a set, so a careful consumer still derives the wrong allowlist.
- **Wrapper responsibility vs implied obligation (diverged).** `.claude/docs/reference-index.md` describes `lens-review-worker.mjs` as passing non-HTML assets through and injecting each Lens script exactly once into HTML while review mode is on. The live file matches that description exactly and contains no header handling of any kind: it reads `content-type`, rewrites HTML, and returns. Response policy headers are absent from both the index row and the implementation, yet injecting a third-party asset loader necessarily implies reconciling the page policy that governs what the loader may fetch.
- **Review-mode gate semantics (diverged).** `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 3 requires exactly one `widget-runtime.js` script under `head` and one `widget.js` under `body`, halting `WIDGET_NOT_INJECTED` otherwise. It asserts presence and position only, so a page can pass every gate while the review surface is inert.
- **Origin count in this repository vs the live runtime (resolved).** Both URLs the wrapper injects are on the single origin `https://lens.tamdoma.ai`. Fetching `https://lens.tamdoma.ai/widget-runtime.js` resolves the other two: `API_BASE_URL = https://tamdoma-lens-api-production.withered-silence-050f.workers.dev` and `WIDGET_BASE_URL = https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev`. The true requirement is `script-src` for the product origin, `style-src` for the widget-asset origin (`<link rel=stylesheet href=WIDGET_BASE_URL + '/widget.css'>`), and `connect-src` for the API origin (all `fetch` calls). Confirms the seed's central claim.
- **Seed `font-src` claim vs live runtime (diverged — seed is wrong).** The seed asserts a latent `font-src` violation behind the style-directive one. The shipped `widget.css` (21 928 bytes) contains zero `@font-face`, zero `url(...)`, and zero `@import`; `widget-runtime.js` contains no `woff` reference and no `FontFace` construction. There is no webfont in the review widget. A `font-src` allowance would be dead code.
- **README strict-CSP disclaimer vs live runtime (diverged — README understates the product).** `integrations/lens/README.md` states "Strict-CSP compatibility for Lens review mode is not supported yet." The runtime contains zero `element.style.` writes, zero `setAttribute('style', ...)`, zero `cssText` writes, and zero `eval`/`new Function`; partner theming uses `new CSSStyleSheet()` + `replaceSync()` + `shadow.adoptedStyleSheets`, annotated in source as "no inline style writes, so strict CSP stays satisfied." `CSP-REMEDIATION.md` phases 2 and 3 appear substantially complete upstream. `'unsafe-inline'` is not merely stale guidance; it is unnecessary.
- **`img-src` requirement absent from both the seed and the contract (diverged).** `widget-runtime.js` renders partner branding via `document.createElement('img')` with `src = session.logoUrl`, where `logoUrl` arrives from the API session exchange as per-partner data. This origin is not enumerable in advance and no static origin set can cover it. Neither the seed nor `integrations/lens/README.md` names it.
- **Wrapper distribution constraint (confirmed).** `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `installReviewWrapper` byte-copies the kit `.mjs` into the consumer project and `assertReviewWrapperMatchesKit` halts `REVIEW_WRAPPER_MISMATCH` unless the bytes match. The wrapper cannot be templated per project and cannot import from `integrations/`; any shared declaration must bind to the kit by test, not by import.
- **Pre-existing origin duplication (diverged).** `deploy-core.ts:94-95` hardcodes `reviewRuntimeUrl` and `reviewWidgetUrl` as untested duplicates of the kit's `RUNTIME_URL`/`WIDGET_URL`. Nothing asserts the pairs agree, so the review probe would keep passing against stale URLs. Same drift class as this issue.
- **Reference-index row accuracy (confirmed).** The `lens-review-worker.mjs` index row matches the live file's actual behavior. The index is not stale here; the responsibility gap is real in both the doc and the code.

## Addendum Log

- 2026-08-07: Imported from portable seed `issues/open/csp-contract-drift.md`. All six inherited grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`. Single-issue path elected over a series split: the three contracts share one canonical origin-set declaration, so their acceptance criteria are not independent.
- 2026-08-07: Scope lock (operator, interview batch 1, Q1). The origin set is resolved rather than deferred: `script-src https://lens.tamdoma.ai`, `style-src https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev`, `connect-src https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`. `font-src` is out of scope — the shipped widget has no webfont. `img-src` for the partner `logoUrl` is in scope and unresolved.
- 2026-08-07: Scope lock (operator, interview batch 1, Q2-A). The origin set is declared once in a framework-owned, dependency-free module under `integrations/lens/`, following the `write-commands.ts` precedent. It is not sourced from consumer configuration and not owned by the wrapper kit.
- 2026-08-07: Scope lock (operator, interview batch 1, Q3-A). The strengthened gate proves function by parsing the served Content-Security-Policy and asserting the required origins survive directive-plus-fallback resolution. A browser render check is out of scope.
- 2026-08-07: Scope lock (operator, interview batch 1, Q4-A). The wrapper reconciles CSP delivered as a response header **and** as a `<meta http-equiv="Content-Security-Policy">` tag, applying identical additions to both.
