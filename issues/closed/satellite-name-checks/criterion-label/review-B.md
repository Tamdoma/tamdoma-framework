# Review B: criterion-label

Date: 2026-10-21
Base: `51285a0b0ff213667e434f6a6ae167d738457001`
Reviewed head: `7e0338a0416ca6943e1943f6b2c3d3c98a994d95`
Verdict: **fix**

Initial blind review. No debate artifacts exist in this leaf. No peer review was read. No code changes or commits were made.

## Fixes

### F1: Remove prose-format assertions from writer-instructions-label.test.ts

Location: `.claude/skills/write-satellite-content/test/writer-instructions-label.test.ts:17-36`.

Source: the real `test:satellite-content` runner discovers this new file. The tests inspect Markdown spelling and formatting, including literal backticks around `label` and `ranking.label`, a ban on any backticked `ranking.criterion` mention, and the prose phrase `naming the ranking criterion`. These strings are instructions judged by an agent, not commands or fixed references executed literally.

Consequence today: the suite accepts only the prescribed text shapes rather than the instruction's meaning. Removing code formatting from the same field reference would fail it, while an instruction saying not to use `ranking.label` still satisfies the positive substring assertion. The negative assertion also forbids explaining that the writer must not print `ranking.criterion`. This is the exact prose-check mechanism prohibited by check-issue and the user's Function over form rule.

Criterion/gap: criterion 7 requires correct writer and repair instructions. It does not authorize a wording gate. Plan U3 and its criterion-7 proof selected a prohibited way to establish that result.

Repair: remove the prose assertions and correct criterion 7's proof mapping to semantic review of the six instructions. Their current content meets criterion 7: all three page-kind files enumerate label and request `ranking.label`, all three repair files request the label for methodology repair, and the wider write-satellite-content/write-satellite-batch search found no instruction to print `ranking.criterion`. Keep the runtime producer, parser, assembly and verify tests. This changes test expectations and the planned proof, so it belongs to A under check.repair's exception.

Evidence: `check review-b-proof-freshness: 0 implementation/check-review-b-proof-freshness-1792582967038-2361526.log` records the test source and runner. `check review-b-grounding: 0 implementation/check-review-b-grounding-1792582946140-2354671.log` records the actual instructions. Both logs were read back with `akrogon log`.

## Criteria and contracts

- Producer validation occurs after config validation and before GBP validation or inactive return. Default output writes `Google rating`, operator output copies the supplied label, and missing/blank labels halt without writing a dossier.
- Both schemas accept optional nonblank labels without a version bump. The hand validator rejects blank labels. generate-sitemap compiles its changed schema and validates before reading the ranking.
- `parseRanking` implements the planned trimmed stored label and the two legacy mappings, preserving arbitrary criteria verbatim. The dossier loader and shared review checker apply it. Assembly therefore covers pre-fix briefs without another mapping.
- Assembly and verify retain case-sensitive label matching and the existing methodology/link behavior. The shared checker covers both ranked page kinds. Runtime tests cover the labeled and legacy paths, raw-key refusal, case mismatch, prep output and repair context refresh.
- `resolveBinding` still accepts `ranking.criterion` as the ranking-evidence key. Producer and sitemap evidence selection remain criterion-based and otherwise unchanged.
- The two recorded operator inputs were migrated. Their actual replay inputs build successfully in the producer tests.
- The changed public instruction pages were opened, including producer SKILL/quickref/finalize and all writer/repair instructions. The reference index and skills AREA were followed. No AREA.md changed, no deleted area pointer or lesson removal needs review, and no proper-noun checker changed.

## Verification

Read the implementation report and its green logs through `akrogon log`: producer 35 pass, ranking-label contracts 16, assembly 42, verify 45, prep 30, review contracts 11, writer text checks 12, outbound-links e2e 10. Green evidence is after the relevant test/helper changes. The e2e rerun follows the fixture hash correction; committing that correction later does not invalidate the run. No tests or runner configuration were skipped, filtered or disabled by this diff. No proof-command correction was recorded.

Read the planned-red producer, parser, verify and prep logs. Their failures match the absent implementation. The report records the other planned reds. The writer text test's green result does not resolve F1.

The report's configured `akrogon verify` result is green on the reviewed head, with `implementation/check-cheap-1792582866378-2229922.log` read back. The configured cheap runner does not include the satellite suites, contrary to the plan's general claim. The separately recorded criterion commands cover the changed behavior. To close the existing-reader evidence gap, B additionally ran:

```text
akrogon run-check --name review-b-reader-proofs -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts'
check review-b-reader-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-name-checks/criterion-label/implementation/check-review-b-reader-proofs-1792582988046-2367637.log
```

52 pass, 0 fail. Log read back. No full check rerun was needed because code is unchanged and the configured green receipt is current. No live/model calls or grants were needed. No operator actions or additional Nits.

## Test-Change trailer judgment

The installed `src/test-files.ts` rule was read. All existing changed test/fixture paths have citations across the trailers below. d0be4e9fa and c830c2219 cite criteria 4/5 and plan D9 for the changed methodology expectations and legacy prep fixture. 7e0338a04 cites the same planned label migration and criteria 1/8 for fixture changes. These sources match the brief/design's intended label behavior. The evidence hash change follows its changed body, and operator fixtures are input migration. No unrelated assertion or regression protection was removed. Citations for the newly added tests are optional and do not cure F1.

Exact trailers in `51285a0b0ff213667e434f6a6ae167d738457001..HEAD` follow.
Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/evidence/best-tucson-hvac.json anchor_judgments_body_sha256 recomputed over the label-worded final body per plan D9; the label swap changed the bound body hash.
Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/briefs/best-tucson-hvac.json provider_context.ranking gains label Google rating to match real buildProviders output per plan D9.
Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md re-recorded to the reader label per plan D9.
Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/review/two-geo-topn.body.md re-recorded to the reader label per plan D9.
Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/review/two-geo-comparison.body.md re-recorded to the reader label per plan D9.
Test-Change: .claude/skills/arch-discover-providers/test/fixtures/operator-ranking-valid.json gains label per criterion 1.
Test-Change: .claude/skills/arch-discover-providers/test/fixtures/operator-ranking-losing.json gains label per criterion 1.
Test-Change: .claude/skills/write-satellite-content/test/ranking-label-contract.test.ts new criterion 2/3/4 contract proof per plan.
Test-Change: .claude/skills/write-satellite-content/test/writer-instructions-label.test.ts new criterion 7 instruction proof per plan.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/00-network/operator-ranking.json gains label Google rating per criterion 8.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network-bookstore/00-network/operator-ranking.json gains label Google rating per criterion 8.
Test-Change: .claude/skills/arch-discover-providers/test/build-providers.test.ts extends the local ProvidersFile ranking type with an optional label and adds the criterion-label describe block per plan criteria 1 and 8: the producer writes ranking.label and halts PROVIDERS_SCHEMA_INVALID on a missing or blank operator label.
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts adds a label-less provider_context topn_list case per criterion 4 and re-records the planned_topn_slug methodology body to the reader label per plan D9.
Test-Change: .claude/skills/write-satellite-content/test/review-page-contracts.test.ts re-records three methodology bodies to 'Google rating' per plan D9 so they match the label the checker now requires.
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts adds the label-less google_review_count verify/repair case per criteria 4 and 5 and re-records the QK-O1 methodology body per plan D9.
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts, verify-network.test.ts and review-page-contracts.test.ts re-record methodology bodies to the reader label 'Google rating' per plan D9: the methodology note now requires the label, so the old raw-key prose is intentionally red.
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts flips the AC3.3 written dossier to a label-less google_review_count ranking and asserts the derived 'number of Google reviews' label per criterion 5; existing expectations otherwise unchanged.

## check.repair — 2026-10-21

Read both initial reviews against the unchanged reviewed head `7e0338a0416ca6943e1943f6b2c3d3c98a994d95`. A reports no findings. B's F1 is the only Fix. No operator actions are open.

No B-owned repair applies: F1 corrects test expectations and criterion 7's planned proof, both explicit exceptions assigned to A by check-issue. No source, test, plan or design files changed, and no commits were made. Existing green verification remains applicable. No tests were rerun for this handoff.

Evidence, read back with `akrogon log`:

```text
check repair-b-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-name-checks/criterion-label/implementation/check-repair-b-scope-1792583087985-2424592.log
```

The worktree is clean, HEAD matches both reviews, and the prohibited assertions remain present.

### Handed to A

- F1: remove the prose-format assertions in `writer-instructions-label.test.ts` and correct criterion 7's proof mapping/report to semantic instruction review. Exception: correction of test expectations and the planned proof. Preserve the runtime label proofs and record why the deleted checks do not establish instruction meaning.

## check.review re-check — 2026-10-21

Base: `51285a0b0ff213667e434f6a6ae167d738457001`
Prior reviewed head: `7e0338a0416ca6943e1943f6b2c3d3c98a994d95`
Reviewed repair head: `6fb5cad0b41ab35cce3d0fb0bcc01167fb6cc414`
Verdict: **ready**

F1 is resolved. The only repair commit deletes `writer-instructions-label.test.ts`. B computed the range-diff from the prior base/head to the handed-off base/head: all six original commits are unchanged, with only `6fb5cad0b` added. No product code, fixture, runtime test or runner configuration changed. Worktree is clean.

The plan's dated implementation note supersedes criterion 7's old grep proof. The report identifies the old test, the prohibited mechanism, its replacement semantic review and the kept trace. This is removal of an invalid prose expectation as F1 requested, not substitution of a runner for retained executable tests. All criterion-7 instruction cases remain subject to review, and the runtime proofs remain intact.

B reopened and read the six instruction files. The three page-kind files enumerate label and request `ranking.label` in the methodology or client-verdict step. The three repair files request the label when fixing `methodology_note_missing`. Their meaning meets criterion 7. No documented product behavior changed during repair. No AREA, index, design or lesson changes were introduced.

The repair's Test-Change trailer is:

```text
Test-Change: .claude/skills/write-satellite-content/test/writer-instructions-label.test.ts deleted per review-B F1: an akrogon test of prose wording is prohibited; criterion 7 proof moves to semantic instruction review recorded in report.md.
```

Accepted against F1 and the recorded semantic review. The deletion removes no runtime regression protection.

Evidence, read back with `akrogon log`:

```text
check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-name-checks/criterion-label/implementation/check-recheck-b-repair-diff-1792583226680-2549483.log
check recheck-b-instructions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-name-checks/criterion-label/implementation/check-recheck-b-instructions-1792583236244-2550206.log
```

Also read A's `implementation/check-criterion-7-semantic-trace-1792583164619-2519168.log` and current configured-check log `implementation/check-cheap-1792583199759-2521402.log`. The report records `akrogon verify` green on `6fb5cad0b`. Prior runtime proof remains applicable because its inputs are unchanged. No additional test run was needed for this deletion-only repair.

No remaining Fixes, Nits or operator actions. No code edits or commits by B.

## Merge red — 2026-10-21

Attempt: `60e30b84-d436-49b1-ae0d-61f789904cc6`
Rejected run: `a118b154-f44b-438b-b5bf-883333e6508a`
Rebase target/base: `51285a0b0ff213667e434f6a6ae167d738457001`
Recorded top and tested/rejected head: `6fb5cad0b41ab35cce3d0fb0bcc01167fb6cc414`

The command's `akrogon verify --attempt 60e30b84-d436-49b1-ae0d-61f789904cc6` failed its configured merge command, exactly:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Kept failing log, read through `akrogon log`: `implementation/check-verify-1792583461558-2551483.log`. The full runner completed and exited 1. Failing units:

1. M1: `chrome-copy e2e > verify, render, repair lane and negatives` in `test:render-satellite`. Output: `ASSERT verify.pass: exit=0 verdict=fail`, followed by `runner produced no result.json`. Its body generator at `dev-render-satellite/test/chrome-copy-e2e-run.ts:161` still prints `our methodology here scores entries on google_rating`.
2. M2: `contact page end-to-end > pool build, plan, write, assemble, render and build over a five-site network` in `test:render-satellite`. Output: `ASSEMBLY_FINDING review alder-water-heater-installers paragraph-0 methodology_note_missing: Google rating`. Its sessionBody imports METHODOLOGY through `contact-page-e2e.fixtures.ts` from `arch-define-entity/test/editorial-identity-e2e.fixtures.ts:34`, which still prints `our methodology weighs google_rating first.`
3. M3: `one-client-link e2e: six-site network, mixed placements, real verify and audit` in `test:satellite-network-plan`. Output: `E2E_FAIL: assemble-page comparison-harbor-harbor exit 1: ASSEMBLY_FINDING review comparison-harbor-harbor paragraph-0 methodology_note_missing: number of Google reviews`. Its `one-client-link-e2e-runner.ts` reads `fixtures/one-client-link-e2e/body-review.md` and `body-topn.md`, both still printing `providers are ordered by google_review_count`.

Cause: stale successful-page test inputs conflict with this leaf's deliberate change from machine criterion to reader label (brief criterion 4 and design's binding consequence). These are leaf-caused failures, so no unrelated-failure retry or known-red comparison applies. The missing chrome result is downstream of its failed verification assertion, not an independent runner defect.

Disposition: hand to A for fixture/test-expectation correction. Merge B corrects no test expectations or recorded outputs that require that correction. No product change, rebase, commit or push was made. Worktree remains clean at the recorded top. No operator action is needed.

Source traces were kept via `merge-b-red-cause`, `merge-b-body-sources`, `merge-b-fixture-trace`, `merge-b-methodology-values` and `merge-b-contact-methodology`; relevant logs were read back. The first source lookup had an unmatched shell glob, and another lookup returned 1 for no match; these were inspection commands, not product checks. Successful direct lookup confirms the shared METHODOLOGY value.

A must retain this rejected base/head and command/output in the implementation report, correct the affected inputs under their Test-Change citations, and record the reproducing merge command's green rerun with its arguments and base/head. This is fixture expectation repair, with no reason to weaken the new label contract.

## check.review after merge repair — 2026-10-21

Base: `51285a0b0ff213667e434f6a6ae167d738457001`
Prior reviewed/rejected head: `6fb5cad0b41ab35cce3d0fb0bcc01167fb6cc414`
Reviewed head: `6e35a47d87923b895ca84898d4b6f997bd4bab1c`
Verdict: **ready**

M1, M2 and M3 are resolved. B computed range-diff: all prior commits are unchanged, with only `6e35a47d8` added. Its five one-line changes replace raw criterion wording with the correct reader labels in the chrome body generator, shared editorial methodology constant and three one-client-link bodies. No assertion, negative case, production code, runner or config changed. The sibling `body-topn-client.md` has the same stale input as `body-topn.md`, so its correction belongs to M3. The runners compute evidence hashes from the generated bodies, preserving the hash contract.

The report retains the rejected run/attempt, base/head, failing command and units, and records the identical configured merge-check command and arguments rerun successfully at the repaired head on the same base. The old log shows all three failures; the new full-run log shows each corresponding test passing. This is input correction for the required label behavior, with no proof-command change or product repair. F1 remains resolved. No documented product behavior changed in this repair.

Evidence read back through `akrogon log`:

- Rejected full verification: `implementation/check-verify-1792583461558-2551483.log` (exit 1).
- Repaired full verification: `implementation/check-verify-1792583837259-2731128.log` (`check verify: 0` in A's report). All three named end-to-end tests pass, with no failing tests in the inspected output.
- Current configured cheap check: `implementation/check-cheap-1792583882401-2900055.log`.
- `check recheck-b-merge-repair: 0 implementation/check-recheck-b-merge-repair-1792583902193-2905689.log` records the clean worktree, full reviewed head, range-diff, commit and diff.
- `check recheck-b-evidence-context: 0 implementation/check-recheck-b-evidence-context-1792583913698-2907651.log` confirms the repair predates the green run and body hashes are generated from current bodies.

The repair's exact Test-Change trailers follow. Each cites the rejected merge's real failure and the label contract from criterion 4. The two same-source trailers inherit the explicit one-client-link source in the same trailer block. Accepted as a batch: these migrate successful-page inputs, retain every check and resolve the observed failures.

```text
Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts generated methodology note now prints the label 'Google rating' (dossier criterion google_rating); the rejected merge run failed verify.pass on the raw key.
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts METHODOLOGY now prints 'Google rating'; rejected merge run flagged alder-water-heater-installers methodology_note_missing.
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-review.md methodology note now prints 'number of Google reviews' (runner dossier criterion google_review_count); rejected merge run flagged methodology_note_missing.
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn.md same source and reason.
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn-client.md same source and reason; same stale body pattern as body-topn.md.
```

No new Fixes, Nits or operator actions. No code changes or commits by B. Current proof already covers the repaired inputs, so B did not repeat the full run.
