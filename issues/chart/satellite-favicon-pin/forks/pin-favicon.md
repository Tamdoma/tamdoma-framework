# Pinned-site favicon

## Question

Q1. When a site rebuilds on a frozen renderer bundle older than the current `RENDERER_VERSION`, what decides whether `favicon.png` is written into its dist? Options seen so far: commit keyed on the site's favicon record and a "bundle links the PNG" capability (frozen bundles 1.7.0 and later) instead of `rendererVersion === RENDERER_VERSION`; commit only when a record exists; refuse the run at start with an upgrade remedy; audit skips older pins.

Q2. Should the per-site audit also check, for every site whether or not it has a favicon record, that each page's `rel=icon` href resolves to a file in dist, or stay record-only as today?

### Carries

- satellite-favicon migration Q3 3c (operator 2026-10-13): only fresh sites render with the favicon renderer; existing v2 sites keep their frozen renderer; no migration; `renderer_upgrade` stays the operator's route. [forks/migration.md](../../satellite-favicon/forks/migration.md)
- satellite-favicon Q1 1a / Q2 2a: a site's recorded mark is its identity; live sites keep their recorded mark; audit fails on missing record or record/link mismatch. [forks/favicon-identity.md](../../satellite-favicon/forks/favicon-identity.md)
- satellite-network-simplify Q16 16a: each site's build record pins its renderer version; rebuilds use it unless the operator upgrades, so a later renderer change cannot restyle old sites. [forks/process-shape.md](../../satellite-network-simplify/forks/process-shape.md)
- Comment at `render-sites.ts` `renderSiteRecorded`: "older pins ship no favicon (criterion: a site pinned to an old renderer must not gain one)".
- Opening map: #350 holds at main bdf91be0b (A,B,C). [map-merged](../../handback-offer-withdrawn/slots/map-merged.md)

## Findings

Blind notes [B](../slots/pin-favicon-B.md), [C](../slots/pin-favicon-C.md); merged [notes](../slots/pin-favicon-merged.md); rebuttals [B](../slots/pin-favicon-rebuttal-B.md), [C](../slots/pin-favicon-rebuttal-C.md). Inspected at main bdf91be0b, 2026-10-21.

- better-than-training: frozen bundles 1.0.0–1.6.3 link the hashed logo SVG as icon; 1.7.0–1.9.1 set `favicon: "/favicon.png"` unconditionally for dist output and link it; first PNG bundle commit `40bbabf3f` (A,B,C).
- better-than-training: `render-sites.ts` `renderSiteRecorded` gates `verifyFaviconRecord` and both `commitFavicon` calls on `rendererVersion === RENDERER_VERSION` (1.9.1) (A,B,C). `planFavicons` plans fresh marks only for current-version targets; `commitFavicon` with no plan entry writes iff a record exists (B,C).
- better-than-training: `audit-core.ts` `verifyFavicon` returns null with no record; with one it requires one icon link per page equal to `png_href` and file bytes equal to a redraw (A,B,C).
- better-than-training: `test/favicon-e2e.test.ts` covers a 1.6.3 pin without assignment artifacts (B,C).
- B and C first picked a ≥1.7.0 capability floor beside the record and withdrew it in rebuttal: the audit already halts a stray record on an SVG bundle, so the floor protects no state that passes.
- Standing dissent B: a recordless ≥1.7.0 pin should halt before rendering (missing-record diagnosis) rather than at the per-site audit after dist is rewritten. C disagrees: that brings bundle-capability knowledge back into the render path, and dist is deleted and regenerated on every render (`site-dist.ts`).

## Taken

A's pick under autopilot, 2026-10-21: "1a 2a".

- Q1 1a: the site's favicon record decides. `renderSiteRecorded` calls `verifyFaviconRecord` and `commitFavicon` on one shared condition with no renderer-version comparison, in both the frozen and dev-source branches; a recorded site on any pinned renderer redraws its recorded recipe, passes the hash check and has `favicon.png` written before `treeHash`. `planFavicons` is unchanged: fresh marks only for current-version targets, so no pinned site gains a new mark (migration 3c). The stale comment "older pins ship no favicon" is replaced by the record rule. Reason: writer and audit share one rule (the record), no version constant, removes the release-bump failure class. Rejected: 1b version floor (extra constant and bundle-walking test protecting no state that passes the audit; B,C withdrew it), 1c refuse with upgrade remedy (blocks every recorded network per release, breaks Q16 16a and 3c), 1d audit skips older pins (ships broken links, breaks favicon-identity 1a).
- Q2 2a: the per-site audit checks, for every site with or without a favicon record, that each local `link[rel="icon"]` href on every dist HTML page resolves to a file inside dist, halting with its own code (not `FAVICON_RECORD_MISMATCH`). Zero icon links passes. Root-relative hrefs resolve against dist, relative ones against the page's directory; `?`/`#` stripped, percent-decoded, escapes from dist fail, external and `data:` hrefs skipped. Recorded sites keep today's checks, codes and messages. Reason: the destination requires no page to link a missing favicon file, which today passes per-site audit without a record. Rejected: 2b record-only (recordless broken link surfaces only at network comparison with the wrong cause); exactly-one-icon rule for every site (unasked presence rule).
- Recordless ≥1.7.0 pin: no pre-render halt; Q2's per-site check fails it at that site; `renderer_upgrade` stays the operator's route. Standing dissent B (pre-render missing-record halt).
- Binding avoidance mechanisms: one predicate for verify and commit; commit before `treeHash`; recorded recipe and hashes reused, never current tokens; href resolver proven on a 1.6.3 SVG dist and a missing PNG.
