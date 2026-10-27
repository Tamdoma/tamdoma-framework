# G3 merged notes: click fix shape

Sources: map-A/B/C section G3 (../mockup-lane-false-stops/slots/), plus A research 2026-10-25 (forks/click-fix-shape.md Findings).

## Q1 Expansion owner

- O1 serializer expands (A): `serialize-gtm-import.js` rewrites every `click`-type trigger's `cssSelector` condition on `{{Click Element}}` to root-or-descendant, comma-aware (functions, quotes, escapes), idempotent, invalid branch refused; it also sets Just Links `waitForTags`/`checkValidation` false. One deterministic rule, covers every manual import (standard, declined rebuild, offer), no model-facing text change, no paid run. Cost: desired state keeps the raw selector, so desired state and import differ in that field; the untouched API path keeps the old form until it is woken (operator "not now").
- O2 mapping text writes expanded selector, serializer only preserves (B D7 O1): one semantic source; but a model does comma-aware expansion every run, unrepeatably (C O1 risk).
- O3 mapping writes expanded, serializer/verify refuses unexpanded (C O3): truthful desired state plus a mechanical check; two copies of the rule (model writer text + checker) and an agent must repair refusals.
- Slots differ: A picks O1; B leans O2; C leans O3. B and C both cite the future API path reading desired state (C R4). A's answer: the operator locked the API path untouched and "not now"; when it wakes, that chart owns it. Doc templates still change Just Links flags to false so docs agree.
- Pitfall: offer `SHARED_BASE_DRIFT` compares serialized shared resources with the before-export; expansion must run before that comparison so an already-expanded container does not read as drift (B F13). Removed by applying expansion inside trigger transform, a done-criterion.

## Q2 Proof and 3a sequencing

- O1 local proof now, 3a held (A, C Fork 2 O1/R3): bun tests on the serializer (#149 Maps selector, multi-branch, comma inside `:is()` and quoted attribute, invalid branch refused, second run idempotent, linkClick untouched with flags false, offer Page Path kept, shared drift still refused) plus one Playwright check on a local fixture: a click on a child icon yields a Click Element that matches the expanded selector via real `Element.matches` and not the raw one, a neighbour matches neither. The live census/click set (Taken 3a) moves to its own held chart waiting for the operator's live GTM test. #149 closes on this leaf. Cost: no observed firing in a real container.
- O2 build 3a now (B D9 O1): census and click set in the website and landing acceptance flow with a real container. Needs an operator-imported, published disposable container, a test site and a grant; the chart waits on the operator, as it did on 2026-10-06.
- O3 local simulated trigger evaluation harness (C Fork 2 O2): re-implements GTM matching; covers our selector, not GTM.
- Slots differ: B holds 3a as binding (F10). A and C: operator 2026-10-06 deferred GTM testing, operator 2026-10-25 wants the fix closed, so 3a is sequenced, not dropped.

## Q3 GA4-direct binding

- O1 data-driven handler (A, B Q8, C F3): the handler iterates `tracking.custom_events` and uses `target.closest(event.selector)` per event, emitting that event's name once per activation; closest on the selector list already covers descendants. Proven by a Playwright click on a child of a non-default selector with `gtag` calls recorded at the page boundary.
- O2 doc-only edit proven at the next live build: no proof in this leaf.
- Open: whether the handler stays a doc snippet the build model copies or becomes a committed file the build includes; a doc snippet cannot be tested without a paid build run.

## Off route (A)

- Re-importing existing client containers such as Stopsol: operator work via the existing re-export and Merge import; names are stable.
- gtm.md dataLayer `cta_click` push: no customEvent trigger listens for it, so it is not a second firing path; cleanup outside #149.
- gtm-managed-reconcile: API only, dropped by the operator correction.
