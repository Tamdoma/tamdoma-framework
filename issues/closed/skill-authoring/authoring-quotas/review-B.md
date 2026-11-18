# Review B: authoring-quotas

Date: 2026-11-17. Phase: check.review, initial blind review.
Base: `7aa04d702ba1dedc95d59c649c7784e724982570`.
Reviewed head: `742eb38bc7e5744aea751ae6b58ec8ff59d92d3f`.
Verdict: **fix**.

## Fixes

### F1 — Three live authoring instructions still require three checks

Brief criterion 1 requires that no authoring text state a minimum check or verification-item count. Three reachable instructions still do:

- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md:206`: “At least 3 domain-specific validation checks provided.” This is step 1, Validate Input, on the actual skill-generation route. A request with fewer otherwise sufficient checks still fails the instruction before reaching the corrected checklist step.
- `.claude/skills/meta-update-skill-subroutines/SKILL.md:189`: the required-fields table still describes `verification` as “At least 3 binary verification checks.” Authors preparing a subroutine spec still receive the removed quota, contradicting the corrected non-empty-array validator.
- `.claude/guides/creating-skills.md:18`: the human guide still mandates “At least 3 domain-specific checks.” Both `docs/reference-index.md:9` and `.claude/skills/AREA.md:38` direct authors to this existing file, so the documented authoring route regenerates the same quota. The guide was missed by the plan's inventory.

These are real authoring entry points, not hypothetical test inputs. Remove the remaining minimum-count instructions, retain the required verification/structural contracts, and record the guide addition under the existing criterion. The two skill files are already owned. A source search across meta skills, the authoring template, audit rules, docs, guides, schemas, agents and orchestrator text found these three remaining quota statements.

Trace: `check review-b-quota-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/skill-authoring/authoring-quotas/implementation/check-review-b-quota-trace-1794936474769-1690564.log`, read back with `akrogon log`. It includes the live index pointers, instructions and test implementation. The exact planned scan passes all 21 tests on this head despite both scanned skill files still containing the quotas; the guide is omitted from its file list. Thus its green result does not prove criterion 1.

### F2 — The new prose scan substitutes regex matching for the required review

`.claude/hooks/tests/authoring-quotas.test.ts:48-69` makes authoring prose pass or fail by matching phrases and word ranges across whole Markdown/YAML files. Its source is the model-written skill guidance/templates this leaf edits, and its replaced choice is the reviewing author's judgment of whether a statement actually imposes an unsourced quota. These passages are instructions, not text executed literally, schema keys, reference validity or a blank-record check. The standing-design model-choice rule and check-issue's explicit rejection of prose/output wording tests apply.

The consequence is visible in this leaf's own evidence: the original scan rejected retained token-proximity guidance and the unrelated `procedure_steps` contract (`check-authoring-quotas-scan-1794936213032-1581795.log`), then its narrowed regexes gave a green “quota-free” verdict while F1's live quota instructions survived. The current green is reproduced below. Further vocabulary patches do not make this semantic decision a function check.

Remove the prose/word-range/check-count assertions and use the brief's required reviewer reading as criterion 1's proof. The 200-character schema bound is an explicitly retained literal contract and may keep a function test. Update the plan/report proof mapping through A as a proof correction rather than expanding the regex dictionary. This finding concerns the judgment gate, not disagreement with a recorded model choice.

## Verification and contract review

- Read brief, locked design, plan including D1-D8 and red record, implementation report, the complete base-to-head diff, grounding index, linked skills/hooks area pages, linked skill-authoring guide, description-generation/description guidance, and subroutine validation contracts. No `AREA.md` is changed, so the changed-area path-list requirement has no instance. The unchanged linked skill guide's wrong claim is covered by F1; other changed documentation reflects the intended quota removal.
- Criterion 2 passes review: the script-check source requirement and model-decision alternative are present in `whole-skill-default.md` step 7, `subroutine-spec-schema.md`'s verification section and the copied YAML template. No wording test is needed or added for this judgment.
- Skill schema retains `description.min_length: 200` and `max_length: 600`. Schema producer version bumps explain the initially red schema gate and preserve the literal bounds. The obsolete halt is removed from the live validator and its caller's halt list.
- Current narrow proof, after the configured setup under the install lock: `check review-b-quota-scan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/skill-authoring/authoring-quotas/implementation/check-review-b-quota-scan-1794936474777-1690535.log`. Command: `sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/hooks/tests/authoring-quotas.test.ts'`, wrapped by `akrogon run-check`. Read back: 21 pass, 0 fail. This rerun addresses the concrete F1 concern, not a general-suite rerun.
- Reported general check: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/skill-authoring/authoring-quotas/implementation/check-cheap-1794936373791-1660659.log`, from `akrogon verify` at `3e2114fe91b7f803fd341884434af7fc8ff9aa2c`. Read back with `akrogon log`, including schema-gate evidence and command completion. `git diff 3e2114fe91b7f803fd341884434af7fc8ff9aa2c HEAD` is empty: the final commit only adds a trailer. The configured cheap command and planned isolated scan were run, with no runner/config filtering change in this diff. No merge check was run here.
- Read back the final implementation scan (`check-authoring-quotas-scan-1794936285986-1622995.log`: 21 pass) and deliberate-break run (`check-authoring-quotas-scan-1794936239116-1591190.log`: 20 pass, 1 fail), both through `akrogon log`. The final test change is in `17d687e45b`; both runs are later. The final narrow run is after all changed scanned inputs. The pattern corrections have real cited text sources in the report: token proximity and procedure-step counts. They are not stale proof or an unexplained expectation deletion, but the test's underlying judgment defect remains F2. No proof command was changed during implementation.
- No paid/live operation is planned or launched in this review. The existing logs contain local tests/setup/general checks; no grant count, paid cost or external fixture cleanup is applicable. No abandoned review capture, operator action, known-red disposition or lesson removal is involved. No reusable Nit is held.

## Test-Change trailers

Listed from `7aa04d702ba1dedc95d59c649c7784e724982570..HEAD`, judged with `/home/ivan/Work/infra/akrogon/src/test-files.ts`:

| Commit | Trailer | Judgment |
| --- | --- | --- |
| `f743eccbad` | `Test-Change: .claude/hooks/tests/authoring-quotas.test.ts added` | New test, so no prior expectation requires a source. Its prose assertions are nevertheless F2. |
| `17d687e45b` | `Test-Change: .claude/hooks/tests/authoring-quotas.test.ts pattern corrections after first live run; no expectation semantics changed` | Existing test changed. Report identifies the actual token-proximity and procedure-step contracts contradicted by its original patterns, supported by the kept red run. Source is sufficient; the underlying scan remains F2. |
| `742eb38bc7` | `Test-Change: .claude/skills/meta-update-skill-subroutines/subroutines/spec/validate-schema.md product doc under a spec/ path rule; quota removal, no expectation changed` | `spec` is a matched path segment. The file is product authoring guidance, not a test expectation; quota removal is expressly required by the brief/design. This final commit has no tree change. |

## Requested transition

Request `check.repair` with verdict `fix`. F1 is a criterion failure in live authoring instructions. F2 requires A's proof-mapping correction under the repair exceptions. No code was edited or committed during this review.

## check.repair — 2026-11-17

Repair start: `742eb38bc7e5744aea751ae6b58ec8ff59d92d3f`. Repaired head: `2be59d5ed50e22866e15896d2caba55d3a2dde68`. Read both initial reviews: A has no Fix; B has F1 and F2. No operator actions are open.

### F1 repaired

Commit `2be59d5ed50e22866e15896d2caba55d3a2dde68` changes only the three remaining quota instructions. Before editing, appended the dated implementation note in `plan.md` naming these paths and brief criterion 1, including the previously omitted indexed guide. No other plan text or design text changed.

| Path | Before | After |
| --- | --- | --- |
| `meta-create-skill/subroutines/phases/whole-skill-default.md:206` | At least 3 domain-specific validation checks provided | Domain-specific validation checks provided |
| `meta-update-skill-subroutines/SKILL.md:189` | At least 3 binary verification checks | Non-empty array of binary verification checks |
| `.claude/guides/creating-skills.md:18` | At least 3 domain-specific checks | Domain-specific checks |

The existing reviewer-reading proof from the brief/plan passes for the repaired instructions: the minimum counts are gone, domain-specific checks remain required, and the spec table agrees with the required non-empty verification array. Re-read the named-source passages after the changed whole-skill file: criterion 2 remains satisfied. This is a documentation repair, so no reproduction test of prose was added.

Before evidence is in the initial `review-b-quota-trace` log above. After evidence, including the exact repair diff and the three source-rule passages: `check repair-b-authoring-text: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/skill-authoring/authoring-quotas/implementation/check-repair-b-authoring-text-1794936672392-1869118.log`, read back with `akrogon log`. An inspection search across meta skills, authoring template, audit rules, docs, guides, schemas, agents and orchestrator text found none of the three remaining quota forms. This search was inspection evidence, not a replacement semantic gate.

Reran the unchanged planned command after the scanned inputs changed, preceded by setup under the install lock: `check repair-b-planned-scan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/skill-authoring/authoring-quotas/implementation/check-repair-b-planned-scan-1794936672361-1869050.log`. Read back: 21 pass, 0 fail on the repaired head. This is the planned proof A wrote, not a new test written by B; its green result does not resolve F2. No test expectation or runner configuration was changed by this repair. No changed path matches the test-file rule, so the repair commit needs no `Test-Change` trailer.

Worktree is clean and `git diff --check` passed. No general verification or merge checks were rerun: this pass hands work to A through `check.fix`, which runs no full check set. No paid/live action or fixture cleanup was needed. No reusable Nit is held by B.

### Handed to A

- F2: Remove the prose/word-range/check-count assertions from `.claude/hooks/tests/authoring-quotas.test.ts`, preserve the sourced schema-bound function check, and correct criterion 1's plan/report mapping to reviewer reading. This meets both repair exceptions: correction of test expectations and a needed proof-mapping correction. Record the standing-design model-choice reading beside the criterion and the correction/evidence in the report. The existing literal-bound test runner remains available; no proof machinery or paid recording is missing.

Requested transition: `check.fix` for A to resolve F2. F1 is committed and verified as above.

## check.review re-check — 2026-11-17

Verdict: **ready**. Prior reviewed base: `7aa04d702ba1dedc95d59c649c7784e724982570`; prior reviewed head: `742eb38bc7e5744aea751ae6b58ec8ff59d92d3f`. Reviewed repair range: `742eb38bc7e5744aea751ae6b58ec8ff59d92d3f..af3698df18783fe180e52f20d60017333248685f`, including B's F1 commit `2be59d5ed5` and A's F2 commit `af3698df18`. No branch refresh is recorded or present in this repair range, so no range-diff is needed. Worktree is clean and the repair diff passes `git diff --check`.

F1 remains resolved: re-read the guide, whole-skill input validation and subroutine required-fields table on the handed-off head. All three numeric minimums are gone. Required domain checks and the non-empty binary-verification contract remain. The indexed guide now agrees with the authoring routes. No other documented behavior changes in the repair. No AREA.md, index pointer or lesson file is changed.

F2 is resolved: the repair deletes the complete prose scan, its file inventory and its regex verdicts. The only remaining test is the unchanged `min_length: 200` assertion, which has the brief's explicit literal-contract source. The plan's criterion 1 row now requires reviewer reading, and its dated implementation note records the model-choice reading and supersedes D6/D7's scan interpretation. The report identifies the old/new proof, the false-red/false-green evidence and the retained contract assertion. This is an authorized removal of judgment proxies, not a runner substitution that must preserve those rejected cases. The retained mechanical assertion and runner are unchanged; no new behavior or case needs a new deliberate-break proof. The existing schema field is still `description.min_length: 200`. Criterion 2's source/model-decision guidance was re-read in all three locations and is unaffected.

New `Test-Change` trailer in the repair range: `af3698df18` has `Test-Change: .claude/hooks/tests/authoring-quotas.test.ts expectation correction per review-B.md F2 and brief done-criterion 1`. The path matches `src/test-files.ts`. The cited finding and brief support deletion of the prose judgment assertions; the retained bound assertion is unchanged. `2be59d5ed5` changes no test-matched path and needs no trailer. Earlier trailers remain reviewed above.

Current proof read back with `akrogon log`: `check authoring-quotas-bound-pin: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/skill-authoring/authoring-quotas/implementation/check-authoring-quotas-bound-pin-1794936752393-1943092.log` reports 1 pass, 0 fail after the final test edit. The command remains `bun test --isolate ./.claude/hooks/tests/authoring-quotas.test.ts`. The configured `akrogon verify` on `af3698df18783fe180e52f20d60017333248685f` is green per the report; its current cheap output was read back from `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-authoring/authoring-quotas/implementation/check-cheap-1794936785156-1945525.log`, including the matching head SHA, schema-version evidence and completed check commands. No runner/config filtering or unrelated test deletion is in the repair diff. No evidence is stale and no additional rerun is warranted.

No new blocking defect or reusable Nit is held. No paid/live operation was launched, no grant count or cleanup is applicable, and no operator action remains. Request `merge` with verdict `ready`.

## merge wake=red — 2026-11-17

Attempt: `27adebeb-6d78-4836-bcfe-9e27d1cf89b5`. Applied target/base: `57cd18490cd43abcaa2ee140627725bfb8bbb7a1`. Tested top: `1cd44071aee90be99888dbf95eb44465961d2c62`. Prior reviewed head: `af3698df18783fe180e52f20d60017333248685f`. Worktree is clean at the command-applied top. No fetch, rebase, repair or push was performed by B.

Rebase review: `check merge-rebase-review: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/skill-authoring/authoring-quotas/implementation/check-merge-rebase-review-1794940509406-3858760.log`, read back with `akrogon log`. `git range-diff 7aa04d702ba1dedc95d59c649c7784e724982570..af3698df18783fe180e52f20d60017333248685f 57cd18490cd43abcaa2ee140627725bfb8bbb7a1..1cd44071aee90be99888dbf95eb44465961d2c62` reports all seven commits equivalent. No conflict resolution changed the reviewed implementation.

Initial red run: `587b9166-0d24-42e8-a59b-bb6b2d9f8dab`. Invocation: `akrogon verify --attempt 27adebeb-6d78-4836-bcfe-9e27d1cf89b5`; the receipt's failing command is `bun run framework:verify`. Kept output: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-authoring/authoring-quotas/implementation/check-verify-1794940424188-3499673.log`, read with `akrogon log`, including failure contexts and completed runner summaries. It ends with `framework:verify:core` and `framework:verify` exit 1. Two real test titles fail:

- `scroll-0 evidence is identical with and without card measurement`, `.claude/skills/test-verify/test/storefront-evidence.test.ts:266`: the lazy image is unobserved in one capture and loaded in the other (`bytes: unavailable` versus `3561`, natural dimensions `0` versus `400`). The unit finishes with 72 pass, 1 fail. Unit command: `bun test --isolate ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`.
- `capture enforces its settle bound while a load handler blocks page tasks`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10605`: expected elapsed time below 1800 ms, observed 2496 ms. The unit finishes with 622 pass, 1 fail. Its narrow reproduction boundary is `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture enforces its settle bound while a load handler blocks page tasks'`; the original unit ran the 11 explicit test-file arguments in `package.json`'s `test:cf-workers-deploy` script.

Cause judgment: no plausible leaf cause. The base-to-head file list contains authoring Markdown/YAML, schema producer version bumps and the isolated schema-bound test, with no browser capture implementation, storefront fixture, deploy implementation, dependency, runner or test configuration change. Read both failing source tests. The failures concern observed browser resource state and elapsed time, not this leaf's authoring behavior. Under the shared no-leaf-cause rule, launched one unchanged-head retry: `akrogon verify --attempt 27adebeb-6d78-4836-bcfe-9e27d1cf89b5`, run `510bf93f-6749-4502-88ba-bf6cc9d92b9c`, in child terminal `t22w`. Outcome pending. No paid/live grant is consumed by these local checks.

Retry outcome: **inconsistent**, cleared by the one unchanged-head retry. `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/skill-authoring/authoring-quotas/implementation/check-verify-1794941114843-3848322.log`; `verify merge 1cd44071aee90be99888dbf95eb44465961d2c62: green`. Read back with `akrogon log`: both initially failing real test titles now pass, the schema-bound test passes, and all verification groups finish. The capture timing case completes in 541.45 ms, below its existing limit. No code, expectation, runner or configuration changed between the red and green runs. No known-red run or base-red filing applies to a green retry. Proceed to `merged --check` under the same attempt. Completion owner is `skill-authoring/ISSUE.md`, whose sole leaf brief is this leaf's brief; both have been gathered for the completion update.
