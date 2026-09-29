# Review B: canonical-gates (check.review)

Base: `17c2d82de9db17824adeaa42f7c846a21c4862bb`
Reviewed head: `c9273fcbd0ac63b5e4e49c824cc3a4c30b9b2445`
Mode: blind initial review; peer review not read. No debate artifacts exist (`debate: no`), as expected.

## Scope verified

- Diff is 80 files; non-fixture list matches plan checklist items 1-4 and 6-11 exactly.
- No `AREA.md` in the diff, so no area path check applies.
- Exclusions hold: no touch to layouts, `page-url.ts`, `seo-structured-data.md`, finalizer, site-url, `migrate-to-baseline.js`, or `issues/` paths.
- Unchanged docs: `seo-structured-data.md:252` ("let `verify-sitemap.js` fail if sitemap membership drifts") is still true; no other unchanged page describes the two verifiers' behavior.

## Evidence (rerun at reviewed head)

- `bun run test:sitemap-shape` → `[PASS] sitemap-shape fixtures verified` (28 cases).
- `node scripts/verify-404.js --self-test` → `[PASS] verify-404 fixtures verified`.
- `bun run hooks:parity` → 17 pass, 0 fail. `bun run contracts:verify` → `contracts: ok`.
- Live build proof: lane `test/mpa-navigation/dist/.build-origin.json` contains `{"site":"http://localhost","base":"/"}` from a real astro build, and the gate passed it.
- Independence: no `pageUrl` in either verifier or any fixture; no `process.env`/`loadEnv` in `verify-sitemap.js`.
- Fixture pins confirmed by reading: wrong-base isolates head mismatch, dirty-loc repeats `.html` in tags and loc, missing-tag embeds fake tag text in `<script>`, 404 substring/comment cases as specified.
- Finding pointer `see kit/README.md "Existing-site canonical repair"` matches the `## Existing-site canonical repair` heading verbatim.
- mpa evidence from the report corroborated without rerun: 5 `trace.zip` files exist under `test/mpa-navigation/test-results/`, no `/tmp/mpa-negative-*` leftover, lane log present at `/tmp/canonical-gates-lane-mpa.log`.
- `bun run lint` red-at-baseline claim accepted on the report's byte-identical base reproduction plus the lint config covering only `**/*.ts` (this diff touches none).

## Findings

### F1 (Fix): stale sitemap-shape report row in whole-skill-default.md:1484

`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md:1484` still reads:

> `sitemap-shape` found a flat below-limit sitemap with indexable-route parity and no malformed, duplicate, relative, mixed-host, or `noindex`-listed `<loc>` entries

That describes the pre-change gate. A build satisfying it now fails on a missing record, a dirty loc, or head-tag findings. Wrong claim about changed behavior in a live verification-report checklist. Repair: rewrite the row to match the new behavior (parseable `dist/.build-origin.json`, exact-string locs, per-route head tags), mirroring the `verification-gates.md:359` row. No 404 row is required there since that report never listed the 404 gate.

No other findings. The disclosed limitations (relative-loc double finding, route-collision first candidate, L1 DNS boundary) are acceptable and need no repair.

## Verdict

`fix` — one doc-staleness defect (F1).
