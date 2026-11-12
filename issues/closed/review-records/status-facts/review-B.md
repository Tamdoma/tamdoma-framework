# Review B: status-facts

Date: 2026-11-12
Phase: check.review, initial blind review
Base: `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a`
Reviewed head: `1575e01caac83d5f40dd1e120b289a2759d8a04f`
Verdict: **fix**

The implementation handoff named `47ab45f9685e46ac28590c879fc39e9c8247ad50`. During review HEAD advanced by `1575e01caa`, which only removes an unused type import from update-cycle.ts. I inspected that complete additional diff. No peer review was read and no peer was contacted. No code was changed or committed by B.

## Findings

### F1 (Fix, P2): STATUS weakens the deploy log's schema validation

Location: `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts:127-130`.

Criterion 5 explicitly requires a deploy log rejected by the deploy schema to yield a partial render with a warning and the ledger's live_url. STATUS compiles that schema with `validateFormats: false`. The deploy step's existing validator, `.claude/skills/dev-cf-pages-deploy/scripts/libraries/json-schema.ts:1-7`, instead installs ajv-formats, enforcing the schema's URI and date-time formats.

Concrete criterion scenario: start with the harness's valid `deployLog('site-1', 1)` and change only `live_url` to `not a uri` and `deploy_at_actual` to `not a timestamp`. Write it to site-1's `09-deploy/deploy_log.json` and gather/render the normal handoff. The deploy validator returns false, but STATUS uses `not a uri`, retains `deploy-1 on cf-a (acct-1)`, and records neither warnings nor partials. The ledger URL is `https://site-1.example/`. The HTML safely renders the invalid URL as text, so this finding is schema/partial-render parity, not an injection claim. The blocking source is the malformed-log outcome explicitly named by criterion 5.

Evidence: `check b-deploy-format: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/status-facts/implementation/check-b-deploy-format-1794488239044-1990230.log`, read back with `akrogon log`. Short excerpt:

```json
{"deployValidatorAccepts":false,"statusLiveUrl":"not a uri","statusWarnings":[],"statusPartials":[]}
```

The isolated proof reused the fixture harness's setup/reset/cleanup and replaced its run body with the scenario above. It ran through `akrogon run-check --name b-deploy-format -- sh -c '<locked configured setup> && bun <TMPDIR>/deploy-format.ts'`. The valid control passed the deploy validator before mutation. The proof exited on its own assertion, and fixture cleanup completed. The temporary script and its node_modules symlink were removed. This red is directly caused by the changed validator configuration, so the unrelated-red retry/known-red rule does not apply.

Required result: use the deploy schema with its format assertions enabled, preferably reusing the existing deploy validation surface. Retain a regression proving the schema-rejected log warns and uses the ledger URL. Current malformed-artifact fixtures exercise type/shape rejection, not format rejection.

### N1 (Nit): producer documentation still describes one completion per run

`.claude/skills/arch-plan-satellite-network/SKILL.md:6,80` still says the planner appends one network-plan entry per run. `.claude/skills/dev-render-satellite/subroutines/phases/run.md` still labels network-build as batch output. The code now writes per-covered-site completions. Concern: readers can infer the obsolete receipt count. Deferred because no current consumer was found that relies on these prose claims, and the actual producer/STATUS contract is covered by behavioral tests. A traced caller relying on the old count, or a criterion requiring these pages' count claims, would promote this to a Fix. This is a leaf-specific documentation correction, not a separate issue.

## Verification and scope

- Read brief, design, plan, implementation report, lifecycle rules, ponytail and lesson rules. Followed docs/reference-index.md into the skill surfaces and opened the unchanged blueprint Human Gate and runbook STATUS claims.
- Reviewed all 18 changed paths, including shared purchase derivation/staleness, update-cycle parameter types, both producers, state schema, renderers, docs and test changes. No AREA.md changed. No lesson removal is in the leaf diff.
- The per-phase covering rule, null-failed exclusion, ledger halt precedence, purchase-set ordering, fallback labels, listed-code catch boundary, deployment field names, state schema, per-site deliverables, shared render hashes, failed branch and dev-source exclusion match the plan apart from F1's validation semantics. isPlanRecorded accepts any completed network-plan entry. init and audit remain whole-network null-completion writers.
- Read the recorded status fixture red and final green logs through akrogon log. The final log has 64 PASS rows (the report says 66). Criteria 1, 2, 4, 6 and 7 have current passing fixture evidence. Criterion 5's field and shape cases pass but miss F1.
- Read the network-plan green summary: 108 pass, 0 fail, `implementation/check-status-facts-network-plan-impl2-1794487511094-1589955.log`. Read the render-sites green log: 20 pass, 0 fail, `implementation/check-status-facts-render-sites-impl-1794487572844-1601221.log`. Both planned producer commands retain their complete file scope, including the new assertions. No planned test or runner was skipped, filtered or disabled.
- Read checks.cheap's kept log from the reported akrogon verify: `implementation/check-cheap-1794488051919-1893088.log`, exit 0 in issues/timings.jsonl. No full suite was rerun by B. That receipt was for handoff head 47ab45f968; the subsequent type-import-only change was inspected separately.
- All test/fixture edits were present before their cited final runs. The later import-only commit changes no runtime code or test inputs. The planned commands' executable and arguments are unchanged, with only run-check labels varying. No proof-command correction was needed.
- The fixture and producer reds establish fail-before/pass-after for the changed behaviors. No tests mock the unit under review. The changed old expectations follow criterion 3's new producer contract and criterion 5's real deploy schema.
- issues/timings.jsonl and implementation/check-*.log show completed local runs, including the initial harness iterations. No paid or outside proof, covered launch, grant count, abandoned capture pair or operator action is involved. B's only proof is the local F1 reproduction.
- `git diff --check <base>...HEAD` passed. The code worktree is clean.

## Test-Change trailer audit

All six trailers in `<base>..HEAD` were inspected against the changed files and their cited sources. The src/test-files.ts rule in the installed akrogon workspace matches all four affected old test paths via their test/ segment.

| Commit | Exact path | Source and judgment |
|---|---|---|
| 1613af9e71 | .claude/skills/cast-satellite-status-report/test/run-fixtures.ts | Covering-entry, ledger halt, purchase account, deploy fields and halt-boundary cases. Old deploy fixtures changed to the actual deploy schema under criterion 5. Accepted. |
| 1613af9e71 | .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts | Per-site completion and subset assertions required by criterion 3. Accepted. |
| 1613af9e71 | .claude/skills/dev-render-satellite/test/run-render-sites.test.ts | Per-target full-run and subset assertions required by criterion 3. Accepted. |
| 1613af9e71 | .claude/skills/dev-render-satellite/test/render-fixture-run.ts | Adds actual subset run completion ids for the preceding assertions, without replacing old outcomes. Accepted. |
| f4aa27f5cf | .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts | Corrects obsolete null-id, flat-deliverables and per-run count expectations to criterion 3's new producer contract, including the empty set. Accepted. |
| 47ab45f968 | .claude/skills/cast-satellite-status-report/test/run-fixtures.ts | Adds imported sibling skills to the drift-copy graph. Corrects acct-a to acct-b: the fixture's site-3 ledger label already charges cf-a, so the existing least-count picker selects cf-b. Traced to the actual fixture and picker, not an arbitrary weakening. Accepted. |

## Lesson

Recorded the reusable judgment about schema reuse versus validator semantics in the registered checkout's learnings/LESSONS.md and learnings/history/2026-11-12-shared-schema-validator-options.md. These changes are left uncommitted for the operator. Whether two consumers intentionally require the same accepted set is a contract judgment, so no fixed-pattern intake was filed.

## Operator actions

None.

## Phase result

`akrogon phase status-facts check.repair --slot B --verdict fix` exited 0 and printed `moved check.repair`.

## 2026-11-12 check.repair

Starting head: `1575e01caac83d5f40dd1e120b289a2759d8a04f`.
Repaired head: `744986e6faf8bbb0822d447f778d29da25f3deb2`.

Read both initial reviews. A recorded no Fixes. B-F1 is the only blocking item, and is repaired without changing the locked brief/design, old test expectations, proof commands or live scope.

### F1 repair and evidence

- Reproduction commit `87266f3db0d7d7e47b549b6f60414232a276ccfe` adds one fixture case, DEPLOY_FORMAT_REJECTION_PARITY. It independently supplies an invalid URI and an invalid date-time to avoid one rejected field masking the other. Each input must produce ARTIFACT_VALIDATION_FAILED, a warning and partial-render banner, no deploy summary, and the ledger URL. Existing assertions are unchanged. The commit's final Test-Change trailer cites B-F1 and brief criterion 5 and names the exact touched old test path.
- Red before the product fix: `check b-format-regression-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/status-facts/implementation/check-b-format-regression-red-1794488545166-2206985.log`. Read back with akrogon log: only DEPLOY_FORMAT_REJECTION_PARITY fails, and the other 64 cases pass. This is the proven leaf defect, not an unrelated red.
- Fix commit `744986e6faf8bbb0822d447f778d29da25f3deb2` installs the existing ajv-formats validators on the artifact Ajv instance and compiles deploySchema with it. No dependency or helper is added. Other artifact schemas declare no formats, so their validation is unchanged. The existing partial-render error boundary and ledger URL behavior handle rejected logs.
- Green with the same command and arguments after the fix: `check b-format-regression-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/status-facts/implementation/check-b-format-regression-green-1794488568034-2220412.log`. Read back with akrogon log: all 65 cases pass, including the 64 pre-existing acceptance cases B did not write and the new reproduction.
- Both runs execute the planned `bun run test:cast-satellite-status-report` without filtering, preceded by the configured setup under the shared install lock. The green run is after the final test and product edits. This reruns criteria 1, 2, 4, 5, 6 and 7 through the pre-existing planned proof.
- Criterion 3's producer inputs, tests and fixtures are unchanged. Its existing network-plan (108 pass) and render-sites (20 pass) logs remain valid. Neither producer/test entry imports the STATUS gatherer. No paid or outside operation, grant count or abandoned capture exists.
- Added one dated Implementation notes line to plan.md: criterion 5 requires the schema's URI/date-time rejection, correcting D10's unused-format assumption. No other plan text changed.
- `git diff --check 1575e01caa..HEAD` passes. Worktree clean after the two commits. The fixture harness cleans its scratch trees on both outcomes, and B's completed test terminals were removed.

### Remaining items

Handed to A: none. Operator actions: none. B-N1 remains a nonblocking, leaf-specific documentation concern already recorded above. No new reusable Nit is held. A's cosmetic Nits do not require repair and are not adopted as new findings. The existing schema-options judgment lesson remains in the registered checkout for operator review, without another duplicate line.

### Required verification

`akrogon verify` exited 0 and printed `verify leaf 744986e6faf8bbb0822d447f778d29da25f3deb2: green`. Configured checks.cheap exited 0: `implementation/check-cheap-1794488639441-2253119.log`, read back with akrogon log; setup also exited 0. No merge_checks command ran. The completed verification terminal was removed.

`akrogon phase status-facts merge --slot B` exited 0 and printed `moved merge`.

## 2026-11-12 merge: rejected integration run

Attempt: `f9a7aa5c-f521-49af-8f15-094341c98224`.
Wake: `red`, run `b846c51b-d1cf-4b3f-abe8-841fe1099e6d`.
Prior reviewed base/head: `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a` / `744986e6faf8bbb0822d447f778d29da25f3deb2`.
Rebase target: `bb97317f0bdf854e729791e32a1372ae38f395ed`.
Rejected tested head/top: `8562f25988dd55a41e0b7ad40691d29bc17584b3`.

The command had already applied the rebase. B did not fetch, rebase, edit code, commit or push. `git range-diff <prior-base>..<prior-head> <target>..<top>` shows all eight leaf commits unchanged (`=`). Kept evidence: `check merge-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/status-facts/implementation/check-merge-range-diff-1794490144050-2900014.log`, read back with akrogon log. Worktree clean.

### Red command and disposition

The land run invoked `akrogon verify --attempt f9a7aa5c-f521-49af-8f15-094341c98224`. Its failing configured merge command was exactly `bun run framework:verify`, which invokes `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`.

Receipt/run record: `/home/ivan/.akrogon/verify-passes/b846c51b-d1cf-4b3f-abe8-841fe1099e6d/record.yaml`.
Kept failing command output: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/status-facts/implementation/check-verify-1794490022914-2599567.log`, inspected with akrogon log, including the failing test contexts and terminal summaries. The runner completed its own verdict: `verify-stage framework:verify:core wall_time=481.1s exit_code=1`, then `verify merge 8562f25988dd55a41e0b7ad40691d29bc17584b3: red`. The setup/check capture operations produced their completed log lines. No abandoned capture recovery is needed.

The failures have direct causes in this leaf's changed STATUS imports/account derivation and producer completion shape, so this is not an unrelated base red. No full-suite retry or known-red claim is appropriate. The old single-completion expectation needs correction, which B is explicitly prohibited from doing at merge. Route the red to A rather than rerunning an unchanged, deterministically broken suite.

### F2: deploy schema lookup fails in importing fixture integrations

The gatherer's new module-level `readJson(resolveInRepo(...dev-cf-pages-deploy/data/deploy-log.schema.json))` resolves the schema under CLAUDE_PROJECT_DIR. Real existing test callers deliberately bind that root to a temporary consumer/offline project. Importing STATUS now throws before their intended operations run. The deploy step owns a shipped schema, and these sandboxes do not contain it at that resolved path.

Observed error: `MISSING_INPUT: <fixture>/.claude/skills/dev-cf-pages-deploy/data/deploy-log.schema.json`, at gather-network-state.ts:86 through state-types.ts:155. This causes 36 cf-pages-deploy failures, two design-prep failures, the chrome gate's below-floor upgrade failure, and the two network-plan walks that invoke design-prep. These are integration failures caused by this leaf, not missing proof machinery. Determine the correct source for the owned schema or complete the required fixture wiring without weakening the assertions.

### F3: site-draws fixture still asserts one completion for a multisite run

`.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts:146` asserts `entries.length === 1`. It now fails the real plumbing fixture after the producer correctly writes one entry per covered site under brief criterion 3. The prior artifact-file/hash comparisons passed before this count assertion failed. The deliverable assertions immediately below also read only `entries[0]` and must be judged against the new per-site contract rather than discarded.

Exact failure: `criterion 1: plumbing fixture outputs stay byte-identical to the recorded baseline` reports `the run should append one completed network-plan entry`, expected true, received false. An existing test expectation correction belongs to A.

### F4: network-paths fixture lacks the newly required account-call config

`.claude/hooks/tests/test-satellite-network-paths.ts` scenarioGatherDerivedRoot writes a config with client/geography/package/cross_link_mode but no sites array. The new purchase-set derivation calls affectedSites and fails before the path assertions.

Exact script output: `FAIL gather-derived-root: TypeError: undefined is not an object (evaluating 'config.sites.map')`, then `satellite network paths: 1 of 3 scenarios failed`. Complete the fixture's account-derivation inputs while preserving its derived-root assertions.

### Handed to A

F2-F4 are the rejected merge command's repair scope. F3 meets the explicit no-test-expectation-correction exception. A should preserve the owner-schema contract and existing behavioral assertions while repairing all causal integration failures.

Narrow reproduction commands for A to run through akrogon run-check on the rejected head (these are the relevant constituents of the configured merge suite, not new required proof commands):

```sh
bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts
bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts
bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts
bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts
bun .claude/hooks/tests/test-satellite-network-paths.ts
```

These narrow commands have not been rerun by B in this merge turn. A must record their red results on the rejected head and green results after repair, plus the required acceptance and configured verification evidence. The merge_checks command itself is not run through run-check.

No operator action, new live permission or credential is needed. No merge or broadcast occurred.

Phase result: `akrogon phase status-facts check.fix --slot B --attempt f9a7aa5c-f521-49af-8f15-094341c98224` printed `moved check.fix`.

## 2026-11-12 check.review: re-check after check.fix

Rebased base: `bb97317f0bdf854e729791e32a1372ae38f395ed`.
Prior reviewed/rejected merge head: `8562f25988dd55a41e0b7ad40691d29bc17584b3`.
Reviewed repaired head: `d8314d882d1841fe0a1e36c6d88c334d9007a780`.
Verdict: **nits**. No new blocking findings. F1 remains repaired, and F2-F4 are resolved. B-N1 remains the previously recorded nonblocking documentation concern.

### Repair scope

Read the current brief, design, plan and implementation notes, report and prior findings. Reviewed only the repair commits `ff9f716f82` and `d8314d882d`, not main's changes. Independently ran:

`git range-diff bb97317f0bdf854e729791e32a1372ae38f395ed..8562f25988dd55a41e0b7ad40691d29bc17584b3 bb97317f0bdf854e729791e32a1372ae38f395ed..d8314d882d1841fe0a1e36c6d88c334d9007a780`

Kept result: `check b-repair-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/status-facts/implementation/check-b-repair-range-diff-1794490937503-3215523.log`, read back with akrogon log. All eight original commits are unchanged, followed by the two repair commits. No additional refresh or conflict resolution is present.

### Finding checks

- F2 resolved: deploySchemaPath now starts from this module's file URL and reaches the sibling deploy skill. The three dirname calls reach .claude/skills/, so the owned schema is independent of the consumer's CLAUDE_PROJECT_DIR. The content remains the deploy step's schema. Format validation from F1 stays enabled. Existing isolated deploy/design/chrome/network-plan integrations now pass.
- F3 resolved: the four-site plumbing fixture now requires four completed entries with distinct site ids and site-owned deliverables. It preserves the preceding file-set and byte-hash baseline assertions, checks every deliverable against the recorded plan outputs, and preserves uniqueness/non-emptiness over the combined deliverables. The corrected count follows brief criterion 3. No regression assertion was dropped without replacement.
- F4 resolved: the paths fixture adds sites:[] to represent an empty purchase set. Its path-resolution and no-partial-render assertions are unchanged. The original account-call failure is gone.

Opened the current gather-network-state procedure and the unchanged module-relative skillDataPath helper. No documented user behavior changed in this repair. No AREA.md, runner configuration, lockfile, package command, lesson line or live action changed. No new reusable Nit is held, and the existing leaf-specific N1 needs no new lesson or issue.

### Red merge evidence and current verification

The implementation report records the rejected head, rebased base and linked failing outputs, followed by corresponding green runs on d8314d882. Its file-command abbreviations refer to the same complete file scopes named in the preceding merge handoff. Read all six red logs and all seven green logs via akrogon log and checked their exits/timestamps in issues/timings.jsonl. The reproduced failures match the original merge failure, not an unrelated base failure.

Exact narrow commands, red -> green:

| Command | Result | Red / green log labels |
|---|---|---|
| `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` | 36 fail -> 36 pass | f-red-cfdeploy / f-green-cfdeploy |
| `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` | 2 fail -> 62 pass | f-red-design / f-green-design |
| `bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` | 1 fail -> 17 pass | f-red-chrome / f-green-chrome |
| `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` | 2 fail -> 108 pass | f-red-network-plan / f-green-network-plan |
| `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` | 1 fail -> 14 pass | f-red-site-draws / f-green-site-draws |
| `bun .claude/hooks/tests/test-satellite-network-paths.ts` | gather-derived-root fails -> all scenarios ok | f-red-paths / f-green-paths |

The retained complete log filenames are in implementation/report.md's Round-2 proofs table. These runs are after the latest relevant edits: both repair commits precede the green runs. None of the proof scopes is filtered, skipped or disabled. Single-file --isolate runs preserve the planned test scope, and the narrow merge reproductions need no proof-command correction. Red reproductions run against rejected head 8562f25988; green runs use the same rebased base bb97317f0b and repaired head d8314d882.

Read the additional render-sites green log: `implementation/check-f-green-render-sites-1794490826129-3158869.log`, 20 pass. Read the required verify's cheap log: `implementation/check-cheap-1794490660368-3053303.log`, exit 0. The implementation report records the green leaf receipt for d8314d882, and timings show it ran after both repair commits.

Because the schema lookup changed, B reran the planned STATUS fixture command on the repaired head rather than relying on the earlier gatherer proof: `bun run test:cast-satellite-status-report`, preceded by configured setup under the install lock. Result: `check b-recheck-status: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/status-facts/implementation/check-b-recheck-status-1794490938998-3215489.log`, read back with akrogon log. All 65 cases pass, including DEPLOY_FORMAT_REJECTION_PARITY and the frozen 0.5.0 network. This supplies current evidence for criteria 1, 2, 4, 5, 6 and 7; the producer runs cover criterion 3.

### Repair Test-Change audit

- `ff9f716f82`: `.claude/hooks/tests/test-satellite-network-paths.ts` trailer cites F4 and explains the required sites array. Only fixture input is added, and existing derived-root assertions remain intact. Accepted.
- `d8314d882d`: `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` trailer cites F3 / criterion 3 and the new per-site producer contract. The old one-entry expectation contradicts that outcome, and recorded-output assertions remain. Accepted.

Both paths match src/test-files.ts. No other test path changes in this repair. `git diff --check 8562f25988..HEAD` passes and the worktree is clean. B changed no code and committed nothing. The local re-check completed normally and its terminal was removed. No covered operation, paid launch, abandoned capture, new known-red claim or operator action is involved.

Phase result: `akrogon phase status-facts merge --slot B --verdict nits` exited 0 and printed `moved merge`.

## 2026-11-12 merge: unchanged retry of unrelated browser failure

Attempt: `4191466c-c8b2-40c2-ab54-da1afeb943f8`.
Base: `bb97317f0bdf854e729791e32a1372ae38f395ed`.
Tested head/top: `d8314d882d1841fe0a1e36c6d88c334d9007a780` (unchanged from the completed re-check).
Original merge run: `60af9a61-2ca0-4128-977d-8947102871a5`.
Original command: `akrogon verify --attempt 4191466c-c8b2-40c2-ab54-da1afeb943f8`, configured merge command `bun run framework:verify`.
Original kept output: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/status-facts/implementation/check-verify-1794491690388-3247828.log`, inspected with akrogon log.

The sole actual failing suite is test:e2e:emdash-kit: Playwright reports `routing and SEO head` at e2e.spec.ts:264 with `SyntaxError: Unexpected end of JSON input`, then 15 tests did not run. The other FAIL-looking output is from successful deliberate-negative controls. The merge runner finishes its own core-stage summary (481.8s, exit 1), not a killed run. The leaf touches no EmDash, Astro builder, browser suite, dependency/config or root verification-runner path; its diff has no plausible cause for this setup JSON error. The leaf's acceptance proofs remain green as recorded in the re-check.

Under the unrelated-red rule, B launched exactly one retry of the same `akrogon verify --attempt 4191466c-c8b2-40c2-ab54-da1afeb943f8` on unchanged head d8314d882, without code/config changes, fetch or rebase. Retry completed green on the same head: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-records/status-facts/implementation/check-verify-1794492258799-3529488.log`; `verify merge d8314d882d1841fe0a1e36c6d88c334d9007a780: green`. Read the retry log with akrogon log. issues/timings.jsonl records exit 0, duration 520033ms. Disposition: **inconsistent**, with both original and retry logs retained. No known-red run, base-red filing or product fix is warranted. No code/config changed between the runs. The completed retry terminal was removed.

Gathered the review-records completion owner's ISSUE.md and all three leaf briefs (records-tests, envelope-one-path and status-facts). The current merge turn still names this attempt and the tested head remains d8314d882. Final merge gate and push pending.

`akrogon phase status-facts merged --slot B --check --attempt 4191466c-c8b2-40c2-ab54-da1afeb943f8` exited 0 and printed `ok`, recording tested head d8314d882. No trailer repair was needed.

Final result: `akrogon phase status-facts merged --slot B --attempt 4191466c-c8b2-40c2-ab54-da1afeb943f8` exited 0, printed `moved merged` and `deployed bb97317f0bdf..d8314d882d18`. The tested commit was pushed by the command. No issue complete or epic complete line was printed, so this pass triggers no broadcast.
