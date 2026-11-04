# Sub-brief 3: U3 instruction docs (ranked-list-window)

## 1. Goal

Restate the enforced ranked-list rule in the five instruction files (plan D7): a contiguous run of `ranking.order` starting at any rank, numbered with true ranks (`<ol start>` = the first item's rank), the introduction states the displayed rank range in words, the planned top-N page's run includes the client's item, and the checks find the list as the one `<ol>` whose items name providers of `ranking.order` — no heading ending is required.

## 2. Numbered acceptance criteria

1. `cross-site-copy-rule.test.ts` passes whole, including `ranked-list window rule agreement`: no file matches the retired contract (`from rank 1`, "ranked list" ending/section phrasing), `repair-links.md` names `ranked_list_excludes_client` and never `ranked_list_stops_before_client`, `page-kind-topn_list.md` and `page-kind-comparison.md` contain `contiguous run of `ranking.order``, and `check-link-payload.md` mentions `providers` and `start`.
2. Every changed sentence states the rule the checks enforce — read `assemble-page.ts`'s topn_list block and `link-payload-core.ts` before writing (the code on your HEAD already enforces the new rule; read it to keep wording honest).

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u3/.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md`
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u3/.claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md`
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u3/.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md`
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u3/.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u3/.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md`
- `/home/ivan/.akrogon/worktrees/framework/ranked-list-window-u3/.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` (the contract — do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: the five `.md` files above.

- `page-kind-topn_list.md` duty bullet: replace "a contiguous run of `ranking.order` from rank 1, truly numbered" with a run starting at any rank, truly numbered with its true ranks; the introduction states the displayed rank range in words ("third through fifth"); on the planned top-N page the run includes the client's rank. Drop the `##` heading sentence ending in "ranked list" and the "assembly and the audit locate the ranked list by that heading" clause — assembly and the audit locate the one `<ol>` whose items name providers of `ranking.order`. Keep the `[[BODY_LINK_HOST]]` mechanics, the client-item link rule and the blurb rules unchanged.
- `page-kind-comparison.md`: `table a contiguous run of `ranking.order` from rank 1` → the same windowed run (any start, true ranks stated in words).
- `repair-links.md`: reword findings — `ranked_list_section_missing` (the body carries no, or more than one, numbered list whose items name `ranking.order` providers — write exactly one), `ranked_list_numbering` (`<ol start>` equals the first item's rank), `ranked_list_item_wrong_provider` (the item at rank `start+i` names `ranking.order[start+i-1]` — fix order or provider), `ranked_list_extra_item` (the run prints past `ranking.order`'s end), `ranked_list_excludes_client` (the planned page's run must include the client's rank — it replaces `ranked_list_stops_before_client`), `ranked_list_client_link_wrong_item` (unchanged wording).
- `repair-paragraphs.md`: in the `cross_site_heading_repeat` item drop `; a ranked-list section heading keeps its required "ranked list" ending`.
- `check-link-payload.md` step 3 `rank` bullet: the client's `<li>` is its index in the sitemap `providers` row minus the list's `start`, inside the one `<ol>` naming `providers` — no `ranked-list` section wording.

## 5. Do-not, reasons and exceptions

- Do not edit any `.ts`, fixture or test file — reason: docs only; the test file is the contract. Exception: a revised brief from A.
- Do not paraphrase findings so their names change — reason: finding names are the contract the tests assert. Exception: none.
- Do not keep any "ranked list" ending phrasing even as history — reason: the retired contract must not survive anywhere. Exception: none.
- Do not touch `write-satellite-content/SKILL.md` — reason: the plan records it carries no rule statement. Exception: none.
- A planned test red once your docs are correct is a mismatch to return, never a test fix. Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read `assemble-page.ts` topn_list block and `link-payload-core.ts` `evaluateClientLinkPlan` on your HEAD to write the rule as enforced.
2. Edit the five files per section 4.
3. `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — expect all pass.
4. `grep -rn "from rank 1\|ranked list" .claude/skills/write-satellite-content/subroutines/targeted/ .claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` — expect no leftover retired phrasing.
5. Commit the five files. Advisory size: 5 files, under 16 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`
- Output kept via `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Doc-agreement test green, no retired phrasing remains, one commit. Report: changed files and reasons, tests run with pasted results, known limitations, unverified criteria.

Changed files and reasons: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` (duty bullet now a contiguous run of `ranking.order` starting at any rank, `start` equals first entry's rank, intro states the range in words, planned page's run includes the client's rank; heading-ending formula and heading-locator clause dropped for the one-`<ol>`-naming-providers locator; `[[BODY_LINK_HOST]]`, client-link and blurb rules unchanged), `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md` (tables the same windowed run, range stated in words), `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` (findings reworded to the windowed rule: `ranked_list_section_missing`, `ranked_list_numbering`, `ranked_list_item_wrong_provider`, `ranked_list_extra_item`, `ranked_list_excludes_client` replacing `ranked_list_stops_before_client`), `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` (`cross_site_heading_repeat` item: dropped the ranked-list heading-ending clause), `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` (step 3 `rank` bullet: client's `<li>` = its index in the sitemap `providers` row minus `start`, inside the one `<ol>` naming `providers`).
Tests run: `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — 12 pass, 0 fail (`check doc-agreement: 0 .../check-doc-agreement-1793800129824-2741210.log`); `grep -rn "from rank 1\|ranked list"` over the touched dirs — only "Write a ranked list", "lives in the ranked list" and "the same windowed run `the ranked list` defines" remain, naming the concept, not the retired contract (`check retired-phrasing: 0 .../check-retired-phrasing-1793800129797-2741213.log`).
Known limitations: at this HEAD `assemble-page.ts` (topn_list block) and `link-payload-core.ts` still enforce the retired rule (heading locator era: `start !== '1'`, `order[index]`, `ranked_list_stops_before_client`, old `rankedListItems` signatures) — the brief's claim that HEAD code enforces the new rule did not hold; the doc wording states the contract the tests assert and that `_shared/libraries/ranked-list.ts` already carries (one `<ol>` whose items name providers, `start` gives true ranks). Left for the units owning those files.
Unverified criteria: criterion 2 — verified against the shared finder and the brief's rule statement, but not against running assembly/audit code, which still enforces the retired rule on this HEAD (mismatch returned, not fixed, per do-not rules). All other criteria verified.
