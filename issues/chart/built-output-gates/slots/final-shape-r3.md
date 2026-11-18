# Proposed final shape: built-output-gates (round 3)

Changes to `slots/final-shape-r2.md` after `slots/final-check-r2-{B,C,D,E}.md`. Everything else stands. Corrections are marked **[r3]**. A's checks at head `def6a2465a`, 2026-11-18, are marked **[A checked]**.

## F2

- **[r3 B,D]** Build defaults cover only `site-url` and `home-url`. Route facts come from page-data files under `src/data/` (`dev-build-astro/subroutines/prep/compute-batch-assignments.md`, facts table) **[A checked]**, which standalone verification cannot rebuild, so `current-url`, `page-url` and every other route-fact token get no verifier default.
- **[r3 C]** The default for both is `new URL('/', record.site).href`. With URL comparison, `[site-url]#organization` still matches a raw no-slash emit. A `[site-url]path` template emitted against a no-slash site (`https://hostpath/...`) is now reported, which is a real broken id.
- **[r3 B,D]** An expected id whose template still holds a token after the merge (`binding.tokens` over the two defaults) is not reported as `SCHEMA_MISSING_ID` with the bracket literal. It prints one recorded skip line, "id unproven: token <name> not bound in plan", counted in the summary (5a). Ids that resolve are checked as before.
- **[r3 B,C,D]** URL comparison applies only when both sides parse as absolute URLs and the pattern holds no `*`. Otherwise the strings compare exactly, as today. Same-page `collectIds` keeps exact string matching.
- **[r3 C]** The leaf rebuilds all seven `scripts/fixtures/schema-conformance/*` fixtures whose `.build-origin.json` and dist disagree (`noindex-planned`, `planned-content-missing`, `planned-route-missing`, `local`, `national`, `missing-entity`, `ecommerce`).
- Proof cases: a plan with no URL tokens (defaults), an explicit no-slash route `site-url` (override), a route-fact-only `current-url` (unproven skip line, exit 0), and a wrong resolved id (fails).

## F5 (clarification, no contract change)

- Byte-equal drift checks stay (C,D,E; standing design's agreement test for a kept copy). **[r3 B]** The red proof runs the bfcache e2e alone on a fixture whose registration was switched to `document`, and the browser assertion itself must fail, not only the drift check. The cast removal lands in the same leaf as the check (D). Dissent: B (stage kit code instead of comparing copies).
