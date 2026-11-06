# Plan: ranked-list-window

Slot A synthesis from `brief.md` and `design.md`. The ranked list becomes a contiguous window of `ranking.order` at any start rank, located by content instead of by a "ranked list" heading.

## Decisions

- **D1 — locator contract (answers "Open for the plan")**: the one provider-list locator stays in `.claude/skills/_shared/libraries/ranked-list.ts`, so assembly and the audit cannot disagree. New signature: `rankedListItems(root: HTMLElement, order: string[]): { items: RankedItem[]; start: number } | null`. A candidate is a top-level `<ol>` with at least one `<li>` whose text names a provider of `order`. Zero or more than one candidate returns `null`. `start` is the `start` attribute parsed as int, default `1` when absent or non-integer. `isRankedListHeading` and the heading walk are deleted.
- **D2 — per-item provider**: `RankedItem = { el: HTMLElement; provider: string | null }` where provider is the order name the item names. A name contained in another name is resolved longest-name-first; ties resolve earliest in the item text; no match gives `null`. Callers compare `provider` against the expected rank's provider, never `item.text.includes` for membership.
- **D3 — assembly topn_list block** (`assemble-page.ts`): pass `brief.provider_context.ranking.order` to the locator. `null` → `ranked_list_section_missing`. When found: if the first item's provider is derivable and `start !== order.indexOf(firstProvider) + 1` → `ranked_list_numbering` (skipped only when item 0 names no provider — `ranked_list_item_wrong_provider` already flags it). For item `i`: `start + i > order.length` → `ranked_list_extra_item`; else `provider !== order[start - 1 + i]` → `ranked_list_item_wrong_provider`. On the planned page, `clientRank = order.indexOf(client_name ?? order[0]) + 1`; `clientItem = items[clientRank - start]`; when `clientRank` lies outside `[start, start + items.length)` → `ranked_list_excludes_client`; the `ranked_list_client_link_wrong_item` check is unchanged apart from the windowed index.
- **D4 — finding rename**: `ranked_list_stops_before_client` → `ranked_list_excludes_client`. A window can now exclude the client from below as well as above; the old name states a direction that no longer holds. Renamed in `assemble-page.ts`, the `verify-network.ts` finding-kind map, and `repair-links.md`.
- **D5 — audit** (`link-payload-core.ts` `evaluateClientLinkPlan`): `rankedListItems(root, rankRow.providers)`; client item is `items[k - start]` where `k` is the client's index in `rankRow.providers`; undefined or non-ancestor → `position_mismatch`.
- **D6 — e2e runner** (`one-client-link-e2e-runner.ts`): pass the dossier Tucson order to the locator; `items[clientRank - start]`; fixtures get free headings; `body-topn.md` becomes a ranks 3–8 window ("third through eighth" in the intro) so the real pipeline proves `start` offsets.
- **D7 — instruction wording**: every instruction file states the enforced rule — a contiguous run of `ranking.order` starting at any rank, `<ol start>` equal to the first item's rank, the introduction states the displayed range in words, the run includes the client's item on the planned top-N page, and assembly/audit find it as the one `<ol>` naming providers of `order` (no heading requirement). `repair-paragraphs.md` drops the "ranked list" ending clause. `check-link-payload.md` step 3's `rank` bullet is restated to the same rule.
- **D8 — scope**: no change to `rankItems`/`assertPageLinks` (line-number semantics still match printed ranks), no change to `build-providers.ts`, `two-geo-topn.body.md` verified unaffected (provider_review fixture, no list), no `assertClaimBindings`/`assertNumberCoverage` change (rank ranges are written in words).

## Read-first

- `.claude/skills/_shared/libraries/ranked-list.ts`
- `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (topn_list block ~L500–545)
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` (`evaluateClientLinkPlan`)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`makeRankLinkSite`, `expectedRankViolations`)
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` (earned-rank describe ~L1827)
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` + `test/fixtures/one-client-link-e2e/body-topn{,-client}.md`
- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` (repair-paragraphs "ranked list" assertion ~L103)
- `.claude/skills/write-satellite-content/test/fixtures/bodies/topn_list.body.md`, `test/fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md`

## Units and waves

| Unit | Owned paths | Shared test resource | Needs |
|------|-------------|---------------------|-------|
| U1 locator | `ranked-list.ts`, `ranked-list.test.ts` | none | — |
| U2 assembly | `assemble-page.ts`, `verify-network.ts` (map line), `assemble-page.test.ts`, `cross-site-copy-rule.test.ts`, fixtures `topn_list.body.md`, `best-tucson-hvac.body.md` | none | U1 (signature) |
| U3 docs | `page-kind-topn_list.md`, `page-kind-comparison.md`, `repair-links.md`, `repair-paragraphs.md`, `check-link-payload.md` | none | U1 (rule wording final) |
| U4 audit | `link-payload-core.ts`, `run-fixtures.ts` | none | U1 |
| U5 e2e | `one-client-link-e2e-runner.ts`, `body-topn.md`, `body-topn-client.md` | none | U1, U2 (assembly must accept the windowed fixture) |

- Wave 1: U1
- Wave 2: U2, U3 (disjoint paths)
- Wave 3: U4, U5 (disjoint paths)

## Criterion → observation

**C1** — windowed run assembles; wrong `start` → `ranked_list_numbering`; wrong item → `ranked_list_item_wrong_provider`.
Boundary: `assemble-page.ts` on a brief with `provider_context`. Before: `start≠1` is `ranked_list_numbering` and items are compared from rank 1. After: `3..5` over `order[2..4]` assembles, `3.P2` refuses numbering, `3.P3/4.P2` refuses wrong_provider.
Proof: `akrogon run-check --name assemble-tests -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — new cases `windowed ranked list` (`start=3` assembles; `start` not the first item's rank refuses `ranked_list_numbering`; item not `order[start-1+i]` refuses `ranked_list_item_wrong_provider`). Size: seconds. Rerun: any change to `ranked-list.ts`, `assemble-page.ts`, or this test.
Kept-condition cases (each shown red by the named temporary edit):
- `start` mismatch → `ranked_list_numbering`: temp-edit the start check in `assemble-page.ts` out; case fails (no finding emitted).
- item vs `order[start-1+i]` → `ranked_list_item_wrong_provider`: temp-edit the per-item check out; case fails.
- locator ambiguity (two provider lists) → `ranked_list_section_missing`: temp-edit `rankedListItems` to return the first candidate; case fails.
- no provider list → `ranked_list_section_missing`: same temp edit returns the steps `<ol>`; `steps-ignored` case fails instead of the missing-case; recorded as covered by the same edit.
- `client_link_wrong_item` inside a window: temp-edit `clientItem` back to `items[clientRank - 1]`; case fails on the wrong index.

**C2** — planned top-N page, client at rank 1 and rank 3, branded link in the client's own entry, through assembly and the audit; excluded run refused.
Assembly: existing `earned-rank` tests cover rank 3 start-1 (`a planned page listing the client link in its third-ranked item assembles`) and rank 1 (`planned_topn_slug` describe). New cases: windowed run with client at its rank (`ASSEMBLY_OK`), windowed run excluding the client → `ranked_list_excludes_client`, start-after-client → `ranked_list_excludes_client`. Same command as C1.
Audit: `run-fixtures.ts` rank scenarios — `client-link rank clean` (rank 2 existing), new `client-link rank rank-3-windowed` (providers `[P1,P2,Client Co,P4,P5]`, `<ol start="3">` with the anchor in item 1, free heading), new failure `client-link rank rank-excludes` (`<ol start="4">` two-item run naming providers, anchor in item 1 → `position_mismatch`).
Proof: `akrogon run-check --name audit-fixtures -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link`. Size: minutes. Rerun: `link-payload-core.ts`, `ranked-list.ts`, `run-fixtures.ts`.
Kept-condition trace: the audit's "excluded run refused" cannot go red at planning — the old code already emits `position_mismatch` for an anchor outside item `k` (the new code emits the same reason for the windowed slot). The pass case `rank-3-windowed` is naturally red (old locator finds no list → `position_mismatch`).

**C3** — free heading found; no provider list or two → `ranked_list_section_missing`; non-provider `<ol>` ignored.
Locator unit tests (rewritten `ranked-list.test.ts`): single list under any heading; `start` parsed/defaulted; `null` on no provider list; `null` on two provider lists; a steps `<ol>` before the ranked list does not match; per-item provider mapping; two names in one item resolves by longest-name then earliest index.
Proof: `akrogon run-check --name locator-tests -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts`. Size: seconds.
Assembly cases: `no provider list at all` → `ranked_list_section_missing`; `two provider lists` → `ranked_list_section_missing`; `steps <ol> ignored` → `ASSEMBLY_OK`. Same command as C1.
E2E: `body-topn.md`/`body-topn-client.md` free headings run the real pipeline. Proof: `akrogon run-check --name e2e -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`. Size: minutes. Rerun: runner, fixtures, locator, assembly, audit.

**C4** — the five instruction files state the enforced rule with no "from rank 1" or "ends in ranked list" left.
New `describe` in `cross-site-copy-rule.test.ts` reading all five files: asserts the forbidden phrases are absent (`from rank 1`, `ends in the words "ranked list"`, `ending in "ranked list"`, `keeps its required "ranked list" ending`, `ranked-list` section/section ending forms) and each file names the enforced rule (`ranking.order` contiguous run at any start / `start` equals the first item's rank / displayed range in words / one provider list). The existing `toContain('ranked list')` repair-paragraphs assertion is updated to the new clause.
Proof: `akrogon run-check --name doc-rule -- bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`. Size: seconds. Rerun: the five files.

## Affected docs

- `page-kind-topn_list.md` — duty bullet restated (any start, true ranks, worded range, no heading formula, client-item rule).
- `page-kind-comparison.md` — "from rank 1" → run starting at any rank with true ranks stated.
- `repair-links.md` — finding wordings: `ranked_list_section_missing` (the page carries no, or more than one, provider `<ol>`), `ranked_list_numbering` (`start` equals the first item's rank), `ranked_list_item_wrong_provider` (item `start-1+i` names `order[start-1+i]`), `ranked_list_excludes_client` (renamed).
- `repair-paragraphs.md` — drop the "ranked list" ending clause on `cross_site_heading_repeat`.
- `check-link-payload.md` — `rank` bullet: the client's `<li>` at `rankRow.providers` index minus the list's `start` inside the one provider list.
- No human docs affected. `write-satellite-content/SKILL.md` unchanged (no rule statement there).

## Implementation notes

2026-11-04 (refines D3, no locked decision changed): the branded client anchor (`Client Home` in the tests, planned `anchor_text` generally) does not contain the client name, so the client's linked item derives `provider === null`. The `ranked_list_item_wrong_provider` check keeps the old exemption shape: the client slot (`i === clientRank - start`) is exempt when the item carries the client URL link (`itemLinksClient`); the `ranked_list_client_link_wrong_item` check then decides whether that link belongs there. A non-planned page gains no exemption (no client slot).

## Red record

All runs through `akrogon run-check` under base `f1e713afee`; logs under `implementation/`.

Planned runs (intended reds):

- `check locator-tests: 1` — all 10 new locator tests fail (old signature returns `HTMLElement[]`, no order keying).
- `check assemble-tests: 1` — 12 failures: steps-ignored (`Our picks` heading → `ranked_list_section_missing`), two-lists, all 9 windowed cases, and the `topn_list.body.md` fixture case (free heading).
- `check audit-fixtures: 1` — `FAIL client-link rank rank-3-windowed` (old locator finds no list → `position_mismatch`); `rank-excludes` passes on base, traced in C2.
- `check doc-rule: 1` — 5 failures: the repair-paragraphs `ranked list` assertion and all four new rule-agreement tests (retired contract still present).
- `check e2e: 1` — `E2E_FAIL: assemble-page topn-list-cedar-cedar ... ranked_list_section_missing` (free heading invisible to the old locator).

Kept-condition temporary-edit reds (edits discarded, not committed):

- `check demo-numbering: 1` — `start` check disabled: `a start that is not the first item rank` fails to produce `ranked_list_numbering`.
- `check demo-wrong-provider: 1` — per-item check disabled: `the printed run reorders providers` exits 0 instead of refusing.
- `check demo-ambiguous: 1` — locator temp-edited to return the first `<ol>` when no heading matches: `two provider lists` and `no provider list` fail.
- `check demo-no-list: 1` — same edit: the steps `<ol>` is wrongly adopted (`ranked_list_item_wrong_provider: Gather quotes`) instead of `ranked_list_section_missing`.

Traced, not demonstrated: audit-side "excluded run refused" (C2) cannot go red — the base emits `position_mismatch` for an anchor outside item `k` and the new code emits the same reason for the windowed slot; `client_link_wrong_item` inside a window is new behavior (index `clientRank - start`), so its red is the natural `check assemble-tests` failure.

### Implementation notes (A, implement phase)

D1 landed with one refinement the brief did not foresee: the frozen
fixture-network dist for site-2 `water-heater-installers` splits the
injected client item into a separate `ol`, which read as two provider
lists. A rank-merging locator shipped briefly to absorb it.

### Implementation notes (A, check.fix, 2026-11-04)

Review finding F1 restored the locked contract — exactly one provider `ol`,
any second provider list refuses regardless of numbering — and the recorded
dist was the fixture defect: the renderer never emits a split list, so the
recording was corrected to the single `<ol>` its committed page markdown
declares. The locator is back to plan D1 as written; `items` still reports
non-provider members as `provider: null` so `wrong_provider` can flag them.
B's F2 (repeated provider reaches the per-item validator) landed on B's
handoff head; F3 (link-check index arithmetic) likewise.

Verify: `akrogon verify` green on head `9b6aae472` before the review
round; check.fix green runs recorded in `implementation/report.md`.
