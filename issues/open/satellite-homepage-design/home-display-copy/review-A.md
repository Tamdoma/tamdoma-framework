# Review A: home-display-copy

- Base: `73976c0bc` (AKROGON_BASE at review)
- Reviewed head: `c32645c4d`
- Verdict: `nits`

## Evidence

- `akrogon verify` green receipt: `implementation/check-cheap-1792752960903-3810467.log` (`verify leaf c32645c4d...: green`).
- Criterion proofs from report.md read back and consistent: `home-display-unit` 13/13 (`check-home-display-unit-1792752927302-3810222.log`), `verify-display` 6/6 (`check-verify-display-1792752929189-3810348.log`).
- Full diff read end-to-end; all 7 commits scoped to plan decisions D1–D11.
- Live-surface checks run during this pass: `batch-lane.ts:474–481` (every repair unit gets `output_path` — `repair-display.md`'s declared input is satisfied), `bindDeclaredKey`/`loadDeclaredArgTypes` (gate `${site_id}` binds because `display-copy.md` declares `site_id`; no other declaration exists), `validate-handoff-schema.ts` (extra handoff inputs are not rejected, so `mode: display-copy` rides the handoff harmlessly), `assertValidSatelliteConfig` exists but `check-home-display.ts` parses raw config (Nit N2).

## Criteria judgement

- C1 (sidecar written with the schema, no other `04-content/` change): `parseHomeDisplay` enforces `{schema_version:1, headline:{text,claims}, lines≤3}` with ClaimBinding field validation; the write itself is route-documented and observed only at S1 — plan's declared limitation, accepted. Green.
- C2 (same proper-noun and claim implementation, field-named rejections, sourced accept, no arbitrary-prose truth): `checkHomeDisplay` calls `parseHomeDisplay` + `homeDisplayFieldErrors`, which call `unknownProperNoun` and `assertFieldClaimCoverage` — the same primitives pages use, minus `assertPageLinks`. `WRONG_PROVIDER` is unreachable on the field path by construction (covered() => true): consistent with D2, link-free fields make the page credit check meaningless; the field's `claims[]` IS the credit. Emit findings name `headline`/`lines[n]` and the term. Green.
- C3 (writer states the same definition the check uses): `DISPLAY_COPY_RULE` exported from `home-display.ts` is embedded verbatim in `display-copy.md` and `repair-display.md`; test asserts presence. Green.
- C4 (no sidecar → identical verification): `checkHomeDisplay` early-returns on `!existsSync`; guard test with an unrelated JSON file passes. Green.

## Findings

No Fixes.

### Nits

- N1. A site could theoretically author a page with slug `home-display`; its page bucket `unit_id` (`site/home-display`) collides with the display bucket's — findings would merge into one unit. Source: no sitemap today names it (fixture and canonical slugs are `home`); consequence is mis-grouped repair items if an anatomy ever uses that slug. Deferred: speculative; promotion needs a real sitemap with slug `home-display`.
- N2. `check-home-display.ts` reads `network_config_path` as raw JSON and looks up `sites[]` manually, unlike `check-chrome-set.ts` which runs `assertValidSatelliteConfig` first. Consequence today: a malformed config yields a `HOME_DISPLAY_INVALID` line or `undefined` lookup rather than a structured halt — still a failure line, still exit 1. Deferred: same failure surface; promoting it needs a config that passes the gate's loose parse but fails `assertValidSatelliteConfig` and misleads the check.
- N3. `homeDisplayFieldErrors` whitelists three thrown codes and rethrows others; a future `assertFieldClaimCoverage` code would propagate as halt instead of a field item. Deferred: no such code exists today; a new claim code landing in the contract is the promotion trigger (and `ITEM_KIND` would need it anyway).

## Notes

- A-owned mismatch resolutions judged sound: the GBP/persona fixture corrections (`8e5fd3d17`) cite the real loader/schema failures; the AC7.6 literal extension (`c32645c4d`) cites plan D6's emit contract — the five-kind array is the design's required end-state, so the corrected expectation matches the locked behavior. Both carry `Test-Change` trailers on contiguous lines.
- Worker wave structure and the U2/U3 ownership moves are recorded in `plan.md` Implementation notes — consistent with the wave rule (emit dependency made `gate-repairs.ts` U2's).
- `Test-Change` trailers verified contiguous on all three test-touching commits.
