# Review B: upgrade-replay

Date: 2026-10-17
Phase: check.review
Base: e8668e9fc9fceb661695d1297989c2de3748478f
Reviewed head: c71de8a17c172c9292455a6d12db95093ad863ba
Verdict: fix

## Findings

### F1 — Missing deliberate-break proof for criterion 3

The brief's criterion 3 requires showing that removing JSON parsing from `parseBookmark` makes the JSON-escape test fail. The report claims this outcome, but its cited red evidence does not exercise that change. Reading `check-upgrade-replay-red-c3-1792274207043-2775306.log` through `akrogon log` shows `Expected: <recorded bookmark>`, `Received: "bk-1"`. That demonstrates the old injected runner failing the expectation, not the new test detecting removal of the JSON branch. The final suite proves only the green half.

Consequence today: a named done-criterion lacks its required deliberate-break evidence. This is a material verification gap under criterion 3 and the deliberate-break rule, not a demonstrated implementation bug. Static inspection suggests the assertion will catch removal: the text fallback can return the prefix `00000000` before the first escaped dash, which differs from the full bookmark. It does not necessarily throw `UPGRADE_RECOVERY_FAILED` as the plan claims.

Required repair: use the existing Bun test runner to run `JSON-escaped recorded bookmark decodes through the JSON branch` with only the JSON branch temporarily removed in an isolated copy, keep the failing output, restore the unchanged production source, and record the current green run and exact mutation in the report. Keep production `parseBookmark`, its fallback and recordings unchanged in the committed diff. This needs a missing capture using existing machinery, not new proof machinery or a new test expectation.

## Review coverage

Read the brief, design, plan, report, standing design, installed check-issue references, reference index and skills area entry. Debate is disabled and no B debate artifacts exist. Reviewed the entire one-file diff, replay implementation, committed bookmark/export recordings and production recovery/rollback/error consumers. No documented behavior changed. No AREA.md or lesson deletion is present in the diff. No planned test, runner configuration, assertion or fixture was disabled or filtered by the diff.

The runner uses the EmDash pin and explicitly selects `p3-d1-export`, lets replay write the SQL and rejects non-zero exports. Unknown argv reaches replay's refusal. Tracking and the existing never-restore checks remain. The success assertion checks the saved recorded bookmark and uploaded recorded SQL. Criteria 1, 2, 4 and 5 are covered by the current green suite. Criterion 3's positive assertion is green, with its negative proof missing as F1 describes.

## Test-Change trailers

Commit c71de8a17c172c9292455a6d12db95093ad863ba contains:

> Test-Change: .claude/skills/dev-build-emdash/test/upgrade.test.ts replaced hand-typed runner answers with recorded wrangler 4.143.1 answers per leaf design taken 1-2 (issues/chart/test-paths-with-spaces/forks/upgrade-replay.md); added cases: recovery-point recorded bookmark and uploaded export SQL, JSON-escape decode, recording-missing on unrecorded argv, d1 export failure via p3-d1-export-fts5; changed expectations: rollback bookmark bk-1 -> recorded bookmark.

The changed file matches both the `test` segment and `.test.ts` basename rules in akrogon's `src/test-files.ts`. The cited locked design decisions 1–2 and brief explicitly require recorded answers and the recorded rollback bookmark, so the changed existing expectation has a valid source. The added tests each correspond to a brief criterion.

## Verification evidence

All cited logs were read through `akrogon log`. Existing complete evidence was reused without rerunning unchanged checks.

- `check upgrade-replay-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-upgrade-replay-suite-1792274286850-2819735.log` — 30 pass, 0 fail, 87 assertions. The report identifies this as the final committed-head run after the clean refresh.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-cheap-1792274316916-2820385.log` — configured check from the reported green `akrogon verify` on the reviewed head. No check configuration changed.
- Prior red logs for C1, C2, C3, C4a and C4b were read. C1/C2 reject `bk-1`; C4a/C4b reject the old runner's later `UPGRADE_BUMP_NO_CHANGE`. The C3 log establishes only the old runner failure described in F1.
- `check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-review-b-diff-1792274352142-2848278.log` — complete diff, trailer and test path rule.
- `check review-b-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-review-b-contracts-1792274358146-2851581.log` — upgrade documentation, replay and production consumer contracts, recordings and available proof logs.
- `check review-b-proof-metadata: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-review-b-proof-metadata-1792274377667-2860967.log` — clean reviewed worktree, head, configured runner and report/plan proof claims.

The initial inspection `review-b-context` exited 1 because it looked for akrogon's `src/test-files.ts` in the consumer repository. The subsequent diff inspection read the correct registered akrogon path. This was an inspection error, not a failing configured check or product test.

No Nits or operator actions. No code changes or commits were made during review.

## 2026-10-18 check.repair

Read both initial reviews for reviewed head c71de8a17c172c9292455a6d12db95093ad863ba. A has no Fixes. B's F1 is the only Fix and requires a missing proof capture using the existing Bun runner, so the check.repair routing rule assigns it to A. No product repair, code change, new test or commit is needed in B's pass. No operator-only findings are open.

### Handed to A

- F1 / criterion 3: use the existing `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts -t 'JSON-escaped recorded bookmark decodes through the JSON branch'` runner to capture a red result with only the JSON branch of `parseBookmark` removed in an isolated copy, followed by the unchanged source's green result. Record the mutation, exact commands and kept logs in `implementation/report.md`. Exception: a criterion missing only a capture that the existing runner can execute. Do not commit a production parser, recording or test-expectation change.

### Lifecycle command failure

`akrogon config` and `akrogon run-check --name repair-b-context -- git status --short` both exited 1 before their requested operation, reporting `ZodError`, `unrecognized_keys`, keys `reported` and `notes`, path `[]`. No run-check log was created. This prevents logged verification and may prevent the handoff phase command. Unrelated configuration was not edited. The intended next phase is `check.fix` for slot A; the command result below determines whether that transition occurred.

Phase result: `akrogon phase upgrade-replay check.fix --slot B` exited 1 with the same `unrecognized_keys` error for `reported` and `notes`. The handoff is recorded in this artifact, but the phase transition did not complete. After the akrogon configuration/schema mismatch is resolved, rerun that exact phase command to dispatch A. No tests were run or claimed passing in this pass.

## 2026-10-18 check.repair resumed

Akrogon configuration now loads successfully. Both reviews and all leaf inputs were re-read. The worktree remains clean at reviewed head c71de8a17c172c9292455a6d12db95093ad863ba, with no changes since review. Evidence, read back through `akrogon log`: `check repair-b-resume: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-repair-b-resume-1792275096280-3299717.log`.

The existing `Handed to A` entry remains the complete handoff: F1 is criterion 3's missing deliberate-break capture using the existing Bun runner. There are no other Fixes or operator actions. B made no code changes or commits and did not repeat unchanged tests. Retrying the transition to `check.fix`.

Actual transition result: `akrogon phase upgrade-replay check.fix --slot B` exited 1 while `findLeaf` scanned leaf states: `SyntaxError: YAML Parse error: Unexpected token` from `readState` in installed `src/state.ts:118`. The error did not identify the malformed state file. A read-only attempt to identify it through `akrogon run-check --name repair-b-state-diagnostic` could not start: the configuration again failed with `unrecognized_keys` for `reported` and `notes`. No diagnostic log was created. Thus configuration/state loading remains unstable and the transition did not complete. No lifecycle configuration or leaf state was edited manually. After those loader errors are resolved, rerun `akrogon phase upgrade-replay check.fix --slot B` to dispatch the recorded F1 handoff.

## 2026-10-18 check.repair handoff retry

Re-read the skill and references, brief, design, plan, report and both reviews. Configuration loads successfully. The unique leaf remains at the supplied path, and the clean worktree is unchanged at c71de8a17c172c9292455a6d12db95093ad863ba. Evidence read through `akrogon log`: `check repair-b-handoff-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-repair-b-handoff-context-1792276517966-4111889.log`.

F1 remains the only Fix. The existing `Handed to A` entry applies under the missing proof-capture exception: criterion 3 needs the existing Bun test run with the JSON branch deliberately removed, its red output, and a restored-source green run recorded in the report. No B-owned repair or operator action is outstanding. No code changes, commits or repeated tests in this pass. Retrying `check.fix` for A.

## 2026-10-18 check.review after check.fix

Prior reviewed base: e8668e9fc9fceb661695d1297989c2de3748478f
Prior reviewed head: c71de8a17c172c9292455a6d12db95093ad863ba
Handed-off base: 162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0
Reviewed head: 374be842e72cc3eb5cc2a1b17f913067c2df84c6
Verdict: ready

F1 resolved. The report now identifies the exact temporary removal of the JSON parsing block and its restoration. The deliberate-break log shows the named JSON-escape test failing because the stored bookmark is `00000000` instead of the complete recorded bookmark. The subsequent restored-source suite passes all 30 tests with 87 assertions, including the escape test. This proves criterion 3's previously missing outcome. The implementation notes correctly describe the truncated-prefix failure rather than claiming a recovery exception.

B independently ran `git range-diff e8668e9fc9fceb661695d1297989c2de3748478f..c71de8a17c172c9292455a6d12db95093ad863ba 162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0..374be842e72cc3eb5cc2a1b17f913067c2df84c6`. It reports `1: c71de8a17 = 1: 374be842e`: no added or changed leaf commits, including no conflict resolutions to review. Direct comparison confirms the test, production parser, replay helper and recordings are unchanged between reviewed heads. The worktree is clean. The rebased commit retains the previously accepted Test-Change trailer verbatim, with the same valid source. No documented behavior changed. No repair-introduced defect, Nit or operator action remains.

Evidence reused without redundant test runs; every cited log was read using `akrogon log`:

- `check review-b-recheck-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-review-b-recheck-scope-1792276661135-2554.log` — B's range-diff, clean status, reviewed head, affected-file comparison and trailer.
- `check upgrade-replay-break-c3: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-upgrade-replay-break-c3-1792276587850-4151953.log` — deliberate-break red on the handed-off head plus the reported temporary mutation. One named test fails at the bookmark assertion, with `Received: "00000000"`. This intentional mutation is not an unrelated failing check.
- `check upgrade-replay-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-upgrade-replay-suite-1792276592114-4154554.log` — restored source after the break, 30 pass / 0 fail, covering all five criteria.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-cheap-1792276624503-4156308.log` — current configured check from the report's green `akrogon verify` on 374be842e72cc3eb5cc2a1b17f913067c2df84c6.

B made no code changes or commits during re-check. All earlier blocking findings are closed.

## 2026-10-18 merge stack verification

Attempt: 59b01cba-4981-4cd5-b0ac-6d5da13b3a7c
Built on: fc4baf7c30122d3aaa475819c06d53def3f5beb0
Tested top: ecffa5b5971641b513c602f1315bbbffd504288e
Member: deferred-form-action (original head 13cd08fd484e7ef0799ed8f7d0a8cd666fb931d1).

The command-applied stack was clean and matched the assigned top. No fetch, rebase, repair or commit was performed by B. `akrogon verify --attempt 59b01cba-4981-4cd5-b0ac-6d5da13b3a7c` exited 0 and printed `verify merge ecffa5b5971641b513c602f1315bbbffd504288e: green`. Its full configured merge check passed: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-verify-1792301389028-3219050.log`, read back with `akrogon log`. The configured merge check covers `cheap`; no advisory checks are configured.

Gathered all leaf briefs under both potential completion owners, test-paths-with-spaces and forms-wiring, before the push. The upgrade replay outcome and deferred form-action outcome are ready for the command's completion-owner aggregation. No external proof fixtures were created by B beyond the configured verifier's managed fixtures.

### Merge push validation refused

`akrogon phase upgrade-replay merged --slot B --check --attempt 59b01cba-4981-4cd5-b0ac-6d5da13b3a7c` exited 1 with `Changed test files need a citation` from `requireFrozenCitations`. It named 35 fixture paths belonging to stacked member deferred-form-action under `.claude/skills/design-create-compositions/test/action-check-fixtures/cases/`:

- marker-deferred-ok: case.json, component-map.json, composition.json, writer/page1.md.
- marker-final-declaration: case.json, component-map.json, composition.json, forms.yaml, intake/formspark.yaml, writer/page1.md.
- marker-link-href: case.json, component-map.json, composition.json, writer/contact.md, writer/page1.md.
- marker-missing-submit: case.json, component-map.json, composition.json, writer/page1.md.
- marker-provenance-ok: case.json, component-map.json, composition.json, forms.yaml, intake/formspark.yaml, writer/page1.md.
- marker-unknown-provider: case.json, component-map.json, composition.json, writer/page1.md.
- marker-unready-receipt: case.json, component-map.json, composition.json, forms.yaml, intake/formspark.yaml, writer/page1.md.

The command requires each exact path in a `Test-Change: <path> <source and reason>` trailer in a final commit trailer block. Full verification remains green on ecffa5b5971641b513c602f1315bbbffd504288e, built on fc4baf7c30122d3aaa475819c06d53def3f5beb0. This is a trailer-validation refusal, not a failed test. No push occurred. With a recorded member, B cannot commit on this stack; routing through `check.fix --attempt` as the merge skill requires, which restarts the holder alone.

## 2026-10-18 memberless merge attempt

Attempt: 15a43474-7235-43cb-9ba1-066af3e85e0d
Built on: fc4baf7c30122d3aaa475819c06d53def3f5beb0
Tested top: b703f5c1a602a9eb2aa79081063c5a048a40995c
Members: none.

The command-applied top is clean and matches the assigned head. The previously rejected member is absent. No fetch, rebase, repair or commit by B. The unique leaf and all completion-owner briefs under test-paths-with-spaces were read before completion.

`akrogon verify --attempt 15a43474-7235-43cb-9ba1-066af3e85e0d` exited 0 and printed `verify merge b703f5c1a602a9eb2aa79081063c5a048a40995c: green`. Full configured check: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/implementation/check-verify-1792302193970-3968632.log`, read back with `akrogon log`. The merge check covers cheap and no advisory checks are configured. No extra external fixtures or live mutations were performed by B. Proceeding to checked completion.
