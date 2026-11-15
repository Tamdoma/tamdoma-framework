# Brief 2 — satellite lane link-target and title wording (plan U2, decisions D2, D3)

Worktree: /home/ivan/.akrogon/worktrees/framework/review-promise-alignment-u2

## 1. Goal

`subroutines/lanes/satellite.md` must say every body link target is kept (not only dilutor targets — done-criterion 2) and state the title rule as value-preserving (done-criterion 3).

## 2. Acceptance criteria

1. Step 1 "Keep the `[[BODY_LINK_HOST]]` sentinel and every dilutor link target." reads "every body link target" instead of "every dilutor link target".
2. "Never edit the frontmatter `title`." is replaced by a line keeping the title rule but stating it as the check sees it — the title keeps its value and equivalent YAML spellings pass, e.g. "The frontmatter `title` keeps its value; equivalent YAML spellings pass the check."
3. The lines containing `direction.section_intents`, `content-review`, `topic_facts` and `topic_bindings` stay byte-identical (existing tests require them).
4. Nothing else in the file changes.
5. No claim is added that the check compares anything else (no meta-mapping titles, no approved spans on satellite).

## 3. Read-first

- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` — the file to edit (line 19 step 1; line 29 title line)
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — `satelliteBody` uses `bodyLinks` for `link_targets_changed` (every body link); `satellitePage` `title_changed` compares the parsed frontmatter value
- `/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file owned: `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`. Two small wording changes on lines 19 and 29. No code interfaces.

## 5. Do-not, reasons and exceptions

- Do not touch the sentinel instruction "Keep the `[[BODY_LINK_HOST]]` sentinel" — it matches `link_sentinel_changed`, which is a count compare.
- Do not weaken the title rule to "titles may be edited" — the global SKILL.md rule "Titles are never edited" stays stricter and unchanged; this line only stops claiming byte identity for a parsed-value compare (G12).
- Do not touch `direction.section_intents`, `content-review`, `topic_facts`, `topic_bindings` or the re-entry paragraph — `direction-instructions.test.ts` and `topic-fact-docs.test.ts` require them.
- Do not touch any other file — other units own them.
- Do not write or edit any test — planned tests are A's.
- A requirement that conflicts with the file as found returns a mismatch naming the conflict and the smallest correction, instead of an improvised change.

## 6. Ordered steps

1. Read the file and `satelliteBody`/`satellitePage` in the checker; confirm the wording matches what is compared. (~2 files, under 10 turns)
2. Apply the two edits per section 2.
3. `git diff` the file: only the two named lines changed.
4. `bun install` in the worktree (locked: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`) — `direction-instructions.test.ts` imports `js-yaml`/`ajv` transitively.
5. Run the targeted commands in section 7.
6. Commit only `satellite.md` with a conventional `docs(write-review-copy):` message; return the commit id.

## 7. Commands

Targeted checks for this unit:

```bash
cd /home/ivan/.akrogon/worktrees/framework/review-promise-alignment-u2 && akrogon run-check --name u2-topic-facts -- bun test --isolate ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts
cd /home/ivan/.akrogon/worktrees/framework/review-promise-alignment-u2 && akrogon run-check --name u2-direction -- bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts
```

## 8. Done-when, evidence and report

Both criteria land, `git diff` shows only the two lines changed, both section-7 commands are green, and the worktree is clean after the commit. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
