# Review B: declared-surfaces-contrast

Phase: check.review (initial, blind)
Date: 2026-10-08
Base: `286235e6e7d27ff78da601d7eb83c551466aa106` (akrogon config)
Reviewed head: `0b75bcc677cd4862b9924885cd708f6e05958461`
Verdict: **fix**

## Scope and grounding

Read the authoritative brief, design, plan including implementation notes, implementation/report.md, check-issue skill and ponytail reference. Debate is off, so positions-B.md/rebuttal-B.md are absent as expected. No earlier review-B.md existed. Did not read or contact seat A.

Reviewed the complete leaf change set: declared-background token reader and instructions, three-state composition/component/build contracts, parity removal, contrast collector and subroutine, four blueprint coverage rows, recordings/replay, fixture seeding/build/e2e, package script and checksum regeneration. Followed docs/reference-index.md into .claude/skills/AREA.md and the live color-system, token template, composition contracts/validator, page-assembly, Tailwind contract/reference, content-separation patterns and test-verify route/subroutine pages. No AREA.md changes occur in this diff, so no changed-area path listing is required.

Documentation describes changed behavior. The token reader and color-system still impose the universal declared-role cross-product rejected by the design (F1). The new contrast subroutine promises root/opacity handling that the collector does not deliver (F2/F3). Illustrative base/card/elevated examples in the detailed Tailwind reference explicitly defer to the mandatory declared-name contract and are not themselves a closed-vocabulary gate.

## Blocking findings

### F1 — Universal 4.5:1 token gate survives before rendering

Location: `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts:61-66`, plus the corresponding complete-cross-product instructions in `subroutines/tokens/color-system.md:65` and `kit/design-system-template.md:110`.

Source/outcome: the brief criterion 1 requires only design-used pairs to be checked. The binding surfaces decision additionally says “Token pairs are not held to universal 4.5:1 before rendering.” Criterion 4 permits 3:1 for large text. A design-system output can therefore declare a heading color used exclusively at >=24px with a ratio between 3 and 4.5, or carry a resolvable unused role without rendering it.

Trace: `--stamp` -> `stampFile` -> `checkContract` -> `verifyContrastPairs` -> `verifySchemePairs` loops **every** role of **every** declared background and requires 4.5 without usage or rendered font evidence. It blocks token stamping before the measurement script can judge the actual use.

Evidence: copied the real criterion-8 design-system recording's tokens into temporary storage, added `text.reviewHeading: #888888`, and mapped only `canvas.heading` to that token. Stamp exited 1 with `HALT: CONTRAST_SURFACE_FOREGROUND: semantic.colors.light.surface_foreground.canvas.heading contrast 3.388 is below 4.5`. That ratio is permitted for a >=24px heading. Input delta and exact result are saved in `verification-B.json`.

Consequence today: approved large-text colors and unused role pairs still halt design-system production. This violates criterion 1, the binding design, and the valid large-text outcome of criterion 4. Existing self-tests explicitly expect all low-ratio token pairs to be rejected, so they preserve rather than detect the defect.

Repair: validate declaration completeness and color/reference resolvability at the token boundary, and apply contrast thresholds to rendered uses. Align the affected instructions and token-test expectations with the cited outcomes. Preserve the satellite carrier and legacy stamps.

### F2 — Root background omitted, unreadable text certified

Location: `.claude/skills/test-verify/scripts/measure-text-contrast.ts:159`, `:215-216`.

Source/outcome: criterion 4 requires accurate contrast measurement on built pages. Plan D5 explicitly requires root backgrounds to be resolved, reflecting the binding design's “Collector composites alpha and root backgrounds.” This is a required measurement scenario, not a demand for a particular test file.

Trace: the DOM ancestor walk stops **before** `document.documentElement`, then `resolveBackground` uses white as the base. An otherwise transparent body and text wrapper never receive the actual html background.

Evidence: ran the real CLI on a completed-build fixture containing `<html style="background:#000;color:#000"><body><p>Root background contrast</p></body></html>`. Actual black-on-black contrast is 1:1. CLI exited 0, verdict `pass`, zero findings, two measured elements across the two viewports. Exact HTML and report are saved in `verification-B.json`.

Consequence today: the required root-background case can silently certify unreadable text. Criterion 4 and D5 fail despite the existing green E2E fixture, whose body has an opaque background and does not exercise this case.

Repair: include the root's relevant background/effect evidence in resolution and prove the root-background scenario at the browser boundary.

### F3 — Opaque background hides ancestor opacity

Location: `.claude/skills/test-verify/scripts/measure-text-contrast.ts:199-213`.

Source/outcome: criterion 4 requires accurate rendered text measurements. The binding collector design and D5 explicitly require opacity cases to be `unresolved`, never pass. The real build kit also supplies opacity-bearing ancestors via `kit/pattern-motion-styles.css` (`[data-animate][data-motion-armed]`) and `kit/typed-header-template.astro` (`.typed-nav__panel`); CSS opacity affects the entire descendant rendering even when a descendant background is opaque.

Trace: the collector records ancestor opacity, but `resolveBackground` stops checking layers as soon as any descendant background has alpha 1. Opacity on an ancestor above that layer is discarded along with the unnecessary background layers.

Evidence: ran the real CLI on `<body style="background:white"><div style="opacity:.1"><p style="background:white;color:black">Ancestor opacity contrast</p></div></body>`. Effective text is near #e6e6e6 on white, below 4.5:1. The required classification is `unresolved`. Instead CLI exited 0, verdict `pass`, zero findings at both viewports. Exact HTML and report are saved in `verification-B.json`.

Consequence today: opacity-affected text can be certified from its pre-compositing colors. This fails criterion 4 and the explicitly required unresolved-opacity outcome. The existing fixtures cover gradients and pseudo-elements but not opacity above a solid descendant background.

Repair: check rendering effects across the full ancestor chain independently of where background-color compositing can stop. Prove that an opacity ancestor above an opaque descendant yields `unresolved`.

## Verification

Reruns were limited to the changed code, missing coverage for the specific concerns above, and the directly affected fixtures:

- `bun run hooks:parity && bun run contracts:verify`: exit 0, parity 23 pass/0 fail, contracts ok. Existing unrelated backlink-subroutine output-shape warnings were emitted.
- `bun run test:token-contrast`: exit 0, self-test green and runner 1 pass/0 fail.
- `bun run test:composition-rules`: exit 0, parity-negative now passes, declared-name and component-owned fixtures pass.
- `bun run test:canonical-section-coherence`: exit 0, canonical fixtures green, aggregation 2 pass/0 fail.
- `bun test --isolate ./.claude/hooks/tests/declared-surfaces.test.ts`: exit 0, 23 pass/0 fail, 89 assertions.
- `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test`: exit 0, 14 cases pass, including missing/empty/file/foreign root and mixed pass/fail/unresolved.
- `bun run test:e2e:declared-surfaces`: exit 0, 5 Playwright tests pass in 4.0s. Evidence directory: `.claude/skills/dev-build-astro/test/declared-surfaces/.e2e-evidence/`.
- Focused CLI probes: F1 exits 1 incorrectly. F2/F3 exit 0 incorrectly. Reports/input evidence saved in `verification-B.json`. Temporary probe projects removed after saving evidence.

The implementation report supplies the full hooks:selftest, satellite suite, architecture, and local-business/ecommerce checks. No changed satellite numeric helper, palette, generator or renderer was found, so those already-green proofs were not repeated. No configured check failed. No base comparison was needed. No merge_checks were run in this review.

Criterion assessment: 1 blocked by F1. 2/3 supported by the contract/fixture/build evidence. 4 blocked by F2/F3 and the premature token threshold in F1. 5/6 supported by the real E2E/self-test results. 7 supported by unchanged satellite surfaces and the recorded suite. 8 supported by recorded dispatch metadata, live skill-pin checks and offline replay. 9 supported by seed copies from recordings and the built fixture. The green tests do not override the demonstrated outcome failures.

## Test-Change trailers

Read the live path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The existing changed fixture JSON files match it. The two changed scripts under `scripts/` do not match that path rule, but their trailers still have valid behavioral sources.

Trailers in `<target>..HEAD` (target is the configured base above):

- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/background-parity-negative.json declared-surfaces-contrast brief criterion 3 — parity rejection removed; rewritten as pass case`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/conditional-cta-negative.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/content-authority-ambiguous-negative.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/content-source-duplicate-negative.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/content-source-empty-list-negative.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/cta-terminal-negative.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/geo-surface-multiple-negative.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/multi-source-positive.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/orphan-by-removed-assignment-negative.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/orphan-section-negative.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/positive.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names and three-state form`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/props-only-empty-negative.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/props-only-item-field-negative.json declared-surfaces-contrast brief criterion 2 — bg-surface-* values rewritten to declared names`
- `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/*.json declared-backgrounds contract, brief criteria 2-3`
- `Test-Change: .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js declared-backgrounds contract, brief criteria 2-3 (parity removed, undeclared-name check added)`
- `Test-Change: .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js declared-backgrounds contract, brief criteria 2-3 (BACKGROUND_PARITY docs-code removed)`

Judgment: the fixture rewrites cite brief criterion 2's declared-background interface. The parity-negative expected-pass change cites criterion 3. Other negative fixture failure contracts stay intact. The earlier wildcard trailer is imprecise, but the final commit supplies each exact existing fixture path and its source. The parity/fixture-validator changes also follow criteria 2/3. No unsupported existing-test deletion or expectation rewrite was found apart from the token-gate expectations addressed in F1.

## Nits and operator actions

No retained Nits. No operator action is required. No lesson artifact was created. No code or test file was changed and no commit was made during review. Worktree remains clean.


## 2026-10-08 — check.repair B

Prior reviewed head: `0b75bcc677cd4862b9924885cd708f6e05958461`.
Repair head: `ddfd8dee0`.
Read both initial reviews. All four blocking findings were doable in B. No Handed to A items and no operator actions remain.

### Repairs and fail-before/pass-after evidence

- **B F1 (A N1 absorbed):** test commit `9f127b767`, fix commit `47aaa0b0d`. Added a CLI regression sourced from the recorded design-system output, mapping canvas.heading to #888888 (3.388:1). Before: `bun test ./.claude/skills/design-create-design-system/test/token-contrast-runner.test.ts` exited 1 with `HALT: CONTRAST_SURFACE_FOREGROUND ... canvas.heading contrast 3.388 is below 4.5`, 1 pass/1 fail. After: `bun run test:token-contrast` exited 0, self-test green, 2 pass/0 fail. Stamp and verify now accept the resolvable pair. The website token gate keeps complete role maps, valid color/reference resolution, opaque declared backgrounds and stamp freshness. Contrast thresholds apply to rendered uses. Corresponding color-system/template/quickref/Tailwind instructions were aligned. The old low-ratio-rejection self-test expectations contradict the binding design's prohibition on universal token-time 4.5:1; replaced them with invalid-color rejection cases to preserve boundary validation. Source: brief criterion 1 and binding surfaces decision, as recorded in B F1. The changed existing test file carries its exact-path Test-Change trailer.
- **B F2 (A N2 absorbed):** test commit `edc57dd32`, fix commit `c168c254a`. Added a browser-backed CLI self-test with black text on a black html background. Before: measure self-test exited 1, `[FAIL] collector/root-background: exit 0, findings []`. After: self-test exited 0, `[PASS] collector/root-background`; both viewports produce a fail finding at 1:1. The ancestor walk now includes html.
- **B F3:** test commit `13ad3e311`, fix commit `a5131325f`. Added a browser-backed CLI self-test with opacity .1 above an opaque white text backing. Before: self-test exited 1, `[FAIL] collector/ancestor-opacity: exit 0, findings []`. After: self-test exited 0, `[PASS] collector/ancestor-opacity`; both viewports yield unresolved opacity findings. Rendering-effect detection now inspects the complete ancestor chain before background-color compositing stops at an opaque layer.
- **A F1:** docs/template fix commit `ddfd8dee0`. Before: mockup contracts and page-mockups instructions required `Surface colors (base, card, elevated)`; the HTML skeleton read surface.base/card/elevated and set `<body class="bg-surface-base text-typography-primary">`. After: those instructions consume every declared background and paired role map. The template has one replaceable `[DECLARED_BACKGROUND_NAME]` entry repeated for all declared names, role-variable bindings and a body using the selected declared surface with text-role-body. This works for the actual recorded canvas/paper/ink/hero vocabulary instead of requiring absent token paths. `bun run test:mockup-refine` exited 0. Before/after text is preserved by `git diff 0b75bcc67...ddfd8dee0 -- .claude/skills/design-create-mockup/`.

No satellite helper, palette, generator or renderer was edited. No hook-tree file changed during repair, so checksum regeneration was unnecessary. `git diff --check 0b75bcc67...HEAD` passed. No temporary repair helper or probe project remains.

### Retained Nits

A N3 remains deferred: seed's missing-output refusal is not exercised by the complete recording fixture. Promote if a real missing output produces a silent or misleading seed result.

A N4 remains deferred: raw HTML/CSS text can request an extra dark measurement. That adds coverage and has no demonstrated incorrect verdict. Promote on a real incorrect outcome or material verification disruption.

A N5 remains deferred: the recorded-output E2E build emits light only. The collector dark branch has browser self-test coverage. Promote if a real both-scheme recorded build fails its dark emission or measurement.

Each retained Nit is recorded as a mechanism/date/history line in the registered checkout's `learnings/LESSONS.md`, with history files `2026-10-08-declared-surfaces-seed-refusal.md`, `2026-10-08-declared-surfaces-scheme-text-discovery.md`, and `2026-10-08-declared-surfaces-recorded-light-coverage.md`. These are left uncommitted for the operator as the skill requires.

### Final repair verification

All 19 proof/check invocations exited 0 at `ddfd8dee0bb0aa13a6fde44a914c5c2c4c6f3bf0`. Full logs and terminal exit codes are retained in `repair-B-evidence/results.json` and its numbered logs. No configured check failed, so no base run was required. No merge_checks were run.

| Command | Exit | Log |
|---|---|---|
| `bun run test:token-contrast` | 0 | `repair-B-evidence/01.log` |
| `bun run test:composition-rules` | 0 | `repair-B-evidence/02.log` |
| `bun run test:canonical-section-coherence` | 0 | `repair-B-evidence/03.log` |
| `bun run test:local-business-coverage` | 0 | `repair-B-evidence/04.log` |
| `bun run test:ecommerce-coverage` | 0 | `repair-B-evidence/05.log` |
| `bun run test:sb-arch-selftests` | 0 | `repair-B-evidence/06.log` |
| `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test` | 0 | `repair-B-evidence/07.log` |
| `bun run test:e2e:declared-surfaces` | 0 | `repair-B-evidence/08.log` |
| `bun run test:mockup-refine` | 0 | `repair-B-evidence/09.log` |
| `bun run hooks:parity` | 0 | `repair-B-evidence/10.log` |
| `bun run contracts:verify` | 0 | `repair-B-evidence/11.log` |
| `bun run hooks:parity && bun run contracts:verify` | 0 | `repair-B-evidence/12.log` |
| `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | 0 | `repair-B-evidence/13.log` |
| `bun run hooks:selftest` | 0 | `repair-B-evidence/14.log` |
| `bun run test:satellite-tokens` | 0 | `repair-B-evidence/15.log` |
| `bun run test:render-satellite` | 0 | `repair-B-evidence/16.log` |
| `bun run test:renderer-colour` | 0 | `repair-B-evidence/17.log` |
| `bun run test:audit-satellite-network` | 0 | `repair-B-evidence/18.log` |
| `bun run test:satellite-fixture-network` | 0 | `repair-B-evidence/19.log` |

Done-criterion proof mapping after repair:

1. Token self-test and CLI large-heading regression pass; built four-name CSS assertion passes in E2E. Token-time role/reference validation remains, universal 4.5:1 rejection is removed.
2. Composition-rule fixtures and the built fixture confirm inherit, declared name and component-owned without an added background.
3. The parity-negative fixture passes composition validation, and the fixture build passes.
4. Production collector self-test now includes root backgrounds and ancestor opacity, in addition to parent text, alpha, large text and light/dark measurement. E2E covers the six inventory page kinds at both widths for the recorded light scheme.
5. E2E fail/fix/pass still names the template page and producer; gradient and ancestor-opacity scenarios remain unresolved instead of being certified.
6. Named missing/empty/file/foreign dist_root negatives and the E2E decoy-root proof pass without rebuilding or falling back.
7. Satellite tokens, renderer (145 tests), color allowlist, audit and fixture-network proofs pass. Fixture-network determinism compared 352 files with zero mismatches, and its contract test covers four sites/89 pages.
8. hooks:selftest passes 2291 tests/0 failures, including the three declared-surfaces recording replays against live model/effort pins.
9. The E2E suite seeds from recording outputs, writes provenance, builds and measures successfully (5 tests/0 failures).

Disposition: all A/B Fixes repaired, A N1/N2 absorbed, A N3/N4/N5 retained with their lesson records. No work is handed to A and no operator action is open. Requesting merge through the lifecycle command.

## 2026-10-08 — merge attempt 01015d9b-834f-43c2-b49d-8ce8e8bc7eaa (solo)

Prior reviewed/repaired head: ddfd8dee0bb0aa13a6fde44a914c5c2c4c6f3bf0. Old configured base: 286235e6e7d27ff78da601d7eb83c551466aa106. Rebase target origin/main: e077b26b850e1f83bc53cf3be1a7e827193283c1. Resolved head: 6e5abc6366225d91ce62665de357f6b0082a0a0e. Refreshed AKROGON_BASE: e077b26b850e1f83bc53cf3be1a7e827193283c1.

One conflict in generated .claude/hooks/checksums.json. Regenerated from the integrated hook tree using the repository generator, keeping upstream hook hashes and the declared-surfaces replay. Completed the rebase. No assertion or recording was changed to resolve the conflict. Full `git range-diff <old-base>..<prior-head> <target>..<resolved-head>` is saved in merge-01015d9b/range-diff.txt. All non-metadata repair commits are patch-identical; the package-script hunk follows the updated upstream script context. Running fresh checks on the resolved head.

### M1 — Enclosing merge verification hook runner stalled

Configured check: `bun run framework:verify` on head `6e5abc6366225d91ce62665de357f6b0082a0a0e`, rebase target `e077b26b850e1f83bc53cf3be1a7e827193283c1`.

The standalone configured hooks:selftest completed 2370 pass/0 fail in 107.58s (`merge-01015d9b/05.log`). The subsequent nested hooks:selftest inside framework:verify printed passing cases, then `killed 1 dangling process`, and produced no further output for over five minutes. Its Bun process remained runnable at 86% CPU with a defunct Bash child it had not reaped. Exact process evidence is in `merge-01015d9b/hook-runner-stall.txt`. A SIGCHLD notification did not resume it. Stopped only that owned hung Bun process with SIGTERM after 7m05s, leaving the outer command and root-state guard running. The command records `framework:verify:fast | hooks:selftest | Signaled: SIGTERM` in `merge-01015d9b/06.log`.

No failing assertion was reported by that nested run, and no cause in the leaf's code has been established. This is an interrupted merge-check component, not a passing full framework run or a proven code regression. The remaining framework checks continue to collect their terminal results. A successful complete framework:verify run is still required before merge; standalone hook success cannot replace it. No merged --check or push has been attempted.

The verification scanner regenerated context-loading-coverage.md for the new text-contrast subroutine (15 -> 16 entries). Saved that check-generated diff in merge-01015d9b/generated-coverage.patch and restored the report to HEAD; it is not a source/config change and is not used to replace any verification outcome.

### Terminal merge verification result

All six configured commands ran on head `6e5abc6366225d91ce62665de357f6b0082a0a0e`, target/base `e077b26b850e1f83bc53cf3be1a7e827193283c1`. The first five commands passed. `bun run framework:verify` exited 143 because the stalled nested hooks:selftest was terminated as recorded in M1. The complete core suite finished successfully in 1856.47s, including all 16 variant-review fixture cases. No additional failing command was reported. Full command results are in `merge-01015d9b/results.json`, with complete output in logs 01–06.

Failing output:

```text
framework:verify:fast | hooks:selftest                     | Signaled: SIGTERM
framework:verify:fast | Exited with code 143
error: script "framework:verify" exited with code 143
```

Required repair outcome: establish and resolve the nested hook-runner stall, then obtain a complete successful framework verification run. The standalone 2370-test pass and passing core suite do not replace that required check. No merge validation or push was attempted. Routing this attempt to check.fix.

Removed the Python __pycache__ produced by the verification fixtures. The worktree was clean before this check, and no source changes were made for this handoff.

Lifecycle result: `akrogon phase declared-surfaces-contrast check.fix --slot B --attempt 01015d9b-834f-43c2-b49d-8ce8e8bc7eaa` exited 0 and printed `moved check.fix`.

## 2026-10-08 — B check.review after check.fix

Base: `e077b26b850e1f83bc53cf3be1a7e827193283c1`. Prior merge-reviewed head: `6e5abc6366225d91ce62665de357f6b0082a0a0e`. Reviewed head: `ec94b2ee7f225cd93e91ae8c51f33327679d64c8`. Inspected only the repair range from that prior head: four commits affecting the scan timeout, its generated checksum, and generated context-loading coverage (including the trailer-only citation). Working tree is clean.

The scan timeout is now 120s rather than the Bun 5s default; the filesystem traversal, fixture exclusions, and `expect(hits).toEqual([])` assertion are unchanged. Its actual integration source is the complete repository scan inside framework verification, recorded at 5166ms/5413ms under concurrent load. Existing browser-policy hook tests also use 120s. This retains the correctness check while allowing the observed runtime. The earlier temporary scan-failure log is no longer available, so this review relies on the recorded report/commit observations plus inspected unchanged assertion and completed current-head verification, not an independently confirmed historical timing trace. The checksum equals the edited file SHA-256. The coverage row now includes the implemented text-contrast subroutine and changes its count from 15 to 16. No AREA.md changed. No documented runtime behavior changed by this repair.

### Verification

- Fresh locked frozen dependency install, isolated strategy-output-relocation test, hooks parity, and contract verification all exited 0. Complete output: `recheck-B-ec94b2ee7.log`.
- Reused complete same-head verification in `checkfix-A-evidence/03-framework-verify-rerun.log` and `result2.json`: exit 0, 2119s, nested hooks 2370 pass/0 fail, cf-workers-deploy 346 pass, core suite completed in 1944.15s. The launcher runs the current configured install wrapper and captures the command status before reporting. No interruption or failed command appears in that successful run.
- M1 required a complete green framework run. That result is now present. No claim is made that the Bun stall was fixed or that earlier interrupted base runs proved a base defect. The same-head successful run resolves the missing merge verification outcome. Earlier A/B source fixes and unchanged done-criterion proofs remain accepted. No further full-suite rerun is needed for this unchanged head.

### Test-Change review

All trailers in `e077b26b850e1f83bc53cf3be1a7e827193283c1..HEAD` are saved verbatim in `recheck-B-test-change-trailers.txt`. Earlier fixture and token-regression citations retain the prior review judgment. New strategy-output-relocation citation names the actual framework scan timeout and explicitly preserves content. The context-loading-coverage trailer names the generated report source and added subroutine. Both match their diffs. No old assertion, fixture expectation, or recording was deleted or weakened.

### Findings and verdict

No new Fix introduced by the repair. Previously retained A N3/N4/N5 remain deferred for the reasons and promotion evidence already recorded. Their three history records remain in the registered checkout; no duplicate lesson was added. No operator action is open. Verdict: **nits**. Requesting merge.

## 2026-10-08 — merge attempt 0ca2056b-95ab-4fef-8071-790403f361c0 (solo)

Prior reviewed head: ec94b2ee7f225cd93e91ae8c51f33327679d64c8. Old base: e077b26b850e1f83bc53cf3be1a7e827193283c1. Fetched rebase target: bed02c4ef48c1bcdc20bb47d4d78b91d0b63e118. Resolved head: b6479b8688286eb5cbb99e4cd62709d13232d8d8. Refreshed AKROGON_BASE: bed02c4ef48c1bcdc20bb47d4d78b91d0b63e118.

Rebased onto origin/main. Two conflicts in generated .claude/hooks/checksums.json (recording commit and later scan-timeout checksum update). Regenerated from the integrated hook tree using the repository generator at each conflict, preserving both true sides. No assertion, fixture or recording changed during conflict resolution. Full range-diff is saved in merge-0ca2056b/range-diff.txt. Fresh checks follow because integration changed.

### M2 — Integrated component instructions invalidate the upstream live receipt

Configured `hooks:selftest` exited 1: 2518 pass, 2 todo, 1 fail (2521 tests/176 files). Failure: `.claude/hooks/tests/check-shape-inline-trace.test.ts:214`, `committed recorded receipt replays clean (pending until the run lands)`; expected pass, received `{pass: false, failure: "revision-mismatch"}`. Complete log: `merge-0ca2056b/05.log`. Nested hooks:selftest in framework verification repeats that failure and exits 1; full framework verification is still collecting core results in `merge-0ca2056b/06.log`.

Real source: the committed live shape-inline session in `.claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json`, recorded on the component skill tree `d621dff9c40adf6c6b6a60650c811ffd5c5a7646`, which matches target/main. The integrated component skill tree is now `7809c72c4dd388715083d3c6e7daaa170a90a285`. The leaf changes seven component instruction paths. `.claude/workflow/scripts/check-shape-inline-trace.ts:271` compares the recorded tree to HEAD and returns revision-mismatch. This directly blocks the mandatory hook checks. No base-defect claim or interrupted-run comparison is needed: the source tree difference is established from git.

Required repair: obtain genuine evidence for the combined component instruction source through the established shape-inline capture flow, retaining historical provenance. Do not relabel the old recording with a new tree hash or weaken the checker just to pass. All 23 declared-surfaces replay assertions passed. The final full framework result will be appended before routing this attempt to check.fix.

### Terminal merge result

Rebase target: `bed02c4ef48c1bcdc20bb47d4d78b91d0b63e118`. Tested head: `b6479b8688286eb5cbb99e4cd62709d13232d8d8`. All six configured commands ran to completion with the configured frozen dependency install wrapper. First four checks passed. `hooks:selftest` and `framework:verify` both exited 1 because of M2, the committed shape-inline receipt revision mismatch. Complete commands, statuses and durations: `merge-0ca2056b/results.json`. The full core suite passed in 2704.79s, including 145 renderer tests and all 16 variant-review fixture cases. No second failing command was recorded. Negative-fixture visibility FAIL lines inside the variant-parity self-test were expected, and that command passed. No stall or manual termination occurred in this attempt.

Failing framework output:

```text
framework:verify:fast | hooks:selftest                     | (fail) committed recorded receipt replays clean (pending until the run lands) [10.90ms]
framework:verify:fast | hooks:selftest                     | (fail) committed recorded receipt replays clean (pending until the run lands) [10.90ms]
framework:verify:fast | hooks:selftest                     | Exited with code 1
framework:verify:fast | Exited with code 1
error: script "framework:verify" exited with code 1
```

Removed only the Python __pycache__ generated by this verification and the temporary checksum-generation log. No code, assertions or recording data were changed after the rebase. No merged --check or push was attempted. Routing the failed attempt to check.fix for the genuine integrated-source recording repair described in M2.

Lifecycle result: `akrogon phase declared-surfaces-contrast check.fix --slot B --attempt 0ca2056b-95ab-4fef-8071-790403f361c0` printed `moved check.fix`.

## 2026-10-08 — B check.review of M2 repair

Base: `bed02c4ef48c1bcdc20bb47d4d78b91d0b63e118`. Prior merge-reviewed head: `b6479b8688286eb5cbb99e4cd62709d13232d8d8`. Reviewed head: `be569c84a54d20526b10ebd9164c5228d4ad89d6`. Inspected only the repair range: `a0602dbf1` records a new live shape-inline run; `be569c84a` adds exact-path trailers without changing the tree. No AREA.md, runtime code, checker, assertion, or skill instructions changed. The checksum diff changes only the generation timestamp. No documented runtime behavior changed. Read the live capture contract in `run-shape-inline-trace.ts`; the existing recorder/checker remain intact.

### M2 confirmation

M2 is repaired. The new live receipt records source revision b6479b868 and component skill tree `7809c72c4dd388715083d3c6e7daaa170a90a285`, which matches both that source revision and current HEAD. Session and transcript IDs, capture date, observations and hashes are new, rather than a relabelled old receipt. All 12 committed fixture files are byte-identical to `.temp/shape-inline-trace/b6479b8-20261008T142647Z/`; every declared artifact hash matches. Saved comparison: `recheck-B-be569c84a/capture-comparison.json`. This is the genuine combined-source capture requested by M2.

The fresh recorded batch replaces the old batch as a whole. It retains the five sampled units, five shape manifests, and single inventory write. Observed output varies from the prior model run, including empty marker-only pages represented without invented content blocks. The fixture changes are accepted against their actual live source, not against exact wording or formatting. Historical recording provenance remains in the prior commit and the new recording names its source revision.

### Verification

Fresh locked frozen install, isolated check-shape-inline-trace suite (9 pass/0 fail, including source mismatch rejection and shallow-checkout replay), hooks parity (23 pass/0 fail), and contracts verification all exited 0. Commands/statuses and logs: `recheck-B-be569c84a/results.json`, `01.log`–`03.log`. The pre-repair failure remains in merge-0ca2056b/05.log. A reports full hooks:selftest 2519 pass/2 todo/0 fail and all nine criterion proofs on a0602dbf1; reviewed HEAD has the identical tree because the following commit is empty. Other leaf behavior and previous criterion evidence are unchanged. Full framework:verify remains the next merge-check obligation and was not rerun in this review.

### Test-Change review and verdict

All `bed02c4ef48c1bcdc20bb47d4d78b91d0b63e118..HEAD` trailers are listed in `recheck-B-be569c84a/test-change-trailers.txt`. The nine new exact-path trailers cite M2 and live capture b6479b8-20261008T142647Z. Each matches a changed old fixture and the byte-identical source comparison above. Earlier trailer judgments stand. No assertion or recording expectation was weakened to bypass the failure.

No new Fix introduced by the repair. Earlier retained A N3/N4/N5 remain deferred with their previously recorded concerns, promotion evidence and three registered-checkout lesson histories. No duplicate lessons added. No operator action is open. Verdict: **nits**. Requesting merge.

## 2026-10-08 — merge attempt e85fd8a0-e125-467c-9dd9-a17518e778ee (solo)

Prior reviewed head: be569c84a54d20526b10ebd9164c5228d4ad89d6. Old base: bed02c4ef48c1bcdc20bb47d4d78b91d0b63e118. Fetched rebase target: 41e7a1ce7cc01d944fa2140e161702a3141c4be1. Resolved head: ee8ff248e21b44e772d03b1b0a803bccf0d71283. Refreshed AKROGON_BASE: 41e7a1ce7cc01d944fa2140e161702a3141c4be1.

Resolved three composition instruction conflicts by retaining upstream candidate bindings and their checks, removing only the leaf-excluded background parity rule/checklist item, and using declared-name background `base` in the example with its binding retained. Candidate binding rule keeps its existing reference 21. Resolved three generated checksum conflicts with the repository generator. No test assertion, fixture or recording changed to resolve conflicts. Full range-diff is saved in merge-e85fd8a0/range-diff.txt. Fresh configured checks follow.

### M3 — Satellite rendered-review fixture failures in integrated framework verification

`test:audit-satellite-network` inside configured framework:verify exited 1. Failing fixtures: `rendered-review gate accepts failing reviews into one repair entry per site` and `gate exempts a peer review with no menu-open P1 entry`. The runner throws its fixture-failures summary at `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:3774`. Complete failing output is in merge-e85fd8a0/06.log. Both fixture handlers discard inner exceptions by converting them to fail, so the log does not identify a specific runtime error. No cause in the leaf code has been established; the leaf diff contains no test-audit-satellite-network file. This is a completed red merge-check component and remains blocking without a claim that it is a base defect or a leaf regression. The new upstream framework command runs the audit in parallel with renderer, deployment and other groups; the prior attempt ran it sequentially. Diagnosis must retain this material condition.

Standalone hooks:selftest completed 2722 pass/13 todo/0 fail (2735 tests/186 files). M2 stays resolved: the integrated component tree still equals the new recorded tree `7809c72c4dd388715083d3c6e7daaa170a90a285`. The framework command continues to collect the remaining parallel groups. No merged --check or push attempted.

### M4 — Pinned Wrangler bundle check exceeds default timeout

The parallel `test:cf-workers-deploy` suite exited 1: 347 pass/1 fail, `pinned Wrangler bundles the copied review wrapper and CSP contract` at `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:1321` timed out after 5000ms (5022.14ms). Real source is the pinned Wrangler bundling operation exercised by that test in integrated framework verification. The leaf changes no dev-cf-workers-deploy test or production file, and no leaf cause or base defect is established. This terminal check failure blocks merge and needs diagnosis alongside M3 with parallel material conditions retained.

### Terminal verification result

Target/base: `41e7a1ce7cc01d944fa2140e161702a3141c4be1`. Tested head: `ee8ff248e21b44e772d03b1b0a803bccf0d71283`. All six configured commands ran with frozen locked dependency setup. First five passed. Full `framework:verify` exited 1 in 641.42s with M3/M4. Renderer suite passed 145 tests/0 failures; both rest groups and variant review completed without command failure. Full statuses, durations and logs: merge-e85fd8a0/results.json and logs 01–06. No run was interrupted.

Failing output:

```text
framework:verify:core | test:cf-workers-deploy       | (fail) pinned Wrangler bundles the copied review wrapper and CSP contract [5022.14ms]
framework:verify:core | test:cf-workers-deploy       |   ^ this test timed out after 5000ms.
framework:verify:core | test:audit-satellite-network | FAIL rendered-review gate accepts failing reviews into one repair entry per site
framework:verify:core | test:audit-satellite-network | FAIL gate exempts a peer review with no menu-open P1 entry
framework:verify:core | test:audit-satellite-network | 3774 |   throw new Error(`fixture failures: ${failed.map((result) => result.name).join(', ')}`);
framework:verify:core | test:audit-satellite-network | error: fixture failures: rendered-review gate accepts failing reviews into one repair entry per site, gate exempts a peer review with no menu-open P1 entry
framework:verify:core | test:audit-satellite-network | Exited with code 1
framework:verify:core | test:cf-workers-deploy       | (fail) pinned Wrangler bundles the copied review wrapper and CSP contract [5022.14ms]
framework:verify:core | test:cf-workers-deploy       |   ^ this test timed out after 5000ms.
framework:verify:core | test:cf-workers-deploy       | Exited with code 1
framework:verify:core | Exited with code 1
error: script "framework:verify" exited with code 1
```

Removed only verification-generated Python __pycache__ and the temporary checksum-generator log. No code change after rebase. No merged --check or push attempted. Routing this completed red merge attempt to check.fix for M3/M4 diagnosis and a full green framework run.

Lifecycle result: `akrogon phase declared-surfaces-contrast check.fix --slot B --attempt e85fd8a0-e125-467c-9dd9-a17518e778ee` printed `moved check.fix`.

## 2026-10-08 — B check.review of M3/M4 verification repair

Base: `41e7a1ce7cc01d944fa2140e161702a3141c4be1`. Prior merge-reviewed and current reviewed head: `ee8ff248e21b44e772d03b1b0a803bccf0d71283`. Repair diff is empty, working tree clean. No new assertions, fixtures, recordings, runtime code, or documentation changed. No AREA.md changed. No documented behavior changed.

M3/M4 disposition: reviewed the complete current-head `checkfix-A-M3M4-evidence/leaf-framework-verify-rerun.log`, terminal result `leaf-result.json`, and its launcher. The launcher uses the configured frozen locked dependency install followed by the exact full framework command, retains its exit status before reporting, and records the current head. Result: exit 0 in 587s; nested hooks and both core rest groups passed, audit reported no fixture failures, cf-workers-deploy passed 348 tests, and the full core ended successfully in 405.30s. The same upstream parallel harness was retained. This provides the missing complete green verification outcome.

The detached-base comparison in `checkfix-A-M3M4-evidence/base-framework-verify.log` exited 1 because root-state preservation reported an initially absent sentinel materialized after a successful child. Its suites passed and this cause does not explain M3/M4, so it is not evidence that those failures are red on base. The temporary base worktree is no longer listed. A attributes the leaf failures to parallel load; that is an inference, not an established cause. The green same-head rerun proves non-recurrence and satisfies the verification requirement without claiming the underlying intermittent failures were fixed. No new rerun is warranted on this unchanged head with complete fresh evidence.

Other configured checks reuse merge-e85fd8a0/results.json (first five commands passed on the identical head). A also reports unchanged leaf proofs: declared-surfaces E2E 5/5 and measurement self-test 16/16. Earlier source fixes and M2 recording remain accepted. All Test-Change trailers in target..HEAD are listed in `recheck-B-ee8ff248e-trailers.txt`; there are no new trailers or test changes to judge, and prior citation judgments stand.

No new blocking defect introduced by this verification-only repair. Retained A N3/N4/N5 remain deferred with their previously recorded concerns, promotion evidence and three registered-checkout history records. No duplicate lesson added. No operator action open. Verdict: **nits**. Requesting merge.

## 2026-10-09 — merge attempt 3edb3922-7841-4bef-a801-d3ddae88c89e (solo)

Prior reviewed head: ee8ff248e21b44e772d03b1b0a803bccf0d71283. Old base: 41e7a1ce7cc01d944fa2140e161702a3141c4be1. Fetched rebase target: 549d758279771d0701095237900a4ba0c76896d2. Resolved head: e2d3cfa0bb309440ea4080ed92d4ca6802782efa. Refreshed AKROGON_BASE: 549d758279771d0701095237900a4ba0c76896d2.

Resolved modify/delete conflicts in .claude/hooks/checksums.json by preserving upstream deletion: main commit 70cb76dfc removed the unread manifest and its generator. Git dropped the now-empty checksum-only update. All source/test/recording changes retained; no assertion, fixture or recording changed to resolve the conflicts. The component skill tree still matches the genuine recording at 7809c72c4dd388715083d3c6e7daaa170a90a285. Full range-diff: merge-3edb3922/range-diff.txt. Fresh configured checks follow.

All six configured checks completed with exit 0 on e2d3cfa0bb309440ea4080ed92d4ca6802782efa, against target 549d758279771d0701095237900a4ba0c76896d2. hooks:selftest passed 2858 tests, 9 todo, 0 failures. Full framework:verify passed in 621.54s; core completed in 442.98s and cf-workers-deploy passed 352 tests, 0 failures. Logs and exact command/status records: merge-3edb3922/01.log through 06.log and results.json. No test run interrupted. Removed only verification-generated Python __pycache__; no code change after rebase. Running merged --check.

merged --check returned ok and recorded tested_top e2d3cfa0bb309440ea4080ed92d4ca6802782efa, tested_main 549d758279771d0701095237900a4ba0c76896d2. Worktree clean. Read composition-contract/ISSUE.md completion context; this solo leaf does not finish its owner while other leaves remain open. Running the authorized merged command.

Lifecycle result: akrogon phase declared-surfaces-contrast merged --slot B --attempt 3edb3922-7841-4bef-a801-d3ddae88c89e printed moved merged and exited 0. No issue complete or epic complete line was printed, so no completion broadcast applies.
