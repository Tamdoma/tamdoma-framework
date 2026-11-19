# Brief 2: contract text in contracts.md (U2)

## 1. Goal

`.claude/skills/arch-create-ia/kit/contracts.md` states when `/` may hold one office's landing page on a multi-office site, the Handoff Notes Decisions line that records it, and that `/`'s keyword is that office's landing cell. Plan decision D4.

## 2. Numbered acceptance criteria

1. In Patterns per Scope, **Local**, the landing bullet says: on a site with more than one office city, `/` holds one office's landing page only when that office's live landing URL in the business records is `/` or an operator record says so (for example `goals/homepage-*.md`). The other offices keep their live URL, else `/locations/<city-slug>`.
2. The same place says the IA names that office and the source in Handoff Notes **Decisions**, with one example line marked as an example, not a required spelling (copy the style of the existing "Example Decisions line" at the Kept row under Worked Examples).
3. Keyword Cells says: when `/` is also an office's landing page, it holds the landing cell, the homepage term plus that office's city.
4. Nothing else in the file changes. The reviewing seat reads these lines. There is no test.

## 3. Read-first list

- `.claude/skills/arch-create-ia/kit/contracts.md:83-90` (Patterns per Scope, Local), `:110-131` (Worked Examples, the Kept-row example line), `:228-234` (Keyword Cells).
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md:22-33` for context only. Do not edit it.
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- File: `.claude/skills/arch-create-ia/kit/contracts.md`, two places only.
- Line 86 now reads: "An office landing page keeps the live URL the business records list, else `/locations/<city-slug>`. A single-city site uses `/` as its landing page." Extend this bullet, or add one bullet right after it, for criteria 1 and 2.
- Line 230 now reads: "`/` holds `phrases.yaml` `homepage.term`." Add the criterion 3 rule beside it.
- Background: decision from Tamdoma/tamdoma-framework#704. On Buffalo, `/` is the Buffalo office landing and there is no separate `/locations/buffalo-ny`. The check accepts `home` + exactly one `city/*` on `/` with role `gbp_landing_page`. Whether `/` should hold an office landing is the model's planning choice. No script checks it.
- Owned path: `.claude/skills/arch-create-ia/kit/contracts.md`. Shared test resource: none. Must land first: none.
- Worktree: `/home/ivan/.akrogon/worktrees/framework/multi-office-home-u2`, created at `f874bcf9ac024876a56ef4c9b70fe6546155b3cc`.

## 5. Do-not, reasons and exceptions

- Do not edit `local-pages.md`, the service-area template or any other doc. Plan D5 keeps `contracts.md` the one home of the rule, so duplicate text cannot drift.
- Do not mention service-route merges (`service/<s>` + `city/buffalo/<s>`). They stay refused and are the operator's call (plan D8).
- Do not state that a script checks the business records or the operator record. No such gate exists (plan D7).
- Do not edit any script or test. Unit 1 owns `ia-plan.ts`. Tests are A's.
- Keep the existing doc style: short plain sentences, no em-dash chains, current state only, no history.
- Never run any `git stash` subcommand. Every worktree shares one stash. To set work aside, make a WIP commit, and before returning `git reset --soft f874bcf9ac024876a56ef4c9b70fe6546155b3cc` and make the one returned commit.
- Never stop a process by command-line pattern. Use `akrogon stop-run <run-id>`.

Reasons restated: one rule home prevents drift, service merges and script gates are out of scope by plan, scripts and tests belong to unit 1 and A, and the stash is shared. Return a mismatch with evidence instead of widening scope. Only a revised brief from A authorizes more.

## 6. Ordered steps

1. Edit the Local landing bullet (criteria 1, 2).
2. Edit Keyword Cells (criterion 3).
3. Run `git --no-pager diff` and confirm only those two places changed (criterion 4).
4. Commit once: `docs(arch-create-ia): / may hold one office landing on a multi-office site`. No co-author line.

Advisory size: 1 file, under 5 turns.

## 7. Commands

No targeted test. Run `akrogon run-check --name u2-diff -- git --no-pager diff --stat HEAD~1` after the commit to show the one-file change.

## 8. Done-when, evidence and report

Done when criteria 1 to 4 hold in one commit. Paste the final text of both edited places. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
