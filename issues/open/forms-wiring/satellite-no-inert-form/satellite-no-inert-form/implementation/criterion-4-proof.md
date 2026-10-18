# Criterion 4 proof record

Criterion: "Freshly written contact and thank-you copy reaches rendered
pages with no form and no receipt claim in a real network build at this
leaf's head, recorded with revision, date and command."

## Commands

Live run (produced the freshly written copy + network build):
```
akrogon run-check --name "live-replay" -- \
  bun .claude/workflow/scripts/run-satellite-live-replay.ts \
    --evidence-dir .temp/satellite-live-replay/6d1ed9871
```
Run `a9c48df6-3a2a-4046-9ad2-1408a9253219`, 2026-10-18 UTC.
Check log: `check-live-replay-1792332126786-171596.log`.
Consumer: `.temp/satellite-live-replay/6d1ed9871/consumer/` (preserved).

Head-rendered re-build (the leaf's head is `722798de5`, renderer 1.8.1;
the consumer shipped 1.8.0, so its `.claude` was synced to the head's
frozen 1.8.1 bundle + `render-sites.ts`/`modules.json`/`styles.ts`,
then all four sites re-rendered through the real upgrade path):
```
AUDIT_SATELLITE_EXIFTOOL_VERSION=13.10 AUDIT_SATELLITE_LIGHTHOUSE_VERSION=12.4.0 \
  bun .claude/skills/dev-render-satellite/scripts/run-sites.ts \
    --network fixture-network-2026-q1 \
    --upgrade /tmp/up-181.json           # {"to_version":"1.8.1","site_ids":[all 4]}
    --audit-evidence-dir .temp/audit-ev-181/audit-evidence
```
Report: `rendered 4 sites @ renderer 1.8.1, comparison=pass`. The audit
stage consumed the same recorded lighthouse/contrast/exiftool evidence
shape the live driver fabricates and passed.

## What the run completed

foundation-init through network-rendered-review inclusive, on a real
forked worker fleet (14 content batches, 1 review batch): research,
plan, content prep/writing/finalize/review, planted-fault verify gate +
repair + accepted rerun, photo gate, two-pass network build, review-prep,
4-site rendered review.

## Observed (preserved dist, now on 1.8.1)

- `<form` occurrences across 93 rendered pages: **0**
  (`grep -rl '<form' */07-build/dist | wc -l`).
- Contact pages (4) carry the `reach-note` disclosure, verbatim site-1:
  "This page has no way to send a message. Nothing is sent or stored
  from it."
- Thank-you pages (4) carry the rewritten `confirmation`, verbatim
  site-2: "You have reached the end of the contact path. Nothing was
  sent and nothing was stored, so there is no message waiting on our
  side."
- Receipt-claim scan over all dist HTML: only the negated disclosures
  above; no claim of sent/received/promised reply (1 match, the site-2
  negation itself).
- Layout re-measure of the exact pages that halted the gate
  (`page-measure.mjs` over `serveStatic`):
  - `overflow_x_px` at 360px: **0** on every site (was 255/152/122/192).
  - `header_fit` at 1440px: `{rows:1, overflow_px:0}` on every site
    (was overflow 140/210 on sites 1/4).
  - `header_fit` at 1024px: `{rows:0}` — menu mode, expected.
  - `failed_requests` and `console_errors`: 0 on all four sites.

## Frozen-head re-check

`grep -c 'contactForm\|<form' renderers/1.8.1/render.js` = 0.

## What is NOT proven

The replay's own receipt never reached `network-human-gate`: the
network-review-verify gate halted `PAGE_CONTENT_REPAIR_REQUIRED` on the
measured chrome overflow now shown fixed. `check-satellite-live-replay.ts
--receipt` has not seen a green run; a full-receipt confirmation still
needs one live run against `722798de5`+ where the gate can accept.
Criterion 4's own text — real network build at leaf head, no form, no
receipt claim — is proven by the 1.8.1 re-render above.
