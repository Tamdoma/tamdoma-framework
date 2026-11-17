# Design: judgment-unit-close

## Binding decisions, verbatim

### Signposts (issues/chart/framework-model-judgment/forks/signposts.md), A's picks under full autopilot, 2026-11-17

1a independent leaves, in-flight serp-wireframing leaves are not stalled. 2a the four items in #650 plus the rule on touch, no sweep. 3a reuse an existing outcome field, else one value plus a non-blank reason in an artifact the unit already writes; rejected 3b a new typed outcome, 3c free text. 4a a check with a named one-right-answer source always wins; a sourceless proxy is removed or handed to the model as evidence; rejected 4b judgment covering a gate finding, 4c residue with the model as acceptor. 5a no new reader, never a per-item operator stop. 6a old numeric defaults are not a source. 7a operator words of 2026-11-17 are standing approval for removing checks that make a model's choice; protection checks need a name. Operator words behind 7a: "I don't want the deterministic code to suffocate agent decisions." and "The intent is to never suffocate the agentic workflow with tests that go against the probabilistic nature of the agent."

### Shape (issues/chart/framework-model-judgment/forks/shape.md), A's pick F1, 2026-11-17

One lifecycle leaf editing only parallel.md: a model's choice is a `done` unit whose choice and non-blank reason sit in an artifact the unit or phase already writes, never in log `findings` and never through `failed`, gate findings or residue. No new disposition. Proof is a fixture close through the real evaluator and advance-phase, which also settles whether findings on a clean `done` unit stop for an operator. Rejected: a new disposition (spreads one value through every reader of unit-outcomes.json), model-accepted residue, folding the creator-text rule or quota in (F2, seed).

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: the model-choice line applies. Criterion 1 is a model-choice record proven by the reviewing seat's reading, never by a text match. Criterion 2 is a function check: phase state closes or refuses. No paid call.

## Leaf architecture

Owned surfaces:
- `.claude/workflow/orchestrator/parallel.md`. Default spot: the Batch Model Finalize bullet that names the three signals; placement is open for the plan, which may choose the batch authoring order instead (A,D). State runtime mechanics only; do not restate akrogon's standing line.
- One case in the phase-advance test harness only if no existing case covers criterion 2. `.claude/hooks/tests/unit-outcomes.test.ts` "pass and negative judgments complete with their findings" calls only the evaluator and does not cover close (C). A manifest close needs an admitted dispatch record matching the manifest before coverage is read (advance-phase.ts) (C).

Consumers that rely on the state described: `evaluateAttempt` and `unitStatus` in `.claude/skills/_shared/scripts/unit-outcomes.ts` (done plus domainCheck gives complete); `recordLeftoverProblems` in `.claude/hooks/posttool/skill-completion.ts` (any unit with findings opens a leftover problem); the leftover skip in `advance-phase.ts` when no live failed dispatch references the log. No code changes in these.

Open for the plan: whether a clean `done` unit with findings stops for an operator (criterion 3). Either answer completes the leaf: the passage states it (A,C). A code change is out of scope; if the answer shows one is needed, the report names it for the door.

Exclusions:
- No change to unit-outcomes.ts, log-facts.ts, `_shared/log-facts-contract.md`, residue-triage, advance-phase.ts.
- No skill, rule pack, meta-create-skill or quota text (seed F2).
- No LESSONS.md edit (F3, F4 operator steps). No #645/#647 checks (F5).
- No file from the unmerged wireframe-skill-revamp leaf is named.
- `.claude/hooks/tests/skills-typecheck-switch.test.ts` is known-red under #640 and is not edited here (D).

Model-facing text: parallel.md is read by orchestrator models. Open for the plan: whether any recording or checksum pins parallel.md; if so, name it in the report. No paid re-record is granted.
