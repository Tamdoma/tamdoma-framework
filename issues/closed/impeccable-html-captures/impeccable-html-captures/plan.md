# Plan: impeccable-html-captures

## Read first

- `docs/reference-index.md` (grounding index), `.claude/skills/AREA.md` (skills area)
- `learnings/LESSONS.md`: no lesson covers this route's screenshot step. Line 176 (recorded consumer runs and seed contracts) was read and does not apply: the recording already exists and completed.
- `.claude/skills/test-audit-design-impeccable/SKILL.md:144` (Process step 6), `:177` (browser-evidence checklist line)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md:85` (step 6), `:118` (checklist line)
- The leaf's `design.md` fenced diff (the four consumer hunks, landed verbatim)
- Consumer recording, read only: `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/workspaces/website/logs/testing/test-audit-design-impeccable/2026-11-19-66cd8352-3497-4cb8-aa3e-8138f413f00f.md`

## Decisions

- D1. Land the four consumer hunks from design.md verbatim (seed decision #736, signposts 2a). No other line changes.
- D2. No test file and no completion-hook case (design, Q4 4d). The model stage is proven by the recorded consumer run. The text equality is proven by the C1 command below, a direct shell invocation (git, diff, awk, grep), not new proof machinery.
- D3. Other routes (rendered-variants, composition-slots, satellite) and SKILL.md's route table stay unchanged.

Brief and design agree. The design has no `Open for the plan:` questions. `akrogon status` shows no `Missing:` lines and the design names no credential. No grants are needed: no paid or live action.

## Interfaces

None. No script, hook or test reads the changed sentences. `.claude/hooks/posttool/skill-completion.ts` reads only the log's coverage, which this leaf does not touch.

## Checklist

Wave 1 (serial-solo, one unit, A implements with no workers):

- U1. Owns `.claude/skills/test-audit-design-impeccable/SKILL.md` and `.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md`. Apply the four hunks exactly. No shared test resource and no prerequisite.

Docs: the two skill files are the only affected docs. A grep for the old sentences across `.md` and `.ts` files finds no other copy, so no other agent or human doc is affected.

## Criterion 1 observation

Done-criterion 1 (lock #736): the leaf's diff to the two files equals the consumer hunks in design.md, and the recorded run on those exact lines ended DONE with complete coverage and no screenshots.

Mechanical part (text equality):
- Boundary: the two skill files in the worktree, compared with the merge-base of `main`.
- Before: the diff is empty, so 8 expected `+`/`-` lines are missing. After: the diff's `+`/`-` lines equal the fenced diff in design.md, in order.
- Product failure caught: a missing or altered hunk, an extra changed line in either file, or a hunk in the wrong file.
- Command (run from the worktree, `L` is the leaf folder):

```bash
akrogon run-check --name c1-hunks-equal -- bash -c "diff <(git diff -U0 \$(git merge-base main HEAD) -- .claude/skills/test-audit-design-impeccable/SKILL.md .claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md | grep -E '^[+-]' | grep -vE '^(\+\+\+|---) [a-z]/') <(awk '/^\`\`\`diff/{f=1;next} /^\`\`\`/{f=0} f' $L/design.md | grep -E '^[+-]' | grep -vE '^(\+\+\+|---) [a-z]/')"
```

- Size: seconds. Rerun trigger: any edit to either skill file or to the design's fenced diff.
- Red at planning (before product code): `check c1-hunks-equal: 1 .../implementation/check-c1-hunks-equal-1795096183621-4104713.log`. The diff printed exactly the 8 hunk lines as missing (`grep -c '^>'` = 8). An earlier run without the fence filter (`check-c1-hunks-equal-1795096178852-4103961.log`) also matched design.md's bullet lists, which is why the command now reads only the fenced diff block.

Model part (recorded-output rule):
- Model-facing inputs: the two skill files' default-route instructions. After U1 lands they equal the consumer's lines the recording ran on. whole-skill-default.md at the consumer's base equals main, and SKILL.md differs only in other routes' table rows (design, charting-proofs P7).
- Recording: the consumer log above. Read again at planning on 2026-11-19: line 5 `result: DONE`, line 6 `coverage: complete`, line 32 `7. Browser evidence: none required, no audited artifact is HTML.` The consumer's `git diff -U0` of the two files matches design.md's hunks.
- Real consumer that replays it: `.claude/hooks/posttool/skill-completion.ts` reads the log's coverage. The reviewing seat reads the recording's quoted facts against the landed hunks.
- No test, case or deliberate break holds an expected value for what the model wrote. No fresh paid run.
- Unproven: the model's behavior on head is shown only by one recorded run on the consumer copy, not re-run on head (readiness proof limits).
- Rerun trigger: a change to either file's default-route lines beyond these hunks would change the model-facing input and need a re-record under an operator-approved grant.

Conditions checked: the criterion states no freshness, retry, refusal or ordering condition. D1's only reachable violation is text drift, which the C1 command catches.

## Restart boundaries

None. The leaf has no slow run.
