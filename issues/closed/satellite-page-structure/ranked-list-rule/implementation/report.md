# Implementation report: ranked-list-rule

Base: `a66a2ff9ec711419565eec9f9e3231fe7c995a12` (origin/main, unchanged by refresh — fetch/rebase was a no-op).
Committed head: `daca29297` (U3 commit amended for the `Test-Change:` trailer on `one-client-link-e2e-runner.ts`; the normalization fix re-cherry-picked on top — `73cc43bf0` became `daca29297`).
Delegated run: W1 = U1 + U4, W2 = U2 + U3, one worker each, all landed via cherry-pick; every worker worktree removed.

## Changed files and reasons

| Commit | Files | Reason |
|---|---|---|
| `979a13d93` (plan.synthesis) | `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` (new), `.claude/skills/write-satellite-content/test/assemble-page.test.ts` (new describe) | planned criterion tests, shown red before product code (`Test-Change` trailer on the existing-file change) |
| `a1659cf49` (U1) | `.claude/skills/_shared/libraries/ranked-list.ts` (new), `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` | shared finder module; audit imports `firstRankedListItem`, walk moved verbatim |
| `1289180b5` (U4) | `page-kind-topn_list.md`, `repair-links.md` | heading-rule sentence + two finding fixes |
| `d9c4c1719` (U2) | `.claude/skills/write-satellite-content/scripts/assemble-page.ts` | guarded ranked-list check after injection |
| `20d09ad21` (U3) | `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` | inline walk → shared finder via dynamic import (`Test-Change` trailer) |
| `daca29297` (A repair) | `.claude/skills/write-satellite-content/scripts/assemble-page.ts` | planned URL normalized through `new URL(...).href` to match the audit's `link_target_mismatch` semantics — U2 compared normalized href to raw `effectiveLink.url`, which would falsely flag a planned URL like `https://x.example` (no trailing slash) |

## Criterion proofs (ran on `73cc43bf0`; tree-identical re-commit `daca29297`, verify receipt `8ed7602f` reused — same tree hash `2f27ba39`)

| Criterion | Command | Result | Log |
|---|---|---|---|
| 1: assembly fails/passes on ranked-list shapes; skips | `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | 58 pass / 0 fail, incl. all 9 `ranked-list rule` cases (4 findings, 5 pass/skip guards) | `check c1-assemble-page: 0 implementation/check-c1-assemble-page-1792618463616-3313501.log` |
| 2: shared finder accepts/rejects as the audit did; audit fixtures unchanged | `bun test ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts`; `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | 10/10 pass; fixtures all PASS | `check c2-ranked-list-unit: 0 implementation/check-c2-ranked-list-unit-1792618465390-3313716.log`; `check c2-audit-fixtures: 0 implementation/check-c2-audit-fixtures-1792618526936-3313783.log` |
| 3: e2e runner uses shared finder, still passes | `bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` | 1 pass / 0 fail, ~10.6s (wall time recorded) | `check c3-one-client-link-e2e: 0 implementation/check-c3-one-client-link-e2e-1792618539046-3327259.log` |
| 4: template sentence + repair fix line | report quotes (below) | both landed verbatim in `1289180b5` | — |

Criterion 4 verbatim:

- `page-kind-topn_list.md` step 3: `Give the section a \`##\` heading that ends in the words "ranked list"; assembly and the audit locate the ranked list by that heading.`
- `repair-links.md` `unsourced_number` line: `` `ranked_list_section_missing` (add or repair the `##` heading ending in "ranked list" directly above the numbered list, with no other `##` between them), `ranked_list_first_item_not_client` (the planned client link belongs in item 1 of that numbered list — move it there via `[[BODY_LINK_HOST]]` or the item order) ``

## checks

`akrogon verify`: `verify cheap: 0`, leaf green — `implementation/check-cheap-1792618579041-3332227.log`; re-verified on `daca29297` via receipt reuse `8ed7602f` (tree `2f27ba39`).

## Worker returns

- U1 `sa-1` commit `c1908582` → cherry-picked `a1659cf49`; `ranked-list-unit` 10/10, `audit-fixtures` exit 0.
- U4 `sa-2` commit `084c6be3` → cherry-picked `1289180b5`; doc-only, verbatim lines above.
- U2 `sa-3` commit `22c23695` → cherry-picked `d9c4c1719`; `assemble-page-tests` 58/58.
- U3 `sa-4` commit `4136d88c` → cherry-picked as `20d09ad21` (amended with the `Test-Change` trailer); `one-client-link-e2e` exit 0.

## Docs affected

Two agent-facing files changed (`page-kind-topn_list.md`, `repair-links.md`), per plan. No human doc, SKILL.md, or quickref change needed.

## Known limitations / unverified criteria

- None. All four done-criteria proven above.
- The check renders the injected body with the renderer's base markdown-it options (`html: false, linkify: false`), not the carrier-class rules — structural agreement is unaffected (finder reads tags/siblings only) and `bodyAsCards` sibling grouping is pinned by `render-page.test.ts`.
