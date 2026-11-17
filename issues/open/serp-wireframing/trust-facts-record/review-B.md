# Review B: trust-facts-record

2026-11-15, slot B, initial `check.review`.

Base: `8939bc99800a5b121807dd8ad3bf1de520bb266d`.
Reviewed head: `c2833016706f26ca6b2e2e1b762e5657102f379e`.
Verdict: `ready`.

## Findings

No Fixes, Nits or operator actions. Reviewed the whole diff against the brief, design, plan and implementation report without reading the peer review. The worktree is clean. No code or test changes made during review.

## Criteria and verification

Read the kept logs below through `akrogon log`. Paths are relative to this leaf's `implementation/` folder. These are the implementation's completed proofs, retained because the reviewed head and their inputs are unchanged.

| Criterion | Evidence | Result |
|---|---|---|
| C1: schema and named refusals | `check c1: 0 check-c1-1794776825211-4030000.log` | 16 pass. Covers unknown top-level/disclosure keys, blank and invalid values, and invalid pageTypes. |
| C2: optional record | `check c2: 0 check-c2-1794776825390-4030435.log` | 2 pass. Absent record returns empty trust facts and is not required by the check. Present record is read. |
| C3: confirmed-only and create-only | `check c3: 0 check-c3-1794776825678-4030556.log` | 8 pass. Checks mixed confirmation, explicit boolean marks, existing-record preservation, no confirmed facts, conflicting pricing stances and disclosure validation. |
| C3: Buffalo | `check c3-spine: 0 check-c3-spine-1794776825949-4030733.log` | 2 pass. Builds the committed record and refuses a second build without changing its bytes. |
| C3: lane | `check lane-after-u2: 0 check-lane-after-u2-1794776815520-4029219.log` | 11 pass. Traced `classifyDeclaredBusinessPath` and `decideRecordLaneWrite`: the lane covers arbitrary declared business record paths and refuses existing-file Writes and Edits. No trust-specific gate is needed. |
| C4, C5: fixtures and records spine | `check c4-c5: 0 check-c4-c5-1794776826725-4030901.log` | 16 pass. All three fixture records are checked. Both invented records are marked synthetic. |

Whole-file proofs are current: `check whole-trust: 0 check-whole-trust-1794776827564-4031281.log` (26 pass), the complete `c4-c5` spine run above (16 pass), and `check whole-facts: 0 check-whole-facts-1794776828044-4031726.log` (29 pass).

The configured check has `check cheap: 0 check-cheap-1794776854360-4032179.log`. The verify record `/home/ivan/.akrogon/verify-passes/c25bee23-3516-460f-907b-187b10d0baf9/record.yaml` binds it to the full reviewed SHA, base and configured `bun run framework:verify:cheap` command. Its completed status is 0. No configured check was blocked, filtered or disabled. No runner, package configuration or lockfile changed in this diff. No full-suite rerun was needed.

The planned commands match the report and `issues/timings.jsonl`. All changed tests and fixtures were committed in `df8d178fb6823d88180d28beda313cd4ff79cda0`, before the product commits and every cited green run. `git diff df8d178fb6823d88180d28beda313cd4ff79cda0..HEAD` contains no test or fixture edit. No proof-command correction was recorded or needed.

Reviewed the deliberate-red evidence: `check-red-trust-facts-1794776454571-4014879.log`, `check-red-ia-spine-1794776464051-4015588.log`, `check-red-c2-reader-violation-1794776492969-4017093.log`, `check-red-c2-check-violation-1794776493169-4017189.log`, `check-red-c3-conditions-1794776478134-4016366.log` and `check-red-c3-buffalo-conditions-1794776478373-4016528.log`. They show the new cases reject missing checking, a required missing record, saving unconfirmed claims, and ignoring an existing record. The temporary violations were discarded.

## Contracts and documentation

Reviewed the changed behavior through `admin-add-business-records/SKILL.md`, all three blueprints' Phase 1 record steps, `orchestrator/halt.md`, the fixture README and `arch-create-ia/kit/contracts.md` pageType Values. The confirmation/build/write sequence is present in all three blueprints. The later-phase lane uses build stdout verbatim and retains its check-only Bash restriction. `PAGE_TYPES` comes from the existing TYPE table plus `SECONDARY`, matching the live pageType contract. Placement and disclosure gates remain with the later leaf as designed.

The Buffalo confirmation's source claims match the supplied project's `business/usp.md` and `media/credentials.md`: licensing, insurance, service commitment, free estimates and the two rejected warranty/bed-bug candidates. No private client facts were added to the fixture.

The `.claude/skills/AREA.md` path listing ran from the repository root:

`check review-b-area-listing: 0 implementation/check-review-b-area-listing-1794776998034-4052962.log`

Read back the listing with `akrogon log`. All concrete repository pointers resolve, including the added `scripts/build-trust-facts.ts`. Relative script names were resolved against their named skill. Generated business/network paths are artifact contracts. The renderer pointer `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` also exists. Existing generic test-script patterns have matches. The first `review-b-area-paths` invocation produced an empty log because the runner did not forward heredoc stdin, so it supplies no path evidence and is superseded by the listing above.

No lesson claim or lesson-file edit is present. No reusable Nit is held, so no lesson was added.

## Test-Change trailers

Audited all commits in `8939bc99800a5b121807dd8ad3bf1de520bb266d..HEAD` against `/home/ivan/Work/infra/akrogon/src/test-files.ts`. Only the test commit changes existing matched files. Its final trailer block contains:

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts adds five trust cases to the records stage for trust-facts-record criteria 3, 4 and 5 and two header lines; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/stages.json records stage provenance names the trust build and check per trust-facts-record criterion 5; no stage added or renumbered
Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md documents the new Buffalo trust confirmation and the synthetic trust records per trust-facts-record criterion 4; existing lines unchanged
```

Each cited brief outcome supports its actual diff. Existing assertions and fixture expectations are preserved. The remaining test/fixture files are new and require no existing-file trailer. The added tests exercise the real CLIs and reader without mocking the unit under test.

## Operations audit

No grants, paid launches, live mutations or model stages are needed or recorded for this leaf. The report, check logs and timing entries agree. No count lines, cleanup identities or operator action are outstanding. Review launched only a local path listing and made no covered operation.

## Merge attempt 81dbeddd-d25e-4d41-8fdf-6b82ccc6f692

2026-11-15. Applied top and tested head: `c2833016706f26ca6b2e2e1b762e5657102f379e`. Rebase target: `8939bc99800a5b121807dd8ad3bf1de520bb266d`. The command applied no new base commits and the worktree is clean.

The land-run verification `bd0d39c4-8429-44e8-a346-f09aa46a1a4a` completed red. Exact configured command: `bun run framework:verify`, launched by `akrogon verify --attempt 81dbeddd-d25e-4d41-8fdf-6b82ccc6f692`. Kept result: `check verify: 1 implementation/check-verify-1794777702665-4054844.log`, read with `akrogon log`.

Two real test titles failed:

- `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`: `LESSONS.md must no longer name the fixed-list history file`, expected false, received true, at `.claude/hooks/tests/skills-typecheck-switch.test.ts:63`.
- `c3: WebSockets are blocked and listed without contacting their server`: expected `{requests: 0, aborted: [url]}`, received `{requests: 2, aborted: [url]}`, at `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts:294`.

The runner completed its own summaries and exited 1. The leaf changes neither test, their lesson or browser inputs, nor the verification runner. No plausible causal path from the trust-record diff was found. Following the no-cause retry rule, retry the same merge verify on the unchanged head before any repair or movement. Existing trust-record criterion proofs remain green and current.

Retry started as verify run `566611a7-a6bd-41e5-8c64-ac14a5ef1ca0`, running in terminal `t1xh`. The same lesson history reference is present in the committed base's `learnings/LESSONS.md`, and the leaf changes neither that file nor `package.json`/`tsconfig.skills.json`. The full retry must finish before any known-red disposition.

The unchanged-head retry completed red: `verify verify: 1 implementation/check-verify-1794778407861-183383.log` (read through `akrogon log`). It completed its own runner summary. Next is `akrogon verify --attempt 81dbeddd-d25e-4d41-8fdf-6b82ccc6f692 --known-red` for the required base comparison.

Only the lesson-retirement title failed on the retry. The WebSocket title passed, so that original failure is intermittent and is not included in the retry's remaining red set. Base comparison run `c4115b1f-a46b-49fe-a35b-e1493751f02f` is bound to `8939bc99800a5b121807dd8ad3bf1de520bb266d` and compares head run `566611a7-a6bd-41e5-8c64-ac14a5ef1ca0`.

Prepared lifecycle filing under seed-issue: root `akrogon.yaml` routes to `Tamdoma/tamdoma-framework`. Read the failing test and its package/tsconfig contract. Lookups succeeded: own reports since 2026-11-13, all states, limit 30, and keyword search `skills typecheck lesson`, all states, limit 10. Open report https://github.com/Tamdoma/tamdoma-framework/issues/640 covers the same resurrected lesson reference and failing retirement test. No new report or comment is needed if the base comparison confirms it.

### Completed base judgment

The comparison completed with exit 0 and `verify known-red c2833016706f26ca6b2e2e1b762e5657102f379e: pass`. Base command result: `verify verify: 1 implementation/check-verify-1794779043473-518044.log`. Read both the head retry and base logs with `akrogon log`, checking their failing titles and final runner summaries.

B agrees with the known-red judgment. Every failing title on the retry head is a real test title and also fails on the compared base: `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, with the same false/true assertion at line 63. Both complete suites ended with their own exit-1 summaries, without a killed, crashed or externally timed-out runner. The leaf diff has no plausible cause. The base additionally failed `startLocalEmDash resolves after listen on 127.0.0.1 and localhost` (ECONNREFUSED) and `c2: a submit still working after the deadline without a POST is a submit_timeout finding` (received `no_post`), both passing on the retry head. Those extra base failures do not introduce a head-only failure. No configured command was blocked or omitted.

The trust-record done-criterion proofs are independently green on this unchanged head, as recorded above. The full merge suite is accepted through the known-red comparison, not reported as wholly green. No product repair, expectation change or proof-command correction was needed.

Lifecycle filing outcome:

Last operation: found existing report https://github.com/Tamdoma/tamdoma-framework/issues/640
Next: none existing report found

Gathered the completion owner's seven leaf briefs from `issues/open/serp-wireframing/`: trust-facts-record, ia-page-detail-drop, wireframe-evidence, wireframe-skill-revamp, seo-planning-narrow, wireframe-readers-move and serp-wireframe-e2e. Proceed to the final `merged --check` gate under the same attempt.

`akrogon phase trust-facts-record merged --slot B --check --attempt 81dbeddd-d25e-4d41-8fdf-6b82ccc6f692` returned `ok` on the unchanged reviewed head. The gate accepted the receipt and Test-Change trailers. The final merged call owns the push and phase movement.

Final call exited 0, printed `moved merged` and `deployed 8939bc99800a..c2833016706f`. No `issue complete` or `epic complete` line was printed, so no completion broadcast is due from this merge seat.
