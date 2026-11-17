# Map, slot D: framework-model-judgment

Blind. Method: five Haiku fact reads (batch close, thin-read case, lessons and #640, creation text, agent-latitude duty), then my own spot-check of the lines each pick rests on. Tiers: `code` = source read by me, `test` = test read or run, `record` = chart or issue text, `sub` = subagent read I did not re-open. All dated 2026-11-17. Not read: `advance-phase.ts` in full, #645 and #647 bodies beyond their first paragraph, akrogon command source.

## Material forks

M1. Does batch close need a new outcome form or any `advance-phase.ts` change?
- Pick: no. The complete-outcome form for a model choice already exists. A unit that reports `done` and writes its declared output is `complete`, whatever the output says. The fix is text: say so where phase designers read it.
- Evidence:
  - code: `.claude/skills/_shared/scripts/unit-outcomes.ts:512-519` (`done` plus `domainCheck` ok gives `complete`), `:733-740` (`unitStatus`).
  - code: `.claude/hooks/infrastructure/log-facts.ts:501` "`done` means performed and reported (including a review with a negative judgment)".
  - test: `.claude/hooks/tests/unit-outcomes.test.ts:556-584` "pass and negative judgments complete with their findings".
  - sub: the amended wireframe leaf closes a thin read this way. Its card carries `call: {use: sections | facts_only, rationale}` (`wireframe-skill-revamp/plan.md:220`, worktree `wireframe.ts:62`). It has no failed unit, acceptance or operator answer (`plan.md:223,225`).
- Reason: #650 item 1 says a judgment "has no complete-outcome form of its own". The record shows otherwise. THIN_READ went through a failed unit because the 2026-11-15 design wanted an operator `fix` or `good enough` answer per page (`stops-locks-trust.md:35,47`), which the deployed line now forbids. This matches signposts 3a and 4a.
- Cost: one passage in `parallel.md` near the three-signals text (`parallel.md:83,96`). No schema, writer or reader changes.
- Rejected: a typed judgment outcome (3b, a second way to be complete). Letting a worker finding cover a failed unit (4b, P-R1 at `stops-locks-trust.md:42` shows only gate-bound problems cover a unit, and that should stay). Editing the log-facts contract string (`log-facts.ts:501` is injected into every worker and mirrored in `_shared/log-facts-contract.md` under a stale check, so the change is wide for one clause).
- Pitfall: a worker puts its reason in the log's `findings`. Any unit with non-empty `findings`, `done` included, opens a `leftover` triage problem (code: `.claude/hooks/posttool/skill-completion.ts:564-571`). Close skips it only when no live failed dispatch references that log (code: `advance-phase.ts:636-642,763`). In a batch with one failed unit the judgment becomes operator residue. Removed by: the passage says the choice and reason live in the unit's declared output, never in `findings`.
- Pitfall: a unit whose choice is "nothing applies" writes no file. `done` with a missing or empty declared output is `unresolved` (`unit-outcomes.ts:361-368,518`). Removed by: the passage says the unit still writes its declared output, holding the choice.

M2. Leaf or direct route for M1's text?
- Options: a) direct text edit on main. b) one small leaf. c) leaf with a code change.
- Pick: b only if Q1 below finds an operator question on a clean `done` unit, else a. Settle Q1 in the map, since it is one read.
- Reason: a leaf whose only result is behavior that already exists has no done-criterion in its ownership.

M3. Lessons: the signposts' route conflicts with akrogon's deployed lesson rule.
- Evidence, code read by me: `/home/ivan/.akrogon/current/skills/learn-issues/lesson-rule.md:9` "A leaf never transfers ... and a lesson whose step is not reached for its case or lives in another repo stays." `SKILL.md:23` "A judgment lesson whose step lives in another repo stays and names that repo and step." The akrogon standing line is another repo. So 8a, #650's expected behavior and N2 cannot run as written: `/learn-issues` will sort the seven lines as "stays".
- Evidence, sub: no `Transferred` line exists anywhere under `learnings/`. Three `Applied` lines exist. Retire needs the mechanism stopped by removal, a loud refusal or a running guard (`lesson-rule.md:8`). A model-read rule is none of those, so `Applied` does not fit either.
- Options: a) seed akrogon to let a judgment lesson retire into an installed standing-design line, and to give a path for a lesson a standing line now contradicts, then one operator `/learn-issues` pass. b) a framework leaf deletes the lines and writes `Transferred`. c) the operator approves a one-off list outside the rule.
- Pick: a. No framework leaf for lessons.
- Reason: b breaks the deployed rule. c leaves the same gap for the next repo. The sort in 8a (one model read of the add-or-tighten lines) is what `/learn-issues` already does (`SKILL.md:3`, classes stopped, checkable, removal, transfer, stays), and its Removal class already prints a seed line for a check that refused valid work.
- Cost: one akrogon seed and a wait on its landing. agent-latitude already holds an operator "Lesson sweep" step (`agent-latitude/CHART.md:26`). Merge the two steps into one.
- Pitfall: lines 72 and 268 may not both be contrary. Line 268 moves exact repeats to a script after a model repair loop grew from 39 to 101 entries. Line 72 is an akrogon done-criterion lesson. Removed by: the pass reads each, and no list is fixed here.
- Pitfall: D's earlier count of 48 against 7 is a keyword read. This time's lists are 53 and 26, also low confidence (sub). Removed by: never citing either number as a finding.

M4. #640 (retirement test red on main).
- Evidence, test run by sub: `bun test .claude/hooks/tests/skills-typecheck-switch.test.ts` gives 3 pass, 1 fail. The retired line is back at `learnings/LESSONS.md:291`.
- Options: a) the door deletes line 291 as a direct step first. b) leave it to its own chart. c) a) plus dropping the wording pin at `skills-typecheck-switch.test.ts:68-71`, a regex on a seat-written `Applied` sentence anchored to file end.
- Pick: c, if 7a covers that assertion, else a.
- Reason: every merge from this chart lands on known-red until it is fixed. The first assertion (line absent) has one right answer and stays. The second matches prose in a lifecycle record, which the deployed line gives to the reviewing seat with no case.
- Cost: two small edits. #640 is its own report, so it is closed by the door, not by a #650 leaf.

M5. The "Check reviews" duty and the ledger append.
- Evidence, sub: the duty is `agent-latitude/CHART.md:27`. The ledger is `.git/tamdoma-blocks.jsonl`, 6070 lines, 6015 of them test rows. No script lists or reviews it. The append has one code reader outside the duty: `satellite-trial-ledger.ts:198-200` (`collectAttempts`). Tests pin one ledger line per refusal (`block-ledger.test.ts`, `refusal-no-break.test.ts:99-118`).
- Options: a) drop the duty text only, on the operator's word (N1). b) also remove the append and its tests. c) keep.
- Pick: a.
- Reason: the append blocks nothing and has a reader. `check-retirement.md:34` makes its removal a separate operator decision.
- Cost: one chart edit on main. No leaf.

M6. Where #645 and #647 go.
- Evidence, sub: `framework-check-review/CHART.md:75` "Handed off 2026-11-13". Its open forks are empty, its pending steps are "none", and it never names 645 or 647. Both seeds describe a verifier that mismatches correct data, which reads as a defective function check, not a model-choice proxy (low confidence, first paragraph only).
- Options: a) a pending step here to chart both through the normal door. b) reopen framework-check-review. c) leaves here.
- Pick: a.
- Reason: a handed-off chart takes no new forks, and 7a's standing approval covers only sourceless checks on a model's choice. A broken function check gets fixed, not dropped.

M7. Framework text that tells a model to create a check (report only, signpost 2a).
- Evidence, sub: 136 statements. 31 create a check, 74 set a number, 31 match text. By directory: `meta-create-skill` 45, `test-audit-deliverable` 42, `meta-update-skill-subroutines` 17, `meta-create-blueprint` 16, `orchestrator/*.md` 9, `_template` 6.
- Strongest creation path: every new skill must carry 7 or more checklist items with 3 or more domain checks, plus a stub QA rule-pack section (`meta-create-skill/subroutines/phases/whole-skill-default.md:232,416-421,465-467,499-501`, `kit/skill-template.md:215-229`, `_template/SKILL.md:374-388`, `test-audit-deliverable/libraries/rules/meta.md:40-42`). Subroutines need 3 or more verification items or halt (`meta-update-skill-subroutines/subroutines/spec/validate-schema.md:95`).
- Second path: blueprint authors are told to insert `test-verify` phases (`meta-create-blueprint/SKILL.md:315`, `orchestrator/verification.md:27`, `parallel.md:417`).
- Existing proxies, not creation: rule packs score and count model output, for example `subroutines/checks/quality-criteria.md:66-69` (score formula), `rules/architecture.md:113-114` (CTA 2 to 3 times), `rules/testing.md:49-50` (title lengths).
- No general "leave judgment to the model" rule exists in this text. Ten narrow statements do (for example `orchestrator/verification.md:23`).
- Options: a) one seed naming the quota path, charted later. b) a leaf here. c) nothing.
- Pick: a.
- Reason: no record shows this path produced a check that blocked valid work. THIN_READ, #645 and #647 came through lifecycle leaves. A leaf here would also tie #650's close to work #650 never named.

## Pitfalls over the lifetime

- P1. Two copies of one rule. If `parallel.md` restates akrogon's line, the copies drift. Removed by: the passage states only the runtime mechanics (report `done`, write the declared output) and no general rule.
- P2. Acceptance by a non-human. `record-residue-acceptance.ts:105` takes `--operator` as an unchecked string, and `run-formspark-build-wiring-proof.ts:1124-1126` already records "good enough" with no human (sub). A model could accept its own residue, which is 4c by the back door. Removed by: nothing here. Record it Off route or seed it.
- P3. `learnings/LESSONS.md` is `merge=union` (`.gitattributes:3`) and takes direct commits. A deleted line can return, as #640 shows. Removed by: lesson deletions going only through `/learn-issues` and akrogon's merge fixup. Whether that fixup sees `Transferred` retirements is unverified.
- P4. `parallel.md` is model-facing. A text change may stale checksums or recordings. Removed by: the plan or door checking which recordings read `parallel.md` before the edit. N3 allows no paid call.
- P5. wireframe-skill-revamp is 40 commits ahead in `check.repair` and unmerged. Its `call` shape is the only live example of M1 and is not on main. Removed by: the passage naming no file from that leaf.
- P6. The same word for two states. After the amendment, `evidence.kind: facts_only` is script-decided and `call.use: facts_only` is model-decided (sub). A later gate could read the wrong one. Removed by: the deployed line (a gate advances on the recorded choice's key value), read at review.

## Proposed split (destination framework)

S1. `judgment-unit-close`, direct route unless Q1 needs code. Delivers the `parallel.md` passage from M1. Done-criteria:
  1. The three-signals passage of `.claude/workflow/orchestrator/parallel.md` tells a phase designer that a unit whose model makes a choice reports `done` and writes its declared output with the choice value and a non-blank reason, and that `failed`, `findings`, gate findings and residue are not for a model's choice. Proof: the reviewing seat reads the passage. No wording test.
  2. On fixture state, a manifest phase whose units are all `done` with a declared output closes through `advance-phase.ts --from <phase> --manifest <path>` with no acceptance. Proof: the existing cases at `unit-outcomes.test.ts:556` and `unit-outcome-spine.test.ts:770` if the plan confirms they cover it, and then no test is added.
  3. Stated as unproven: no live run. The first live proof is the wireframe leaf's next recorded run.
  Blocked-by: none.
S2. Direct step: #640, per M4. Blocked-by: none. Do it first.
S3. Pending step, operator: the lesson pass, per M3. Waits on the akrogon seed. It replaces `agent-latitude/CHART.md:26`.
S4. Pending step, operator (N1): drop `agent-latitude/CHART.md:27`. The append stays.
S5. Seed: the authoring quota text, per M7.
S6. Pending step: chart #645 and #647, per M6.

Result: at most one leaf. The chart is mostly direct steps, pending steps and two seeds.

## Questions the signposts do not ask

Q1. Does a `done` unit with non-empty `findings` in a clean dispatch ever stop for an operator answer? Read `recordLeftoverProblems` (`skill-completion.ts:548`), `reconcileBlocked` (`effort-evidence-reconcile.ts:172`) and `residue-triage.md`. If yes, S1 becomes a leaf with one code change.
Q2. Does the framework have an in-repo live review step a judgment lesson could transfer into? If yes, M3 needs no akrogon seed for those lines.
Q3. Did akrogon#95 land? The Retire clause it added is in the deployed rule, so the agent-latitude "Lesson sweep" step may already be runnable.
Q4. May a handed-off chart take new sources? This decides M6 option b.
Q5. Are #645 and #647 sourceless proxies or broken function checks? This decides whether 7a applies.
Q6. Does #650 close on S1 alone, given that S3 to S6 are steps and seeds outside any leaf? shapes.md withholds a report from `sources` when its close depends on a step on main.
Q7. Does 7a cover deleting an assertion in an existing test (M4 option c), or only gates?
