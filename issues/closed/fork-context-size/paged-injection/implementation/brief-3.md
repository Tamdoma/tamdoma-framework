# Sub-brief U3: contract wording, doc claims, settings allow rule

## 1. Goal

Update the skill-shape contract and every doc claiming a single inject `!` line to the ten-page, ordered, loud-abort contract; add the Claude-Code-only sentence; add `"Bash(bun:*)"` to framework settings. Plan decisions D8, D9. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/paged-injection-u3`.

## 2. Acceptance criteria

1. `.claude/settings.json` `permissions.allow` contains `"Bash(bun:*)"`; nothing else in the file changes; JSON stays valid.
2. `skill-shape-contract.md` contains no `single` next to `!` line claims, no `BEGIN INJECTED LIBRARIES`, and states: every handoff skill carries exactly ten `!` page lines in ascending order 1..10, each a strict `bun ` injector call on bare `$ARGUMENTS` plus `--page N`; a page line failing (exit 1) or a missing/misordered page line means the fork's context is visibly broken, not silently absent. One new sentence beside the page-line rule states framework skills deliver context only under Claude Code.
3. `grep -rn "single.*\`!.*line\|one inject line\|single inject" .claude/workflow/ .claude/skills/AREA.md .claude/skills/_shared/subroutines/loading/kit-quickref.md` returns nothing after your edits.
4. `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Read-first list

- `.claude/workflow/skill-shape-contract.md` — edit "the forked worker's context arrives through the handoff skill's single SKILL.md `!` line" (~line 26) and the whole Step 0 Library Discovery paragraph (~line 79); the second sentence `A worker whose received context lacks the \`<!-- BEGIN INJECTED LIBRARIES -->\` block ... must run the injector itself` is deleted outright (nothing emits that marker; the fallback is dead).
- `.claude/workflow/orchestrator.md` lines ~9, ~19, ~32; `.claude/workflow/orchestrator/handoff-schema.md` lines ~100, ~310; `.claude/workflow/orchestrator/invoke-contract.md` lines ~10, ~129, ~148; `.claude/skills/AREA.md` line ~17; `.claude/skills/_shared/subroutines/loading/kit-quickref.md` line ~14 — each claims a single `!` line; reword to the ten-page form.
- `.claude/settings.json` — append the rule inside `permissions.allow`, keep array order (new entry last).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and interfaces

Owns: `.claude/settings.json`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/skills/AREA.md`, `.claude/skills/_shared/subroutines/loading/kit-quickref.md`.

Interface facts to state accurately: page lines are `inject-context.ts <skill> "$ARGUMENTS" --page N` (N = 1..10), each prints one page ending in a `<!-- tamdoma-context page N of 10 length=<full> sha256=<hash> -->` fingerprint line, over-limit context is refused before dispatch and by every page line. Slot skills page via `--render <slot>`. Keep prose minimal; the contract is the binding statement, the other docs get one-line rewording.

## 5. Do-not / reasons / exceptions

- Do not edit SKILL.md files, `make-batch-slots.sh`, `inject-context.ts`, or test files — other units own them.
- Do not rewrite contract sections beyond the `!`-delivery paragraphs — frozen anchor IDs and unrelated rules must not move.
- Do not document live-check or acceptance behavior — peer leaves own those; only the paging contract changes.
- Do not weaken "loud abort": no `|| true`, no fallback marker, no "best effort" wording anywhere.
- If a doc's `!` claim is contextually true under paging (e.g., "no `!` lines for positional skills"), leave it; do not churn. These exclusions keep the diff to real contract changes; the exception is a revised brief from A.

## 6. Ordered steps

1. `.claude/settings.json`: add `"Bash(bun:*)"` to `permissions.allow`; validate JSON with `bun -e 'JSON.parse(...)'` or `jq .`.
2. `skill-shape-contract.md`: rewrite the two `!`-delivery paragraphs per criterion 2; delete the marker sentence; add the Claude-Code sentence.
3. Reword each remaining doc hit from the grep in criterion 3.
4. Run the grep again (empty) and the changed-test command; commit once. No `Test-Change:` trailer: you change no file under a test path.

Advisory size: 7 files, under 20 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5`.

## 8. Done-when, evidence, report

Criteria green; grep empty; checks pass; one commit on the worktree HEAD. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
