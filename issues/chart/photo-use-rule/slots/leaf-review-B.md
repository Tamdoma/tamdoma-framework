# Leaf review, slot B: photo-wrong-use

Disagreements only, 2026-12-03, read at head 8db219ee4b. Read as the implementer.

## Wrong proof command

F1 · Criterion 1's proof cannot fail for the thing it claims. `bun run framework:verify:cheap` reaches the rule only through `test:photo-relevance-rule` (package.json:37), which runs `check-photo-relevance-rule.ts --check-subroutines`. That script compares the two docs with the constant. It is green today at 1.2.0 (readiness baseline: "OK rendered-satellite-review, OK photo-gate") and stays green if the leaf changes nothing. "The homes hold 1.3.0" and "the clause carries the sentence in What" are asserted only in `photo-relevance-rule.test.ts` (test "the rule is version 1.2.0 and requires the crop view…", `toBe("1.2.0")`), and the deliberate copy break is also a case in that file. That file runs under `bun run test:audit-satellite-network:unit` (package.json:242), not under verify:cheap. Fix: name that command, or `bun test ./.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts`, as criterion 1's proof. #917 made the same slip, and its follow-up commit 9fac8d91e1 touched that test file.

## Test that can break with no owned home

F2 · `check-unit-outcome-proof.test.ts`, test "nav-wrap recording fails the 1024 home header with a design finding naming the wrapped labels", asserts on what a re-recorded review session concluded. Design line "Open for the plan" names the risk but the file is not in Owned, and no rule says what the implementer does when the nav-wrap re-record comes back without that finding. Standing design forbids hand-patching a recording. As written I would hold a red criterion 3 with no permitted move. Fix: put the test file in Owned for that one assertion and state the exit in design (remove the assertion with its reason if it pins the reviewer's choice, or keep it and say why the 1024 header fail is mechanical because it rests on the measured `label_lines` capture). This is a binding choice, so it belongs in the contract, not the plan.

## Ambiguous owned change

F3 · Design says `photo-carry.test.ts` gets "a 1.2.0 expiry case". The file already holds the same case for 1.1.0 (`RULE_1_1_0`, test "a prior verdict keyed under rule 1.1.0 is judged again, not carried"), with the full old rule text copied in. Adding a second one copies the 1.2.0 text too and leaves two tests for one mechanism, one more per future bump. Say "replace the 1.1.0 case with the 1.2.0 case". The replaced test's bug stays caught by the new one, which is the standing-design condition for deleting a duplicate, and it matches the operator's "no stacking".

## Binding lines the evidence does not support

These sit in design under "verbatim", so the fix is in the fork's `## Taken`.

F4 · 1a reason: "the only wording measured to fail the capped needle and the overhang photo on the production judge". The fork's own Findings table shows A's "could not work" draft with the same Opus verdicts on all five photos (fail, fail, pass, fail, pass). What sets arm 3 apart is that it failed all three on Fable 5.2 and that its Opus runs used neutral file names. State that reason.

F5 · 3a reason and the Exclusions line call the photos "operator drops". The evidence shows only that they are not `photo-generate.ts` output. The intake says "Three generated photos", and its workaround is "the operator names each defect in the replacement handoff", which reads as an agent producing replacements. Write "not photo-generate.ts output, origin unrecorded". The 3a pick does not change. The Exclusions line "the face rule for operator-dropped photos" should read "the face rule for photos with no generation record".

## Possible audit refusal

F6 · Criteria 2 and 3 name `photo-carry.test.ts` and `check-unit-outcome-proof.test.ts`. Shapes `## Preflight and validation` says the audit refuses a criterion naming a test file. The #917 brief did the same and was handed off, so the Proof line may be exempt. A should confirm against the audit before writing. If it is not exempt, cite `bun run test:audit-satellite-network:unit` for criterion 2.

## Stated limit missing from criterion 4

F7 · Criterion 4 has the reviewing seat read the re-recorded verdicts. The recorder runs Sonnet 5.5 low (readiness dry-run proof), the production judge is Opus 5.5 medium (fork Findings), and the recordings hold no wrong-use photo. The read can show the clause reached the reviewer, nothing about the production judge. The criterion states the second limit and not the first. Add the model difference to the unproven line.

## No disagreement

Owned rule homes, carry and verify consumers needing no code, the serial re-record reason, the readiness grant, and the exclusions other than F5.
