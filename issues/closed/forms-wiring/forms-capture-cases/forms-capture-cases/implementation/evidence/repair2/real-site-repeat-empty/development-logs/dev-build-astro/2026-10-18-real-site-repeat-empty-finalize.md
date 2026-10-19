---
skill: dev-build-astro
result: FAILED
status: failed
coverage: complete
inventory:
  - website/f3-repeat-empty/public/robots.txt
  - website/f3-repeat-empty/public/_headers
  - website/f3-repeat-empty/csp-policy.json
  - website/f3-repeat-empty/.indexability-intent.json
  - website/f3-repeat-empty/.page-bindings.json
  - website/f3-repeat-empty/.page-map.json
  - website/f3-repeat-empty/page-map-writer.cjs
  - website/f3-repeat-empty/astro.config.mjs
  - website/f3-repeat-empty/src/utils/section-content.ts
  - website/f3-repeat-empty/dist-mpa/
local_plans:
  - finalize/page-assembly-finalize
  - phases/build-verify
  - phases/post-build-gate
---

# dev-build-astro: real-site-repeat-empty-finalize

## Plan

Route `page-assembly-finalize`, run in order: finalize/page-assembly-finalize, phases/build-verify, phases/post-build-gate.
Rationale: the handoff phase `development-page-assembly-finalize` binds this route. `offer_slug` is unbound.

## finalize/page-assembly-finalize

1. Batch completion: manifest units index and about are `complete`. Page assembly batches complete: 2 completed, 0 failed out of 2.
2. 404 override present: src/pages/404.astro left unchanged (already uses BaseLayout with `noIndex={true}`).
3. robots.txt: no override existed, so `public/robots.txt` was written with `Sitemap: http://localhost:8143/sitemap.xml`.
4. Form entries: the batch log reports no forms, and prep/forms-provision found none.

```yaml
form_entries:
```

5. Archetype stamping: `src/pages/thank-you.astro` and `src/pages/form-error.astro` match the terminal-segment constant and already declare `noIndex={true}`. They were left unchanged as project-authored.
6. Status-page emission: skipped because form_entries is empty. The generator was not run.
7. Schema: finalize wrote no JSON-LD and ran no verifier.
8. `.indexability-intent.json` lists `/thank-you` and `/form-error`.
9. `.page-bindings.json` holds 5 bindings: the 2 batch bindings verbatim, plus finalize-owned /404, /thank-you and /form-error. Each finalize-owned binding has a same-stem `src/data/pages/*.json` data_file.
10. `page-map-writer.cjs` was installed byte-identical to the kit. The `page-map` hook and import were added to `astro.config.mjs`.
11. `src/utils/section-content.ts` was copied byte-identical from the kit.

## phases/build-verify

- Pre-build: `write-policy.ts` was run with `--analytics` and `--font-delivery`. It wrote `public/_headers` and `csp-policy.json`.
- `scripts.build` is present. `SITE=http://localhost:8143 npm run build` exited 0 and built 5 pages into `dist-mpa/`, all expected routes.
- Data artifacts: the largest JSON is `.build-origin.json` at 880 B. None are over 100KB.
- Composition coverage: 3/3 sections mapped. Mockup coverage does not apply because there is no mockup_path.

## phases/post-build-gate

| gate | result |
|---|---|
| csp-freshness (pre-check) | PASS |
| default-404 | PASS |
| composition-coverage | PASS (0 orphan keys) |
| data-granularity | PASS |
| architecture-compliance | FAIL: Check 16, 7 parity violations |
| markdown-leak-dist | PASS |
| h1-meta-content | FAIL: `META_H1_EMPTY:/about.html` |
| motion-coverage | PASS |
| sitemap-shape | PASS |
| page-map | PASS |
| archetype-intent | PASS |
| nav-closure | FAIL: `NAV_CLOSURE_SPEC_INVALID: desktop.items must be an array` |
| href-gate | FAIL: 8 x `HREF_TARGET_MISSING:*:/contact:no-built-file` |
| consent-lifecycle | PASS |
| analytics-id-presence | PASS |
| schema-conformance | FAIL: `SCHEMA_PLANNED_ROUTE_MISSING:/about/` |
| script-execution | PASS |

Subroutine checks: verify-metadata-boundary PASS. verify-content-specimen reports no `comp-rich-text`, which does not apply to this fixture. Manual greps: no writer metadata, and the only non-md `set:html` are the escaped JSON-LD scripts.

Blocking findings and their owners:

- F1 Check 16: the verifier expects component names `Hero`/`Body`, but the component map's `astroComponent` maps comp-hero to PageHero and comp-body to ContentBlock. Owner: verifier name resolution or the fixture map.
- F2 h1 /about: about.astro renders no PageHero, so no H1 is emitted. This is the repeat-empty capture recorded in the batch residue. Owner: page assembly or approved data.
- F3 nav-closure: the fixture `_navigation-spec.json` has `pages[]` and no `desktop.items`. Owner: the fixture spec.
- F4 href-gate: `/contact` is linked from BaseLayout.astro:115 and NavMenu.astro:13, but no contact route is built. Owner: the layout/nav source, or a missing contact page.
- F5 schema-conformance: the plan route is `/about/`, but the build uses `trailingSlash: 'never'` with `format: 'file'`, so the route is emitted as `/about`. Owner: the schema plan route form or the verifier's route normalization.

## Return

FAILED
Log: /.spec/development/logs/dev-build-astro/2026-10-18-real-site-repeat-empty-finalize.md
Page files: 404.astro unchanged; public/robots.txt written; archetype pages unchanged; no status pages emitted; .indexability-intent.json; .page-bindings.json; page-map-writer.cjs; src/utils/section-content.ts
