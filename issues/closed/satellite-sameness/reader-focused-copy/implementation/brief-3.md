# Worker brief 3: thank_you mandate drop + about research-line framing

Worktree: /home/ivan/.akrogon/worktrees/framework/reader-focused-copy-u3

## 1. Goal

Plan decisions D5 and D6: `page-kind-thank_you.md` drops the sent-or-stored mandate while keeping its Validation ban, and `page-kind-about.md` keeps `how it researches` required with reader-facing framing consistent with the reader-focus rule. Done-criteria 4 and 5.

## 2. Numbered acceptance criteria

1. `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md`: the `the confirmation` bullet no longer carries `and state that nothing was sent or stored`. The file contains no `sent or stored` anywhere. Validation still contains verbatim `The confirmation claims no delivery, receipt, or reading, and names no email, phone, or address.` and the parts `the confirmation`/`the onward reading` stay required in the `required_sections` input line and the "Cover these parts" list.

   The confirmation bullet's remaining text keeps `acknowledge the page as the end of the contact path` and `voiced by `editorial_identity.voice`; write this page's copy fresh for this site, never reusing another site's thank-you wording.`

2. `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md`: the `how it researches` part stays in `required_sections` and in the "Cover these parts" list; its line keeps naming `editorial_identity.research_method` and gains reader-facing framing (e.g. `as how the site researches its coverage, in terms a reader of the page needs`), so the content-review editor applying the reader-focus rule does not strip it. `required_sections` keeps all six current parts; `optional_sections` is untouched.

The planned test `reader-focused-copy.test.ts` third describe block is A's proof; a worker writes and edits no test — a planned test red or wrong once your edits are correct returns a mismatch, never a test fix.

## 3. Read-first

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md` (whole file, ~40 lines)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` (whole file, ~50 lines)
- `.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` (the `page-kind instruction changes` describe block — read the exact assertions)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (two files): `page-kind-thank_you.md` (one clause deletion), `page-kind-about.md` (one clause addition). No code or interfaces. Sibling units edit `quickref.md`, `cross-site-copy-rule.md`, `verify.md`, `repair-paragraphs.md` in the same wave.

Fixed strings other tests pin: `PART_LABELS` in `scripts/page-kind-parts.ts` requires `the confirmation` and `the onward reading` backticked in the thank_you file and `how it researches` backticked in the about file; `direction-instructions.test.ts` requires `required_sections`, `dilutor_link_count`, `[[BODY_LINK_HOST]]` (about only) tokens and no order prescriptions.

## 5. Do-not, reasons and exceptions

- Do not remove the Validation delivery ban: criterion 4 locks it staying.
- Do not change `required_sections`/`optional_sections` lists, `PART_LABELS` names, or the anatomy fixture: a section rename breaks `page-kind-parts.ts` consumers and is out of scope.
- Do not reword any line beyond the two named clauses: `direction-instructions.test.ts` and `topic-fact-docs.test.ts` scan these files.
- Do not edit tests: return a mismatch with evidence instead.

Reasons and exceptions restated: scope/interface changes and test edits return a mismatch with evidence to A; only a revised brief authorizes either.

## 6. Ordered steps

1. Read both files plus the test's third describe block.
2. In `page-kind-thank_you.md`, edit the confirmation bullet: remove ` and state that nothing was sent or stored` (mind the comma/and placement so the remaining clause reads grammatically: `acknowledge the page as the end of the contact path, voiced by `editorial_identity.voice`; ...`).
3. In `page-kind-about.md`, edit the `how it researches` part line to keep `state `editorial_identity.research_method` as how the site researches its coverage` and add reader-facing framing consistent with the reader-focus rule.
4. Run the section-7 command.
5. Commit both files in one commit `fix(reader-focused-copy): thank_you sent-or-stored mandate drop, about reader-facing research line` and return the commit id.

Advisory size: 2 files, under 8 turns.

## 7. Commands

```bash
grep -n "sent or stored\|The confirmation claims no delivery\|how it researches\|research_method\|the onward reading" .claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md .claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md && git --no-pager diff --stat
```

Expected: no `sent or stored` hit; the Validation ban, `the onward reading`, `how it researches`, `research_method` and a `reader` mention in the about file all print; the diff touches only the two files. Keep output through `akrogon run-check --name u3-pagekinds -- <cmd>` and cite the `check u3-pagekinds: <exit> <path>` line.

## 8. Done-when, evidence and report

The mandate is gone, the Validation ban and both required parts stand, the about line carries reader-facing research framing, one commit containing exactly the two files is returned, and the commit id plus pasted command results are reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
