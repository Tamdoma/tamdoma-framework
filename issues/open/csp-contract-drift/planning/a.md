# Position

Interview scan:
- Scope: `asked` (batch 1, Q1 origin set; Q4 CSP delivery mechanism)
- Decision triggers: `asked` (batch 1, Q2 canonical declaration home)
- Acceptance criteria: `asked` (batch 1, Q3 gate evidence standard)
- Non-goals: `no material fuzz` — the seed states four exclusions explicitly and the Lens-team ownership boundary is recorded in `integrations/lens/CSP-REMEDIATION.md` phase owners.
- Risk/rollout posture: `asked` (batch 1, Q4 covers the meta-tag silent-failure path, which is the only unstated rollout risk in the brief)

Operator answers, batch 1: Q1 "figure it out on your own"; Q2-A canonical framework-owned declaration; Q3-A header-parse gate; Q4-A reconcile header and CSP `<meta>` tag.

## The origin set, resolved from the live runtime

Per Q1 I enumerated the set directly rather than planning around an unknown. Fetching the two injected scripts and the stylesheet they load resolves the requirement completely.

`https://lens.tamdoma.ai/widget.js` (799 bytes) is a bootstrapper only. It reads its own `document.currentScript` origin and appends `/widget-runtime.js` from that same origin, guarded against double-injection. It names no other origin.

`https://lens.tamdoma.ai/widget-runtime.js` (97 366 bytes) declares two further origins at its head:

```js
const API_BASE_URL    = "https://tamdoma-lens-api-production.withered-silence-050f.workers.dev";
const WIDGET_BASE_URL = "https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev";
```

The true requirement is therefore three origins across three directives:

| Directive | Origin | Why the runtime needs it |
| --- | --- | --- |
| `script-src` | `https://lens.tamdoma.ai` | Both injected script tags; `widget.js` loads `widget-runtime.js` from its own script origin |
| `style-src` | `https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev` | `document.createElement('link')` with `rel=stylesheet`, `href = WIDGET_BASE_URL + '/widget.css'` |
| `connect-src` | `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev` | Every `fetch(API_BASE_URL + ...)`: session exchange, session complete, annotation create/delete, image upload |

This confirms the seed's central claim and its diagnosis of the blocked resource. It also corrects the seed on two points and adds one requirement the seed missed. All three are material.

**Correction 1: `font-src` is not a latent violation.** The seed's second aggravating property asserts "any widget webfont would have been refused the moment the style directive was corrected." Against the live runtime this is false. `widget.css` (21 928 bytes) contains zero `@font-face` rules, zero `url(...)` references, and zero `@import`. `widget-runtime.js` contains zero `woff` references and no `FontFace` construction. There is no webfont in the shipped review widget. Planning a `font-src` allowance would be building for a requirement that does not exist.

**Correction 2: `'unsafe-inline'` is not merely stale, it is now actively wrong.** `integrations/lens/README.md` still says "Strict-CSP compatibility for Lens review mode is not supported yet." The runtime contradicts that. It carries zero `element.style.` property writes, zero `setAttribute('style', ...)`, zero `cssText` writes, zero `eval`/`new Function`. Partner brand theming goes through `new CSSStyleSheet()` + `replaceSync()` + `shadow.adoptedStyleSheets`, with an in-source comment stating "no inline style writes, so strict CSP stays satisfied." Remediation phases 2 and 3 in `integrations/lens/CSP-REMEDIATION.md` both appear substantially complete upstream. The README does not just under-describe the requirement; it under-sells a capability the product already has, and it tells consumers to weaken `style-src` for no reason.

**New requirement the seed missed: `img-src`, and it is unbounded.** The runtime renders partner branding into the review banner:

```js
if (session.logoUrl) {
  const bannerLogo = document.createElement('img');
  bannerLogo.src = session.logoUrl;
```

`logoUrl` arrives from the API session exchange as per-partner data. It is not a fixed product origin and cannot be enumerated in advance from any surface in this repository. This is the one requirement that a static origin set structurally cannot cover, and it is exactly the failure shape the seed describes — a resource whose origin the contract cannot name — reproduced inside the fix. It needs an explicit decision rather than silent omission.

## The host-codebase constraint that shapes everything else

The review wrapper is not a template. `deploy-core.ts` `installReviewWrapper` does a byte-exact `copyFile` of `kit/lens-review-worker.mjs` into the consumer project, and `assertReviewWrapperMatchesKit` then reads both files and halts `REVIEW_WRAPPER_MISMATCH` unless the bytes are equal (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). Deployment cannot stamp per-project values into it, and the kit `.mjs` runs at the Cloudflare edge where it cannot import from `integrations/`.

This kills the obvious reading of Q2-A — "one module everything imports." The kit must carry literal constants. What the canonical declaration can do is be the single authored source that `deploy-core.ts`, the connector gate, and the README all consume, with a **parity test** binding the kit's literals to it. Enforcement by test, not by import.

The repository already demonstrates both halves of this pattern. `integrations/lens/write-commands.ts` exists solely as a dependency-free canonical list shared between the Lens module and a PreToolUse hook rule (`.claude/docs/reference-index.md:727`), which is the placement precedent for the declaration. And byte-parity-enforced-by-assertion is already how the wrapper itself is governed. Neither is a new abstraction type.

It also exposes a defect that already exists today, unrelated to CSP: `deploy-core.ts:94-95` hardcodes `reviewRuntimeUrl` and `reviewWidgetUrl` as duplicates of the kit's `RUNTIME_URL`/`WIDGET_URL`, with nothing asserting they agree. The probe compares served `src` attributes against its own copy. If the kit's URLs ever changed, the probe would keep passing against the stale pair. The canonical declaration should absorb that duplication in the same pass, because it is the same class of drift this issue exists to close.

## Where the gate work belongs

Q3-A lands almost for free, in the right place. `probeReviewWidget` already performs `await fetch(url)` and already holds the `Response`; it reads `response.headers.get("content-type")` and discards the rest. Reading `content-security-policy` from the same response object and asserting the required origins survive each directive is an extension of `inspectReviewScripts`/`reviewProbeValid`, not a new mechanism. It is deterministic, needs no browser, and `deploy-core.test.ts` already has the fixture scaffolding for it.

The connector-side gate (`.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 3) is model-executed prose. It should be updated to match, but it is the weaker surface; the blocking assertion belongs in `deploy-core.ts`.

Q4-A also fits the existing shape. The wrapper already runs `HTMLRewriter` and already has handlers on `head` and `body`; adding a `meta[http-equiv]` handler is one more `.on()` in the same chain. The header path is new but small.

# Recommended Direction

Five decisions, ordered by dependency.

**Rec-1 — Declare the origin set once, in `integrations/lens/`, and bind the kit to it by test.**
Author a dependency-free canonical declaration under `integrations/lens/` following the `write-commands.ts` precedent: the three origins and, for each, the directives it must appear in. Have `deploy-core.ts` import it, replacing the `reviewRuntimeUrl`/`reviewWidgetUrl` duplicates. Because the kit `.mjs` must stay byte-copyable and import-free, it carries literals, and a test in `deploy-core.test.ts` asserts the kit's literals equal the declaration. This satisfies Q2-A under the byte-parity constraint and closes the pre-existing `deploy-core.ts:94-95` duplication in the same change.

**Rec-2 — Reconcile the served policy additively in the wrapper, header and meta tag.**
For each directive in the declaration, take the consumer's existing value if present; otherwise seed from `default-src` if `default-src` is present; otherwise leave the directive absent. Append the required origin; never remove, replace, or reorder a consumer value. Never touch `base-uri`, `form-action`, `frame-ancestors`, `report-uri`, or `sandbox` — these have no `default-src` fallback and the seed's constraint names exactly this class. Apply the identical transform to any `<meta http-equiv="Content-Security-Policy">` via a new `HTMLRewriter` handler, since browsers intersect meta and header policies and a header-only fix silently fails on meta-tag sites. Do nothing when review mode is off — the wrapper only exists in review deployments, so this is already scoped, but the transform must not run on the non-HTML passthrough branch.

Absent-directive handling is the subtle part and deserves an explicit callout in the brief: if the consumer sends `script-src 'self'` and no `style-src` and no `default-src`, then `style-src` is unrestricted and adding it would *tighten* the page — a silent regression in the opposite direction. Seeding only from a present `default-src` is what makes the transform genuinely additive.

**Rec-3 — Rewrite `## CSP Requirements` in `integrations/lens/README.md` from the declaration.**
Enumerate all three origins against their directives. Delete the `'unsafe-inline'` requirement and the "not supported yet" sentence, both of which the runtime now contradicts. State plainly that consumers running review mode through the deploy-owned wrapper need no policy change at all, and that the enumerated set is for consumers embedding the widget outside that wrapper. Add the `img-src` note per Rec-5.

**Rec-4 — Extend `probeReviewWidget` to assert policy permission, not just script presence.**
Parse `content-security-policy` from the response already in hand, resolve each required directive through its `default-src` fallback, and fail `REVIEW_WIDGET_PROBE_FAILED` (or a new sibling halt code) when any required origin would be refused. Record the parsed policy in `widget_probe` evidence so a failure is diagnosable without a browser console — which is the specific diagnostic gap the seed calls out. Mirror the requirement in `open-site-round.md` step 3.

**Rec-5 — Decide `img-src` explicitly rather than omitting it.**
My recommendation is to have the wrapper add `img-src data: https:` — permissive for images only, which is a low-severity directive — and to document in the README that partner logo rendering requires it. The alternative, having the API return the logo origin so the wrapper can allowlist it exactly, is cleaner but requires an upstream change and a wrapper that knows the session before it rewrites the page, which it does not. Whichever way this lands, it must be a written decision. Leaving it out reproduces this exact issue's failure mode one release later, and the reviewer symptom would be a missing logo rather than a blank page — quieter, and therefore worse.

# Risks

Severity-ordered.

1. **The reconciliation transform is easy to get subtly wrong, and wrong here means either a broken review or a weakened production check.** Merging CSP directives is genuinely fiddly: fallback resolution, `'none'` semantics (a directive set to `'none'` must not be additively widened without deliberate thought), duplicate directive names in one header, multiple `content-security-policy` headers, and `content-security-policy-report-only` which must be left alone. Smallest safe fix: keep the merge a pure function in the kit with a hand-written table of cases, and cover each case as a unit test rather than proving correctness by inspection. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/`.

2. **Byte-parity enforcement makes the kit change high-blast-radius.** Any edit to `lens-review-worker.mjs` invalidates every already-deployed consumer copy; `assertReviewWrapperMatchesKit` will halt their next `review_deploy` until the wrapper is reinstalled. `installReviewWrapper` re-copies unconditionally, so this self-heals, but the failure will look alarming. Verify: existing `deploy-core.test.ts` wrapper-mismatch cases still pass, and the brief records the expected one-time reinstall.

3. **The three origins are external infrastructure and can change without notice.** Two of them are `*.workers.dev` deployment hostnames, which is exactly the kind of URL that gets moved to a custom domain. Pinning them into a byte-frozen kit means a silent upstream rename breaks review mode again. Mitigation: Rec-4's gate converts that from silent breakage into a hard deploy halt, which is the best this repository can do without upstream cooperation. Worth recording as an accepted residual risk, not as solved.

4. **`img-src` cannot be closed from inside this repository.** See Rec-5. The permissive option is a real, if small, security concession on review deployments only.

5. **The seed's `font-src` claim, if carried into the plan unchallenged, produces dead code.** Already corrected above; the risk is that it survives into implementation because it reads plausibly.

6. **Meta-tag rewriting can desynchronize from the header.** If a page sends both and the wrapper edits them independently with different fallback state, the intersection may still refuse a resource. Smallest safe fix: compute the required additions once, apply the same additions to both surfaces.

# Simpler Alternative

Do Rec-3 and Rec-4 only: fix the published contract and strengthen the gate. Skip the wrapper reconciliation entirely.

This is genuinely cheaper — no kit change, so no byte-parity blast radius, no CSP merge logic, no meta-tag handling — and it converts the silent failure into a loud one at deploy time, which is most of the diagnostic value. Consumers would then correct their own policy using an accurate contract.

I do not recommend it, for the reason the seed states directly: it makes a temporary, review-only capability depend on a permanent widening of the consumer's production policy, with a go-live cleanup obligation that will be forgotten. The seed lists that as an explicit exclusion. The simpler path is worth recording as the fallback if the merge logic proves harder to make safe than expected, and it is a legitimate phase-1 if the work needs splitting under time pressure — the two halves are independently shippable in that order.

# Checklist

**Workstream 1 — Canonical origin declaration**
- [ ] Author the dependency-free origin/directive declaration under `integrations/lens/`, following the `write-commands.ts` placement and shape precedent. Verify: `bun run hooks:typecheck`.
- [ ] Replace `deploy-core.ts:94-95` `reviewRuntimeUrl`/`reviewWidgetUrl` with imports from the declaration. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Add a parity test asserting `kit/lens-review-worker.mjs` literals equal the declaration. Verify: the new test fails when a kit literal is edited in isolation.
- [ ] Add a reference-index row for the declaration and update the `lens-review-worker.mjs` row to state CSP reconciliation. Verify: `bun issues/.scripts/audit-reference-index-drift.ts` reports no drift.

**Workstream 2 — Wrapper policy reconciliation**
- [ ] Implement the additive merge as a pure function in the kit: per-directive union, `default-src` seeding only when `default-src` is present, no-fallback directives untouched, `'none'` and report-only cases decided explicitly.
- [ ] Apply the merge to the response `content-security-policy` header.
- [ ] Add the `meta[http-equiv]` `HTMLRewriter` handler applying the identical additions.
- [ ] Preserve existing behavior: non-HTML passthrough unchanged, exactly-once script injection unchanged, existing duplicate-script removal unchanged.
- [ ] Unit-test the merge case table: absent directive with and without `default-src`; existing directive; `'none'`; duplicate directive names; multiple CSP headers; report-only left alone; no-fallback directives untouched. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/`.

**Workstream 3 — Published contract**
- [ ] Rewrite `integrations/lens/README.md` `## CSP Requirements` from the declaration: three origins, three directives, `img-src` note.
- [ ] Remove the `'unsafe-inline'` requirement and the "not supported yet" sentence. Verify: the section contains no `'unsafe-inline'` token and no singular `<widget-origin>` placeholder.
- [ ] State that wrapper-mediated review deployments need no consumer policy change.
- [ ] Record in `integrations/lens/CSP-REMEDIATION.md` that phases 2 and 3 are observed complete in the shipped runtime, without claiming Lens-team sign-off. Verify: the note cites the observed runtime evidence and does not assert an owner decision.

**Workstream 4 — Gate**
- [ ] Extend `inspectReviewScripts`/`reviewProbeValid` in `deploy-core.ts` to parse the served CSP and assert every required origin survives directive-plus-fallback resolution.
- [ ] Record the parsed policy in `widget_probe` evidence so failures are diagnosable from the evidence file alone.
- [ ] Halt with a distinguishable code so "scripts missing" and "policy refuses the scripts" are separable. Verify: `bun test` fixtures for a permissive policy (pass), a restrictive policy (halt), and no policy at all (pass).
- [ ] Update `open-site-round.md` step 3 to require the same proof. Verify: `bun run test:lens-connector`.

**Preservation constraints**
- [ ] Consumer policy values are never removed, replaced, or reordered.
- [ ] Directives without a `default-src` fallback are never touched.
- [ ] Review mode still exercises the consumer's real posture for everything that is not review tooling.
- [ ] Wrapper byte-parity enforcement (`assertReviewWrapperMatchesKit`) remains intact.
- [ ] `review_deploy` "absent" probe path (go-live proof that review is off) is unaffected.

# Open Questions For Synthesis

- `img-src`: permissive `data: https:` versus an upstream API change returning the logo origin. Recommendation stated in Rec-5; the security concession needs an explicit accept.
- Whether `'none'` on a required directive should be widened additively or should halt the deploy as an incompatible consumer policy. I lean halt: silently overriding `'none'` is the one case where "additive" stops being honest.
- Whether workstreams 3 and 4 should ship ahead of 1 and 2 as an independently valuable phase, given the simpler alternative above.

## Rebuttal Addendum

Pending rebuttal round 1 for slot a.

## Fidelity Audit

Not applicable in the planning phase.

## Addendum Log

- 2026-08-07: Initial independent planning position, slot A. Interview batch 1 delivered and answered. Q1 resolved by direct live-runtime inspection rather than operator recall; the resolved origin set corrected two seed claims (`font-src` latency, `'unsafe-inline'` necessity) and surfaced one unlisted requirement (`img-src` from partner `logoUrl`).
