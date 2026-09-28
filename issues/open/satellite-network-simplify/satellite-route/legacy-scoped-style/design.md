# Design: legacy-scoped-style

## Binding decisions, verbatim

### Q12 (forks/legacy-retirement.md Taken)
Q12 (2026-09-26, operator "12 yes"): old-contract networks exist. dev-anonymize-dom stays until every resumable old-contract network is deployed; the new route drops it now. #53 stays open for legacy runs: point fix in the legacy satellite Astro build (scopedStyleStrategy 'class', seed 53:75) with a scoped-style fixture verifying styles and audited hashes. Deletion is a later leaf once the operator confirms none remain.

### Legacy-retirement finding (forks/legacy-retirement.md, verbatim)
If some exist: the skill stays until they finish; #53 stays open for them with a named owner who does the class-strategy clean rebuild and verifies scoped styles and audited hashes (B D5; seed 53:75); audit-core.ts:737-739 checks HTML markers only.

### leaf-shape Q32-Q34 (operator 2026-09-26: "Answer is all recommended. Lets go")
- Q32 A: Fable's proposed shape (review-fable D, 10 leaves: fixture-network, research-pools, plan-script, design-tokens, content-batch, satellite-build, satellite-review, blueprint-route, legacy-scoped-style, live-replay) plus B1-B8 from slots/leaf-review-rebuttal-B.md. All ledger writers use one existing atomic ledger-update primitive. The gate-owned C3 envelope carries a per-site review-results section with reviewed build, dist and capture hashes. Renderer version mismatch halts with two resolutions: run the pinned release, or approve and record an upgrade.
- Q33 A: amends Q1's domain step. The plan fixes each site's domain name, the operator approves it with the plan, purchase buys exactly that name or halts for that site, and nothing is rebuilt after the human gate.
- Q34 A: the renderer emits colour only through the checked token variables, including hover, focus and responsive rules and template-supplied CSS. A static test fails on any other colour value. The token script proves every pair, including hover and focus values.

Reason: the smaller split removes the cross-leaf interfaces that caused most gaps, and each B fix closes a failure shown in code.

### CHART.md
- Bug disposition: "#53: legacy point fix (scopedStyleStrategy 'class' in the legacy satellite Astro build, scoped-style fixture); obsolete for new networks."
- Constraints: "Operator 2026-09-25 Q6: \"6a - but if the bugs are a result of bad design, fix the core bad design.\""

## Excluded here
- New networks: the renderer emits no Astro output. satellite-build.
- Deleting dev-anonymize-dom: a later leaf after the operator confirms no old network remains.
- Rewriting CSS selectors in `strip-generator-fingerprints`, seed 53's first option. The class strategy removes the attribute binding, so there is nothing to rewrite.
- The generic selector-versus-document check, seed 53's fourth option. It stays a fixture assertion here, not a new pipeline gate.
- Other blueprints' Astro builds and the shared `kit/pattern-astro-config-template.mjs`.
- Rebuilding existing old networks. The operator follows the runbook's clean rebuild and re-audit (criterion 8). #53 stays open for the reporting network until its output passes that rebuild and re-audit.
- Equality of the audit payload's `dist_tree_hash` (audit-core.ts:486, `hashTree`) with the preflight hash. At HEAD they are two different functions, and satellite-build makes them one.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth or secrets.
- The test runs a real `astro build`, the real anonymizer pipeline, the real per-site audit and the real deploy preflight hash check. Nothing is mocked.
- (B) The computed-style read is a fixture measurement, not a user flow. It is one browser-core run in an isolated runtime dir (review-variants.mjs:18-22), not a new pipeline check or browser tool.
- The negative cases are criteria 5 (changed byte) and 6 (default strategy).
- Verification is `bun run test:legacy-scoped-style`.

## Leaf architecture
Cites checked at origin/main 30eb2e894.

**Owned:**
- The satellite-scope line in dev-build-astro whole-skill-default.md.
- The residual marker check in verify-post-anonymization.ts:77-83, which adds `data-astro` beside `_astro/` in the same function.
- A fixture Astro project and one test under dev-anonymize-dom/test/.
- The package script `test:legacy-scoped-style` and its entry in `framework:verify:core`.
- The clean rebuild and re-audit section of `.claude/workspaces/seo/satellite-network/runbook.md`.

**Notes:**
- The build procedure is where the legacy satellite config is written. No satellite-only config file exists at HEAD, and the blueprint passes `scope: satellite-network` (satellite-network.md:56).
- The residual check makes the anonymizer fail on the bug class itself. Without it, a satellite build that misses the setting still gets an `ok` summary.
- The fixture test uses its own temp directory in the repo's `.temp/dev-anonymize-dom-tests/` pattern (test/_fixtures/build-dist-fixture.ts).
- (B) The computed-style assertion keeps a copy of the pre-anonymization dist and reads both copies in the same browser-core launch.
- Audit: the test places the anonymized dist in a legacy-contract site root built with the site-root setup in test-audit-satellite-network/test/run-fixtures.ts, runs run-per-site.ts, then calls `assertBuildFresh` with the anonymizer's recorded output hash.

**Dependencies:** none.
