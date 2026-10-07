---
skill: dev-build-astro
handoff_id: gate-route-binding-build-verify
status: PASS
date: 2026-10-08
---

# dev-build-astro build-verify log

Route: build-verify

## Summary

Plan: [phases/build-verify, phases/post-build-gate], run in order. PASS.

Coverage: complete

## phases/build-verify

- `npm run build` exit 0, 0 errors. 6/6 routes built. dist-mpa 56K.
- `.build-published.json` refreshed (built_at 2026-10-07T23:42:33Z).
- Largest JSON 358 B. Composition coverage vacuous (no composition JSON, no mockup).

## phases/post-build-gate

`npx astro check` 0 errors. Gates run one per call, dist_root from build record.

- PASS: default-404, composition-coverage, data-granularity, markdown-leak-dist, h1-meta-content, motion-coverage, page-map, archetype-intent, nav-closure (no nav spec), analytics-id-presence, script-execution
- SKIP (enabled: false): architecture-compliance, sitemap-shape, consent-lifecycle, schema-conformance
- metadata-boundary PASS. Manual greps empty. Content specimen not run (no `_component-library.html`).
