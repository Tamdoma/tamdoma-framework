# Slot B review

- Phase `check.review`, initial review
- Base `d49723a83f53bb7a3cbb2ab72c7bc13d62c876df` (`origin/main`)
- Reviewed head `33616b48f077e0d6c0f5ce60756de3af29aaffdc`
- Verdict `fix`

## Fixes

**F1. A saved site package with a pending renderer upgrade still gets a gate-written preview.** The normal design workflow can save a package before the next build updates the existing renderer pin. `design-prep.ts:751` emits a photo-gate detour for a saved package that needs a photo, and `design-prep.ts:1004` includes that site in the pending upgrade file. The live replay's actual detour at `.claude/workflow/scripts/run-satellite-live-replay.ts:1126` starts the gate with `--sites` and `--reply skip`, without an upgrade argument. A standalone scoped repair also accepts those arguments. `render-sites.ts:194` then resolves the existing pin, and the removed package branch leaves `photo-gate.ts:533` to dispatch the old bundle's prepare at line 555.

A local probe reused the existing F4 fixture and real design prep, kept the `1.11.3` build pin, and used the current home-template binding so design prep emitted the photo detour and the `1.19.0` upgrade file. Calling the scoped gate with the replay's arguments returned `completed` and wrote `06-images/preview/` and `05-design-system/tokens.yaml`. The preview absence assertion failed in `implementation/check-review-B-repair-detour-current-1795897146580-2365548.log`. An ask-only probe also reproduced the preview write in `implementation/check-review-B-pending-upgrade-1795897070536-2352650.log`. A diagnostic run before the home template was brought up to the current binding contract stopped in design prep and supplied no gate evidence. No replay session ran.

This fails criterion 2 and disproves D2's assumption that every site carrying a package has a package-era build pin. The planned rewind test at `photo-gate.test.ts:1825` removes the old pin, so the passing suite misses this supported state. Cover the pending-upgrade case and preserve the no-prepare outcome for a saved package while keeping the unchanged pooled proofs green.

**F2. Both docs still name the removed request file.** The live trace `git grep -n -F 'photo-request.md' HEAD -- .claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md .claude/skills/dev-render-satellite/kit/quickref.md` matches `photo-gate.md:39` and `quickref.md:18`. Both are active instructions read by the photo-gate dispatch. Both retain the obsolete filename in a negated sentence, so the current instructions fail criterion 4's explicit absence requirement. Drop those mentions and retain the stdout relay. The placement instructions correctly point package-era operators to the page markdown and target catalog.

## Verification

- Criteria 1–3 ran under the planned `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` command on the current product and test files. `implementation/check-impl-pg-suite-1795896765123-2271659.log` shows 29 pass and 0 fail, including the new scoped case and the existing pooled preview and favicon proofs. The later amendment was docs-only. No planned run, test, or runner configuration was filtered or disabled by the diff. The review probes above were separate diagnostics.
- Read back the saved planning runs. `pg-c1-red` and `pg-c1ask-red` fail on the old request write, `pg-c2-red2` fails on the old package preview, `pg-t1-teeth` fails with the request print removed, `pg-t2-teeth` fails with placement recording removed, and `pg-t3-teeth` and `pg-t3b-teeth` fail with pooled prepare and favicon commit removed respectively. `requestMessage` and its stdout write match the base. The result-object consumer dropped its removed field. Package favicon commit remains in the build.
- The final configured `akrogon verify` check ran `framework:verify:cheap` as planned and exited 0. Read `implementation/check-cheap-1795896888449-2302645.log`, which includes the skills, sections, and photo-relevance-rule scans. The operator runbook still describes one printed request and the route index still resolves to the phase doc. F2 comes from the criterion's required doc read.
- Reviewed the #915 and #916 reports. The standard saved-package and request-overwrite cases are covered above. No paid calls or live operations were needed for this review.

## Test-Change trailers

Both paths match the `test` directory rule in akrogon's `src/test-files.ts`.

- `fa684764ed`, `photo-gate.test.ts`, criterion 1 rewrite and ask assertion. The brief and #916 justify replacing file output assertions with stdout and file absence assertions. The affected-folder and ineligible-page behavior remains asserted, and the test checks that a preexisting file keeps its bytes.
- `fa684764ed`, `photo-gate.test.ts`, new criterion 2 rewind test. The brief and #915 support the new no-preview, no-favicon, and placement expectations. The existing proof applies after the renderer resolves to the package era. F1 records the missing pending-upgrade case.
- `fa684764ed`, `photo-gate.test.ts`, deleted package leg. Criterion 2 expressly reverses the old gate-written preview, PNG, and package record expectations. The pooled and package-less assertions remain in the mixed test.
- `33616b48f0`, `render-fixture-run.ts`, drop `requestPath` in the report object. Criterion 1 removes the file and design C explicitly removes the result field. The reporting change matches that interface and changes no test expectation.

## 2026-11-28 check.repair

### Repaired

- Review A F1, commit `5a53c1b42a`. Removed “Photo-gate previews use the package without photos.” from `dev-render-satellite/SKILL.md` and replaced the claim that the request is written with the actual stdout relay. The text now scopes the two package halts to `network-build`.
- Both F2 findings, commit `9fc9550c94`. Removed “No `photo-request.md` file is written” from `photo-gate.md` and its equivalent parenthetical from `quickref.md`. Both still say the gate prints on stdout, and the placement instructions match the reviewed head.
- Read the committed docs and confirmed the stale claims are absent. The affected scans `skills:scan`, `sections:scan`, and `test:photo-relevance-rule` passed on the docs repair head, `9fc9550c9414d9003f93ff9d6ae62975c7ba5cc9`. Kept result `check review-B-doc-scans: 0` in `implementation/check-review-B-doc-scans-1795897317114-2385563.log`. The configured verification receipt will be refreshed after the product repair in `check.fix`.

### Handed to A

- Review B F1 requires a product fix and its regression proof. The existing tests remove the pooled build pin before running the package case, so they pass on the broken head. Keep the saved package and pending renderer upgrade in the proof. The real design prep and scoped repair reproduced the preview write in `implementation/check-review-B-repair-detour-current-1795897146580-2365548.log`. Criterion 2 still requires placement to complete and criterion 3 still requires pooled prepare. Update any behavior descriptions affected by the repair.

## 2026-11-28 check.review after repair round 1

- Base `d49723a83f53bb7a3cbb2ab72c7bc13d62c876df`, prior reviewed head `33616b48f077e0d6c0f5ce60756de3af29aaffdc`, repaired head `570a500dac0aa32c9818b37b1317b28a5bc628a2`. The base is unchanged. Reviewed the four repair commits.
- **F1 verified.** The gate skips the frozen prepare and favicon lane for a saved package before evaluating the package-era version floor. The new case at `661b985719` keeps the pooled pin and fails on the unexpected preview in `implementation/check-fix-repro-red-1795897454780-2414613.log`. It passes with the guard in `570a500dac`, as shown by `implementation/check-fix-repro-green-1795897487390-2420643.log`. Repeating the earlier local probe with real design prep on the repaired head also completed the photo detour without a preview and released the pending homepage repair.
- **Earlier docs fixes verified.** The request filename is absent from both instructions, the relay still says stdout, and the obsolete package-preview instruction is gone from `SKILL.md`.
- **Test-Change** at `661b985719` names `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` and the real saved-package-before-build path reproduced in review B F1. The repair adds a case and changes no existing test or runner setting.
- The planned whole suite ran after the repair on the current test and product files. `implementation/check-fix-suite-1795897663117-2443462.log` shows 30 pass and 0 fail, including the new case, placement, and pooled prepare. The configured `akrogon verify` receipt is green on `570a500dac`. Its kept log `implementation/check-cheap-1795897708536-2456020.log` shows the skills, sections, and photo-relevance scans. The reviewer read still finds F3. No paid operations ran.

### Fix

**F3. The repaired phase instructions promise no variant assignment for a case where the gate can write one.** The new language at `photo-gate.md:39` applies “no preview, favicon or variant assignment” to saved packages at any pin. A repair detour emitted by real design prep can run with a saved package and a pending renderer upgrade, using the existing scoped invocation without an upgrade argument. The committed guard at `photo-gate.ts:537` is after the pre-pass at line 471, which still selects sub-floor targets in `variant-assignment.ts:622`. On the same pending-upgrade probe used for F1, the repaired gate completed with pin `1.11.3`, wrote no preview, and created `07-build/variant-assignment.json` where it was absent before. See `implementation/check-review-B-recheck-upgrade-1795897867207-2505357.log`, with `assignmentBefore: null` and a non-null `assignmentAfter` hash. A dispatch using the phase instructions gets an additional file the repaired procedure says it cannot produce. The output list at line 65 also limits variant-assignment files to pooled sites, which line 39 now defines as package-less. This is a gap in the updated gate output contract. Describe the version-based pre-pass separately from the package-based prepare skip. The assignment behavior predates the repair and is outside criterion 2's listed artifacts.

Verdict `fix` for F3.

## 2026-11-28 check.repair after repair round 1

- **F3 repaired** in `948f053cd1d5580d36e50d396a1cc3d2785810df`. The phase previously said “no preview, favicon or variant assignment” for any saved package. It now describes assignment writes by resolved renderer version and skips bundle prepare and favicon commits for saved packages. The output list uses the same version rule. The quick reference makes the same distinction, and placement instructions explicitly point saved packages to page markdown and the photo-target catalog.
- Read the revised instructions against the scoped repair trace in `implementation/check-review-B-recheck-upgrade-1795897867207-2505357.log`. With a saved package on `1.11.3`, the pre-pass created the assignment and the gate completed without creating a preview. Both docs still omit the retired request filename and direct the reader to stdout.
- The repair changes two Markdown files. The prior 30/30 photo-gate suite at `570a500dac` remains current for criteria 1–3 because the runtime, tests, fixture inputs, and runner configuration match that head.
- Criterion 4 passed its doc read and the configured `akrogon verify` command on commit `948f053cd1d5580d36e50d396a1cc3d2785810df`. `verify cheap: 0` is recorded in `implementation/check-cheap-1795897993792-2516491.log` with passing skills, sections, and photo-relevance scans.
