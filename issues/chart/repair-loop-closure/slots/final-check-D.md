# Final-shape check D: repair-loop-closure

Slot D, 2026-11-20. Evidence is better-than-training (framework main 0fcd620852, inspected today). Items not listed: no objection. No misstatement of my earlier view.

## F1. Leaf 5 (and leaf 3): a data cause has no operator disposition

- Text: leaf 5 says "upstream producer or data → operator disposition, pointer to `finished-site-review.md` Step 4".
- Fact: `mapFindings` in `.claude/skills/_shared/scripts/gate-repairs.ts` builds a disposition only when `producer === 'operator'` and `kind === 'rendered_review'`. A `failing_checks` entry never becomes one. It stays in `repairs[]` and `checkGateRule` keeps refusing.
- Fact: Step 4 of `finished-site-review.md` names lanes for `write-batch` and `design-compose-batch`. It names none for data.
- Consequence: for a script-check unit with a data cause, the runbook names a drain that does not exist and a pointer with no lane.
- Fix: data cause → the unit comes back `failed` naming the data file, the parent reports it to the operator, the operator runs Selected-page rewrite steps 3 to 5 for that unit, then the gate reruns and the clean rerun supersedes the failed record (leaf 1). The "operator disposition" wording came from my rebuttal and was wrong for this kind.

## F2. Leaf 4: "page assembly" names a step with no lane

- Text: the composition tail lists "extraction, finalize, approved save, page assembly and build".
- Fact: `parallel.md` Selected-page rewrite steps 3 to 5 are extraction, `data-extraction-finalize`, approved save and build. No section of `parallel.md` gives a selected-unit page assembly command.
- Fact: the need is real. `dev-assemble-batch/SKILL.md` joins page data by the composition section's `consumer` field, so a new composition section needs a page edit.
- Consequence: the disposition tells the operator to run a step with no documented command.
- Options: O1 drop "page assembly" from the tail and let the gate rerun route the remaining page defect to `dev-assemble-batch` as an ordinary repair (existing machinery, one more gate run). O2 name `batch-lane.ts rewrite` on the assembly manifest with `--units` (the command accepts any manifest and skill, unproven here). My pick: O1.

## F3. Leaf 5: "dispatch one kind" has no command

- Fact: `batch-lane.ts` `repair` takes nine positional arguments and no kind filter. The only filter in the runbook is Repair Lane step 4's derived envelope per producer. Both kinds here share producer `dev-assemble-batch`.
- Consequence: a parent told "`failing_checks` first" still runs `repair` on the full envelope and hits the partition refusal.
- Fix: the paragraph says to derive the filtered envelope without the contested unit's `rendered_review` entries, the same way step 4 derives per producer.

## F4. Leaf 5 is blocked by leaf 1 only, but states leaf 3 and leaf 4 behavior

- Fact: on main `failing-checks.md` ends at step 4 with no rule to report a shared-file unit `failed`, and Step 4 of `finished-site-review.md` still sends `write-batch` and `design-compose-batch` findings to `repairs[]`.
- Consequence: landed before leaves 3 and 4, the paragraph describes a `failed` report and a disposition that main does not produce. Same reason the leaf is blocked by leaf 1.
- Fix: block leaf 5 on leaves 3 and 4 too. Low weight if the five leaves release together.

## F5. Leaf 4 print: buildable, one limit

- Buildable: `RepairsEnvelope.operator_dispositions` is parsed in `.claude/skills/_shared/scripts/repairs-envelope.ts`, and the `advanced` branch of `advance-phase.ts` already writes plain stdout lines.
- Limit: the parsed type keeps `unit_id` and `judgment` only. The original producer and lane sit in the finding's `evidence`, which the line does not carry.
- Fix: the printed line names the bound receipt path, so the operator can open the evidence.

## Bottom line

F1 and F2 change text the leaves would otherwise ship wrong. F3 to F5 are one-sentence precisions. Everything else in the final shape stands.
