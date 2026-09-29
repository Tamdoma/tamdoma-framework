# Brief U1: canonical heading match + renderer-backed rank fixtures

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/ranked-list-heading-u1` (this brief's cwd; edit code only here, never under `issues/`).

## 1. Goal

Fix `firstRankedListItem` so rank-placement audits pass on real renderer output (plan D1, D2), and convert all rank fixtures to renderer-produced HTML (plan D3, D4, D5).

## 2. Numbered acceptance criteria

- C1: `firstRankedListItem` locates the ranked section when the h2 reads `Ranked list` (human heading real renders emit). Fail-first: before the fix, a renderer-produced page with `## Ranked list` markdown and the client anchor in the first `<li>` fails with `position_mismatch`; after the fix it passes.
- C2: The same page with the anchor in the second `<li>` still fails with `position_mismatch`.
- C3: No hand-written `<h2>` remains in any rank scenario in `run-fixtures.ts`; all ranked-section HTML comes from `markdownBodyToHtml`. One scenario keeps the literal `## ranked-list` markdown heading (renderer-produced) for backward compatibility.
- C4: `bun run test:audit-satellite-network` passes.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` lines ~806-839 (`firstRankedListItem`, `firstListItem`, `isDescendant`)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` lines ~778-895 (`makeRankLinkSite`, `clientLinkSuccessCase`-area line ~838, `clientLinkFailureCase`)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` lines ~60-149 (`createMarkdown`, `markdownBodyToHtml`, `parseBodyBlocks` section-id normalization line ~133)
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` lines ~213-219 (`plannedLinkBlock`, the rank markdown-link shape to copy)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only on a gap.

## 4. Change list and needed interfaces

Owns (only files this unit edits):

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: replace the literal predicate `element.text.trim() === 'ranked-list'` with a canonical comparison. Canonical form, copied from the renderer's own derivation: `text.toLowerCase().match(/[a-z0-9]+/g)?.join('-') ?? ''`, compared to `'ranked-list'`. Keep the function private, keep traversal and all findings/reasons unchanged.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: import `markdownBodyToHtml` from `../../dev-render-satellite/scripts/render-page`; add one helper that takes markdown and returns the `<main>`-wrapped body HTML (renderer output wrapped in `<main>...</main>`); rewrite `makeRankLinkSite` so every scenario's ranked section (and the `unranked-list` `<ul>` case) is produced from markdown through that helper. Client links in markdown use `[Client Co](https://client.example/)`. No raw HTML inside the markdown. The outer `<html><head>...` dist shell stays hand-written (page shell, not section content).

No prerequisites (single unit). No new interfaces or signatures. No shared test resource beyond the repo's bun dependencies (run `bun install` in the worktree before tests if needed).

## 5. Do-not, reasons and exceptions

- Do not change the renderer, freeze a new version, or touch `renderers/`. Reason: design exclusion; the audit adapts to renderer output, not vice versa. Exception: none.
- Do not change `one-client-link-e2e-runner.ts`, findings, reasons, or any non-rank scenario. Reason: locked scope (plan D6); the runner passes on its own fixtures. Exception: none.
- Do not change scope or an interface on mismatch; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Reason: plan is the contract. Exception: a revised brief from B authorizing the change.
- Restated: no renderer edits (design exclusion), no runner/scope edits (locked scope), mismatches return to B (plan is contract) unless B revises this brief.

## 6. Ordered steps

1. In `run-fixtures.ts`: add the import and helper, convert the `clean` and `second-item` scenarios to `## Ranked list` markdown through `markdownBodyToHtml` (C1, C2, C3). Run `bun run test:audit-satellite-network`; expect red: clean fails `position_mismatch`. Paste this fail-first evidence.
2. In `audit-core.ts`: apply the canonical-heading predicate (C1, C2). Rerun; expect green.
3. Convert the remaining rank scenarios (`link-missing`, `extra-route-link`, `text-mismatch`, `extra-item-link`, `unranked-list`) to renderer-produced HTML; author one scenario with literal `## ranked-list` markdown (C3). Rerun; expect green.
4. Run the section 7 commands. Commit only the two owned files on the detached worktree.

Advisory size: 2 files, under 8 turns.

## 7. Commands

- Primary (changed-area evidence, run for red and green): `bun run test:audit-satellite-network`
- Resolved `test_changed` with supplied base: `AKROGON_BASE=8b0a2b85dd9cd59e0245169033a0cdb495c8e67b bun run hooks:parity && bun run contracts:verify`
- Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when C1-C4 hold, both owned files are committed in the worktree, and the return includes pasted red then green output plus the commit ID. Reread this section and fill its report before returning.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
