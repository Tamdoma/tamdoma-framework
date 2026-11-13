# Sub-brief 4 (unit U4): writer and repair subroutine route rule

Worktree: `/home/ivan/.akrogon/worktrees/framework/satellite-body-routes-u3` (detached at `ea130341d9`). Edit only this worktree.

## 1. Goal

Plan decision D7 in `plan.md`. Leaf criterion 7: every subroutine that tells a writer or repair worker how to write body links states the copy-exact rule, once, in the same words.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` — the `internal link route rule` describe passes:
   - every `subroutines/targeted/page-kind-*.md`, `subroutines/targeted/repair-links.md` and `subroutines/shared/repair-page-procedure.md` contains the literal string `copy a \`url_path\` from the brief's \`routes\` list exactly` (the test constant `ROUTE_RULE`);
   - an `article` batch context contains it; a `dilutor_choice` batch context does not.
2. The whole test file passes — including the byte-for-byte base-context describe, which must stay green: the rule text appears only inside the subroutine files, never in `kit/quickref.md`, handoff docs, or `context-build.ts` generated text.

## 3. Read-first list

- `/.pi/agent/skills/implement-issue/ponytail.md`
- `plan.md` in the leaf folder (D7).
- `.claude/skills/write-satellite-content/subroutines/targeted/` — the 15 `page-kind-*.md` files; each has a link/internal-links duty block to extend, not a new section.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md`.
- `.claude/skills/write-satellite-content/subroutines/shared/repair-page-procedure.md`.
- `.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` — the new `internal link route rule` describe at file end for the exact assertion.

## 4. Change list and needed interfaces

Add this exact line, once per file, inside each file's existing body-link/internal-link guidance block (same paragraph as the existing link duty, not a new heading):

`Internal body links copy a \`url_path\` from the brief's \`routes\` list exactly — no added trailing slash, no different spelling.`

Files (17):
- `subroutines/targeted/page-kind-home.md`, `page-kind-service.md`, `page-kind-service_city.md`, `page-kind-about.md`, `page-kind-contact.md`, `page-kind-blog_post.md`, `page-kind-topn_list.md`, `page-kind-provider_review.md`, `page-kind-comparison.md`, `page-kind-article.md`, `page-kind-topic_hub.md`, `page-kind-question_detail.md`, `page-kind-topic_cluster.md`, `page-kind-geo_cluster.md`, `page-kind-thank_you.md`
- `subroutines/targeted/repair-links.md`
- `subroutines/shared/repair-page-procedure.md`

If a listed file has no link-guidance block (e.g. a kind that never writes links), that is a mismatch — return it with the file name instead of forcing the line in. If a file's existing guidance already states a different linking rule, place this line beside it, not replacing it, unless they contradict — contradiction is a mismatch.

Owns: the 17 subroutine files only. No test edits; no code edits.

## 5. Do-not, reasons and exceptions

- Do not edit `kit/quickref.md`, handoff docs, `context-build.ts`, or any test. Reason: the byte-for-byte base-context test must stay green — the rule reaches contexts only through the subroutine files; exception: none.
- Do not paraphrase — the test asserts the literal `ROUTE_RULE` substring. Reason: one rule, one wording; exception: none.
- Do not add the line twice per file or restate it in a second block. Reason: once-ness is asserted indirectly through clean contexts; exception: none.
- Do not touch `dilutor_choice` docs, chrome/display docs, or the citation rule. Reason: those writers hold no body links; exception: none.
- Mismatch rule: a kind without body links or a contradicting existing rule returns as mismatch with evidence. Exception: a revised brief from A.
- Restated: subroutine files only, literal line once each, mismatch beats improvisation.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. For each of the 15 page-kind files: find the link-duty block, add the line once.
3. Same for `repair-links.md` and `repair-page-procedure.md`.
4. Run the §7 command via `akrogon run-check`; iterate until green.
5. Commit once on the detached HEAD: `docs(satellite-body-routes): copy-exact route rule in writer subroutines`.

Advisory size: 17 files, under 30 turns (edits are one line each; most turns are reads).

## 7. Commands

- `akrogon run-check --name u4-context -- bun test --isolate ./.claude/skills/write-satellite-content/test/writer-contract-context.test.ts`

Run from the worktree root; cite the printed `check <name>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when §7 passes with the pasted `check` line and your commit exists. Report the commit id, which files received the line (or which returned a mismatch), and these fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
