# Review B: upload-form-declaration

Date: 2026-10-15
Base: `f7ecb51192c6bcdbf10337e003899fe3797f18ed`
Reviewed head: `0ab65e1c4df55f30d3b44cf4f87452ec363ef4be`
Verdict: **fix**

Initial blind review. No peer review read or peer contact. No debate artifacts exist (`debate: no`). Reviewed the whole diff, brief, design, plan, report, affected documentation and the unchanged finalize/forms-declaration merge contract. No AREA.md changes or lesson removals occur in this diff. Working tree was clean before and after probes. No code edits or commits.

## Fixes

### F1: A later successful upload erases earlier failed filenames

Location: `.claude/skills/_shared/libraries/formspark/upload-field.html:59`.

Source: a visitor selects two drawings. The first request is rate-limited (or otherwise fails), and the second succeeds. This is the reverse ordering of the existing mixed-selection browser test.

Trace: each iteration replaces `status.textContent`. Headless Chromium using the canonical snippet and the existing fixture server, with the second request answered by the real kit Worker, ended with `successful-second.dxf: uploaded` and a successful hidden link. `failed-first.dxf` disappeared entirely from the displayed status.

Consequence: the visitor cannot tell which drawing failed before submitting. Multiple failed files also overwrite one another. This violates brief criterion 6's mixed-result requirement to name failed files while retaining successful links. Retain the failures across the whole selection and subsequent success updates. Add a regression at the existing browser boundary.

Evidence: `check review-B-browser-probes-real: 0 implementation/check-review-B-browser-probes-real-1792101337411-1506225.log`.

### F2: Overlapping selections bypass the per-form file cap

Location: `.claude/skills/_shared/libraries/formspark/upload-field.html:41` and `:49`.

Source: while a slow upload is pending, the visitor uses the still-enabled picker to select another batch. The first batch has three files, then the second batch has three files.

Trace: `pending` counts only the currently uploading file in each sequential loop. The other files already accepted by that loop are not reserved. Consequently the second batch passes the count check (`3 + 0 + 1 <= 5`). The browser probe held the first requests, performed both picker actions, released them, and observed `{"requests":6,"links":6,"configuredMax":5}` against the real kit Worker.

Consequence: an ordinary visitor can upload and submit more than five files. The Worker deliberately leaves the per-form count to the browser, so there is no downstream enforcement. This violates brief criterion 6 and design storage-abuse Q4. Account for every accepted unfinished file, or prevent overlapping selections. Add a regression using the existing picker and delayed-request boundary.

Evidence: same `review-B-browser-probes-real` log as F1.

### F3: The criterion-4 proof accepts collisions with actual hidden source fields

Location: `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts:219` and `test/offer-forms/upload-field/fixture.json` case `field-collides-with-source-field`.

Source: the canonical `source-fields.html` always emits hidden `page_url`, `landing_url` and UTM inputs. An upload declaration colliding with one of these produces a second hidden input with the same name. The normative validation document correctly forbids that state.

Trace: `validateUploadPage` detects a same-name collision only when that other input is non-hidden. The supposedly source-field fixture instead invents a text `page_url` input. Running the actual model with a hidden `page_url` source input, unnamed file picker, hidden `page_url` carrier and title returns `[]`, rather than `field-name`. Duplicate hidden inputs are distinguishable by counting same-name inputs, contrary to the plan/report limitation claim.

Consequence: there is no test catching the explicitly required hidden source-field collision, and the report's criterion-4 completion claim is unsupported for that named outcome. Brief criterion 4 explicitly requires rejection including source fields, making this a blocking proof gap rather than an extra coverage request. Correct the executable model and prove the real hidden-source case through the existing fixture runner. This concerns criterion proof machinery already present, not missing infrastructure.

Evidence: `check review-B-hidden-source-collision-canonical: 0 implementation/check-review-B-hidden-source-collision-canonical-1792101355191-1634025.log`, output `{"declaredField":"page_url",...,"violations":[],"requiredViolation":"field-name"}`. Canonical source markup and fixture read-back: `check review-B-validation-proof: 0 implementation/check-review-B-validation-proof-1792101351076-1591929.log`.

## Verification

All log paths below are relative to this leaf. The installed akrogon CLI rejects `akrogon log` as an unknown command, so retained logs were read directly inside further `run-check` captures.

- `check review-B-inventory: 0 implementation/check-review-B-inventory-1792101264788-1006374.log`: changed files, commits and trailers. No changed AREA.md.
- `check review-B-source: 0 implementation/check-review-B-source-1792101270219-1026166.log`: product diff, reference index, unchanged single-writer finalizer. Declaration forwarding, settings substitution, schema 2.2.0 and CSP contribution match the plan. Documentation changed to describe uploads and the unnamed-picker exception.
- `check review-B-tests: 0 implementation/check-review-B-tests-1792101279277-1077508.log`: browser tests, fixture server and test diffs.
- `check review-B-proof-readback: 0 implementation/check-review-B-proof-readback-1792101285619-1115812.log`: retained live proof passes both upload cases, browser suite passes 10/10, offer-forms output passes. Existing tests omit the F1/F2 sequences.
- `check review-B-browser-probes-real: 0 implementation/check-review-B-browser-probes-real-1792101337411-1506225.log`: setup lock followed by Chromium probes demonstrating F1/F2 with the canonical snippet and real Worker. These probes are specific behavior evidence, not replacement required checks. No live service mutations, submissions or retained resources were involved. Temporary scripts were deleted and spawned browser/server stopped.
- `check review-B-final-evidence: 0 implementation/check-review-B-final-evidence-1792101368132-1757430.log`: hidden-source probe read-back, latest recorded CSP output and offer-forms output. The retained CSP run is red on an older expectation, so it does not support the report's claimed current 20/20 green.
- `check review-B-csp-current: 0 implementation/check-review-B-csp-current-1792101371529-1771918.log`: reran the planned CSP command on reviewed head to resolve that missing evidence. **20 pass, 0 fail**. The old failure is resolved by b42b9d8bd, not an inconsistent check.
- Existing `akrogon verify` receipt/report records green on `764e5e352ff79138821812524038c044de214a0c`; the only subsequent commit `0ab65e1c4` adds a commit-message trailer. No code or runner configuration changed since those required checks. Full checks not repeated without a code change or relevant concern.

The live runner's green evidence is reused without another external run. Its recorded GET-only grant and retained form are unchanged. This review creates no remote fixtures and reads no environment files.

## Test-Change trailers

Compared trailers in `base..HEAD` with `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The following are all trailers, grouped by commit. No existing regression assertion was removed without a concrete source.

- `f53f553d4`: `.claude/hooks/tests/csp-compiler.test.ts` — plan criterion 5, new acceptance/rejection cases. Valid.
- `f53f553d4`: `.claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts` — plan criterion 6, include upload spec and ESM directory correction. Valid.
- `f53f553d4`: `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` — plan criteria 2–4, new doc/emission/validation checks. Addition authorized, but F3 limits its proof.
- `f53f553d4`: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` — plan criterion 1, two added CASES. Valid, though this script is not matched by the current test-path rule.
- `a81c04e05`: `.claude/skills/_shared/subroutines/validation/fixtures/formspark/upload.spec.ts` — wrong snippet path and evaluation after navigation. Both observable in the old code. Valid.
- `a81c04e05`: `.claude/skills/dev-build-astro/test/offer-forms/upload-field/fixture.json` — reserveOffer rejects empty variants. Valid fixture correction.
- `a81c04e05`: `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` — baseline model call overwrote forms.yaml. Pure emitter extraction preserves prior wiring checks. Valid.
- `b42b9d8bd`: `.claude/hooks/tests/csp-compiler.test.ts` — newly merged botpoison origins make the exact connect-src list obsolete. Real compiler output confirms the cited source. Valid.
- `1fc955c20`: `.claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts` — remove duplicate ESM directory change after upstream landed it. Final diff preserves upstream implementation. Valid.
- `764e5e352`: `.claude/skills/_shared/subroutines/validation/fixtures/formspark/upload.spec.ts` — named fixture argument fixes lint noEmptyPattern, no assertion weakened. Valid. Subsequent retained browser run covers the current helper/spec content.
- `0ab65e1c4`: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` — cites c362304f7 header-only change. No runtime change, and current path rule does not classify this script as a test. Harmless metadata.

## Nits and operator actions

None. Three doable blocking findings. No operator permission or external value is needed to repair them.


## check.repair — 2026-10-15

Start head: `0ab65e1c4df55f30d3b44cf4f87452ec363ef4be`.
Repaired head: `2a864af85c3b42c42c393b7a386fd62e3ec37298`.
Both initial reviews read. No locked brief/design changes, widened grants, live operations, remote fixtures, or commits outside the worktree.

### Repaired

- **F1**: accumulated failed upload messages remain visible after every later success. The existing failure handling and successful hidden links are preserved. Reproduction commit `0cdc39cad`, fix commit `6211a6db2`. The one added regression selects a 429 file, a non-JSON failure and a successful real-Worker upload, checks both failed filenames remain, and submits only the successful link.
- **F2**: reserve the entire accepted selection in `pending` before starting its sequential uploads, decrementing each settled file. This keeps queued files in the per-form cap and submit gate without adding another counter or disabling the picker. Reproduction commit `e78a9ed8f`, fix commit `2a864af85`. The one added regression holds the first of three requests, selects another three drawings, verifies the second selection starts no request, then releases and submits exactly three links.

The initial F1 run could not load the fixture: the previous lint repair's named `_fixtures` argument violates Playwright's required object-destructuring signature. Changed it to `{ browserName: _browserName }` in the reproduction commit. This corrects fixture wiring and changes no test expectation. The retained implementation-era browser green preceded that final signature change, contrary to the initial review's interpretation. The complete current run below replaces that stale evidence.

### Repair evidence

All paths below are relative to this leaf. The already-observed installed CLI lacks `akrogon log`; logs were read directly through `repair-B-saved-diff` instead. Full stderr `check` lines are recorded below.

- F1 pre-fix: `check repair-B-F1-red-behavior: 1 implementation/check-repair-B-F1-red-behavior-1792101494356-2440803.log`. Expected failed filename `a-plan.dxf`, observed only `b-plan.dxf: uploaded`. Product snippet remained at the reviewed head for this run.
- F1 post-fix: `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792101503868-2484024.log`. Same regression and command passed.
- F2 pre-fix: `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1792101535323-2542631.log`. Second three-file selection produced no rejection while the first three were queued. Run after F1 repair and before F2 repair.
- F2 post-fix: `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1792101543852-2620153.log`. Same regression and command passed.
- Planned browser proof on repaired committed head: `check repair-B-upload-browser: 0 implementation/check-repair-B-upload-browser-1792101558620-2672392.log`. Exact planned command: `cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && ./node_modules/.bin/playwright test upload.spec.ts --config playwright.config.ts`. **12/12 pass**, including all ten A-authored planned tests, real Worker successful/mixed uploads, real URL-encoded submit bodies and zero-CSP assertions. This is the planned proof B did not author; two reproduction tests are additions, no old assertion was weakened or removed.
- Planned offer-forms proof after snippet changes: `check repair-B-offer-forms-upload: 0 implementation/check-repair-B-offer-forms-upload-1792101553648-2672430.log`. Exact planned command: `bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`. All existing cases/doc contracts pass. This does not close F3 or A's Fix 1, which concern the proof's missing coverage.
- Each dependency-using proof above first ran the printed setup under `flock` on the worktree's `akrogon-install.lock`.
- `check repair-B-saved-diff: 0 implementation/check-repair-B-saved-diff-1792101576278-2851946.log`: red/current proof log read-back, clean working tree, saved repair diff and `git diff --check` pass.

Proof reuse: criterion 1's forms-provision/runner inputs are unchanged, so its recorded GET-only live proof is retained without another API run. Criterion 5's compiler/settings inputs are unchanged, so review's `review-B-csp-current` 20/20 green is retained. Criteria 2–4 and 6 were rerun because the canonical snippet/browser fixture changed. No merge_checks run in this pass.

### Handed to A

- **F3**: criterion 4's existing offer-forms runner needs the actual hidden-source collision case and correction of its executable validation model/fixture. This is incomplete criterion proof using existing machinery, and correction of the existing source-field test fixture belongs to A. Tool: `bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`. Missing case: canonical hidden `page_url` plus a second hidden carrier named `page_url` must produce `field-name`. Preserve the existing ordinary-input collision protection too.
- **A1** (review-A Fix 1): criterion 2 lacks its required `file_upload_field` contract for `finalize/forms-declaration`. The existing `DOC_CONTRACTS` runner can cover it. Add the finalizer carry-through statement and its missing contract case under A's proof authorship, then rerun the same offer-forms command. No infrastructure or live grant is missing.

Handoff rule: check-issue says, “A criterion whose proof lacks only a case, capture or recording that the existing runner and helpers can run goes under `Handed to A`.” These two items meet that rule. No operator-only actions or reusable Nits remain.


### Final verification and disposition

`akrogon verify` completed green on committed head `2a864af85c3b42c42c393b7a386fd62e3ec37298`:

- `verify setup: 0 implementation/check-setup-1792101565046-2751558.log`
- `verify cheap: 0 implementation/check-cheap-1792101593577-2751558.log`
- `verify leaf 2a864af85c3b42c42c393b7a386fd62e3ec37298: green`

F1/F2 are repaired and verified. F3 and A1 remain handed to A. Request `check.fix`, not merge, for those two proof corrections. No permission request or operator action is pending.


## check.review re-check — 2026-10-16

Verdict: **ready**. This entry supersedes the earlier open findings and handoff disposition.

Base: `f7ecb51192c6bcdbf10337e003899fe3797f18ed`.
Prior initial reviewed head: `0ab65e1c4df55f30d3b44cf4f87452ec363ef4be`.
B's previously verified repair head: `2a864af85c3b42c42c393b7a386fd62e3ec37298`.
Current reviewed head: `0dbf54be4a3b6f78e41fa414475d101ad8ff2f4e`.

Re-read the skill, ponytail reference, brief, design, plan, implementation report and previous review/repair findings. Reviewed only repairs since the initial review, reusing the recorded B repair verification and inspecting A's two new commits `bee63e2b4` and `0dbf54be4` in full. The report records a no-op refresh. Independently ran `git range-diff f7ecb51192c6bcdbf10337e003899fe3797f18ed..0ab65e1c4df55f30d3b44cf4f87452ec363ef4be f7ecb51192c6bcdbf10337e003899fe3797f18ed..0dbf54be4a3b6f78e41fa414475d101ad8ff2f4e`: all ten original commits unchanged, followed only by the four already verified B repair commits and A's two repairs. No main commits or conflict resolutions were introduced.

### Finding disposition

- **F1 closed**: failed upload names persist after later successes. B's committed fail-before/pass-after regression and complete 12/12 browser proof remain current because A changed neither snippet nor browser tests/helpers/config.
- **F2 closed**: all accepted queued files count toward the per-form cap. The same prior regression/full browser proof remains current.
- **F3 closed**: the validation model now requires exactly one input named by the declaration, in addition to requiring that carrier to be hidden. Both a second hidden source field and an ordinary same-name input fail. The added `field-collides-with-hidden-source-field` case contains real hidden `page_url` source/carrier inputs and expects `field-name`. The existing ordinary collision case is preserved. A's retained red log shows that exact new case returning `[]` before the correction. Current planned proof passes after the final test/helper changes.
- **A1 closed**: finalizer Step 2 now explicitly merges `file_upload_field` verbatim. `DOC_CONTRACTS` covers this statement, and the current planned runner passes it. Opened the finalizer's full document and the unchanged validation rule to confirm the repaired proof matches the live contract. No additional documented behavior changed.

No new defects, reusable Nits or operator actions. No AREA.md changes, no lesson removals, no disabled/filtered planned tests, no external operations, no environment-file reads, no code edits and no commits during this re-check.

### Evidence

Paths are relative to this leaf. Retained logs were read through run-check because the installed CLI was already proven not to support `akrogon log`.

- `check recheck-B-repair-diff: 0 implementation/check-recheck-B-repair-diff-1792101754086-3379146.log`: clean tree, current head, range-diff, full A repair diff, commit trailers and whitespace check.
- `check recheck-B-proof-readback: 0 implementation/check-recheck-B-proof-readback-1792101762012-3396083.log`: A's red/green proof logs, finalizer/validation contracts, current model and latest required-check log read-back. `fixa-f3-red` reproduces `expected [field-name] got []`; `fixa-f3-green` and `fixa-a1` pass. Report records `akrogon verify` green on exact current head, backed by `implementation/check-cheap-1792101729021-3259288.log`.
- `check recheck-B-offer-forms: 0 implementation/check-recheck-B-offer-forms-1792101775016-3424514.log`: independently ran the exact planned affected command `bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`, after printed setup under its install lock, on current reviewed head. All doc contracts and fixtures pass.
- `check recheck-B-current-proof-readback: 0 implementation/check-recheck-B-current-proof-readback-1792101806086-3491036.log`: current proof log read-back and final clean tree/head confirmation.

Unchanged criterion-1 live proof and criterion-5 CSP proof remain valid. The existing criterion-6 full 12/12 browser run remains valid on unchanged browser inputs. Required checks have a green verify result on A's committed current head. No whole-suite repeat or merge_checks was needed during review.

### Repair Test-Change trailers

Earlier initial trailers remain assessed above. Additional trailers since that review:

- `0cdc39cad`: `.claude/skills/_shared/subroutines/validation/fixtures/formspark/upload.spec.ts` cites F1's real visitor action and the fixture signature required by Playwright. Valid reproduction and runnable fixture correction, with no weakened expectation.
- `e78a9ed8f`: same path cites F2's overlapping selections and the five-file cap. Valid reproduction, existing assertions preserved.
- `bee63e2b4`: `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` cites F3 and the A1 finalizer contract. Both are explicit brief outcomes and previous findings. Valid model correction plus missing contract assertion.
- `bee63e2b4`: `.claude/skills/dev-build-astro/test/offer-forms/upload-field/fixture.json` cites the new hidden-source collision. Valid addition, no existing expectation changed or removed.

No open findings remain. Request move to merge with verdict ready.


## Merge attempt — 2026-10-16

Attempt: `761b2319-97ac-43c6-95df-72a658fe98d2`.
Rebase target / built_on: `f7ecb51192c6bcdbf10337e003899fe3797f18ed`.
Tested and rejected head: `0dbf54be4a3b6f78e41fa414475d101ad8ff2f4e`.
Recorded members: none. Applied top matched the reviewed head. No fetch, rebase, commits or push performed by B.

`akrogon verify --attempt 761b2319-97ac-43c6-95df-72a658fe98d2` returned **red** (exit 1). Setup passed; the configured merge check `verify` failed. Kept log: `implementation/check-verify-1792102212993-3563666.log`.

Exact configured failing check command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing unit invoked by `framework:verify:core` as package script `test:port-parallel`:

```sh
bun test --isolate --timeout=600000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts
```

### F4: The copied Formspark fixture discovers repository-dependent upload tests

Real source: the existing full verification's concurrent-port regression copies the Formspark fixture into two temporary directories and runs each with `bunx playwright test --output=test-results/run1` / `--output=test-results/run2`. This is an existing supported fixture consumer, not a hypothetical input.

The leaf widened `playwright.config.ts` from `testMatch: 'formspark.spec.ts'` to `testMatch: '*.spec.ts'`. Those copied runs now discover `upload.spec.ts`, whose `SNIPPET`, kit and `WRITE_POLICY` paths depend on the original framework directory depth. The copied fixture contains none of those repository siblings. Representative actual failure:

> Error: write-policy failed: error: Module not found "/var/tmp/akr-1000/libraries/csp/scripts/write-policy.ts"

Result: the copied run reports **12 failed, 5 passed**, and `two formspark playwright runs pass concurrently on different ports` fails at `port-parallel.test.ts:60`. Therefore the required merge check is red. Existing isolated upload proof passes do not exercise this supported copied-fixture integration.

Cause is directly in the leaf's changed discovery configuration and newly added upload spec, so no unchanged-head retry is warranted. This is fixture integration, not generator output, lint, a schema/version bump or re-recording. B makes no mechanical repair at merge and routes it to A under the memberless red ending. Preserve both the copied-fixture concurrent-port proof and the planned upload proof without skipping or disabling their required cases.

A's repair report must record the exact reproducing command and arguments red on the rejected head, the rejected base/head above, the rerun's base/head and green result. Rerun the affected planned proof(s) plus required verification after fixing the integration.

Evidence:

- `check merge-B-start: 0 implementation/check-merge-B-start-1792101837898-3563533.log`: clean reviewed top.
- `check merge-B-completion-context: 0 implementation/check-merge-B-completion-context-1792101849236-3602375.log`: gathered epic/issue owner and every leaf brief before any push.
- `check merge-B-failure-cause: 0 implementation/check-merge-B-failure-cause-1792102232499-1327435.log`: actual failing unit/output and changed-file inventory.
- `check merge-B-port-proof-trace: 0 implementation/check-merge-B-port-proof-trace-1792102241919-1332684.log`: failure read-back, package script command and exact discovery diff. The installed CLI's unsupported `akrogon log` remains handled by direct retained-log read-back inside run-check.

No advisory failures classified as Nits, operator actions, remote mutations or created resources. No completion or broadcast occurred. Request `check.fix` for F4 under this attempt.

Observed phase result for merge attempt `761b2319-97ac-43c6-95df-72a658fe98d2`: `moved check.fix`. No push occurred.


## check.review re-check after F4 repair — 2026-10-16

Verdict: **ready**. F4 is closed. All earlier findings remain closed.

Prior reviewed/rejected head: `0dbf54be4a3b6f78e41fa414475d101ad8ff2f4e`.
Prior and handed-off base: `f7ecb51192c6bcdbf10337e003899fe3797f18ed`.
Current reviewed head: `ea6b297e367d05c0716bb3eed52eacdfd85238ee`.

Re-read the skill, ponytail reference, brief, design, plan, implementation report and prior findings. Reviewed only the F4 repair diff. Independently computed `git range-diff f7ecb5119..0dbf54be4 f7ecb5119..ea6b297e3` after the report's no-op refresh: all sixteen prior commits are unchanged; only `ea6b297e3` was added. No conflicts or upstream changes need additional review.

### F4 disposition

The fixture config includes the upload spec when its four framework-side dependencies exist. The original copied fixture runs only its self-contained Formspark spec. This restores the existing consumer/concurrent-port behavior while preserving the repository's upload proof. The planned explicit `playwright test upload.spec.ts --config playwright.config.ts` command continues to run all 12 upload tests in the repository. If dependencies disappear there, that explicit command fails rather than reporting a passing upload proof. No planned case or old assertion was deleted, weakened, marked skipped or disabled in its required execution context.

Read the fixture documentation in `.claude/skills/AREA.md` and its existing copied-fixture contract in the previously inspected port-parallel test. No documented product behavior changed. There are no AREA.md changes or lesson removals in this repair.

The implementation report contains the required rejected-merge provenance: recorded full check command, exact narrow reproducing command and arguments, rejected base/head, repaired base/head and green result. Its narrow command matches the failing unit from the rejected merge:

```sh
bun test --isolate --timeout=600000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts
```

Retained `fixa-f4-red` reproduces the missing framework module on rejected head `0dbf54be4`. `fixa-f4-green` passes the same command after repair. `fixa-upload-browser` passes all 12 upload tests after the config change. Required `akrogon verify` is recorded green on exact repaired head `ea6b297e3`. Those current runs satisfy the affected proofs, so review does not repeat them or the full suite. The next merge attempt must still obtain its own green merge receipt.

### Evidence

All logs are under this leaf. The installed CLI was already proven to lack `akrogon log`; logs were read directly inside the kept evidence command.

- `check recheck-B-F4-diff: 0 implementation/check-recheck-B-F4-diff-1792102400954-1730947.log`: clean tree, exact current head, new commit/trailer, independent range-diff, entire repair/config and whitespace check.
- `check recheck-B-F4-evidence: 0 implementation/check-recheck-B-F4-evidence-1792102415097-1737567.log`: read-back of all F4 proof logs plus latest required-check log and fixture documentation.
- Red: `check fixa-f4-red: 1 implementation/check-fixa-f4-red-1792102324658-1619403.log` reproduces the rejected head's 12 upload failures in the copied fixture.
- Green: `check fixa-f4-green: 0 implementation/check-fixa-f4-green-1792102338448-1656053.log`, 1 pass / 0 fail for the concurrent copied-fixture command.
- Planned upload proof: `check fixa-upload-browser: 0 implementation/check-fixa-upload-browser-1792102344794-1658465.log`, 12/12 pass, including F1/F2 regressions and CSP checks.
- Required checks: report records green `akrogon verify` on `ea6b297e3`, with `implementation/check-cheap-1792102375789-1678861.log` read back.

### Test-Change trailer

`ea6b297e3` carries `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts merge verify F4 — copied-fixture discovery failure; deps-gated testMatch`. The cited source is the actual supported copied-fixture run recorded at merge. Valid configuration repair with existing test expectations preserved. Earlier trailers retain their prior assessments.

No new defects, reusable Nits or operator actions. No files edited in the worktree, no commits, no external calls or fixtures, no environment-file reads. Request merge with verdict ready.


## Merge attempt 2 — 2026-10-16

Attempt: `f27dd8ac-ba81-4b1d-9e5c-da403f5955b5`.
Base / built_on: `f7ecb51192c6bcdbf10337e003899fe3797f18ed`.
Reviewed and tested top: `ea6b297e367d05c0716bb3eed52eacdfd85238ee`.
Recorded members: none. Worktree clean and at the recorded top. No fetch, rebase, repair or new commit needed.

`akrogon verify --attempt f27dd8ac-ba81-4b1d-9e5c-da403f5955b5` returned **green** (exit 0):

- `verify setup: 0 implementation/check-setup-1792102474390-1766976.log`
- `verify verify: 0 implementation/check-verify-1792102797834-1766976.log`
- `verify merge ea6b297e367d05c0716bb3eed52eacdfd85238ee: green`

This runs the configured full merge check in a fresh checkout, including the repaired concurrent copied-fixture regression. No retry needed. No advisory checks are configured. All prior findings remain closed.

Start/context evidence: `check merge-B-second-start: 0 implementation/check-merge-B-second-start-1792102472214-1766830.log`. Re-read completion owner's epic and issue plus every leaf brief before the push. No remote fixtures, widened grants, environment-file reads or operator actions were needed in this pass. The existing retained Formspark fixture remains retained under its original agreement.

Read the merge log with `akrogon log` successfully. `akrogon phase upload-form-declaration merged --slot B --check --attempt f27dd8ac-ba81-4b1d-9e5c-da403f5955b5` returned `ok`, accepting the green receipt and trailers for the tested top. Proceeding with the command-owned fast-forward push.
