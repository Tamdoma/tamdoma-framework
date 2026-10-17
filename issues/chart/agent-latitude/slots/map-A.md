# Opening map, slot A: how work passes between the orchestrator and skills, 2026-10-16

Written before reading B's or C's map. Inspected main 1f2201dea. History numbers pending from A's Explore count (added below when it returns, marked "count").

## 1. Systems map

Stocks
- S1 Guards: blocking checks, hooks, validators and schemas. Examples: `validate-handoff-schema.ts` 1923 lines, `handoff-schema.md` 781 lines, `invoke-contract.md` 217, `skill-shape-contract.md` 210, 129 `*.schema.json` under skills, contracts-verify findings, enforcement rules under `.claude/hooks/infrastructure/enforcement/`.
- S2 Declarations agents must write and keep true: handoff fields and input manifests, SKILL.md and subroutine frontmatter (`outputs:`, `outputs_written`, `produces:`, soon `reads:` and `schema:`), skill `dispatches:`.
- S3 Blocked or repairing work: failed phase moves, check.fix rounds (akrogon `fix_rounds: 8`), red merges.
- S4 Silent wrong results that escaped: #184 (audit probed nothing on 10 sites and passed), the invented `whoami --json` fake.
- S5 Agent context spent on the contract itself: each handoff skill injects 10 pages of handoff, principles, libraries and subroutines (`orchestrator.md:9`).

Flows
- Into S1: every incident becomes a lesson, and the lesson rule requires "the running mechanical guard covering its mechanism" to land before the lesson line is removed (implement-issue Shared context, lesson rule). Each chart adds checks (shared-contracts alone adds reads pairing, writer-not-promoted, unpaired-read, schema mismatch, validate-call recognition, recording-missing, recording-pin-stale, step checks).
- Out of S1: almost none. No rule retires a guard that blocks without catching defects.
- Into S2: each new guard needs a declaration to check.
- Into S3: a guard whose format the agent did not match exactly.
- Into S4: a declaration that is true on paper while the behavior is wrong (the guard checks the paper).

Loops
- R1 Guard ratchet (reinforcing): incident, lesson, new mandatory guard, more surface, more format blocks, more repair rounds and exceptions, more incidents about the guards themselves, more guards. Only inflow, no outflow.
- R2 Paper drift (reinforcing): more declarations to write, agents write them to satisfy the check, declarations describe intent rather than behavior, checks pass on paper while behavior is wrong (S4), the fix is another declaration check. #184 had a declared writer, a schema file and a reader, all present; the reader still read a field that does not exist and treated "none" as "pass".
- B1 Workarounds (balancing): blocks push people to add overrides, "absent by decision" exceptions and special cases (`override-validator.ts`, `absentByDecision` in `validate-handoff-schema.ts:1050`), which lowers blocking but adds rules to S1, feeding R1.
- B2 Repair rounds (balancing): check.fix fixes the finding, at the cost of time and tokens per round.
- Delays: merge-time verify finds what an earlier step could have shown; the longer the delay, the costlier each R1 turn.

## 2. Where strict checks earn their place
Position: the operator's own rule sorts them. Strict machine check only where text runs literally (commands and argv, paths a script opens, IDs, numbers, JSON or YAML a script parses, secrets kept out) and for function facts (exists, not blank, not empty when items are expected, valid state, cost recorded). Everything about wording, ordering, prose structure, completeness of descriptions and "is this good" goes to a thinking agent, as a review note, not a block. Remove a check whose blocks over its history are mostly format with no defect found.
Cost: some format drift becomes visible only in review; judged checks cost tokens per run.
Rejected: strict everywhere (R1/R2 above); no checks (S4 grows silently, #184 shows the price).

## 3. Breakthroughs
- B-1 Paradigm, "check use, not paper": the consumer fails loudly when data it actually uses is missing or empty, instead of every writer and reader declaring a contract that a scanner pairs. For #184 the systemic fix is "no silent zero": a reader that expected items and found none stops or reports "checked 0", which a pairing scanner cannot see. Replaces most cross-skill pairing declarations. Cost: each reader states what it uses at the point of use (the parse it already does). Works when: a planted wrong-shape file makes the consuming step fail on its first use, with no declaration involved.
- B-2 Rules, "strict only where literal": apply the section 2 sort to every existing blocking check, with a precision number per check (real defects caught / all blocks). Replaces blanket blocking. Removes format-only blocks. Cost: one sorting pass. Works when: blocked runs fall and escaped defects do not rise.
- B-3 Rules, an outflow for guards: every guard records what it caught; a guard with no real catch over a window, or mostly format blocks, is retired or turned into an agent review note. The lesson rule changes from "land a mechanical guard" to "land the cheapest thing that stops the mechanism, which may be a reader that fails loudly or a review note". Removes the R1 ratchet. Works when: S1 stops growing without escaped defects growing.
- B-4 Information flow, "derive, don't declare": where a declaration duplicates what code already shows (what a script writes, what it reads), derive it from the code instead of asking agents to write and keep it in sync. Removes R2's paper. Cost: derivation code, kept small.
- B-5 Information flow, "intent in, receipt out" handoffs: the orchestrator passes the goal and the few literal values the skill needs (paths, IDs, flags); the skill reports what it used and produced. Strict validation covers only those literal values. Replaces most of the 1923-line handoff validator's field rules. Cost: a large rewrite of a central surface; needs a staged migration.

## 4. Effect on shared-contracts
- Stub recordings 1a-5a and capture plan 1a-3a: keep. They replace invented fakes with real answers (information flow), and argv runs literally, so `recording-missing` is a fair strict check.
- Reads declaration and reads coverage: lighten. Keep the shared validate command as a tool agents can call. Keep schemas for JSON or YAML that a script parses across skills, loaded at the point of use. Drop static enforcement that tries to recognize prose validate calls, `writer-not-promoted` as a blocking finding, the union seed scanner and pairing of every declared output; replace with B-1 (consumer fails loudly on missing or empty data it uses) plus a one-time fix of the counted cross-skill script readers (43 direct, 28 via library).
- Step checks: keep "produced inputs derived from earlier outputs" (derived, B-4) and phase `dispatches:` (literal); lighten "prose routes pass values as schema files" to "pass values as files the next step reads", without a blocking schema rule.
- Reads scope (held): markdown and HTML deliverables need no schema and no pairing; the about 28 both-silent files are covered only where a script parses them, by B-1.

## 5. New chart
Destination: blocking checks stop only on literal or function facts, every other judgment goes to the agent as a note, every guard has a retirement path, and handoffs carry intent plus literal values.
Material forks: (a) the sorting rule and who sorts existing checks; (b) guard outflow (window, measure, who retires); (c) handoff shape: how far to cut the validator, staged or at once; (d) lesson rule change; (e) how "no silent zero" is enforced without becoming another declaration scanner.
Pitfalls: loosening lets #184-type bugs back in (removed by B-1 being a function check that stays strict); judged checks cost tokens (keep them at review, not every step); a big-bang rewrite of the handoff stops all work (stage it behind the old validator in warn mode, then remove); moving fast hides real regressions (measure blocks and escapes before and after).

## Questions the brief does not ask
- Which checks are run by akrogon (repo-agnostic) versus by the framework itself? The operator said "according to the framework itself", so the akrogon lifecycle gates may be out of scope.
- What is the measured cost today: tokens and minutes spent per repair round caused by format-only blocks?
