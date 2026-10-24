# Leaf shape: blind notes, Slot B

## Pick, reason and cost

D1. One release leaf owns the six scoped fixes, their focused regression proof, version metadata, and the single 1.10.3 freeze. No prerequisite leaf and no separate live-run leaf. Name it `satellite-renderer-1-10-3` if the destination occupancy checks allow it. Sources are #364, #367, #371, #372 and #373. The limited #366 work is a binding design decision, not a leaf source, and #366 remains open. Honor hero-scope Taken, including its universal background-photo treatment, despite my recorded homepage-only dissent.

Reason: the existing source/frozen agreement check makes these changes one publishable release. The fixes also share `styles.ts`, `render-page.ts` and `site-dist.ts`. A separate source leaf cannot merge with the full existing renderer expectations check green. Cost: one larger review and one owner responsible for integration. Work may be developed in steps inside that leaf without making those steps independently mergeable leaves.

D2. Done-criteria describe these observable results. The proof column maps them to existing surfaces to extend or reuse, rather than making test filenames the criteria themselves.

| Criterion | Observable result | Cheapest sufficient proof |
| --- | --- | --- |
| C1 | At 360px, long unbreakable prose does not widen the page, while tables and code retain their intended scrolling. | Extend `test/viewport-fit.test.ts` with the reported prose input. Real Chromium geometry and retained trace, using existing setup. |
| C2 | Every declared scheme resolves surface foregrounds correctly, including profile cards and the split hero aside. | Extend `test/design-profiles.test.ts` computed-style coverage and run the existing per-site rendered contrast check against emitted output in the declared schemes. Existing audit evaluator cases retain below-AA and unresolved-background refusals. |
| C3 | Every background-photo hero uses the locked on-photo treatment, keeps approved title/lede behavior and variant structure, and remains readable and unclipped at phone and desktop widths. No-photo variants retain their existing behavior. | Extend `test/photo-emission.test.ts` and `test/variant-geometry.test.ts` for all four variants, long titles, home and non-home routes, actual decoded photos, computed scrim/foreground and geometry. Use the existing contrast check for positive and consequential negative output. |
| C4 | A background hero photo is discoverable in initial HTML, eagerly requested at high priority, sized responsively from renderer-owned derivatives, and retains source ownership, provenance and alt semantics. Representative output passes the existing per-site Lighthouse floors, including performance 85 where configured. | Extend `test/site-dist-photos.test.ts` and photo emission coverage for emitted files/markup and source immutability. Run the real existing Lighthouse audit on representative final frozen output. Synthetic scores cannot prove this result. |
| C5 | The preload targets the role-selected body face rather than alphabetic family order, with `font-display: swap` preserved. | Extend `test/design-profiles.test.ts` using a profile whose heading family sorts before its body family, observing the actual href and loaded dist fonts. Keep the existing one-preload contract unless a separate binding decision changes it. |
| C6 | An open phone menu leaves its toggle and nav links separately visible and clickable for drawer, overlay and sheet. | Extend `test/phone-chrome.test.ts` geometry, hit testing and real taps. Its existing browser setup and traces are sufficient. No new review capture machinery. |
| C7 | Version 1.10.3 is complete, reproducible and selected as current, source output agrees with it, and existing pinned versions retain their bytes and behavior. | Existing freeze refusal proof, `test/page-structure-render.test.ts`, `test/run-render-sites.test.ts` and `test/record-expectations.ts`, including old-pin and source-drift scenarios. Check unchanged historical renderer files against the branch base. |
| C8 | The locked photo treatment is accepted by renderer colour validation while arbitrary component colours and unrelated alias overrides remain rejected. | Extend the existing `scripts/check-colour-allowlist.ts` positive/negative self-tests with the narrowly defined hero treatment. No global literal-colour exemption. |

D3. A fresh local browser/Lighthouse measurement is needed because the renderer changes the browser's image discovery, selected image bytes, font delivery and layout. Use existing site preparation, frozen renderer invocation, static server and per-site audit on a representative real photo input. Run the real emitted HTML/CSS/assets and preserve input provenance, command, revision, Lighthouse output and browser trace. A prior recording can supply upstream content and the photo, but a prior score cannot measure changed output. Recheck the same final output after any change affecting it.

This does not require a full network replay, new generation, live model calls, deployment or a consumer-repository write. A full pipeline would test unrelated stages and increase cost without improving proof of these renderer outputs. The audit fixture runner's `--integration` mode already exists, but its synthetic site alone is not evidence that a large photographic hero passes. Use a representative photo-bearing rendered site through the existing audit consumer. If the original #371 photo is unavailable, state that limitation and do not claim exact reproduction of that report.

D4. Prove source behavior before publishing the immutable bundle. Use existing temporary-repository setup when a candidate freeze is needed for rehearsal. Freeze the final candidate only after the focused browser and performance checks pass, then run the blocking renderer checks and the representative per-site audit on that frozen output. Do not repair a published frozen bundle in place. A failed rehearsal is repaired in source and rerun in a fresh temporary root. No new runner, orchestration layer or proof-only prerequisite is justified by the current evidence.

## Rejected options

O1. Independent source-fix leaves followed by a freeze leaf. `verifySourceDrift` compares current source output with the version in `modules.json`. CSS/output changes fail this check while current remains 1.10.2. Bumping metadata early instead leaves a missing frozen directory/expectations and fails the frozen-current checks. Do not skip or weaken those checks to support the split.

O2. Separate hero/photo leaf, then smaller fixes, then freeze. Hero/photo is cohesive internally, but C1/C2/C5/C6 still alter output subject to the same agreement check. It does not produce independently green merge boundaries.

O3. Freeze a succession of interim releases. The destination is exactly one new frozen 1.10.3 release. Interim versions add artifacts and release states rather than remove the integration constraint.

O4. Separate final live-network leaf. Existing browser and audit consumers prove the changed boundary locally. A separate leaf would delay discovering the cross-fix failures and require an avoidable repair contract.

## Evidence, tier, source and date

F1. Direct code, inspected 2026-10-23: `dev-render-satellite/test/record-expectations.ts`, `verifySourceDrift`, renders current source and compares dist/token/manifest hashes to frozen expectations. Its main check list chooses the current version from `modules.json` and always includes that comparison. The package command `test:renderer-expectations` runs this script. Therefore source-only merges are not green under the existing complete renderer checks.

F2. Direct code, inspected 2026-10-23: `dev-render-satellite/test/design-profiles.test.ts` requires current frozen closure, profiles, fonts and recorded expectations. `scripts/freeze-renderer.ts` refuses an existing `render.js`. `test/freeze-renderer.test.ts` already uses a temporary repository and proves an existing bundle is unchanged on a repeated freeze attempt.

F3. Direct code, inspected 2026-10-23: the existing viewport, phone-chrome, design-profile and variant-geometry suites use Playwright Chromium and existing fixture/setup helpers. The phone suite performs real input and hit tests. These are existing proof surfaces, not missing infrastructure.

F4. Direct code, inspected 2026-10-23: `test-audit-satellite-network/scripts/audit-core.ts`, `runLighthouse` and the Lighthouse floor check, serve actual dist and invoke Lighthouse; below-floor scores halt `LIGHTHOUSE_FLOOR_FAILED`. Its fixture runner normally supplies synthetic passing scores, while `--integration` enables actual browser measurements.

F5. Direct code, inspected 2026-10-23: `dev-render-satellite/scripts/check-colour-allowlist.ts`, `inspectDecl`, rejects literal component colours and requires foreground aliases to reference known generated tokens on semantic carriers. The locked white backing, fixed black scrim and white foreground are therefore an integration requirement for this existing validator, not just CSS work.

F6. Carried authority, 2026-10-23: `forks/hero-scope.md`, Taken, locks the universal on-photo scrim treatment, its negative proof and no audit rewrite. Intake Scope and Agent findings, already read this session, define the six-fix destination and immutable version constraint. `learnings/LESSONS.md`, entry dated 2026-09-29 about last-leaf integration, records serial defects from postponing real consumer integration. This supports early thin browser/audit proof inside the release leaf, not a broad replay criterion.

## Pitfalls and what removes them

R1. A new allowlist exception can silently admit arbitrary colours. Keep it limited to the locked hero contrast contract, with deliberate unsupported colour/selector cases still failing. Include this owned surface in the release leaf instead of leaving an implicit promise to another owner.

R2. A final freeze performed too early turns later repairs into immutable-version violations. Rehearse candidate output first, publish once, and verify the published bytes without edits.

R3. A passing small page or recorded score hides #371's original large-photo failure. Use a representative large photographic input, actual derivative selection and real Lighthouse on final frozen output. Record the original-photo reproduction limit honestly.

R4. Browser tests against source alone miss frozen packaging or source drift. Pair focused source checks with the existing frozen invocation, source-agreement and old-pin proofs. Do not claim these checks have passed during this consultation. They were inspected, not executed.

## Additional question

Q2. Taken says a “non-white hero foreground must fail the contrast check.” A near-white foreground can still exceed AA, so the numerical AA evaluator cannot reject every non-white value. Interpret the negative as an actually insufficient foreground, such as black, and separately verify the locked opaque-white foreground contract. If Taken literally requires every non-white value to halt, record that as a contract check rather than pretending it follows from the AA threshold. This needs precision before the done-criteria are finalized, not an audit rewrite.
