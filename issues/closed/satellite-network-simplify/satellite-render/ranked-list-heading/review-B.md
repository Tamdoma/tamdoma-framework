# Review B: ranked-list-heading

Base: `8b0a2b85d`. Reviewed head: `2c2e1360f`. Diff: exactly the 2 planned files, no AREA.md, no `issues/` files, tree clean.

## Decisions

- D1 holds: predicate canonicalizes h2 text with the renderer's own derivation (`render-page.ts:133`). Spot-checked: `Ranked list`, `ranked-list`, `Ranked List!`, `RANKED LIST` match; `Ranked listing`, `My Ranked List`, `Intro`, empty do not. Exact canonical equality, no substring over-match.
- D2 holds: only the predicate changed; `firstRankedListItem` has one caller (rank placement check); traversal, findings, reasons untouched.
- D3 holds: fixtures import the live `markdownBodyToHtml`; sealed-equivalence re-verified (`heading_open` carrier rule identical at `render-page.ts:65` and `1.4.0/render.js:17360`).
- D4 holds: all 7 rank scenarios go through one `mainFromMarkdown` helper; grep confirms no hand-written `<h2>` in `makeRankLinkSite`. Client links as markdown `[text](url)`; dist shell hand-written per implementation notes.
- D5 holds: `text-mismatch` uses literal `## ranked-list` markdown through the renderer.
- D6 holds: `one-client-link-e2e-runner.ts` untouched, no renderer change, no refreeze.

## Criteria

- AC1, AC2: verified. B's rank-only rerun: all 7 rank cases PASS; revert-check reproduces `CLIENT_LINK_PAYLOAD_MISSING` / `position_mismatch` on `/page-2`, the blocker #9 signature.
- AC3: verified by grep (no hand h2) plus the D3 import.
- AC4: `test:satellite-fixture-network`, `hooks:typecheck`, and config `checks` (parity, contracts) pass. `test:audit-satellite-network` and `framework:verify` fail identically at base and lane with reproduction evidence in the report (local-QA `LLM_TIC_DETECTED`, contact-page type/lint breakage) — pre-existing, outside locked scope, zero new failures. Read as no-new-failures: satisfied.

## Docs and tests

- Opened `check-link-payload.md`: the rank rule ("first `<li>` of the numbered `ranked-list` section") stays accurate; the located item is unchanged. No documented behavior changed; no doc update needed.
- Tests run the real payload check on renderer-produced HTML; no mocks of the unit under test, no prose-wording assertions.

## Findings

None. Ponytail satisfied: root-cause fix at the single shared predicate, minimal 2-file diff, no new abstractions or dependencies.

## Verdict

`ready`
