# Review A: ranked-list-heading

Base: `8b0a2b85d` (AKROGON_BASE). Reviewed head: `2c2e1360f`. Worktree: `issues/worktrees/ranked-list-heading`. Debate: no, so no positions/rebuttal artifacts expected.

## Diff shape

- `audit-core.ts`: `firstRankedListItem` heading predicate canonicalizes h2 text (`toLowerCase().match(/[a-z0-9]+/g)?.join('-') ?? ''` vs `ranked-list`). Traversal, findings, reasons unchanged (D1, D2).
- `run-fixtures.ts`: `mainFromMarkdown` wraps `markdownBodyToHtml` output in `<main>`; all 7 rank scenarios now feed markdown through the renderer (D3, D4); `text-mismatch` uses literal `## ranked-list` (D5).

## Verification evidence (rerun by A)

1. Scratch rank-only runner (temporary copy of `run-fixtures.ts`, `run()` reduced to the 7 rank client-link cases; deleted after): all PASS at `2c2e1360f` — `clean`, `link-missing`, `extra-route-link`, `second-item`, `unranked-list`, `text-mismatch`, `extra-item-link`. Satisfies AC1 (clean pass), AC2 (second-item fails `position_mismatch`), AC3 (renderer-produced HTML).
2. Fail-first: `audit-core.ts` predicate temporarily reverted to `element.text.trim() === 'ranked-list'`, same runner → `rank clean` throws uncaught `CLIENT_LINK_PAYLOAD_MISSING` with `position_mismatch` on `/page-2`, the live-replay blocker #9 signature. File restored afterward.
3. Canonicalization equivalence: audit predicate matches renderer section-id derivation `render-page.ts` (`headingText.toLowerCase().match(/[a-z0-9]+/g)?.join('-')`) and identical line in frozen bundle `renderers/1.4.0/render.js:17412`. `heading_open` rule identical live (`render-page.ts:65`) and frozen (`render.js:17360`).
4. Scenario parity spot-checks: `1) [Client Co](url)` after a blank line emits a second `<ol>` (markdown-it), preserving `extra-item-link` semantics vs the old hand-written trailing `<ol>`; `unranked-list` emits `<ul>`; `text-mismatch` keeps planned URL with wrong anchor text → `anchor_text_mismatch`.
5. Blocking checks at head: `AKROGON_BASE=8b0a2b85d bun run hooks:parity` 17 pass / 0 fail; `bun run contracts:verify` `contracts: ok` (pre-existing backlink-portfolio warnings); `bun run hooks:typecheck` exit 0.
6. Report's pre-existing-failure claim verified at base: `render-page.ts` `PageSource` duplicate `noindex` exists in `8b0a2b85d` itself, so the `framework:verify` `skills:typecheck` errors predate this leaf; report diffed full-suite logs base vs lane and found failure sets identical.
7. `check-link-payload.md` (doc of changed behavior, unchanged by diff) describes the section by key `ranked-list` with no heading-text claim — still accurate. No `AREA.md` in diff. No other docs reference the literal h2 text.

## Acceptance criteria vs evidence

- AC1: verified (rank clean passes on renderer-produced HTML).
- AC2: verified (`second-item` fails `position_mismatch`; fail-first confirms the predicate is the cause).
- AC3: verified (no hand-written `<h2>` in rank scenarios; all bodies via `mainFromMarkdown` → `markdownBodyToHtml`).
- AC4: `test:audit-satellite-network` and `framework:verify` fail identically at base and head for pre-existing reasons (local-QA `LLM_TIC_DETECTED` crash; contact-page duplicate-key/lint breakage). Leaf-scope reading "no new failures" holds; literal reading unmet. Recorded under N1 rather than as a Fix because the failing components are outside the leaf's locked scope and the report proves base-identical failures plus rank-green.

## Findings

### Nits

- N1: Two AC4 commands do not literally pass at this head (`test:audit-satellite-network` aborts in `runLocalQaNetwork` on a pre-existing `LLM_TIC_DETECTED`; `framework:verify` fails on pre-existing `dev-render-satellite` type errors and a lint rule). Report is transparent, base-identical reproduction is evidenced, and merge-blocking `checks` all pass. Fix belongs to the owning pre-existing breakage (contact-page merge, local-QA), not this leaf.
- N2: Rank fixtures bypass `assertNoRawHtml`, which `renderPage` applies before `markdownBodyToHtml`. Harmless today (fixtures contain no raw HTML), but a future scenario could carry markup the real renderer would reject. One-line guard inside `mainFromMarkdown` would close it; not a defect in the current diff.
- N3: Predicate inlines the canonicalization regex. If the renderer's section-id rule ever changes, the audit would drift silently. No shared helper exists to import; an audit-side comment (already present) names the derivation. Acceptable now.

### Fix

None.

## Verdict

`nits`. All merge-blocking checks pass; AC1–AC3 verified by independent rerun including fail-first; AC4's unmet commands are pre-existing base breakage outside leaf scope.

## Merge evidence (A, merge pass)

- Rebase: `origin/main` already at base `8b0a2b85d`; `git rebase origin/main` reported up to date; reviewed head `2c2e1360f` unchanged.
- Checks at merge (AKROGON_BASE `8b0a2b85d`): `hooks:parity` 17/0; `contracts:verify` ok (pre-existing backlink warnings); `test` 17/0 + ok; `test_changed` 17/0 + ok; `hooks:selftest` 1850 pass / 0 fail.
- Push: `8b0a2b85d..2c2e1360f HEAD -> main`, fast-forward; ancestry confirmed via `git merge-base --is-ancestor`.
- `akrogon phase merged` → `moved merged`, `issue complete satellite-render`. Broadcast delivered to DISCORD_WEBHOOK_URL_1 and _2.
