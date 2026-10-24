# Slot B review

Date: 2026-10-23
Base: `965b2b47c83e86f444c3ef902083b0dd7b7a3670`
Reviewed head: `1fffce22eee8ba0b3f8c24bfa5c02d676a017301`
Verdict: **fix**

Reviewed the whole 23-file diff against brief, design, plan, implementation report and live consumers. Debate is off, so positions/rebuttal artifacts are absent as expected. No peer review was read. No product files changed and no commits made.

## Fixes

### F1: Newly added citing sites receive no swap idea

Location: `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:160-169`.

Real source: a mixed network where publish cadence has opened a cycle for its live sites while other sites await first deploy. `run-drip-cadence.ts:516-518,585-605` constructs cycle membership only from live sites with ideas, so never-deployed sites are absent. The design explicitly supports mixed networks and plan D4 implements joining an existing open cycle.

Run the documented opener against a failed URL cited by an absent never-deployed site. The append branch adds that site with `ideas: []`, then executes `continue`, ignoring the candidates already calculated for it. The command returns success but content-review has no choice or swap to perform. The original liveness halt persists until the operator happens to repeat the command. This contradicts the opener's citing-site contract, design decisions 1/2, and D4. The report's claimed limitation is not consistent with “empty ideas where nothing cites.”

Reproduced with a schema-valid existing deployed-baseline cycle member and two absent citing never-deployed sites. Opener exit 0, both new entries have zero ideas; expected one. Repair: create the new entry with its pending idea, or continue idea creation after adding the entry, preserving empty entries only for non-citing sites. Add the regression at the opener boundary.

### F2: A dead replacement cannot itself be swapped before deploy

Locations: `verify-network.ts:1149-1151,1199-1218`; `assemble-page.ts:446-447,575,663-665`.

Real source: the workflow explicitly required by design decision 5: after replacement A is applied, the unchanged build liveness barrier finds A dead, and the operator invokes the opener again to replace A with B while the cycle remains open. This also exercises the repeated-failure decision 6 and criterion 3's retained first outcome.

The second repair brief copies the original prep brief's dilutors and includes both the already-applied original→A idea and the projected A→B idea. Assembly maps each original dilutor through `swapMap.get` only once. It therefore still requires A, even though the correct second repair body links B and no longer links A. Assembly refuses `dilutor_link_missing: https://new.example/a`; the second idea stays pending and the site cannot advance.

Reproduced by extending the existing passing criterion-4 real-script chain with a second pending A→B idea, a choice judged on the current A body, and a B body with fresh valid evidence. The original swap and verify pass, then the second actual assembly exits 1 at that finding. Repair the repeated-swap source/brief resolution without changing the first idea/outcome or loosening link validation. Add a real-boundary regression covering both swaps.

### F3: Planned proof commands do not run, with no recorded correction

Location: `plan.md` Criterion → proof and `implementation/report.md`.

The exact first planned command, `bun test .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t "criterion 1"`, exits 1 under the pinned Bun: “filters did not match any test files.” Bun requires `./.claude/...` here. The other planned Bun proof paths have the same spelling. The implementation report records full-suite green runs but no proof-command correction record.

The equivalent commands with `./` do run all seven planned cases successfully on the reviewed head. This establishes that the feature's current cases pass, but does not satisfy the skill's explicit requirement to record a changed proof command under the plan.synthesis equivalence guard. Hand this documentation/command correction to A: record old/new commands, runner-semantics reason, same tests/cases, and evidence that a deliberate break still fails. Do not change criterion outcomes or widen tests.

## Verification

All referenced logs below were read back with `akrogon log`.

- Existing configured-check evidence retained: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-cheap-1792746303586-1231390.log`. Report records `akrogon verify` green on the reviewed head. No code changed in review, so no redundant full check run.
- Existing latest regression runs: `check postrebase-suites: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-postrebase-suites-1792746245350-1186134.log` (220 pass, 0 fail), and `check postrebase-deploy: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-postrebase-deploy-1792746262568-1205855.log` (22 pass, 0 fail). Their timestamps follow the latest test/helper edits at head.
- Exact planned invocation: `check review-planned-proofs: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-review-planned-proofs-1792746435702-1313952.log` (F3).
- Current equivalent cases plus both docs: `check review-current-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-review-current-proofs-1792746558603-1464662.log`. C1, C2, C3, C4, C5 and both C6 cases each run one test and pass; grep finds both requested docs.
- F1/F2 reproductions: `check review-confirm-defects: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-review-confirm-defects-1792746577135-1481038.log`. Both tests reached product behavior and failed the expected outcomes. The wrapper preserves each child exit and exits with their maximum. These failures have direct causes in the reviewed diff, so unrelated-failure retry/known-red rules do not apply.
- Reproduce from this worktree with `akrogon run-check --name review-B-probes -- python3 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/review-B-probes.py`. It extends existing fixtures, runs real scripts, keeps generated tests under TMPDIR, and cleans them after success or failure. No network/model call, grant or external fixture required.

## Test-Change trailers

Trailers in base..HEAD, judged against their cited sources:

| Commit | Trailer path and source/reason | Judgment |
|---|---|---|
| 2390bc802 | admin-satellite-discard/test/discard-update.test.ts — brief criterion 6 red test | New case, valid |
| 2390bc802 | admin-satellite-discard/test/reject-branch.test.ts — brief criterion 6 red test | New case, valid |
| 2390bc802 | dev-cf-pages-deploy/test/_helpers/network-fixture.ts — openCycle none option for criterion 5 red test | Existing arms preserved |
| 2390bc802 | dev-cf-pages-deploy/test/redeploy-reconcile.test.ts — brief criterion 5 red test | New case, valid |
| 2390bc802 | write-satellite-content/test/verify-network.test.ts — brief criterion 4 red test | New case, valid |
| 2390bc802 | workspaces/seo/satellite-network/test/ledger-schema.test.ts — cycle_site union schema red tests | New cases, valid |
| 2390bc802 | workspaces/seo/satellite-network/test/update-cycle.test.ts — cycleBaseline/appendCycleIdeas/addOpenCycleSite red tests | New cases, valid |
| 2390bc802 | write-satellite-content/test/predeploy-dilutor-swap.test.ts — brief criteria 1-3 red tests | New file |
| 0cb89bbd3 | workspaces/seo/satellite-network/test/update-cycle.test.ts — new tests assign pure-mutator return values (lib style; mutating variants reverted) | Existing lib mutators return new ledgers; valid fixture correction |
| 84a94934c | dev-cf-pages-deploy/test/redeploy-reconcile.test.ts — first deploys run flat wrangler deploy, versions only for live redeploys, real code output contradicts seeded expectation | Matches priorState domain_ready deploy behavior and criterion 5 |
| 634be3bf7 | write-satellite-content/test/predeploy-dilutor-swap.test.ts — home calls missed kind arg, serializeMarkdownDocument threw on undefined body | Matches helper's actual signature |
| 1fffce22e | write-satellite-content/test/update-units.test.ts — adapt to D5 bodyOf signature, real bodies, same expectations | Existing rejection/acceptance expectations preserved |
| 1fffce22e | write-satellite-content/test/verify-network.test.ts — prep brief carries old dilutor, evidence hash covers newline plus trimStart | Matches real prep and assembly serialization |

Paths above are under `.claude/skills/` except `workspaces/...`, which is under `.claude/`. The installed akrogon source `src/test-files.ts` matches all these test/helper paths. No changed/deleted pre-existing regression assertion, test skip/filter, or runner configuration bypass was found. F3 covers the proof invocation discrepancy.

## Docs and boundaries

Opened the affected runbook, liveness guidance, repair-link instructions, content skill contract and dilutor-choice contract, plus the reference index. The requested opener/re-entry/deploy/reject route is documented. No AREA.md files or lesson lines changed. Baseline schema keeps the stored flat deployed form. Deploy/reject/discard changes and existing flat-form regressions pass. No operator actions or reusable Nits held.

## 2026-10-23 check.repair

Input head: `1fffce22eee8ba0b3f8c24bfa5c02d676a017301`. Repaired head: `c304e9d5b`. Both initial reviews read; A has no Fixes. No operator actions. Existing Nits were not expanded into changes.

- **F1 repaired:** reproduction commit `e63bf48b8`, product fix `45be4ee9f`. New cycle members now continue through the same candidate/idea append path as existing members. Dedupe, prior live-site entries and first-call candidates are covered by the reproduction. Red: `check repair-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-repair-F1-red-1792746774550-1699319.log` (expected one idea, got zero). Green: `check repair-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-repair-F1-green-1792746788920-1707472.log` (all four opener tests).
- **F2 repaired:** reproduction commit `96f1da35d`, product fix `c304e9d5b`. Assembly resolves dilutor URLs through the ordered swap sequence for both validation and manifest output. Search found exactly two one-step `swapMap.get` uses, both replaced with the shared local resolver. Link/body/evidence checks remain intact. Red: `check repair-F2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-repair-F2-red-1792746832743-1755395.log` (`dilutor_link_missing` for the first replacement). Green: `check repair-F2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-repair-F2-green-1792746842311-1765942.log` (both original and repeated-swap cases). The regression runs real verify → assemble → verify, proves the second outcome applied, preserves the entire first idea/outcome and proves the final dilutors/body/evidence/manifest pass verification.

Each bug has one new reproduction test, committed red before its separate product fix. Both test commits carry Test-Change trailers citing their realistic source. No existing test expectations changed. The one dated plan implementation note records the brief/design-required steps omitted from D4/D9 without changing any other plan decision.

### Repair verification

Logs cited here were read back using `akrogon log`.

- `check repair-content-regressions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-repair-content-regressions-1792746861716-1785747.log`: 128 pass, zero fail across opener, verify, assemble and finalize suites on the committed repaired head.
- `check repair-planned-cases: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-repair-planned-cases-1792746880462-1811665.log`: unchanged planned criterion 1/2/3 cases and original criterion 4 real-order chain pass on the repaired head, plus F2. These original proofs were authored by A. Commands use the equivalent explicit `./` path, with formal correction still assigned under F3.
- Criteria 5/6 and the docs keep their prior green evidence: their product files, fixtures and cycle-library inputs were unchanged by these repairs. The content-facing proofs were rerun because their script inputs changed.
- `git diff --check 1fffce22e..HEAD` passes and the worktree is clean. No external/model calls or new dependencies.

### Handed to A

Configured verification completed: `akrogon verify` returned `verify leaf c304e9d5b7c0e8604cc587231b4fc6d2a4a89203: green`; `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-cheap-1792746903111-1790634.log` was read back. No merge_checks ran. F1/F2 are complete; F3 remains the sole handoff.

- **F3:** proof-command correction is an explicit B-repair exception. Record the old `bun test .claude/...` commands, their equivalent `bun test ./.claude/...` commands, the pinned-runner path-filter reason, same-case coverage and deliberate-break evidence under the plan.synthesis equivalence guard in implementation/report.md. The current same-case green logs above are available. No criterion outcome or test expectation needs changing.

## 2026-10-23 check.review re-check

Verdict: **ready**.

Prior reviewed base/head: `965b2b47c83e86f444c3ef902083b0dd7b7a3670` / `1fffce22eee8ba0b3f8c24bfa5c02d676a017301`.
Handed-off base/head: `200f6b96c` / `498c3f77c3f1720e04ccf4c9357eed3d3ef466ea`.
Scope: repair changes only, including the independently computed rebase comparison.

- **F1 closed:** `cb92e5bc8` retains the fix from `45be4ee9f`: newly added citing members proceed through idea creation in the same invocation. Reproduction `bb8e1f1da` retains the F1 test from `e63bf48b8`.
- **F2 closed:** `498c3f77c` retains the fix from `c304e9d5b`: validation and manifest emission both resolve replacements in cycle order. Reproduction `590ad490e` retains the F2 test from `96f1da35d`. No link/evidence validation was removed.
- **F3 closed:** A's report records the old/new proof commands, pinned-Bun file-selection reason, unchanged test files and filters, passing criterion cases, a deliberate broken baseline variant failing criterion 1, and the restored green run. This meets the plan.synthesis equivalence guard. No live or paid operation widened.

### Evidence and rebase judgment

`git range-diff 965b2b47c..1fffce22e 200f6b96c..498c3f77c` shows all 11 original implementation commits equal and exactly four added repair commits. The two product files and two reproduction files are byte-identical to B's previously verified repaired head `c304e9d5b`; no conflict resolution changed them. Main's photo-gate commits were excluded from repair review.

- `check recheck-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-recheck-range-1792747085814-1960830.log`: independently computed range-diff, clean status and diff check, repair trailers. Read back with `akrogon log`.
- `check fix-planned-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-fix-planned-proofs-1792746980893-1920567.log`: read back all seven corrected invocations. C1/C2/C3/C5 and both C6 cases pass; the C4 filter runs both the original chain and F2, both passing.
- `check fix-break-guard: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-fix-break-guard-1792746993246-1932216.log`: read back the real criterion-1 failure when the create-mode baseline form is deliberately broken. This is expected deliberate-break evidence, not an unrelated red check.
- `check fix-revert-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-fix-revert-green-1792746995304-1933240.log`: read back criterion 1 passing after restoration.
- Current configured verification: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-cheap-1792747057151-1946974.log`, read back. No code changed in this re-check, so the current proof/check evidence was retained without redundant reruns.

The repair Test-Change trailers are:
- `bb8e1f1da`: `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts F1 mixed-network cadence opens live-only membership, so newly joined citing sites must receive pending swaps on the first invocation`.
- `590ad490e`: `.claude/skills/write-satellite-content/test/verify-network.test.ts F2 design decision 5 requires swapping a dead replacement again before deploy through the same content-review path`.

Both cite the realistic sources recorded in F1/F2, add one reproduction each, and preserve existing assertions. Earlier trailers remain unchanged under range-diff, so their prior judgments stand.

No documented behavior changed beyond restoring the already-documented opener and repeated-replacement route. No AREA.md or lesson removal is in the repair. No new blocking finding, operator action, outstanding handoff or reusable Nit is held. No code edits or commits in this re-check.

## 2026-10-23 merge attempt 3b962768-52ab-48a1-99e3-53caa58823c8

Command-applied rebase target: `8b4ab05d9c0363d2d7a36d36a860d7c362e0eec8`.
Rejected tested top: `c91391e5cd8cfb527a1a0d1714746554cac4b63d`.
Wake: red run `f4f111f0-ac51-489d-858b-e5fbdbc72ef8`.
Prior reviewed base/head: `200f6b96c` / `498c3f77c3f1720e04ccf4c9357eed3d3ef466ea`.

The command's full merge check failed: `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-verify-1792747691065-2170412.log`, read with `akrogon log`. Exact configured command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing nested command: `bun .claude/workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts` (`bun run test:satellite-vocabulary-enums`).
Observed errors: `ENUM_UNMAPPED` for ledger `cycle_site/oneOf/0/properties/state` and `cycle_site/oneOf/1/properties/state`; the check exits 1.

Cause belongs to this leaf: its baseline schema union moved the state enums from one shared property into both union arms, while the closed-world owner table still named the old schema path and old interface name. This is a mechanical schema-owner mapping correction permitted at merge, not a changed test expectation or proof command.

Repair commit `246f42f36` maps both current schema paths to the existing shared `CycleSiteBase.state` declaration. No states, schema constraints or acceptance expectations changed; no new test was needed because the existing enum check detects the defect.

- Before: `check merge-enum-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-merge-enum-red-1792747800831-2393070.log`.
- After: `check merge-enum-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-merge-enum-green-1792747800998-2393384.log`, `ENUM_CHECK PASS files=20 enums=79`.

Both logs were read back. The changed script path does not match the installed test-file path rule, so no Test-Change trailer is required. Full verification rerun is `akrogon verify --attempt 3b962768-52ab-48a1-99e3-53caa58823c8` on the repaired committed head.

Full rerun completed green: `verify merge 246f42f36a484ba7aa3cc4a7103b67c90abb1100: green`, `check verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-predeploy-dilutor-swap/satellite-predeploy-dilutor-swap/implementation/check-verify-1792748091845-2394727.log`, read back using `akrogon log`. `akrogon phase satellite-predeploy-dilutor-swap merged --slot B --check --attempt 3b962768-52ab-48a1-99e3-53caa58823c8` returned `ok`. The worktree is clean, no advisory failures are held, and the completion-owner brief has been gathered for the standalone issue.




