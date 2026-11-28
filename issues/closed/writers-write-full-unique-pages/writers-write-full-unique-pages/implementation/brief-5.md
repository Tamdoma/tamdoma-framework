# Brief 5: U5 writer-brief repair for review-B F1 and F2

## 1. Goal

Make writer-brief state the two rules the recorded writer missed, so the next capture can redo the choices. Review-B F1 (an unconfirmed timing detail written into the copy) and F2 (town pages repeat the parent pitch, shared passages without the parent link, an untied area row). Plan Implementation notes 2026-11-25 check.fix.

## 2. Numbered acceptance criteria

1. writer-brief § 5 "What a record is" paragraph gains this sentence after "A record backs what it says and what follows from it for certain.": "It backs only the detail it states: when it leaves part of a detail open (same day as what, how soon, how often), the copy leaves that part out, and a detail named under Open as needing confirmation never stands in the copy."
2. writer-brief § 4 "Town pages" paragraph:
   - After "and lead with it.", add: "The hero's hook and value proposition are about this place and do not restate the parent page's pitch."
   - After the sentence ending "carries the `parent_route` link.", add: "The business's own offer (its process, staff and terms) is shared material, since it is equally true on every town page. Every section that holds shared material carries the `parent_route` link in it."
   - After "Quote a customer only when the quote names this place or is in `inputs.reviews`.", add: "An area row that names the place but says nothing about this page's problem or this work is not own material: leave it out under § 5's #724 rule."
3. No other line of writer-brief changes. The "Area rows tie to the page topic (lock #724)" paragraph stays byte-identical.
4. The section 7 commands pass, the render showing the new sentences.

## 3. Read-first list

- `.claude/skills/write-content/libraries/writer-brief.md` §§ 4-5.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/write-content/libraries/writer-brief.md` only. No shared test resource. Lands first: nothing (A's lane head). Worktree created at: `361e5abb2f0f6cf23b237c6994bbbd504defa5b3` (`/home/ivan/.akrogon/worktrees/framework/writers-write-full-unique-pages-u5`).

## 5. Do-not, reasons and exceptions

- Do not reword any existing sentence. Reason: T1, T2, the town rule and #724 are locked text. Exception: none.
- Do not edit any test, fixture or recording. Reason: tests are locked, and A re-records the capture.
- Never run any `git stash` subcommand. Reason: worktrees share one stash. To set work aside make a WIP commit, and before returning `git reset --soft <creation commit>` and make one unit commit.
- Return a mismatch with evidence instead of changing scope. Exception: a revised brief from A.

## 6. Ordered steps

1. Install: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Add the four insertions (criteria 1-3).
3. Run section 7.
4. One commit: `docs(writer-brief): unstated details stay out, town pages lead with their own material`. No co-author line.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `akrogon run-check --name u5-text-tests -- bun test ./.claude/hooks/tests/website-writer-context.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/page-data-guidance.test.ts ./.claude/hooks/tests/repair-rule-text.test.ts`
- `akrogon run-check --name u5-render -- bun .claude/skills/_shared/scripts/inject-context.ts write-batch /home/ivan/Work/infra/tamdoma/framework/issues/open/writers-write-full-unique-pages/writers-write-full-unique-pages/implementation/renders/service-page.json`

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and one commit holds the change. Cite each `check <label>: <exit> <path>` line; read logs with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
