# design-lane merged notes (A, B)

## Q1 path authority (#429, #439)
- Manifest unit is the identity authority; the handoff item never overrides path/spec_path/context_paths in evaluateUnits (A,B). Output `path` stays output_dir-relative, resolved once through resolveOutputDir; `spec_path`/`context_paths` use the repo-relative convention prepare-briefs.ts already emits, and design-prep's manifest switches to it (B; A agrees). Hash keys are normalized repo-relative strings plus bytes (A,B).
- Delete unitPathOf's absoluteness heuristic and the item overlay for identity fields (A,B). B adds an admission refusal when handoff and manifest disagree; A drops it because the evaluator no longer reads item identity, so a disagreement cannot complete anything (A).
- Old-spelling records stay stale; affected units redispatch; no hash migration (A,B).
- Pitfall: record → unchanged read → input edit → stale must be proven through a real design-prep handoff (A,B).

## Q2 attempt identity (#433)
- B: persisted per-unit prepared-generation binding (generation number + semantic input fingerprint incl. contract revision), ids/log paths derived from it.
- A: no new binding; site id `homepage-design-<net>-<site>-c<cycle>-r<revision>` (new format cannot collide with legacy `-<site>-<rev>` logs), plan id `homepage-design-<net>-plan-<fingerprint of plan inputs: config, sitemaps, directions-validation reasons, contract revision>`. Identical inputs reuse the id (idempotent); a repeat of completed identical work is refused by the guard, which is correct.
- Both keep log-collision unchanged and never delete old logs (A,B).

## Q3 directions (#432)
- Extract check-homepage-directions' validation into one importable function used by the CLI gate and design-prep (A,B). Invalid existing directions are treated as needing a plan: emit the network-plan unit with the violations and the old file as input, no site units (A,B). Delete `?? {}` (A,B). I/O errors stay errors (B).

## Q4 renderer target (#427, #431)
- One resolver (resolveRendererVersion) result is passed into content briefs and used by gates and build (A,B). For #431 the writer receives the resolved target, so a pinned site gets roots-shape chrome; a re-plan does not cancel a pin (B; A adopts, respects B-built).
- design-prep never lowers an existing target; newly admitted package redesigns target RENDERER_VERSION; DESIGN_MIN/PACKAGE_MIN is a floor only (B; A agrees).
- #427 chrome shape: B stages a narrow chrome content repair dispatch per redesigned site before design (writer picks routes). A migrates deterministically in design-prep at the moment it raises the target: nav_routes = the existing section-root routes with their existing labels (the menu the site already shipped), validated by the same routes rule; no model call, no extra dispatch. Differ.
- B retires upgrade intent after build; A skips retirement (intent equal to build pin is inert once never lowered). Differ (minor).

## Q5 client link (#436)
- One rule definition: extract audit-core's link payload decision into a pure function over plan + route HTML; the audit calls it on dist, check-site-design calls it on the pages it just rendered (B; A adopts over its renderer-halt idea, which would be a second definition). Designer instructions point at the link plan placement (A,B).

## Q6 contact copy (#440)
- Contact brief carries one fact: the page shows a form whose messages are not delivered; page-kind-contact tells the writer not to claim there is no form, nor sending, receipt or reply (A,B). Form stays (B-contact) (A,B).
- B: on renderer transition, review and repair selected sites' retained contact copy through the writer repair lane, staged with Q4. A: forward fix only; retained consumer copy is the consumer's repair (re-enter content-review or edit), no new staged dispatch. Differ.

## Differences to rebut
Q1 admission refusal; Q2 binding vs id format + fingerprint; Q4 deterministic migration vs staged chrome dispatch, and intent retirement; Q6 retained-copy repair.
