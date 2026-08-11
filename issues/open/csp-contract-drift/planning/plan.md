# Planning Brief: csp-contract-drift

Imported from portable seed report `issues/open/csp-contract-drift.md` on 2026-08-11. Every `##` section below the intent fields is moved verbatim from that report and is unverified pre-planning intake until a position pass grounds it.

## User Intent Snapshot

- **Requested change:** Give the Lens review-mode wrapper ownership of Content-Security-Policy reconciliation for the review tooling's own origins, republish the embed CSP contract so it describes the shipped runtime, and strengthen the review-mode deploy gate so script presence is no longer accepted as proof of a working review surface.
- **Outcome sought:** A consumer page whose policy names none of the review tooling's origins runs the review widget successfully, with no change to the consumer's own shipped policy, and the published contract stays tied to runtime reality.
- **Why this matters now:** A client review link was shipped to a client and rendered nothing. The consumer honored the published contract exactly, so every consumer following that contract fails the same way, and the stricter the consumer's policy the more certainly it fails.
- **Constraints and exclusions:** Excluded — the local remediation already applied in the consuming project, and widening any consumer's production policy. Policy extension must stay additive and review-scoped; the origin set is product infrastructure held in this repository, never sourced from consumer configuration, a per-project deploy config, or a runtime fetch.
- **Decision trigger:** The grill settled all four load-bearing choices (origin-set source, contract ownership, gate depth, absent-header behavior). Planning is decided when the two positions agree on how those locks are built: the shape of the shared origin-set module, which directives it declares, and how the gate reports a policy mismatch.

An operator opened a client review link for a fully built, deployed site so a client could annotate real pages. Every deployment gate had passed and the review-mode wrapper was verified to be injecting both review-widget scripts exactly once on real asset-backed routes. The operator opened the link and the annotation interface never appeared. The browser console showed the widget's stylesheet blocked by the page's Content-Security-Policy.

The operator's position was that this should not be happening at all, and that the remedy should be structural rather than a local allowance. Investigation confirmed the consumer site was not misconfigured: it satisfied the published embed CSP contract exactly, and the widget still could not render.

## Observed Symptom

The review widget's scripts load and execute; its stylesheet is refused by the consumer page's policy, so the widget is present in the document but paints nothing. To the reviewer this is indistinguishable from a dead link — the page looks entirely normal and there is nothing to click.

The consumer policy met the published contract on both of its stated requirements: the documented script origin was present in the script directive, and inline styles were allowed in the style directive. The blocked resource was neither. It was an **external stylesheet served from a different origin than the one serving the scripts** — an origin the published contract never names.

Three further properties made this worse than a single missing entry:

1. **The required origins are plural, and the contract's vocabulary is singular.** The runtime is served from the documented product origin, but it fetches its stylesheet from a widget-asset origin and calls a separate API origin. The contract's singular "widget origin" phrasing cannot express a set, so even a consumer reading it carefully cannot derive the correct allowlist.
2. **A second violation sat behind the first.** The consumer's font directive was restricted to same-origin. Any widget webfont would have been refused the moment the style directive was corrected. Remediating only the violation visible in the console would have produced a second identical incident.
3. **The API origin passed by coincidence.** It was permitted only because the consumer's connect directive happened to carry a broad wildcard for unrelated reasons. A stricter and equally valid consumer policy would have failed there too, with no warning.

## Expected Behavior

A review-mode embed should either work on any consumer page whose policy honors the published contract, or publish a contract that accurately describes what it now requires. One of those two must hold at all times.

More specifically: a review-only capability should not require the consumer to widen the security policy its production site ships. The review wrapper is the only component that knows review mode is active and it already rewrites the response; it is the correct place to admit the review tooling's own origins, additively and temporarily, leaving the consumer's policy otherwise intact so the review still exercises the site's real posture.

## Violated Intent

The embed's published CSP contract stopped describing the embed's actual runtime requirements, and nothing detected the divergence.

The product had already begun executing its own documented remediation plan — moving static widget CSS out of inline injection and serving it externally from the widget origin, explicitly so that an origin allowance could replace the inline-style allowance. That change shipped. The consumer-facing contract was never updated to match. The result is a documented promise that is not merely incomplete but **actively misleading**: it tells consumers to allow inline styles for a stylesheet-delivery path that no longer uses them, and omits the origin that replaced it.

The deeper intent violation is directional. A temporary, review-only capability was made to depend on a permanent change to the consumer's production security policy — and one the consumer would then have to remember to remove at go-live.

## Why This Is Systemic

This is not a misconfigured project. The consumer complied with the contract as written and still failed, which means every consumer following that contract fails the same way. The defect lives in the shared embed contract and in the review wrapper's declared responsibilities, not in any one site.

It is also a repeat of a known failure mode in this codebase. A prior defect in the same review path had review mode unable to function **by construction**: the generated platform configuration was well-formed and schema-valid but omitted the key that routes requests through the wrapper, so the wrapper only ran on requests that missed the asset manifest. Every automated gate passed and the failure surfaced only from a live probe after a successful deploy.

The shape here is identical. Every gate passed. The wrapper was correct and verified injecting. The failure is one layer beyond what any gate inspects: the scripts were confirmed **present in the document**, and presence was treated as proof of function. Nothing verified that the widget could actually **render** on the page it was injected into.

That recurrence is the systemic signal. This class — a shipped artifact whose runtime behavior was never verified to produce the outcome it exists to produce — is already seeded separately; this issue is a second confirmed instance in the same subsystem, arriving through a different layer.

## Broken Systemic Contract

Three contracts failed together:

1. **The published embed CSP contract** states requirements that no longer match the shipped runtime, in vocabulary structurally incapable of expressing the true requirement (a set of origins, not one).
2. **The review wrapper's declared responsibility** covers script injection and non-HTML passthrough, and is silent on response policy headers. Injecting a third-party asset loader into a page without reconciling that page's policy against what the loader fetches is an incomplete injection contract.
3. **The review-mode gate's definition of success** is script presence. Presence and function are different claims, and only the weaker one is checked.

## Scope Of The Problem

Any consumer running review mode behind a restrictive policy. The stricter the consumer's policy, the more certainly it fails — so the failure mode is **inversely correlated with consumer security posture**, punishing exactly the consumers who did the most careful work.

Silent by nature: the reviewer sees a normal page and reports that the link "does nothing". The operator sees passing gates. Diagnosis requires opening a browser console, which no automated step in the path does.

## Recommended Direction

Give the review wrapper ownership of the policy reconciliation it implies. Because it runs only in review mode and only on HTML responses, it can extend the relevant fetch directives with the review tooling's origins **additively** — preserving every consumer value, seeding any absent directive from its fallback rather than inventing one, and never touching directives that have no fallback. The consumer's shipped policy stays untouched and the review still exercises it for everything that is not review tooling.

When the served response carries no Content-Security-Policy header at all, the wrapper adds none and passes the response through unchanged. Nothing was blocking the widget, so there is nothing to reconcile, and inventing a policy would impose a security posture the consumer never chose and could break unrelated page resources the invented policy omits.

Then close the contract gap at the source: publish the complete origin set rather than a singular placeholder, cover every directive the runtime actually exercises (including fonts, which are currently latent), and tie the published contract to the runtime so the next delivery change cannot silently invalidate it. The origin set lives in one shared module in this repository, declaring every origin against the directive it belongs to, and both the wrapper and the deploy gate import it — replacing the two duplicated single-origin string constants that exist today so the two surfaces provably agree. Republishing `integrations/lens/README.md` is in scope for this issue and is written from that module; a Lens-side origin change is a framework release, which is already true of the hardcoded constants being replaced.

Finally, strengthen the gate. Script presence should not be sufficient evidence of a working review surface. The gate reads the deployed page's served Content-Security-Policy header and checks every required origin against the directive that governs it, halting with a message naming the specific missing origin and directive. That executable check is also what verifies the republished contract — no framework surface can audit the external Lens runtime directly, so the gate running against a real deployed page is the verification loop that keeps the document honest. It is a header parse plus a set comparison, needing no browser and no new dependency, and it would have caught this incident at deploy time.

## Acceptance Criteria

- A consumer page with a restrictive policy that names none of the review tooling's origins runs the review widget successfully, with no change to the consumer's own shipped policy.
- The consumer's original policy values survive the review-mode transformation intact; directives without a fallback are unmodified.
- A consumer page that serves no Content-Security-Policy header at all is passed through with no policy header added.
- The published contract enumerates the full origin set and every directive the runtime exercises, is generated from or checked against the shared origin-set module rather than hand-maintained, and is verified by the deploy gate running against a real deployed page rather than asserted in prose.
- The review-mode gate fails when the injected tooling is present but the served policy does not admit every required origin, and its failure names the specific missing origin and directive.
- The wrapper and the deploy gate read the same origin-set module; neither carries its own copy of an origin string.

## Constraints And Exclusions

- **Excluded: the local remediation already applied.** The consuming project's wrapper fix and its accompanying regression test are local resolution, not part of this systemic scope.
- **Excluded: widening any consumer's production policy.** That path was considered and rejected; it inverts the dependency and creates a go-live cleanup obligation that will eventually be forgotten.
- Extending the policy must remain additive and review-scoped. Removing or replacing the consumer's policy during review would make the review stop exercising the real posture, converting this defect into a worse one: a site that passes review and breaks in production.
- The origin set is product infrastructure, not consumer infrastructure; it should not be sourced from consumer configuration. It is also not fetched from a Lens API at request time and not generated into per-project deploy config — both were considered and rejected, the first because it breaks review pages whenever the endpoint is unavailable, the second because it puts product infrastructure into consumer-scoped configuration.
- **Excluded: a browser-based render probe in the deploy gate.** The gate's assertion is a served-header parse against the shared origin set. A real browser render check was considered and deferred; it would catch non-policy render failures too, but costs a browser dependency and a new flake class on a gate that blocks go-live. Revisit only if a render failure appears that is not policy-shaped.
- **Excluded: auditing the Lens widget runtime directly.** This repository does not contain it, and `integrations/lens/CSP-REMEDIATION.md` states its own plan is not a runtime audit. The deploy gate against a real deployed page is this issue's substitute for that audit.

## Sanitized Evidence Summary

A built-site review round was opened against a deployed preview host after all deployment gates passed, including a live probe confirming both review scripts injected exactly once on asset-backed routes. The widget did not render. The consumer's policy satisfied both stated requirements of the published embed contract; the blocked resource was an external stylesheet from an origin the contract does not name. Inspection of the runtime showed it references two origins beyond the documented one. A second violation was latent behind the first in the font directive, and a third passed only by coincidence of an unrelated wildcard. The product's own remediation plan documents the delivery change that invalidated the contract, which means the divergence was planned, executed, and never propagated to consumers.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md`
- `integrations/lens/README.md`
- `integrations/lens/CSP-REMEDIATION.md`

## Doc/Code Tensions

Moved from the seed report:

- **Published embed contract vs shipped runtime (diverged).** The integration README states review mode requires the widget origin in the script directive and inline styles in the style directive. The shipped runtime loads an external stylesheet from a separate widget-asset origin, so a consumer honoring the documented contract exactly still gets a blocked stylesheet. The remediation document in the same directory describes precisely this delivery change as an intended phase, confirming the divergence was executed upstream and never propagated to the consumer-facing contract.
- **Contract vocabulary vs actual requirement (diverged).** The contract names a single "widget origin". The runtime exercises three distinct origins. The singular phrasing cannot express the requirement even when a consumer reads it correctly.
- **Wrapper's indexed responsibility vs its implied obligation (diverged).** The framework reference index describes the wrapper as passing non-HTML assets through and injecting each review script exactly once into HTML while review mode is on. Response policy headers are absent from that description, yet injecting a third-party asset loader necessarily implies reconciling the page policy that governs what the loader may fetch.
- **Review-mode gate semantics (diverged).** The deploy path's review gate proves script presence and position in the document. It does not prove the injected tooling can function under the served policy, so a page can pass every gate while the review surface is inert.

Resolved live against this checkout during the import grounding pass:

- **Contract vocabulary (confirmed diverged).** `integrations/lens/README.md` `## CSP Requirements` publishes exactly `script-src <widget-origin>; style-src 'unsafe-inline';`. The placeholder is singular, no other directive is named, and `font-src` and `connect-src` appear nowhere in the file.
- **Wrapper silence on response headers (confirmed diverged).** `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` constructs its rewritten response from `new Response(html, response)`, carrying the upstream headers through unchanged. It contains no header read or write of any kind, so the consumer's served policy reaches the browser exactly as the origin sent it while two third-party scripts have been added to the document.
- **Gate semantics (confirmed diverged).** `deploy-core.ts:inspectReviewScripts` asserts `runtime_count`, `widget_count`, `runtime_in_head`, and `widget_in_body` only, and `probeReviewWidget` halts `REVIEW_WIDGET_PROBE_FAILED` on those counts alone. `deploy-core.ts` contains no occurrence of `csp` or `content-security` in any form. The connector probe at `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 3 is the same presence-only assertion at the round-opening layer.
- **Seed claim "that change shipped" (unresolvable in this repository).** `integrations/lens/CSP-REMEDIATION.md` assigns Phase 2 (static CSS extraction) to the Lens team, states at line 12 that the plan "is not a direct audit of the Lens widget runtime," and lists under `## What the framework already changed` only the README CSP section and an additive `adoptStyles(css)` path in `.claude/skills/_shared/patterns/shadow-dom-shell.ts`. Nothing in this checkout evidences Phase 2 having shipped. The seed's claim rests on the live browser violation observed downstream, which is credible evidence but is not a framework-side surface.
- **Seed characterization "actively misleading" (partially overstated).** `integrations/lens/README.md:212` explicitly states "Strict-CSP compatibility for Lens review mode is not supported yet," so the published contract does declare a limitation rather than promising unqualified support. The divergence that stands is narrower and still decisive: the contract's stated requirements do not admit the stylesheet the runtime actually fetches, and a consumer meeting both stated requirements still fails.
- **The origin set is not derivable from this checkout (gap).** `lens-review-worker.mjs` and `deploy-core.ts` both hardcode a single origin, `https://lens.tamdoma.ai`. No framework surface names a widget-asset origin, an API origin, or a font origin. Whatever produces the complete origin set has to be decided in planning, not read out of the current code.

## Addendum Log

- 2026-08-11 — Imported portable seed report `issues/open/csp-contract-drift.md`; sections moved verbatim, six seed grounding anchors re-resolved live, resolution results recorded above.
- 2026-08-11 — Brief grill round 1: operator locked the shared in-repo origin-set module, in-scope contract republication verified by the gate, a served-header parse as the gate's assertion, and pass-through on an absent policy header.
- 2026-08-11 — Scope lock: a prior cycle for this slug reached `C-ready` on 2026-08-07 and was deliberately discarded in the 2026-08-11 lifecycle restart (`HANDOFF-2026-08-11-session1.md`). This unified cycle is the live one. Operator authorized mining the discarded artifacts at commit `a856cae3` as planning input: its slot-A review findings, and its contract module at `0161cd84:integrations/lens/review-csp-contract.ts`, which carries the three origin values and directive chains. None of that code exists in the working tree. Consequence for both slots: the origin set is recoverable rather than blocked on Lens, and the gate's assertion is not a header parse alone — CSP also arrives via `<meta http-equiv>`, multiple policies compose restrictively, and `'strict-dynamic'` in a governing directive voids host allowlists.
- 2026-08-11 — Slot B position interview: operator confirmed the current-checkout requirements `script-src https://lens.tamdoma.ai`, `connect-src https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`, and `style-src 'unsafe-inline'`, and prohibited a guessed `font-src`; the preceding scope lock separately authorizes the recovered stylesheet origin.
