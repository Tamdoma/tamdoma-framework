# Slot B blind fork notes

Evidence inspected 2026-10-19. Repository paths below are relative to its root. No other slot’s notes or this chart’s forks were read.

## D1 · overlap-threshold Q1 (#306)

- **Pick, reason, cost:** Adopt 0.3 as an explicit, versioned overlap policy for the exact legacy pending marker, preserve explicit numeric settings, and put numeric 0.3 in new examples/schema defaults. Resolve the marker for the overlap check and preflight without modifying the raw config used for hashing. Record effective threshold and policy provenance in audit evidence. This restores in-flight runs while preserving blocking authority. Cost: deliberately replaces the calibration-required policy. Operator’s successful workaround is evidence of usability, not empirical calibration.
- **Reject:** Numeric defaults alone leave existing networks stranded. Updating existing configs or normalizing before hashing breaks identity binding. Keeping the halt requires restart or a new calibration/config lifecycle, contrary to the requested repair. Advisory-only overlap contradicts the prior lock. An undocumented runtime default contradicts the quickref.
- **Evidence:** Operator tier: INTAKE #306 supplies 0.3. Code tier: `audit-core.ts:349` rejects the marker; `:1858` directly converts the configured threshold with `Number`, so removing preflight alone is unsafe. Config schema accepts both numeric and marker forms and defaults to the marker. `init.ts:141`, `network-plan.ts:532`, and `audit-core.ts:1682` bind raw config. Prior operator decisions: config-migration Taken (2026-09-13), quality-proof Taken Q11 (2026-09-26). Quickref “Calibration Halt Workflow” currently requires config edits.
- **Pitfalls removed:** Update that workflow and all consumers together. Test marker and explicit numeric cases at the actual overlap gate, including a pair exceeding 0.3 that must still halt. Preserve raw-config identity across resolution. Other missing or pending thresholds must retain their own rules.
- **Additional question:** Does the operator approve 0.3 as the explicit legacy-marker policy despite it not being calibrated? This policy exception needs a recorded decision.

## D2 · audit-repairs Q1 (#307)

- **Pick, reason, cost:** Treat sample size as a minimum. Select home plus one representative of every emitted kind, then deterministic extras until at least the configured count, capped by available pages. Cost: more Lighthouse/browser work when required coverage exceeds config.
- **Reject:** A hard budget necessarily drops required kinds. Raising default to 7 merely moves the next failure and does not repair existing configs. Keeping preflight’s refusal preserves the blocker.
- **Evidence:** Code tier: `audit-core.ts:364-365` refuses small counts; `sampledPageFiles` at `:892` already constructs required coverage but `:905` truncates it. The selector also feeds contrast/capture consumers. Operator tier: quality-proof Taken Q10 requires home and every emitted kind.
- **Pitfalls removed:** Remove the contradictory preflight refusal and fix the shared selector. Test below-kind counts, extras, deterministic ordering, and a count larger than available pages. Include downstream sample/evidence consistency.
- **Additional question:** None. Preserve configured numeric values and config hashes.

## D3 · audit-repairs Q2 (#308)

- **Pick, reason, cost:** Exempt SEO only for deliberate noindex intent from the internal sitemap, with rendered robots matching that intent. Keep performance, accessibility, and best-practices floors. Cost: carry noindex intent through page selection and check intent/render agreement.
- **Reject:** Rendered noindex alone lets an accidental noindex tag evade SEO. Page-kind/URL exceptions duplicate planner intent. Lower global floors or dropping thank-you sampling weakens unrelated coverage. Intent alone without render agreement can conceal missing noindex output.
- **Evidence:** Code tier: `checkLighthouse` at `audit-core.ts:1292` applies every floor indiscriminately. `SitemapDocument` at `:191` currently drops noindex from its type. `render-page.ts:448` emits robots from `source.noindex` (also generated 404 behavior). External primary tier: [Lighthouse indexing audit](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable), checked 2026-10-19, documents noindex failure.
- **Pitfalls removed:** Test intended noindex with low SEO passing, another floor failing, accidental noindex failing, missing intended noindex failing, and ordinary low SEO failing. Retain real measured SEO in evidence.
- **Additional question:** None. Generated 404 intent must use its existing renderer rule if sampled.

## D4 · audit-repairs Q3 (#309)

- **Pick, reason, cost:** Share the planner’s effective-site identity inputs, then derive geography identically. Cost: extract the smallest shared rule and update both callers.
- **Reject:** Region-only substitution still misses `per_site_overrides.target_city`. Bare `siteGeography(config, rawSite)` misses that override too. Editing configs breaks binding.
- **Evidence:** Code tier: `network-plan.ts:183` applies city override and inherited region; `audit-core.ts:1683` uses raw city and casts optional region. `pool-paths.ts:87` handles geography but not city overrides. Standing design requires writer/checker agreement.
- **Pitfalls removed:** Independently assert expected binding for inherited region, explicit region, city override, and genuine identity tampering. Do not let agreement tests merely compare two incorrect callers.
- **Additional question:** None.

## D5 · split and external proof

One issue, one leaf. All four repairs converge on audit-core and its fixtures. There is no producer/consumer dependency requiring multiple leaves.

Before handoff prove the actual `lighthouse <loopback-url> --output=json --quiet '--chrome-flags=--headless --disable-crash-reporter'` operation from `runLighthouse`, using the leaf’s OS identity, Chrome, allowed Lighthouse major 11–12, and representative indexable/noindex pages through the real consumer. Capture command, versions, inputs, outputs, cleanup and limits. Replays prove gate logic, not browser launch. Preflight also invokes `lighthouse --version` and `exiftool -ver`. Neither executable was found on this session’s PATH, so availability remains unproven. No provider credentials, deployments, or live model calls are inherently needed.
