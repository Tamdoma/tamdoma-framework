# Rebuttal, slot D: framework-model-judgment
Read: map-merged.md only. Evidence below is what I already held from my map reads. Tiers: `code` = source I read, `sub` = subagent read I did not re-open. All dated 2026-11-17.

## Accepted (none)

K1, K2, K3, K4, K5, K6, X1, X3, X5, Q1, Q3, Q4: none.

## Disagreements

R1. "Steps on main: remove LESSONS.md:291" (X4, Proposed shape). I withdraw my own M4 pick that the door deletes it.
- The deployed rule names who removes a retired line: "The leaf that delivers the stop removes the lesson's line ... and `/learn-issues` does the same for a stop already on the default branch" (`/home/ivan/.akrogon/current/skills/learn-issues/lesson-rule.md:8`, sub).
- This stop is already on main: the history file ends with its `Applied 2026-11-14` line (`learnings/history/2026-11-13-skills-typecheck-fixed-list.md:19`, sub). So the remover is `/learn-issues`, which is operator-invoked only (`learn-issues/SKILL.md:10`, sub).
- S1 does not deliver that stop, so S1 cannot remove the line either. A direct commit to `LESSONS.md` is also how the line came back (#640 body, commit 8f7d680b12, sub).
- Change: make it a pending operator step, "run `/learn-issues` now". It does not wait on the akrogon seed, because removing a stopped line is not a transfer. Merges stay on known-red until then.

R2. X2, folding C's rule and my quota into S1 "if the rule is one short passage". The condition cannot be met.
- A named-source passage added while the quota stays contradicts the same files, which still demand a number of checks: `meta-create-skill/subroutines/phases/whole-skill-default.md:232,416-421,465-467,499-501,558-559`, `kit/skill-template.md:215-229`, `libraries/skill-quickref.md:23`, `_template/SKILL.md:374-388`, `test-audit-deliverable/libraries/rules/meta.md:40-42`, `meta-update-skill-subroutines/subroutines/spec/validate-schema.md:95,171` (halts on fewer than 3). All sub.
- Removing the quota means edits in at least six files across four skills. That is not one passage, it is a different owned surface from `parallel.md`, and it ties #650's close to work #650 never named.
- Change: keep S1 to `parallel.md`. C's point that consumer projects do not read akrogon assets is a good reason to chart the rule and the quota removal together, as their own seed.

R3. Q2, "prep/finalize calls record as a log note". The wording collides with K3.
- A reason in the log's `findings` key opens a leftover triage problem (`.claude/hooks/posttool/skill-completion.ts:564-571`, code).
- If "log note" is read as `findings`, Q2 tells a designer to do what K3 forbids.
- Change: the S1 passage says the choice goes in an artifact the phase already writes, and names the `findings` key as the one place it must not go. No per-skill rule is needed beyond that.

R4. X4, the pin drop "goes in the S1 leaf under 7a". Narrow point, not a block.
- Whether 7a covers deleting an assertion in an existing test was my open Q7, and the merged map drops the question while asserting the answer.
- 7a's words cover "checks that make a model's choice". This assertion matches the wording of a seat-written `Applied` sentence, anchored to file end with no `m` flag (`.claude/hooks/tests/skills-typecheck-switch.test.ts:68-71`, sub).
- Change: keep the drop in S1, and record in the fork that A reads 7a as covering wording pins on lifecycle records, so the reviewing seat can check that reading.
