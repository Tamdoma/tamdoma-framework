# Worker brief U2: rule and verify docs for the within-site heading floor

## 1. Goal

Update three markdown docs so the shared copy rule covers within-site repetition, verify.md names the new floor and its round bound, and the paragraphs repair subroutine lists the new finding code. Plan decision D7, copied in full in section 4. Leaf brief criterion 5.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` passes in full, including its two new within-site cases (red on your starting base). Do not edit the test file.
2. Every pre-existing case in that file keeps passing — the pins it carries are reproduced in section 4 so you can satisfy them by construction before running.

The test's binding assertions you must satisfy (verbatim reading of the test file):

- `WRITER_RULE_BULLETS` = the `- ` bullet lines of the rule file's `## Rule` section that do NOT contain the string `cross_site_copy_review`. There must be exactly ONE such bullet. Today the Rule section has three bullets: the first (long, starts "No page repeats…") is the writer bullet; the other two contain `cross_site_copy_review` and are judge-facing — keep those two VERBATIM.
- That single writer bullet must contain: `another page, on this site or another network site`; must match /section intent or required fact/; must contain `move`; must match /heading or opening/.
- verify.md must contain `within_site_heading_repeat`, `HALT Protocol`, `cross-site-copy-rule.md`; must NOT contain `per-page` (the literal string anywhere) nor `VERIFY_COPY_REPAIR_LIMIT`; must match /rerun[\s\S]{0,400}within-site floor|within-site floor[\s\S]{0,400}rerun/ (the words `rerun` and `within-site floor` within 400 characters of each other, either order).
- verify.md must NOT contain ANY full line of the rule file's Rule or Exempt sections verbatim (never copy a bullet in).
- repair-paragraphs.md must contain `within_site_heading_repeat` (and keep the codes it already names).
- Every existing rule-file bullet is injected verbatim into the writer context (test 1): each bullet must stay a single `- ` line — when you rewrite the first bullet it must remain ONE line starting `- `, however long.
- quickref.md must keep naming `cross-site-copy-rule.md` and must not restate the writer bullet (you do not edit quickref.md; just do not make the bullet something quickref happens to contain — it does not).

## 3. Read-first list

- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` — the file you edit
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — the file you edit
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — the file you edit
- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — the contract; read the two within-site tests and the four pre-existing agreement tests
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone; another worker edits TypeScript concurrently — you never touch any `.ts` file):
- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md`
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`

Changes, plan decision D7 verbatim:

`cross-site-copy-rule.md` Rule first bullet widened to "another page, on this site or another network site" with the producer sentence folded into the same single bullet ("a section intent or required fact … is a move to make, never wording to reuse as a heading or opening"); the bullet must not contain the string `cross_site_copy_review` (the agreement test's writer-bullet filter). The two `cross_site_copy_review` bullets and every exempt bullet stay verbatim. `verify.md` Purpose and Judge step follow (floor list gains `within_site_heading_repeat`; judgment covers repeated framing within and across sites) and the post-`write-review-copy` rerun text states it rechecks the within-site floor under the shared HALT Protocol round bound with no separate per-page limit — written without the literal string `per-page` (the agreement test pins its absence). `repair-paragraphs.md` lists the new code. `prep.md` is not touched (design Q3.3).

Concrete edits:

1. **cross-site-copy-rule.md** — rewrite ONLY the first bullet of `## Rule`. It currently reads "No page repeats another network site's authored sentence verbatim, and no page repeats framing: … as another site. …". Widen it so the repeat is against another page on this site or another network site — both the verbatim-sentence part and the framing part — and append the producer sentence in the same bullet, e.g. "A section intent or required fact the briefs hand every page is a move to make, never wording to reuse as a heading or opening." The exact words are yours as long as section 2's assertions hold. Keep it ONE `- ` line. Do not touch any other line of the file.
2. **verify.md** — in `## Purpose` or the Judge step's floor sentence (the one listing `cross_site_sentence_repeat`, `cross_site_heading_repeat`, …): the mechanical floor now also reads within-site repeats and emits `within_site_heading_repeat`; the judgment sentence widens from "repeated framing across sites" to repeated framing within a site and across sites. In the `### 4. Rerun` / `### 5. Review-due` area (the post-`write-review-copy` rerun), state that the rerun rechecks the within-site floor, and that floor repairs stay under the shared HALT Protocol round bound — already named in `### 4. Rerun` — with no separate per-page limit, WITHOUT using the literal string `per-page` anywhere (write "no separate page-by-page cap" or similar). The `rerun`/`within-site floor` proximity assertion is satisfied naturally if the sentence mentions both. Keep every other line of verify.md unchanged, and never paste a rule-file bullet line into it.
3. **repair-paragraphs.md** — the code list in the opening paragraph gains `within_site_heading_repeat`. One edit, nothing else.

Commit A created your worktree at: `e95cb0ece3` (the leaf branch head). No chunks from other workers must land first. Shared test resource: none. Consumed output: none. No interface dependency on the other worker — your texts are pinned by the test alone.

## 5. Do-not, reasons and exceptions

- Never edit any test file or any `.ts` file. A red test that stays red once your docs satisfy section 2 is a mismatch you return with evidence, never a test fix. Reason: tests are the orchestrator's contract; the only exception is a revised brief from the orchestrator.
- Never restate a rule-file bullet line in verify.md: the agreement test fails on any verbatim copy, and the design keeps one source of the rule. No exception.
- Never use the literal string `per-page` in verify.md, even inside "no per-page limit" — the test pins its absence. Phrase the same meaning differently. No exception.
- Keep the two `cross_site_copy_review` bullets and all Exempt bullets byte-identical: they are pinned by the injection test and by the design. No exception.
- Do not edit `prep.md` — the producer sentence is deliberately NOT copied there (design Q3.3). Do not edit quickref.md or SKILL.md. No exception.
- Never run `git stash` in any form: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once. No exception.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time, waiting on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line. No exception: no human answers your commands.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief authorizing that change.

## 6. Ordered steps

Advisory size: 3 files, under 12 turns.

1. Run `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` once to see the two red within-site cases (keep output through run-check as section 8 states). No dependency install is needed for markdown edits, but the test imports TS modules — if the run errors on missing modules, first run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` from the worktree root.
2. Edit `cross-site-copy-rule.md` per section 4 item 1.
3. Edit `verify.md` per section 4 item 2.
4. Edit `repair-paragraphs.md` per section 4 item 3.
5. Run the test command until fully green.
6. Commit once (the unit's single returned commit) with message `fix(within-site-heading-floor): widen copy rule and verify docs to the within-site floor` — if you made intermediate WIP commits, `git reset --soft e95cb0ece3` first and commit once.

## 7. Commands

Only this targeted test command, run from the worktree root:
- `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`

Never `akrogon verify`, never the full suite. You keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line it prints.

## 8. Done-when, evidence and report

Done when acceptance criteria 1–2 hold and your single commit carries the diff. Report: the commit ID, the pasted `check` line for the final green run, and the four lines below. Read section 8 again before returning.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
