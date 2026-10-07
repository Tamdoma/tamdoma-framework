# Review B: dist-root-binding

Date: 2026-10-07
Phase: check.review (initial, blind)
Base: `10aedf84ce91d1162fa8ce99663f217f79c4ccd1`
Reviewed head: `ffb81267b6f13691858af3a8968954211b2f44c0`
Verdict: **fix**

Read config, brief, design, plan, implementation report, skill ponytail guidance, reference index, skills AREA, changed behavior docs and live callers. Debate is off, so positions-B/rebuttal-B are absent as expected. No peer review was read. No AREA.md changed. No code was edited or committed.

## Fixes

### F1 — Coverage readers still select producer/previous-phase roots

Locations: render-paragraph-coverage/scripts/lib/handoff.ts:48-61 and image-slot-coverage/scripts/lib/handoff.ts:196-215, under `.claude/skills/_shared/libraries/`.

Source: the normal test-verify handoff carries `inputs.phase_handoff_path` and optionally `previous_phase_handoff_path`. Both readers inspect those producer inputs/outputs for dist_root when the current test-verify input is absent or nonexistent. The updated image fixture runner itself supplies dist_root only in the producer handoff, so this is a live integration path, not a hypothetical input. The render runner likewise puts dist_root in the producer.

Consequence: a missing or invalid current root is silently replaced by another handoff's root. Image coverage can also select a previous phase. Existence filtering discards the received nonexistent path before the shared validator can produce DIST_ROOT_NOT_FOUND. If all candidates are absent, the carried error lacks DIST_ROOT_MISSING/NOT_FOUND entirely.

Proof: a temporary project with matching published record and populated actual-output was passed through each exported readCoverageContext, with a producer outputs.dist_root pointing to it. Both `render missing`, `image missing`, `render nonexistent`, and `image nonexistent` printed `ACCEPTED .../project/actual-output`. Temporary fixtures and probe script were removed.

Hits: brief criteria 1, 2 and 3, design's no previous-phase fallback, plan D7's inputs.dist_root-only resolution. Fix both readers to validate exactly the current handoff inputs.dist_root, preserving their public failure surfaces. Migrate fixture handoffs to supply that input and add negatives where producer/previous roots exist but the current input is missing or wrong.

### F2 — Script execution bypasses dist validation and the EmDash wrapper substitutes a live server

Locations: `.claude/skills/dev-build-astro/scripts/verify-script-execution.js:242-269,289-315,518-520` and `.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts:128-151`.

Source: analytics is optional in actual gate manifests. A site without analytics reaches the early noop returns before assertDistRoot. The EmDash wrapper explicitly treats any DIST_ROOT_* probe failure as a reason to start the local site and rerun with --base-url. That mode suppresses parseDistRoot errors and never asserts the supplied folder.

Consequence: invalid folders pass script execution when analytics is absent. With analytics, EmDash turns a named input/build failure into verification of another live surface instead of stopping. Legacy --dist-dir is also not refused in --base-url mode.

Proof: running the verifier on the temporary project with `--dist-root <nonexistent>` and no analytics config exited 0 with `script-execution: noop (no analytics config)`. Running with `--base-url http://127.0.0.1:1` and no dist_root also exited 0 with the same noop. Code trace shows the wrapper's DIST_ROOT_* needsLive branch and the live rerun's validation bypass. No live server was started for these probes.

Hits: brief criteria 2 and 4, plan D5 and D8's fail-closed missing-root behavior. Validate the root before applicability/noop and live modes, and propagate DIST_ROOT_* failures from the wrapper rather than treating them as live-mode triggers. Add boundary negatives for no-analytics and base-url calls.

### F3 — EmDash conversion callers were not migrated

Locations: `.claude/skills/dev-build-emdash/scripts/spine.ts:203-210`, `subroutines/convert.md:85-88`, `test/simple-banner.test.ts:75`, and the convert-command execution in `test/route-fidelity.test.ts:235-249`.

Source: the real conversion spine runs crawl-compare then run-gates, but supplies only project/composition/analytics inputs. The operator-facing convert route documents the same invocation. Its route-fidelity test executes that documented command, while simple-banner uses a separate unchanged invocation.

Consequence: the newly required dist_root substitutes to an empty argument for built-output gates, so otherwise successful conversions fail at run-gates. Only test/gates/run-gates.test.ts was migrated, leaving the real conversion integrations broken.

Proof: inspected the live caller argv above. Using the actual default-404 gate entry with that caller's input set produced `[<project>, "--dist-root", ""]`, exit 1, `DIST_ROOT_MISSING: --dist-root has no path value`. This is the exact substitution path in run-gates.ts. No full conversion or browser run is needed to establish that deterministic failure.

Hits: brief criteria 1 and 4 and plan D11's published crawled root. Read the root from the published pointer after crawl-compare and forward it through all these callers. The docs must give the caller the same publication-derived path. Preserve the no-default/no-alias contract.

### F4 — Image coverage's existing failure report contract was replaced

Locations: image-slot-coverage/scripts/lib/handoff.ts:210,215 and kit/fixtures/no-dist-{fail,authority-present}/expected.json, under `.claude/skills/_shared/libraries/`.

Source: test-verify's live `subroutines/verify/image-coverage.md:61-72` consumes IMAGE_COVERAGE_NO_DIST as a FAIL finding and maps it to an unmappable finding. Plan D7 explicitly says IMAGE_COVERAGE_NO_DIST stays and the carried message holds the DIST_ROOT_* code.

Consequence: missing/invalid build input now throws MISSING_INPUT before coverage-core can emit the existing report. The documented finding/report and repair mapping never occur. The changed old fixture expectations accept the newly broken surface instead of protecting the existing contract.

Proof: `coverage-core.ts` calls readCoverageContext before its buildNoDistReport branch. resolveDistPath now always returns a nonempty path or throws, making that branch unreachable for missing dist. run-coverage.ts catches MISSING_INPUT and exits 1 without writing the report. Both changed expected.json files now assert thrown MISSING_INPUT. The passing fixture suite therefore confirms this contract regression, not compliance with D7.

Hits: plan D7, live image-coverage FAIL/report contract, and the cited-source rule for changing old expectations. Restore IMAGE_COVERAGE_NO_DIST with the named DIST_ROOT_* detail and its report/citations, without restoring any folder fallback or rebuild.

## Verification and scope

- Ran `bun test ./.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts`: 16 pass, 0 fail, 52 assertions.
- Ran `bun run validators:verify-render-coverage-fixtures && bun run validators:verify-image-slot-coverage-fixtures`: both green. These runners do not catch F1 and the image expectations encode F4.
- Ran the focused temporary boundary probes recorded above: expected rejecting outcomes instead accepted or returned noop. They establish the criterion failures without changing tests.
- Reused implementation report's successful hooks:parity, contracts:verify, hooks:selftest, font-delivery, verifier self-tests, gates folder and real nondefault mpa build evidence. The final extra commit is trailer-only. No aggregate check rerun was necessary and no merge_checks ran.
- Reviewed all verifier migration diffs, record producers and copies, gate argument changes, mixed source/config reads, nondefault fixture and decoy, and documentation changes. Source-only composition/motion/mockup gate args are unchanged. Published record+pointer and shared negative reader tests cover the main happy path, but do not cover the integration failures above.
- No operator-only actions. No Nits held. No lesson artifacts required for this fix verdict.

## Test-Change trailers and judgment

Path rule read from `/home/ivan/Work/infra/akrogon/src/test-files.ts`: test/fixture path segments, test/spec/e2e basenames and .snap files qualify.

Listed below are every Test-Change trailer in base..HEAD. The dist-dir API expectation migrations are supported by brief criterion 4 and D4/D5. Record extensions, build-origin copies, outDir fixture changes and caller arguments are supported by criteria 1/4/6 and D2/D10/D12. Removing stale dist_path vocabulary allowlist entries is supported by the renamed declared input. The fixture-runner handoff changes remain incomplete per F1. The two old image no-dist expectations (including the shorthand duplicate trailers) contradict D7 and the live image-coverage contract per F4. Wildcard/shorthand or trailers naming added files do not change that substance judgment.

```text
Test-Change: .claude/skills/_shared/libraries/image-slot-coverage/kit/fixtures/no-dist-authority-present/expected.json expects thrown MISSING_INPUT naming dist_root (leaf plan D7)
Test-Change: .claude/skills/_shared/libraries/image-slot-coverage/kit/fixtures/no-dist-fail/expected.json expects thrown MISSING_INPUT naming dist_root (leaf plan D7)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/duplicate-loc/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/empty/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-cross-page-canonical/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-duplicate-tag/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-html-suffix/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-missing-tag/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-noindex-tagged/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-query-hash/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-relative-url/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-tag-disagree/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-wrong-base/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/head-wrong-host/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/malformed/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/missing-route/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/mixed-host-loc/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/noindex-listed-multifile/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/noindex-listed/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/origin-bad-site/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/over-limit-multifile-pass/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/pass/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/relative-loc/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/sitemap-dirty-loc-tags-repeat/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/unnecessarily-split/dist/.build-origin.json extended to full record shape, site/base preserved (leaf plan D10)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/build-origin.cjs byte-identical copy of extended pattern (leaf plan D2)
Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/build-origin.cjs byte-identical copy of extended pattern (leaf plan D2)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/build-origin.cjs byte-identical copy of extended pattern (leaf plan D2)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/build-origin.cjs byte-identical copy of extended pattern (leaf plan D2)
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts KNOWN_RUNNER_KEY_DEFECTS entries for dist_path removed — the reads are now dist_root, declared by test-verify's manifest (leaf criterion: dist_root is the declared input)
Test-Change: .claude/skills/dev-build-emdash/test/gates/run-gates.test.ts pass --dist-root <project>/dist-emdash through the new passthrough
Test-Change: .claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts replace --dist-dir with --dist-root (legacy flag refused)
Test-Change: .claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts add --dist-root plus matching build-origin/published records to mirror the gate invocation
Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js add --dist-root distDir to built-output gate entries, write decoy dist/, point negative-phase verifier calls at tmp/dist-mpa
Test-Change: image-slot-coverage kit/fixtures/no-dist-*/expected.json now expect thrown MISSING_INPUT naming dist_root (missing dist_root throws instead of emitting an IMAGE_COVERAGE_NO_DIST report)
Test-Change: image-slot-coverage scripts/verify-fixtures.ts emits dist_root handoff keys, writes .build-published/.build-origin records per materialized project, and gains error_code/error_includes expectations
Test-Change: render-paragraph-coverage scripts/verify-fixtures.ts emits inputs.dist_root and writes .build-published/.build-origin records into the copied fixture project
Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/astro.config.mjs outDir set to dist-mpa (nondefault outDir proof vehicle)
Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/.gitignore ignore dist-mpa/ and .build-published.json
Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js distDir const points at dist-mpa
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/** adds .build-origin/.build-published records + dist-root negative fixtures (leaf plan D10); no existing expectations changed
Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts asserts new record fields and pointer (leaf plan D2)
Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/crawl-pass/dist-emdash/.build-origin.json extended to full record shape (leaf plan D10)
Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/crawl-pass/.build-published.json fabricated pointer for gates fixture (leaf plan D10)
Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/pass/dist-emdash/.build-origin.json fabricated record for gates fixture (leaf plan D10)
Test-Change: .claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/pass/.build-published.json fabricated pointer for gates fixture (leaf plan D10)
Test-Change: .claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts rewritten for the dist_root reader contract; old join/default expectations removed (leaf plan D4/D5)
```

## 2026-10-07 check.repair

Reviewed both initial reviews at `ffb81267b6f13691858af3a8968954211b2f44c0`. Repaired F1–F4 and A Fix 1 (same behavior as F2). Final head: `c4dad3ab7`.

| Fix | Failing test commit | Fix commit | Fail-before / pass-after evidence |
| --- | --- | --- | --- |
| F1 | `4fad727ee` | `849d6c398` | coverage-dist-root.test.ts failed: expected DIST_ROOT_MISSING, reader returned producer actual-output. After repair: missing/nonexistent current roots reject for both readers despite producer/previous roots, explicit current root accepted (6 assertions at F1 commit). Fixture handoffs now carry current inputs.dist_root. |
| F2 + A Fix 1 | `03471866a` | `2c72f2252` | script-dist-binding.test.ts failed: expected exit 1, got 0 for nonexistent root without analytics. After repair: 22 assertions pass across direct verifier/wrapper file, empty, foreign and nonexistent roots, plus base-url missing/legacy/nonexistent cases. Existing script execution self-test passes all 5 fixtures after adding published build trees to the two analytics-noop fixtures. |
| F3 | `29bef1131` | `c295c5a4f` | conversion-dist-root.test.ts failed: actual spine argv --dist-root index was -1. After repair: actual conversion argv uses the publication's nondefault root and real verify-404 passes (3 assertions). Exported the existing conversion step table solely to exercise the production argv producer. Updated simple-banner and route-fidelity callers and convert.md command. |
| F4 | `42f2b4cd6` | `c4dad3ab7` | image-dist-report.test.ts failed with MISSING_INPUT instead of a report. After repair: 15 assertions pass for missing/nonexistent/empty roots, IMAGE_COVERAGE_NO_DIST, exact persisted report and no pages. Coverage root regression test now inspects image dist_error instead of expecting an exception, as required by D7. No-dist fixture expectations restored to FAIL/report semantics with named error citations. |

A suggested retaining the NOT_FOUND live fallback. The brief/design explicitly require a nonexistent root to stop, so F2 removes every DIST_ROOT_* live fallback. Valid bound roots still support the existing runtime --base-url mode. Binding validation runs before analytics applicability and before live verification.

F4 uses a typed success/error union for image context. Invalid roots carry the shared validator's code/message into the existing failure report before any HTML enumeration. No catch-all, folder fallback or rebuild was added.

### Final proof

Every completed command exited 0:

- Required checks: hooks:parity (17 pass), contracts:verify (ok, existing backlink portfolio warnings), checks.test aggregate (`bun run hooks:parity && bun run contracts:verify`), checks.test_changed guard and same aggregate with AKROGON_BASE=`10aedf84ce91d1162fa8ce99663f217f79c4ccd1`, hooks:selftest (2162 pass, 0 fail, 15886 assertions).
- `bun test ./.claude/skills/dev-build-emdash/test/gates/`: 30 pass, 0 fail, 123 assertions across 8 files.
- `bun run test:mpa-navigation`: real builds and browser checks pass, all 15 listed gates pass. Authenticated filesystem read-back confirms pointer/record equality, actual absolute dist-mpa root, 64-character build identity, completion timestamp, 6 routes and conventional dist decoy present. Covers criteria 1 and 6.
- Criterion 2: 16 shared-reader cases in the gate suite plus direct verify-404 CLI spot checks reject missing, nonexistent, file, empty, unrelated project root, another build and legacy flag. F1/F2/F4 add boundary rejection/report proofs for affected mixed/handoff readers.
- Criteria 3/4: removed coverage candidate selection entirely and wrapper's named-error live fallback. Review of repaired live paths shows no joined project/dist selection or rebuild. Current-root-only negative tests and legacy CLI rejection pass. Conversion callers forward the published root, not a guessed folder name.
- Criterion 5: `test:nav-closure`, `test:schema-conformance`, `test:analytics-id-gate` pass. Source-only gate entries untouched by repair. Mixed script execution retains project_path for configs and dist_root for build validation.
- `test:font-delivery`: 15 fixture cases pass. `test:script-execution-gate`: all 5 cases pass.
- Both coverage fixture runners pass, including canonical /.spec image handoff.
- `hooks:typecheck`, `skills:typecheck`, and strict tsc over the four new boundary tests with --allowJs pass. `git diff --check ffb81267...HEAD` passes. Git working tree clean.

The full EmDash conversion/spine browser suites were not rerun. F3 is verified at its real production argv boundary with a nondefault published root and an actual built-output verifier. No merge_checks ran in this pass.

Test-Change trailers in F3 and F4 cite the brief/D7/live image report contract for changed old tests. Each Fix has a separate failing-test and repair commit pair. Temporary probe projects were removed. No operator actions, no Handed to A items, and no reusable Nits held.

Proof logs under leaf TMPDIR: /tmp/akrogon-1000/dist-root-binding-1fade5e06949/repair-gates.log, /tmp/akrogon-1000/dist-root-binding-1fade5e06949/repair-mpa.log, /tmp/akrogon-1000/dist-root-binding-1fade5e06949/repair-selftest.log, /tmp/akrogon-1000/dist-root-binding-1fade5e06949/repair-check-changed.log, /tmp/akrogon-1000/dist-root-binding-1fade5e06949/repair-types.log, /tmp/akrogon-1000/dist-root-binding-1fade5e06949/repair-boundary-types.log, /tmp/akrogon-1000/dist-root-binding-1fade5e06949/F2-selftest.log, /tmp/akrogon-1000/dist-root-binding-1fade5e06949/repair-image-final.log.
