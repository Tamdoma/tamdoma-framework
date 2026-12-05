# Review B: brief-direction-kinds

Date: 2026-12-03. Phase: check.review. Verdict: **fix**.

Base: `a565da8da13ad2248cb2fedc4c9f981f94279c8b`.
Reviewed head: `4cb5d8086b362564ba2e18b88d6c71bfb147bb27`.
The worktree is clean. This is the initial whole-diff review. No peer review was read and no peer was contacted.

## Fixes

### F1 — New instruction tests enforce prose wording

Location: `.claude/skills/write-satellite-content/test/direction-instructions.test.ts:314-335`.

The prep test requires the exact phrase `no intents` to locate the exception and uses physical line boundaries to interpret its scope. The next test requires the exact prose sequence `sent, delivered, stored, read or answered`. Neither is a command, number, fixed reference or marker parsed by the product. They decide whether model-written instructions satisfy criterion 4 by matching wording. The choice being replaced is whether the instructions exclude precisely the exported kinds and preserve the forbidden-claim rule.

Realistic source and consequence today: the instruction text authored in this leaf is consumed by these assertions whenever `bun run test:satellite-content` runs, including the configured merge verification. A valid rewording of either instruction fails that required suite solely because its words or line layout changed. This is the check-issue standing-design model-choice Fix, for which a failed run is not required. The actual implementation report also records changing sentence-initial `Contact` to lowercase to satisfy an instruction pin. The permitted fixed kind references do not make the surrounding English phrases executable contracts.

Gap: standing design's model-choice rule and check-issue's explicit rejection of tests of prose/output wording. The plan's assertion that all of C4 is mechanical does not supply a one-right-answer source for these phrases.

Repair: remove the new prose/line-layout assertions. Retain the exported-set membership and valid fixed-reference/function checks. Record the writer's C4 instruction-agreement judgment, reason and inspected surfaces in the lifecycle artifact for the reviewing seat to read. Do not replace these assertions with other keywords or similarity checks. Limit this correction to the leaf's new assertions.

### F2 — Prep still applies required-fact landability to directionless pages

Location: `.claude/skills/write-satellite-content/subroutines/phases/prep.md:40`.

The live instruction still says: "A required fact may name only proper nouns that every planned page for that site can carry." It then tells prep to narrow or rephrase facts that fail that rule. The changed `projectDirectionPages` explicitly excludes `NO_DIRECTION_KINDS` in both paths, so the instruction now describes a stricter rule than the gate and prep implement.

Realistic source and consequence today: a content-prep dispatch reads this paragraph before writing direction files and running the gate. On criterion 3's named scenario, the coverage pages can carry North Fulton while contact and thank-you pages cannot. The instruction tells the writer to narrow or rephrase that otherwise valid fact because those two pages are planned too. This preserves the old restriction at the producer even though the new gate accepts the fact. The criterion proof is concrete: `direction-gate.test.ts:681-691`, with the base refusal and current green logs listed below.

Gap: criterion 3 and the design's instruction to make required-fact landability ignore the set's pages, plus the review requirement that live documentation describe changed behavior accurately.

Repair: scope the existing landability sentence to planned pages whose briefs carry direction. Keep the existing operator-required-fact and geography rules. This is an instruction correction, not a new product path or a prose test.

## Verification and coverage

Read `brief.md`, `design.md`, all of `plan.md`, `implementation/report.md`, the skill references and the live skills index before reviewing the diff. Followed `docs/reference-index.md` to `.claude/skills/AREA.md` and the owning skill. No `AREA.md`, index, lesson or runner-configuration file changed in this leaf.

The exported set is used by the brief splice, gate missing-kind loop, gate collision loop and both landability projection paths. The direction schema is unchanged, so valid legacy entries remain accepted. `verify-network.ts` builds repair briefs through the same `pageBrief` function. Other kinds retain their direction and existing collision/missing-entry refusals. The two contact byte-baseline diffs remove only their direction blocks. The required instruction surfaces were read directly, including both page-kind forbidden-claim paragraphs. Their direction exceptions agree with the set, subject to F1's proof issue and F2's stale fact rule.

Read kept proof output with `akrogon log`. Paths below are relative to this leaf. All final proofs postdate the product/fixture/baseline commit. No planned test was skipped, filtered out of the full suite, or disabled after planning. The filtered criterion commands run the selections named in the plan, and the final full-suite run includes those cases. No proof-command correction was claimed.

| Proof | Kept output | Result |
| --- | --- | --- |
| C1 gate, base | `implementation/check-c1-gate-base-1796300519823-2287493.log` | Red, missing `section_intents/contact` |
| C1 gate | `implementation/check-c1-gate-1796301237823-2334158.log` | Green, 1 case |
| C1 prep | `implementation/check-c1-prep-1796301245076-2334585.log` | Green, 1 case |
| C2 legacy, base | `implementation/check-c2-gate-base-1796300529018-2287903.log` | Red, contact and thank_you collisions |
| C2 legacy | `implementation/check-c2-gate-1796301245801-2334714.log` | Green, 1 case |
| C3 fact, base | `implementation/check-c3-gate-base-1796300529623-2288073.log` | Red, `DIRECTION_UNLANDABLE_FACT` for North Fulton |
| C3 fact | `implementation/check-c3-gate-1796301249482-2335242.log` | Green, 1 case |
| C4 agreement | `implementation/check-c4-instructions-1796302075167-2829113.log` | Green, 4 cases, subject to F1 |
| C4 file | `implementation/check-c4-file-1796302072108-2828604.log` | Green, 36 cases, subject to F1 |
| Satellite suite | `implementation/check-full-suite-final-1796302241305-2855175.log` | Green, 1010 pass, 0 fail, 42 files |
| Leaf checks | `implementation/check-cheap-1796303084053-2916800.log` | Green, includes `skills:typecheck` |

The completed leaf receipt in `issues/verify-runs.jsonl`, run `25067a70-e550-4a4c-8ef4-7e9286d344c0`, records the reviewed head, setup exit 0 and cheap exit 0, ending 2026-12-03T13:04:44.058Z. Setup output was also read through `akrogon log`. The report's standalone typecheck was not a kept run, but the configured cheap check independently supplies its current green evidence. No check rerun was needed: the saved final proofs cover this unchanged head, and the findings concern static instruction/test contracts. No merge suite was launched by this review.

No live or paid proof is planned or needed. Paid sessions observed: zero, matching the report. No operator actions or Nits.

## Test-Change trailers

Read all six trailers in `a565da8da1..HEAD` and the installed `src/test-files.ts` path rule. All changed test/fixture paths are covered.

| Commit | Trailer path under `.claude/skills/write-satellite-content/` | Cited source and judgment |
| --- | --- | --- |
| `f9bc3809fb` | `test/direction-gate.test.ts` | Criteria 1-3. New boundary tests and sitemap fixture extension are supported. |
| `f9bc3809fb` | `test/prepare-briefs.test.ts` | Criterion 1. Removing the old direction-on-contact/thank_you expectation follows the brief. Other kinds and voice assertions remain covered. |
| `f9bc3809fb` | `test/direction-instructions.test.ts` | Criterion 4. Excluding the two directionless kind files from old splice/token requirements follows the design. The added prose checks require F1. |
| `4cb5d8086b` | `test/direction-fixture.ts` | Design's prep fixture behavior. Excluding the set mirrors the new prep contract; C2 independently constructs the legacy shape. Supported. |
| `4cb5d8086b` | `test/fixtures/page-brief-baseline/site-1/contact.json` | Design explicitly removes direction from contact briefs. Diff contains only that removed block. Supported. |
| `4cb5d8086b` | `test/fixtures/page-brief-baseline/site-3/contact.json` | Same design outcome and limited diff. Supported. |

## Phase result

Requested: `akrogon phase brief-direction-kinds check.repair --slot B --verdict fix`. Actual result: `recorded` (exit 0). B's fix verdict is recorded; aggregation is waiting for the other initial review. This result does not establish movement to check.repair.

## check.repair — 2026-12-03

Starting head: `4cb5d8086b362564ba2e18b88d6c71bfb147bb27`. Read both initial reviews: A has no Fixes, B has F1 and F2. Routing recorded before edits: B repairs F2 as an instruction correction with quoted before/after evidence and no product-code or test changes. F1 is handed to A below. A's N1 receives no separate repair.

### Handed to A

- F1: replacing the new prose/line-layout checks with the writer's recorded C4 agreement judgment requires the model-choice exception and removal of prose assertions/cases, which B's correction route does not authorize. A must remove those proxies, preserve valid set/key/function checks, and record its judgment, reason and inspected instruction surfaces for re-review. Standing design and the F1 evidence supply the reason for removing the false prose expectations. No paid call is needed.

### F2 repaired

Commit: `468a433f0e41724208bb21c9a1d54d77ccee2611`, changing only the landability sentence in `subroutines/phases/prep.md`.

Before: "A required fact may name only proper nouns that every planned page for that site can carry."

After: "A required fact may name only proper nouns that every planned page for that site can carry, excluding pages whose briefs carry no `direction`."

Read the saved sentence and the one-file diff: the instruction now uses the same page population as `projectDirectionPages`. The following geography, operator-required scope and rephrasing instructions are unchanged. Before editing, appended the required dated implementation note to `plan.md`, citing brief criterion 3 and design Q1. No design decision changed. No test file changed, so no Test-Change trailer is required for this docs-only commit.

Current proof: `check repair-f2-c4: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/thank-you-intents/brief-direction-kinds/implementation/check-repair-f2-c4-1796303656564-3426193.log`. Read back through `akrogon log`: setup completed with no dependency changes, then all 36 tests in `direction-instructions.test.ts` passed on the committed repair head. The command ran `bun install --frozen-lockfile --backend=copyfile` under the install lock, then the unchanged planned C4 file command, through `akrogon run-check`. This confirms existing checks still run, not that F1 is resolved. F2's semantic acceptance is the quoted before/after comparison with the design and projection, not a new prose assertion.

C1-C3 proof remains the initial green evidence: the scripts, runtime inputs, helpers, fixtures, config and lockfiles those cases exercise are unchanged. Only the instruction file read by C4 changed, and its proof was rerun. No paid or live call, fixture creation or new case was needed. `git diff 4cb5d8086b..HEAD --check` passes and the code worktree is clean. No configured leaf checks or merge checks were run for the check.fix handoff.

### Repair phase result

F2 is repaired. F1 remains under Handed to A. No operator actions remain. Ran `akrogon phase brief-direction-kinds check.fix --slot B`: exit 0, `moved check.fix`.

## check.review re-check — 2026-12-03

Verdict: **ready**. Prior reviewed base/head: `a565da8da13ad2248cb2fedc4c9f981f94279c8b` / `4cb5d8086b362564ba2e18b88d6c71bfb147bb27`. Handed-off base/head: `563656203535d191cc6be1de5fcbcb320706c4ba` / `2e5cdb890fc8287b2b5e35ee49cb847cf36c5ef2`. Worktree clean.

Re-read the skill and references, brief, design, plan including the new judgment, and implementation report. Independently computed the required range-diff through run-check: `check review-b-range-diff: 0 implementation/check-review-b-range-diff-1796304156995-3458932.log`, read back with `akrogon log`. The original two leaf commits are unchanged (`=`). Added repairs are B's F2 commit replayed as `5697858676` and A's F1 commit `2e5cdb890f`. Reviewed those two repairs only. Main's two identity-text-truth commits are outside the repair, with no conflict resolution or changed original leaf commit.

### Earlier findings

- **F1 closed.** A removed the `no intents` phrase anchor, physical line window, prose-based non-set-kind refusal and forbidden-claim phrase assertion. The exported-set, key and reference checks remain. No case is skipped or disabled. The new Test-Change trailer names the exact changed path, `test/direction-instructions.test.ts`, and cites review F1 plus standing design as the source for removing these false prose expectations. This removal replaces a proxy for a model choice, so it requires no expected-choice case or deliberate break.
- **F2 closed.** The prep instruction still excludes pages whose briefs carry no direction from fact landability. B's one-sentence correction survived the rebase unchanged. The geography and operator-required-fact instructions remain intact.

Read A's C4 judgment in the dated plan implementation note against the seven live instruction surfaces. The prep exception names exactly contact, thank_you and dilutor_choice; both page-kind files omit the direction splice and precedence instructions and retain their message-claim prohibitions. Quickref, the gate description, the review lane and paragraph repair instructions state the same direction exception. The recorded judgment supplies the semantic agreement assessment removed from the tests, with its inspected inputs and reason. No required input was omitted and no new contradictory evidence is present. No new product behavior or documented behavior changed beyond F2's already-reviewed instruction correction. No AREA/index or lesson file changed in the repair.

### Current evidence

Read the following kept logs through `akrogon log`:

| Proof | Evidence | Judgment |
| --- | --- | --- |
| C4 after rebase | `implementation/check-repair-f1-c4-head-1796304050796-3442131.log` | 36 pass, 0 fail, on final head after the test edit; all remaining cases run |
| C4 agreement selection | `implementation/check-repair-f1-agreement-1796304019443-3440694.log` | 4 pass on the pre-rebase repair; the final-head full file also runs these four |
| Configured leaf checks | `implementation/check-cheap-1796304072093-3442288.log` | Green, includes current skills typecheck |

Receipt `31a50118-6c07-426c-9f31-4646c7359b9b` in `issues/verify-runs.jsonl` records final head `2e5cdb890f`, setup exit 0, cheap exit 0 and completion at 2026-12-03T13:21:12.098Z. The report overstates cheap as including the whole satellite-content suite: package.json and the kept output show cheap and satellite-content are separate. This does not leave a criterion unproven: the changed C4 file has its current full run, and C1-C3 retain their initial green boundary proofs because no exercised product file or fixture changed. The 1010-test satellite suite result is the earlier initial-head run, not a new final-head suite result. No check rerun is needed to establish those unchanged outcomes.

No additional Fixes, held Nits, operator actions or outstanding handoffs. No paid/live launch or new test was needed. No branch edit or commit was made during this re-check. Ran `akrogon phase brief-direction-kinds merge --slot B --verdict ready`: exit 0, `moved merge`. The command owns the merge run; this review does not claim the branch has landed.

## check.repair — merge red, 2026-12-03

Merge exit: `red`; run `c74da8f7-cc9d-4962-bcdc-524a502a5b07`; top `2e5cdb890fc8287b2b5e35ee49cb847cf36c5ef2`. State has no `refusal`, `base` or `base_verdict` field. The merge receipt records patch base `563656203535d191cc6be1de5fcbcb320706c4ba`, attempt `d9120926-8b0c-4577-8b8a-e694e629f9f4`, setup 0 and verify exit 1. HEAD still matches top and the worktree is clean.

### F3 — The satellite replay compares current directionless briefs to the old direction block

Real source: the configured merge check runs `.claude/hooks/tests/client-voice-spine.test.ts`, stage 4 satellite lane, test `(a) real prepare-briefs on the seed reproduces the recorded briefs`. It invokes real prep on the committed Summit seed, then compares fresh output to the historical recording. On contact.json the sole difference is the removed 11-line direction block. The equality expectation contradicts brief criterion 1 and design Q1, which deliberately remove direction from contact/thank_you briefs.

Read the failure through `akrogon log`: `implementation/check-verify-1796304805289-3465896.log` has the whole-run failure, and `implementation/check-verify-1796304810069-3465896.log` is land's narrow retry, still red at the same equality on the rejected head. This is leaf-caused, not inconsistent or main-caused. No base retry is needed to establish that causal link.

Routing before edits: B owns this expectation correction because the product code it exercises stays unchanged by B. Keep the historical recording and every test/case. Correct only the expected comparison for contact/thank_you; the existing whole-object equality will still reject any direction key in their produced briefs and preserve all other fields. Prove the corrected test red by temporarily restoring the old direction splice, then restore product code and prove it green. No live or paid call: this is the existing pure replay test, not a recapture.

### F3 repair and correction evidence

Repaired in `262f84b6a74ac975e49251e88874a37fcc674941`. The replay seed has one contact brief and no thank_you brief. The correction removes `direction` only from the copied expected contact object, using its page_kind. Historical recording bytes, current produced output and all other expected fields are untouched. The same equality still rejects an unexpected direction key. No case or assertion was deleted, skipped or disabled. The commit's Test-Change trailer cites the exact test path, brief criterion 1 and design Q1 as the source for this false-expectation correction.

Old expectation: current contact output must equal the recorded contact object including its direction block. New expectation: current contact output must equal that same object without direction. Both keep the existing unrelated compatibility adjustments for the retired contact_form_fact and newly required routes.

The initial test sweep missed this hooks-owned boundary while the satellite-content suite passed; the earlier review treated recording preservation as sufficient without following its live prep-to-recorded equality. The source of the red is that comparison, not recording provenance. The correction changes the comparison copy and preserves the historical capture. No product repair is needed.

All correction runs use the same command and test selection, each through run-check after locked setup:

`bun test --timeout=30000 --isolate ./.claude/hooks/tests/client-voice-spine.test.ts -t "real prepare-briefs on the seed reproduces the recorded briefs"`

| State | Kept run-check result under `implementation/` | Observation |
| --- | --- | --- |
| Old expectation on rejected head `2e5cdb890f` | `check repair-f3-before: 1 check-repair-f3-before-1796304895249-3947126.log` | contact mismatch: expected direction, produced none |
| Corrected expectation | `check repair-f3-corrected: 0 check-repair-f3-corrected-1796304916760-3949481.log` | 1 pass, 0 fail |
| Deliberate product break | `check repair-f3-break: 1 check-repair-f3-break-1796304935890-3950795.log` | Temporarily restored the old dilutor_choice-only splice; equality rejects contact's extra direction block |
| Restored product, committed repair head `262f84b6a7` | `check repair-f3-final: 0 check-repair-f3-final-1796305320930-3972824.log` | 1 pass, 0 fail |

Read all four logs back with `akrogon log`. The temporary splice edit was restored byte-for-byte before committing. The final branch diff from the rejected top contains only three added lines in the hooks test. No fixture, script, dependency, config or instruction changed. Existing C1-C4 proofs remain valid on their unchanged exercised files. Local replay temp roots use the test's existing afterAll cleanup. No external resource or paid launch was created.

Searched hooks tests for `recordedBriefs`, the prep replay title, recorded-object equality and brief baselines. This is the only fresh-prep-to-recorded-brief comparison found. The sibling recordedBriefs consumer checks editorial identity and ban-list absence, not direction presence. The adaptation tests prove the declared historical transform over snapshots, so their direction fields remain historical evidence and need no correction.

Final verification on committed head `262f84b6a7`: `akrogon verify` exit 0, `verify leaf 262f84b6a74ac975e49251e88874a37fcc674941: green`, about 22 seconds. Receipt `73c887ee-bfbc-4f33-b8b2-a0637905e5a5` records setup 0 and cheap 0. Kept output: `implementation/check-setup-1796305337446-3973898.log` and `implementation/check-cheap-1796305357414-3973898.log`; the cheap log was read through `akrogon log`. This is the configured leaf check only. No merge suite was launched in this repair pass.

F3 is repaired, prior F1/F2 remain resolved, and no operator action, held Nit or handoff remains. Worktree clean and final diff check passes. Ran `akrogon phase brief-direction-kinds merge --slot B`: exit 0, `moved merge`. The command owns the next land run.
