# Worker brief 1: quickref Writing brief reader-focus rule

Worktree: /home/ivan/.akrogon/worktrees/framework/reader-focused-copy-u1

## 1. Goal

Plan decision D1: replace the retired gap tail in `kit/quickref.md` "Writing brief" with the two canonical reader-focus bullets. Done-criteria 1 and 2 (writer + reviewer reach the same rule through this section).

## 2. Numbered acceptance criteria

1. `.claude/skills/write-satellite-content/kit/quickref.md`, inside `## Writing brief`, carries these two bullets verbatim (exact text):

   - `- Body copy talks to the reader about the topic; it never narrates the writer's drafting inputs, missing sources or drafting constraints. Source attribution, a ranking or review method the reader needs, and the about page's research coverage stay allowed.`
   - `- A point the facts do not back is left out rather than explained.`

2. The facts bullet keeps its prohibition half `Anything those facts do not back is never stated as fact: no general claims about causes, risks, outcomes, costs, timelines or rules.` and drops the tail `Write it as what the author did (from `supplied_facts`) or as something the reader should check or ask.`

3. The new bullets sit after the facts bullet and before the `topic_facts` bullet. Every other line in the section is unchanged.

The planned test `.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` is already committed and is A's proof; a worker writes and edits no test — a planned test that is wrong or stays red once your edit is correct is a mismatch, not a test fix.

## 3. Read-first

- `.claude/skills/write-satellite-content/kit/quickref.md` lines 32-45 (the Writing brief section)
- `.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` (the committed agreement tests; read the first describe block to see exactly what is asserted)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file: `.claude/skills/write-satellite-content/kit/quickref.md`. Markdown edit only; no code, no interfaces. Owned path for this unit: that one file. No prerequisites, no shared test resource. Sibling units edit other files in the same wave.

## 5. Do-not, reasons and exceptions

- Do not restate the rule in other files: quickref is the single source; consumers either reference it or carry these exact lines per the plan. Exception: a revised brief from A.
- Do not touch the `topic_facts`, precedence, or cross-site bullets: they are pinned by `topic-fact-docs.test.ts` and `cross-site-copy-rule.test.ts` verbatim matching. Exception: a revised brief from A.
- Do not edit any test file: tests are A's proof and are locked. Mismatch returns with evidence, never a test fix.
- Do not change `Direction comes from...` or the ordering bullets: criterion 1 locks only the rule text and the gap tail.

Reasons and exceptions restated: scope changes and test edits return a mismatch with evidence to A; only a revised brief authorizes either.

## 6. Ordered steps

1. Read quickref.md lines 30-50. Locate the facts bullet's tail (`Write it as what the author did ...`).
2. Edit: keep `Anything those facts do not back is never stated as fact: no general claims about causes, risks, outcomes, costs, timelines or rules.` ending the bullet with a period, then add the two canonical bullets from section 2 as the next two `- ` lines.
3. Run the verification grep in section 7.
4. Commit only `kit/quickref.md` with message `fix(reader-focused-copy): quickref Writing brief reader-focus rule` and return the commit id.

Advisory size: 1 file, under 5 turns.

## 7. Commands

```bash
grep -n "Body copy talks to the reader\|left out rather than explained\|author did\|check or ask" .claude/skills/write-satellite-content/kit/quickref.md
```

Expected: the two new bullets print; no `author did` or `check or ask` match. Keep output through `akrogon run-check --name u1-quickref -- <cmd>` and cite the `check u1-quickref: <exit> <path>` line it prints.

## 8. Done-when, evidence and report

The two canonical bullets print verbatim, the gap tail is gone, the file is committed, and the commit id is returned with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
