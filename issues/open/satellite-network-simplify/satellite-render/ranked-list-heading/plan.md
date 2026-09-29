# Plan: ranked-list-heading

Direct synthesis (debate: no). Brief and design agree; no conflict.

## Read-first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (~820-839, `firstRankedListItem`)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (~778-880, `makeRankLinkSite`, `clientLinkFailureCase`)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (`markdownBodyToHtml`, `parseBodyBlocks` section-id normalization :89-149)
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` (rule wording, unchanged)
- `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md` (blocker #9, verified chain)

## Decisions

- D1: Match the ranked section by canonical heading text, not the literal `ranked-list`. Canonical form is the renderer's own section-id derivation (`render-page.ts:133`): lowercase, split on non-alphanumeric runs, join with `-`. `Ranked list` and `ranked-list` both canonicalize to `ranked-list`.
- D2: Change only the heading predicate in `firstRankedListItem`. Traversal (first `<ol>` after the h2 before the next h1/h2, first `<li>`), findings, and reasons stay unchanged per the design interface.
- D3: Rank fixtures produce section HTML through `markdownBodyToHtml` from `dev-render-satellite/scripts/render-page.ts`, the exact function sealed into `renderers/<v>/render.js` (same `heading_open` rule at `render-page.ts:65` and `1.4.0/render.js:17360`). Full frozen-bundle spawn rejected: `render.js` renders whole sites from site roots, while the payload check consumes dist bytes. Precedent: `run-fixtures.ts` already imports `apply-review-repair` from dev-render-satellite.
- D4: Convert every rank scenario in `makeRankLinkSite` (clean plus 6 failure cases) to renderer-produced HTML via one shared helper fed by markdown (`## Ranked list` + ordered list with markdown client link `[text](url)`, the same shape `fixture-ctx.ts` `plannedLinkBlock` emits). Leaving any hand-written `<h2>` keeps the blind spot the brief names.
- D5: Author one scenario's markdown with the literal `## ranked-list` heading (still renderer-produced) to lock in backward compatibility for old dist bytes.
- D6: Out of scope, no change: `one-client-link-e2e-runner.ts` uses the same literal match but runs only against its own `## ranked-list` fixture markdown, which the renderer emits verbatim, so it passes. Owned by a closed leaf; no live-replay impact. No renderer change and no refreeze per design.

## Needed interfaces

- `markdownBodyToHtml(body: string): string` (existing, dev-render-satellite/scripts/render-page.ts).
- Existing test harness `makeRankLinkSite` / `clientLinkFailureCase` / `runPerSite` (existing, run-fixtures.ts).
- No new interfaces, no signature changes, no new scenario names: converted `clean` and `second-item` are the criterion 1/2 proofs.

## Acceptance criteria

- AC1: Renderer-produced page with `site_placement: rank` and the client anchor in the first ranked `<li>` passes the payload check (converted `clean`).
- AC2: Same renderer-produced page with the anchor in the second `<li>` still fails with `position_mismatch` (converted `second-item`).
- AC3: The AC1/AC2 tests use HTML from `markdownBodyToHtml`, with no hand-written `<h2>` in any rank scenario.
- AC4: `bun run test:audit-satellite-network`, `bun run test:satellite-fixture-network`, `bun run hooks:typecheck`, `bun run framework:verify` all pass.

## Checklist

1. `audit-core.ts`: canonicalize h2 text in `firstRankedListItem` (D1, D2) → AC1, AC2.
2. `run-fixtures.ts`: shared renderer-backed helper, convert all rank scenarios, literal-heading scenario kept (D3, D4, D5) → AC3, AC1, AC2.
3. Run the four AC4 commands, record results → AC4.

No agent or human doc is affected: `check-link-payload.md` describes the section by key (`ranked-list`), which stays accurate since the located item is unchanged.

## Verification

- `bun run test:audit-satellite-network` (rank clean passes, rank failure cases fail with the expected reasons).
- `bun run test:satellite-fixture-network`, `bun run hooks:typecheck`, `bun run framework:verify`.
- Criterion-1 evidence cites the sealed-function equivalence (`heading_open` rule identical in live source and frozen 1.4.0 bundle).

## Open limitation

Proof is at body-HTML level through the sealed body function, not a full frozen-bundle site render plus audit end to end. The true end-to-end is live-replay run 16 after this merges.

## Dependencies

None. Credentials: none named by brief or design; no `.env` check applies.

## Implementation notes (2026-09-29)

- D4's "renderer-produced" covers section/body HTML (h2, ol/li, anchors) only. The `<html><head>...` dist shell in `makeRankLinkSite` stays hand-written; it is page shell, not section content.
- Test markdown uses the markdown client-link form `[text](url)` (same shape `fixture-ctx.ts` `plannedLinkBlock` emits for rank). No raw HTML inside test markdown: the renderer forbids raw HTML in page markdown.
