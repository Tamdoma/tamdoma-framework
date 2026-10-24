# Sub-brief 3 — ranked-list-rule U2: assembly ranked-list check on the planned top-N page

> Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

Worktree: /home/ivan/.akrogon/worktrees/framework/ranked-list-rule-u2

## 1. Goal

Add the ranked-list check to `assemble-page.ts` (plan D3): on the planned rank page only, after a successful client-link injection, render the injected body and apply the shared finder; emit a `links` finding when the ranked-list section or its first-item client link is absent.

## 2. Acceptance criteria

- Inside `assemble()`'s `swaps.length === 0` branch, when `effectiveLink !== undefined` AND the injection result's `refusal === null` AND `brief.page_kind === 'topn_list'` AND `slug === brief.planned_topn_slug`: render the injected body with `new MarkdownIt({ html: false, linkify: false })`, parse with `node-html-parser` `parse`, call `firstRankedListItem`.
- `firstRankedListItem` returns null → `addFinding('links', 0, 'ranked_list_section_missing')`.
- Item found but no `<a>` descendant whose `href` normalizes (via `new URL(...).href`) to `effectiveLink.url` → `addFinding('links', 0, 'ranked_list_first_item_not_client: ' + effectiveLink.url)`. Use `URL.canParse` before `new URL` on the rendered href.
- To know `refusal === null`, capture the `finalBodyFor(planPage, sessionBody, swaps.length > 0)` return value (its `.refusal` and `.body`) in locals before the findings gate — the existing `try { const result = finalBodyFor(...) ... }` structure is refactored minimally so the result stays in scope for the check. On refusal the check is skipped.
- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — the committed `ranked-list rule on the planned top-N page` describe must be fully green (do not touch it); the whole file stays green.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — the `finalBodyFor` call (~line 415), the `swaps.length === 0` block (~line 428), the `findings.length > 0` gate after it, imports at top.
- `.claude/skills/_shared/libraries/ranked-list.ts` — the finder (landed in the lane; importable here as `../_shared/libraries/ranked-list`... NO: `assemble-page.ts` is at `.claude/skills/write-satellite-content/scripts/`, so the correct relative specifier is `../../_shared/libraries/ranked-list`? — verify: `scripts/` → up to `write-satellite-content/` → up to `skills/` → `_shared/libraries/ranked-list`. So `../../_shared/libraries/ranked-list`.)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` line 5 — the repo's `import MarkdownIt ... from 'markdown-it'` spelling to copy.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — how `firstRankedListItem` is used.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `assemble-page.ts` imports: `import MarkdownIt from 'markdown-it';`, `import { parse } from 'node-html-parser';`, `import { firstRankedListItem } from '../../_shared/libraries/ranked-list';`.
- Keep the check one small block inside `if (swaps.length === 0) { ... }`, after the existing `body_link_sentinel_leftover` check, before `if (findings.length > 0) return emitFindings();`. Render `linkedBody` (the injected body) — the same body `finalBody` holds.
- Owned path: `assemble-page.ts` only. Requires U1's module (already landed at your HEAD).

## 5. Do-not, reasons and exceptions

- Do NOT edit `assemble-page.test.ts` or any test — committed planned tests; a test that stays red once your code is correct is a mismatch returned to me.
- Do NOT change `finalBodyFor`'s contract, `injectClientLink`, finding codes other than the two named, or behavior on non-planned/swap/refused paths — the gate conditions are the locked design.
- Do NOT render the page file or the session body — the check runs on the injected body only.
- Do NOT add the check for other page kinds or make heading/link comparison configurable.
- Exception to every exclusion: a revised brief from A authorizing the change.

## 6. Ordered steps

Advisory: 1 file, under 10 turns.

1. Read `assemble-page.ts` ~line 395-445 and its imports; read `ranked-list.ts`.
2. Refactor the `finalBodyFor` call minimally: keep `const result = finalBodyFor(...)` inside `try` but assign `refusal`/`body` to outer `let` locals (e.g. `injectionRefusal`, `linkedBody`), preserving today's `no_natural_host` finding and `finalBody` assignment.
3. Add the three imports at top.
4. Inside `swaps.length === 0`, after the sentinel-leftover check, add the guarded ranked-list block per section 2.
5. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent.
6. Run the command in section 7; the whole file must be green.
7. `git add` the file, commit (`feat: assembly ranked-list check on planned top-N page (ranked-list-rule U2)`), return the commit ID.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>` from your worktree, cite the printed check line:

- `akrogon run-check --name 'assemble-page-tests' -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`

## 8. Done-when, evidence and report

The full assemble-page test file green including the `ranked-list rule` describe; exit-0 check line cited; no other file touched.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
