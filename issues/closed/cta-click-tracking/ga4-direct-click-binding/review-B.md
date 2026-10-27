# Review B

Verdict: **fix**

Base: `3c7afa8d00969680c83b4cae31122829336be731`
Reviewed head: `7fb5b0499b248247b2340a18e905c1e3253a554d`

## Fixes

### F1: The generated component has no source for `customEvents`

Location: `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md:205-211`.

The actual source is the `dev-build-astro` analytics/ga4-direct route, which generates `src/components/Analytics.astro` from this subroutine for GA4-direct sites. Section 1 defines `debug` and `measurementId` in frontmatter but no `customEvents`. Section 2 now explicitly says “The component frontmatter does not gain `customEvents`”, while its literal script attribute evaluates `define:vars={{ debug, customEvents }}`. Following those instructions leaves an undefined component-scope identifier during rendering, before any click handler can run. Reading YAML during generation does not itself create that identifier in the generated component.

This contradicts plan D1's frontmatter binding and prevents the brief's configured-event behavior from reaching a generated page. Correct the generation instructions to define the resolved array in component scope before `define:vars` uses it, including the absent-custom-events case. The existing browser proof injects `const customEvents` from `events.json` itself and extracts only the script body, so its green result cannot establish this binding. This is a concrete instruction/code contract defect, not a request for exact prose or an expanded live-build proof.

Trace: `check review-b-contract: 0 implementation/check-review-b-contract-1792920565882-1354058.log` (read back with `akrogon log`). The retained listing shows the component frontmatter, contradictory instruction, script reference, and the real route in `dev-build-astro/SKILL.md:376`. An exploratory lookup for an analytics/index.md that does not exist also appears in this log. That was a guessed lookup, not a repository pointer or finding.

## Verification evidence

Read brief, design, plan, implementation report, ponytail guidance, reference index, skills area entry, changed behavior documentation, schema, selector validator, handler, gate and complete new test fixture. The unchanged component-build convention still supplies `data-track-cta` and `data-cta-location`; the default event remains compatible. No AREA.md or lesson changes are in this diff.

Read back the recorded planned proofs through `akrogon log`:

- `check e2e-ga4-click-binding: 1 implementation/check-e2e-ga4-click-binding-1792920217323-1217404.log`: four non-default configured-event cases fail before product implementation.
- `check gtm-import-gate: 1 implementation/check-gtm-import-gate-1792920191706-1183627.log`: invalid-selector fixture incorrectly exits 0 before product implementation.
- `check e2e-ga4-click-binding: 0 implementation/check-e2e-ga4-click-binding-1792920469172-1343381.log`: all nine Chromium cases pass, with trace.zip paths recorded.
- `check gtm-import-gate: 0 implementation/check-gtm-import-gate-1792920466072-1342830.log`: structural/fidelity fixtures and event/selector diagnostic assertion pass.
- `verify cheap: 0 implementation/check-cheap-1792920504701-1343683.log`: required configured check passed through `akrogon verify` on `44912ede22d3806f2eb89e53cc8d15466cf4602c`.

The diff from that verified head to the reviewed head is empty. The two later commits add commit-message trailer citations only. No test/helper/fixture/config changed after the green proofs, no planned command was skipped or filtered, and no proof-command correction was recorded or needed. Reused these proofs without rerunning unchanged checks. The fixture records gtag at the page boundary and covers the named click scenarios. GA4 collect emission and live-container acceptance remain excluded by design. No grants consumed or live fixtures created by this review.

## Test-Change trailers

Inspected `<target>..HEAD` trailers and the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`.

Commit `8b62595dc` lists:

| Exact path | Cited source and judgment |
| --- | --- |
| `.claude/skills/dev-build-astro/test/ga4-click-binding/run.js` | New runner, brief criterion 1. Valid. |
| `.claude/skills/dev-build-astro/test/ga4-click-binding/e2e/binding.spec.ts` | New click scenarios, brief criterion 1. Valid. |
| `.claude/skills/dev-build-astro/test/ga4-click-binding/playwright.config.ts` | New Chromium/trace configuration. Valid. |
| `.claude/skills/dev-build-astro/test/ga4-click-binding/site/index.html` | New overlap and label fixture. Valid. |
| `.claude/skills/dev-build-astro/test/ga4-click-binding/events.json` | New configured-events fixture. Valid. |
| `.claude/skills/dev-build-astro/test/ga4-click-binding/package.json` | New fixture dependency manifest. Valid. |
| `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/declined-ga4-direct-click-selector-fail/analytics-config.yaml` | New refused-selector fixture, criterion 2. Valid. |
| `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/declined-ga4-direct-click-selector-fail/analytics-apply-branch.json` | New declined branch fixture, criterion 2. Valid. |
| `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/declined-ga4-direct-pass/analytics-config.yaml` | Adds valid custom event to existing pass fixture. Criterion 2 justifies exercising valid input without changing its expected exit. Valid. |
| `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` | Adds fail-case registration and diagnostic check, criterion 2. Valid. |

Commit `400c96969` lists `package.json`, citing criterion 1's new runner registration. Commit `7fb5b0499` lists `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js`, citing the earlier criterion-2 self-test additions. Both describe additions supported by the brief, with no weakened or deleted expectations. Neither commit changes the tree. The only changed existing fixture matched by the path rule is the valid pass YAML above, and its trailer is present in the test commit.

## Nits and operator actions

None.

## check.repair — 2026-10-25

Repaired F1 in commit `746bb3f87810cf180dd29e998a14a3d86238075e`, based on reviewed head `7fb5b0499b248247b2340a18e905c1e3253a554d` (base unchanged).

The generation instructions now require serializing the resolved configuration array into a `const customEvents` declaration in `Analytics.astro` frontmatter, using `[]` when `custom_events` is absent, before passing it through `define:vars`. This removes the contradictory prohibition and supplies the identifier the literal Astro attribute needs. Only this paragraph changed. This is a documentation contract repair, so no prose-matching test was added.

Before evidence: `check repair-b-before: 0 implementation/check-repair-b-before-1792920618061-1359835.log` records the old prohibition beside the script's reference. After evidence: `check repair-b-commit: 0 implementation/check-repair-b-commit-1792920624151-1360025.log` records the corrected instructions and separate F1 commit. Both logs were read back with `akrogon log`.

Verification on the repaired committed head:

- Ran the configured locked setup before the dependency-using proof. Reran the unchanged planned command `akrogon run-check --name e2e-ga4-click-binding -- node .claude/skills/dev-build-astro/test/ga4-click-binding/run.js`: `check e2e-ga4-click-binding: 0 implementation/check-e2e-ga4-click-binding-1792920627449-1360283.log`, nine Chromium cases passed with traces. Read back the log. This proves the handler behavior; the instruction correction itself is established by the before/after text above, not an Astro build.
- Reused criterion 2's prior green gate proof because neither the gate nor its dependencies or fixtures changed.
- Ran `akrogon verify`: `verify cheap: 0 implementation/check-cheap-1792920669047-1360812.log`; `verify leaf 746bb3f87810cf180dd29e998a14a3d86238075e: green`. Read back the check log. No merge_checks ran.
- `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792920660783-1363040.log` confirms a clean worktree and a one-file, one-paragraph repair. Read back the log.

Review A had no Fixes. Its N1 remains the design's explicitly accepted parameter behavior, with no demonstrated consumer defect; B holds no reusable Nit. Its wiring concern N2 is addressed at the instruction boundary by F1's repair. No locked decision, test expectation, proof command or live action changed. No handoff or operator action remains.

Repair verdict: **ready**. Requested destination: `merge`.
