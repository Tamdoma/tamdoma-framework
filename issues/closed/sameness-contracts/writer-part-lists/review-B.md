# Review B: writer-part-lists

Date: 2026-11-03. Phase: check.review. Verdict: **ready**.

Base: `09e80803763418b4852c06ad7fbd353df3fb4a66`.
Reviewed head: `e46bec218d202fdb36d10eff95a26595968b7f32`.

## Findings

No Fixes, Nits, or operator actions. Reviewed the complete 33-file diff against the brief, locked design, plan, and implementation report. No code edits or commits made in this pass. The peer review was not read.

## Criteria and live contracts

- C1: Read all 15 templates. The three anatomy fields and named-part lists are removed. Duties remain, including ranking-heading suffix and methodology, comparison table, child links exactly once, provider citations and claim bindings, contact and thank-you restrictions, all four never-host kinds, dilutor counts, sentinel bounds, opening restrictions, and disclaimer pointers. `direction.section_intents` remains the outline source. Ranking policy and heading floor are unchanged.
- C2: Assembly removes the import, normalizer, and refusal loop. The finding map and repair instruction remove the same finding. The deleted module has no remaining product reference. The real home-body assembly test has recorded red-before and green-after evidence.
- C3: The review lane flags missing duties against the direction instead of restoring named sections.
- C4: The writing brief states the client-link placement rule once. The batch step follows it, preserves the never-host refusal, and drops the dead phase pointer. Sentinel replacement and count checks are unchanged.
- C5: Prep treats required facts as facts placed where relevant, rejects stock wording and every-page disclosure instructions, and preserves operator-required scope facts.
- C6: Untouched writer and reviewer bytes assemble through the real scripts. The reviewer replay also finalizes and verifies. Fixture-tree changes are only four README/meta consumer descriptions. Adaptation replay remains green.

Grounding: opened `docs/reference-index.md`, its skills AREA, the unchanged write-satellite-content SKILL, and the changed quickref, batch skill, prep, review lane, and templates. These agent documents describe the changed behavior consistently. No AREA file or lesson file changed. The remaining blueprint schema reader consumes only `page_kinds.required`; the schema/fixture removals do not change that list.

## Verification evidence

Paths below are relative to this leaf. Each cited log was read with `akrogon log`.

- Existing configured verification: implementation reports `akrogon verify` green on the reviewed head. Read its kept cheap output, `check cheap: 0 implementation/check-cheap-1793663616543-217217.log`. No check or runner configuration changed in the diff. No full-suite rerun was needed.
- C1/C3–C5 existing current proof: `check pick-u3-direction: 0 implementation/check-pick-u3-direction-1793663573143-201573.log`, 24 passed. Semantic instruction review above supplies the judgment that token assertions alone cannot make.
- C2 red-before: `check plan-red-c2-assemble-page: 1 implementation/check-plan-red-c2-assemble-page-1793663365232-72806.log`, the required home heading is refused by the old check. Green-after: `check proof-c2-assemble: 0 implementation/check-proof-c2-assemble-1793663579377-206194.log`, the same case passes. The plan records the case-sensitive filter problem. The report's `-t 'home body'` selects that intended case, with no case lost from this one-case proof.
- C6 red-before: `check plan-red-c6-spine: 1 implementation/check-plan-red-c6-spine-1793663379662-87862.log`, both untouched replay paths fail on the old refusal. Existing green-after: `check proof-c6-spine: 0 implementation/check-proof-c6-spine-1793663588460-208495.log`.
- The report's C6 `-t 'untouched'` run was narrower than the planned `-t 'untouched|stage 5'`. Closed that evidence gap by running the planned selection on the unchanged reviewed head: `check review-b-c6-planned: 0 implementation/check-review-b-c6-planned-1793663730944-292534.log`, 35 passed, 0 failed, including the untouched writer and all stage-5 cases.
- The report says full assembly tests ran inside cheap verification, but the configured cheap command does not run that file, and its cited pick log does not establish that claim. Did not rely on it. Ran the complete assembly and content-contract files plus adaptation replay: `check review-b-assembly-contract: 0 implementation/check-review-b-assembly-contract-1793663768990-306524.log`, 142 passed, 0 failed. This also verifies the changed fixture helpers and schema pair.
- Setup before dependency-using reviewer proofs: `check review-b-setup: 0 implementation/check-review-b-setup-1793663720446-290603.log`, configured setup under the install lock, no dependency changes.
- Product naming scan and captured-tree integrity: `check review-b-naming-integrity: 0 implementation/check-review-b-naming-integrity-1793663726288-293255.log`. No removed identifier outside tests and no capture changes outside README/meta files. The reviewed metadata diff changes only consumer descriptions.
- Final head, clean worktree, and whitespace check: `check review-b-final-state: 0 implementation/check-review-b-final-state-1793663785481-310566.log`.

All test changes precede the product commits. The kept green proofs are after the latest changes to their tests, helpers, fixtures, and exercised product files. No paid call or live mutation was required or performed.

## Test-Change trailers

Listed from `09e80803763418b4852c06ad7fbd353df3fb4a66..HEAD`, using the installed `src/test-files.ts` path rule. The nine changed test/fixture files all have exact-path citations after the follow-up trailer commit. Read back `check review-b-inventory: 0 implementation/check-review-b-inventory-1793663649386-262383.log`.

`abf91c1a6e306538308dedcdb3eca97336b2b6c6`:

```text
Test-Change: .claude/skills/write-satellite-content/test/direction-instructions.test.ts asserts the removed mandate per writer-part-lists criterion 1 and the new lane/quickref/batch/prep rules per criteria 3-5; the part-label mirror scan covers criterion 2 naming
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts replaces the part-label refusal cases with the clean '## Who writes it' assembly the criterion requires; the mandate they guarded is gone
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts drops anatomy reads of the removed required_sections/optional_sections/body_link_host fields and rebuilds generated-body fixtures without them
Test-Change: .claude/hooks/tests/client-voice-spine.test.ts asserts the real outcome of the untouched capture (assemble/finalize/verify) now that the part_label_heading refusal is deleted; captured bytes untouched
Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json drops the three fields the schema drops
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/{satellite-write,review/satellite} README and meta consumers text updated to the new replay outcome
```

`25355297278df8f19e18b31ecfb9271892cfd76c`:

```text
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/README.md consumers line updated to the new replay outcome per criterion 2 naming
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json consumers string updated to the new replay outcome per criterion 2 naming
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/README.md consumers paragraph updated to the new replay outcome per criterion 2 naming
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json consumers string updated to the new replay outcome per criterion 2 naming
```

Judgment: the direction-test changes follow criteria 1 and 3–5. Removed label-refusal tests contradict criterion 2's deliberate removal, and the replacement tests exercise real assembly. Anatomy assertions and fixture fields disappear with the design's schema removal. Spine expectations follow the explicitly required new outcome under criteria 2 and 6. The four documentation citations correct the aggregate path trailer and describe only current consumer behavior. No unrelated regression expectation or recorded byte was changed.

## Merge attempt 2026-11-03: red verification

Attempt: `91f5095a-685f-4fdd-b229-fe3e68bb67fd`.
Rebase target: `b151525b7e0c368572bc4a6601734559a1c2ede1`.
Prior reviewed head: `e46bec218d202fdb36d10eff95a26595968b7f32`.
Rejected tested head: `82f498da1c3c6d700a3d0ab4341314ddb0483542`.
Red run: `25b5d71b-48c2-421b-aff4-59722f9f4ae6`.

The command already applied the rebase. Worktree is clean at the supplied top. Computed `git range-diff 09e80803763418b4852c06ad7fbd353df3fb4a66..e46bec218d202fdb36d10eff95a26595968b7f32 b151525b7e0c368572bc4a6601734559a1c2ede1..82f498da1c3c6d700a3d0ab4341314ddb0483542`: all five commits are unchanged (`=`). Evidence: `check merge-b-inspect: 0 implementation/check-merge-b-inspect-1793664747635-909046.log`, read back with `akrogon log`. No fetch, rebase, code edit, commit, or push performed by this seat.

The completed merge receipt records the entry point `akrogon verify --attempt 91f5095a-685f-4fdd-b229-fe3e68bb67fd`, configured command exactly `bun run framework:verify`, exit 1. Its nested failing command is `bun test --isolate ./.claude/skills/write-satellite-content/test/` (`test:satellite-content` through `framework:verify:rest-d`). Read the kept log with `akrogon log`: `check verify: 1 implementation/check-verify-1793664721763-712607.log`. It reports 566 pass and four named failures. Receipt evidence: `check merge-b-red-receipt: 0 implementation/check-merge-b-red-receipt-1793664777060-909791.log`, also read back.

### Handed to A

- F1: Two `reader-focused-copy.test.ts` cases still demand the deliberately removed part labels. Lines 171–172 expect `the confirmation` and `the onward reading`; line 177 expects `how it researches`. The merge suite actually executes these assertions against this leaf's thank-you/about templates and fails, although the duties remain. Observed output: `error: required parts named`, `Expected to contain: "the confirmation"`; the other case reports `Expected to contain: "how it researches"`. Source is the configured merge build, consequence is a red required merge check, and the old label expectations contradict brief criterion 1/design Q1. Correcting existing test expectations belongs to A, not the merge seat. Preserve the still-valid delivery-claim and research-duty checks without requiring removed names.
- F2: The two historical replay cases in `content-batch-cleanup.test.ts` and `content-batch-schemas.test.ts` fail because `content-batch-replay.ts` discovers imports from current HEAD, then uses that same file list to reconstruct historical revision `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e`. That historical assembler imports `./page-kind-parts`, but HEAD no longer imports or contains it, so the staged historical source closure omits the module. Observed output in both cases: `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e site-2 assemble failed: error: Cannot find module './page-kind-parts'`. Source is the real configured merge suite invoking `runReplay`, consequence is that the byte-equality and successful-cleanup proofs abort before asserting their outcomes. Preserve per-revision source dependencies when reconstructing each revision. This is existing proof machinery needing correction after criterion 2's module removal, handed to A with F1. It does not justify restoring the removed product module.

Source tracing: `check merge-b-red-source: 0 implementation/check-merge-b-red-source-1793664761709-909581.log` and `check merge-b-red-contract: 0 implementation/check-merge-b-red-contract-1793664777206-909891.log`; the latter was read back with `akrogon log`. The unchanged test/helper paths are consumers missed by the original focused proof selection. Both failure groups have direct causes in this leaf's diff, so no unrelated-red retry, known-red comparison, or base-red filing applies. No test expectation was corrected at merge.

A's narrow reproducing command, to run through `akrogon run-check` on the rejected head before repair:

```bash
bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts ./.claude/skills/write-satellite-content/test/content-batch-cleanup.test.ts ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts
```

Record red-before and green-after, exact arguments and both heads in `implementation/report.md`. The full configured merge command remains `akrogon verify --attempt 91f5095a-685f-4fdd-b229-fe3e68bb67fd` for lifecycle verification. This pass routes to `check.fix`; nothing has merged.

## Re-check 2026-11-03 after check.fix

Verdict: **ready**. F1 and F2 are resolved. No new Fixes, Nits, or operator actions.

Repair base/rejected merge head: `82f498da1c3c6d700a3d0ab4341314ddb0483542`.
Handed-off base: `b151525b7e0c368572bc4a6601734559a1c2ede1`.
Reviewed repair head: `ee062efeeb6792eb8d5659739490bfbe5d5a6969`.

Computed the required range-diff from the report's SHAs:

```bash
git range-diff 09e80803763418b4852c06ad7fbd353df3fb4a66..e46bec218d202fdb36d10eff95a26595968b7f32 b151525b7e0c368572bc4a6601734559a1c2ede1..ee062efeeb6792eb8d5659739490bfbe5d5a6969
```

All five original commits remain equivalent (`=`). Only `0d0218fefb1212782382c94f861d3a39d322bb44` and `ee062efeeb6792eb8d5659739490bfbe5d5a6969` are added. Reviewed those two commits and the two-file repair diff from the rejected head. No main-branch changes were treated as repair. Evidence: `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1793664990914-943219.log`, read back with `akrogon log`; worktree clean at the reported head.

- F1 resolved by `0d0218fefb`: assertions now check the retained acknowledgement, onward-reading, and research duties. Removed expectations conflict with criterion 1's removal of named parts. The delivery-claim ban, research-method field, and reader-focus assertions remain.
- F2 resolved by `ee062efeeb`: source reading and import existence checks use the revision being reconstructed. Historical dependencies therefore stage with historical assembly, while HEAD stages its own dependency set. Both existing replay callers still exercise real assembly, byte equality, and cleanup on success/failure. No recorded bytes, expected page output, or cleanup assertions were changed.

Opened the unchanged owning skill's Verification section and the replay callers. No documented product behavior changed in this repair. The helper's updated comment accurately describes revision-specific discovery. No AREA or lesson files changed. Source/caller evidence: `check recheck-b-contract-evidence: 0 implementation/check-recheck-b-contract-evidence-1793665024766-943926.log`.

### Verification and rejected-run evidence

Read the check.fix report and all logs below using `akrogon log`. The report records the rejected base/head, narrow reproducing command with arguments, four-failure result, repaired head, and green rerun. The failing outputs match this review's recorded merge failures. This is a repair of existing tests/helper, with the same reproduction command before and after, not a proof-command substitution.

- `check fix-red-repro: 1 implementation/check-fix-red-repro-1793664877641-912453.log`: 30 passed, four failed on the rejected head, naming both old label assertions and both missing-module replay cases.
- `check fix-green-repro: 0 implementation/check-fix-green-repro-1793664897600-913077.log`: the same three-file command passes all 34 cases after the final repair. Successful/failed cleanup and base/head byte equality both execute successfully.
- `check fix-full-satellite: 0 implementation/check-fix-full-satellite-1793664930866-915529.log`: 570 passed across all 34 satellite test files after the final helper/test edits. No filtering or runner configuration changes were introduced.
- `check fix-spine: 0 implementation/check-fix-spine-1793664943913-928236.log`: 190 passed across spine and adaptation replay, preserving criterion 6.
- Configured `akrogon verify` receipt `91a7ebdf-6840-4d20-aae5-38da2cb43413` is complete and green for exact head `ee062efeeb6792eb8d5659739490bfbe5d5a6969`, setup 0, cheap exit 0. Receipt read-back: `check recheck-b-receipt: 0 implementation/check-recheck-b-receipt-1793665024929-943991.log`. Also read its kept output, `check cheap: 0 implementation/check-cheap-1793664969337-930961.log`.

The green runs follow both repair commits and cover their callers, helpers, and inputs. Existing complete evidence was reused. No tests were rerun in this review, no merge suite was launched, and no code was changed or committed.

### Repair Test-Change trailers

The original range's trailers retain the earlier judgment. Both added commits change existing paths matched by `src/test-files.ts` and carry exact-path trailers:

```text
Test-Change: .claude/skills/write-satellite-content/test/reader-focused-copy.test.ts brief criterion 1 removes named parts; merge suite output 'Expected to contain: the confirmation' on head 82f498da
Test-Change: .claude/skills/write-satellite-content/test/content-batch-replay.ts real merge-suite failure 'fc5a3a56 site-2 assemble failed: Cannot find module ./page-kind-parts' on head 82f498da
```

Both citations match the recorded real merge build. The first authorizes correcting the outdated expectations while keeping the duties. The second authorizes fixing the existing replay helper's source discovery without changing expected outputs. No unresolved review finding remains.
