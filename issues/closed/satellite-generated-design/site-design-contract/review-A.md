# review-A — site-design-contract

Base `8d9d17959`; reviewed head `74c34fda3` (leaf diff: 104 files, +1603/-2839).

## Evidence

- `check site-design: 0` `implementation/check-site-design-1793034180251-3069372.log` (14 pass)
- `check token-modes: 0` `implementation/check-token-modes-1793034180574-3069517.log`
- `check outcomes-declared: 0` `implementation/check-outcomes-declared-1793034180788-3069653.log`
- `check spine: 0` `implementation/check-spine-1793034181105-3069765.log`
- `check site-design-chain: 0` `implementation/check-site-design-chain-1793034181573-3069844.log`
- `check v2-close-order: 0` `implementation/check-v2-close-order-1793034237510-3080900.log`
- `check framework:verify:cheap: 0` `implementation/check-framework%3Averify%3Acheap-1793034258166-3081931.log`
- `akrogon verify` green on `f0fc95ec1`; head since then carries only the two trailer-only citation commits.
- AREA.md line verified: `site-design.ts` and `check-site-design.ts` both exist (live listing).
- Probes: seed sitemaps' kinds match the committed packages' template sets (site-1 light/7 kinds, site-2 dark/7 kinds). Validator probe on a copy of `site-packages/site-1` with `url(#grad)` added to `mark.svg` printed `SITE_PACKAGE_EXTERNAL :: mark.svg: #grad` — reproduction of F2 below.

## Fix

- **F1 — blueprint doc still describes the deleted stages.** `.claude/workspaces/seo/blueprints/satellite-network-v2.md:131` lists `chain-per-site-homepage-design`, `chain-per-site-homepage-render` and `homepage-chain/planted/` — all deleted in `f0fc95ec1`, verified absent from `run-fixture-network.ts` and the fixture tree. Source: any reader tracing the fixture spine from the doc (its own pointer at line 131). Consequence today: wrong stage names and a dead path in the doc that describes the changed behavior; the doc sweep rule requires updating it. Hits criterion 6 / doc-trace rule. Fix: update the paragraph to `chain-per-site-site-design` (model/fixture over `site-packages/`) + `chain-per-site-design-check` (script/real), drop the planted sentence.

- **F2 — `url(#fragment)` is refused as an external reference.** `checkSafety` (`site-design.ts`, `matchAll(/url\(\s*['"]?([^'")\s]*)['"]?\s*\)|@import\b/gi)`) pushes `SITE_PACKAGE_EXTERNAL` for every `url(...)` match with no `#` exception. Realistic source: a valid model-written SVG using `<defs><linearGradient id="grad">` + `fill="url(#grad)"`, or a template inline style with `url(#clip)` — a common, conforming shape (verified live: `SITE_PACKAGE_EXTERNAL :: mark.svg: #grad`). Consequence today: a conforming package cannot save; the check halts on a false positive. Hits criterion 4 (external-reference refusal over-reads). Fix: skip `#`-leading refs in the `url(` scan; keep `@import` and real URLs refused. Reproduction test belongs beside the safety cases in `site-design.test.ts` (B writes it per repair rule).

## Nits

- `meta.theme_mode` has no enum anywhere in `satellite-tokens.schema.json` (pre-existing): `theme_mode: sepia` passes the schema; `projectTokens` then reads `colors.light` (`undefined.surface` TypeError) while the contrast layer throws `themeMode` properly. Deferred: the pair check still rejects it before use; an enum in `meta.properties` would harden the boundary. Evidence to promote: a tokens.yaml with a typo mode reaching the loader.
- `srcset` is not in `EXTERNAL_ATTRIBUTES`, so `<img srcset="https://…">` passes the safety scan. Deferred: same bypass family as criterion 4 but no template emits `srcset` today and no test names it; the attribute list is design-shaped. Evidence to promote: a template needing `srcset` for responsive images.
- `implementation/report.md` absent; briefs + cited run-check logs carry the pass content. Deferred: nothing in `akrogon phase` gates on it.

## Verdict

`fix` (F1, F2).
