# Brief 5 — U5: audit position rule for excluding windows, docs, fixture scenarios

## 1. Goal

Land plan decisions D8, D10 (script half) for leaf `ranked-window-assignment`: `check-link-payload`'s rank placement accepts a client anchor in body prose when the printed window excludes the client's rank, while still failing footer/in-list placements. Owned path:

- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` (`evaluateClientLinkPlan`)

Doc updates (`check-link-payload.md`, `SKILL.md`) belong to a sibling unit in this wave — do not touch them. `test/run-fixtures.ts` is already committed by A (no edit needed; it carries the two new scenarios).

The committed additions to `link-payload-core.test.ts` and `run-fixtures.ts` must pass unchanged.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/test-audit-satellite-network/test/link-payload-core.test.ts` is fully green.
2. `bun test ./.claude/skills/test-audit-satellite-network/test/one-network-audit-e2e.test.ts -t 'rank placement fails when the anchor lands in a footer'` is green.
3. `bun test ./.claude/skills/test-audit-satellite-network/test/one-network-audit-e2e.test.ts -t 'rank placement fails when the anchor lands in the list'` is green.
4. No test-file edits; no doc edits (sibling unit owns them).

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/test/link-payload-core.test.ts` — new "excluded-window prose acceptance" describe; `rankPlan`/`withRank`/`outsideEntry`/`findings` helpers. `run-fixtures.ts` — `rank-excludes-prose`/`rank-excludes-footer` scenarios, `topnRow` `providers` field, `clientLinkPassCase`/`clientLinkFailureCase`.
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — `AuditPlan` (`rank_topn_slug`), `evaluateClientLinkPlan`, `plannedRankRoute`, `rankedListItems` use, `placementResult`, `descendsFrom`, `hasExpectedClass`.
- `.claude/skills/_shared/libraries/ranked-list.ts` — `rankedListItems` contract (`start`, `items`).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

`link-payload-core.ts` — the rank leg of `placementHolds` in `evaluateClientLinkPlan` is the IIFE computing `k = rankRow.providers.indexOf(plannedLink.anchor_text) + 1` then requiring `isDescendant(anchor, item.el)`. Change it to:

- `k <= 0` → false (unchanged).
- `ranked = rankedListItems(root, rankRow.providers)`; when `ranked === null` keep today's outcome (`item === undefined` → false → `position_mismatch`)? Read the current expression: `ranked?.items[k - ranked.start]` undefined → false. `ranked === null` → undefined → false → `position_mismatch`. Keep that.
- `ranked` non-null and `k` inside `[ranked.start, ranked.start + ranked.items.length)` → same as today: `isDescendant(anchor, ranked.items[k - ranked.start].el)`.
- `ranked` non-null and `k` OUTSIDE the printed run → placement holds iff `anchor.closest('ol') === null && anchor.closest('footer') === null`. (No label clause: `LinkPlan` carries no label field; the labeled-paragraph requirement is enforced writer-side by `checkRankedList`, which is a different unit's contract.)

`LinkPlan` interface: unchanged — no `rank_label`.

`run-fixtures.ts`: already extended (committed) — do not touch unless a scenario is genuinely mis-shaped; a mis-shaped scenario is a locked-test mismatch, return it.

## 5. Do-not, reasons and exceptions

- Do not edit test files: locked.
- Do not change the footer/home/extra-anchor rules.
- Do not accept footer or in-list anchors for excluded windows — those keep failing (the `rank-excludes-footer` case is a fail-as-control).
- Do not invent a `link-rank-windows.json` reader in `link-payload-core.ts`: the position rule derives from the rendered list vs the dossier rank (D8); the artifact file is for operators.
- Restating: scope and interface changes need a revised brief from A; a locked test that cannot pass returns as a mismatch.

## 6. Ordered steps

1. Read the new test code and current `evaluateClientLinkPlan`. (~6 files, ~20 turns)
2. Implement the excluded-window prose acceptance in `evaluateClientLinkPlan` (position-only: outside `ol` and `footer`).
3. Run §7 test commands; iterate.
4. `bun install --frozen-lockfile --backend=copyfile` if needed; commit the script.

## 7. Commands

```
bun test ./.claude/skills/test-audit-satellite-network/test/link-payload-core.test.ts
bun test ./.claude/skills/test-audit-satellite-network/test/one-network-audit-e2e.test.ts
```

Keep output only through `akrogon run-check --name u5 -- <cmd>` and cite the printed `check u5: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when §7 commands are green, `link-payload-core.ts` is the only change, and the commit has no test-file changes (run-fixtures.ts is already committed; if you must touch it, that is a mismatch — return it instead).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
