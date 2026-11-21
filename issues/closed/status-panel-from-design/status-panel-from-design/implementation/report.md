# Implementation report: status-panel-from-design

Slot A, 2026-11-21. Port of lock #775 D1–D3 per plan.md (delegated run: 2 workers, one wave, serial cherry-picks).

## Refresh

- Before units: base `0977bcd96ba7f169a6514377834a76e9af3b7c81` (origin/main), head `82919badaf`. Fetch clean, rebase no-op. Final head: `97c185d0f1b14efd1768ad91e3366065cbc95b45`. No conflicts, no post-land refresh needed.

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` (feat `ad3193747a`, worker U1 commit `aa5327a6`): `STATUS_PANEL_SOURCE` const, its mid-loop write, and `components_written` (report + JSDoc + header doc) removed; `generateStatusPages` throws `STATUS_PANEL_MISSING: <abs> does not exist; author it from the design's opening hero component before generating status pages` as its first statement when `src/components/StatusPanel.astro` is absent. #752/#769 hunks (routeKey/schemaFacts/--schema-facts, forms-declaration) deliberately not ported — sibling leaves.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (docs `97c185d0f1`, worker U2 commit `d0e6bac4`): `outputs_written` description names Step 8 producer; Step 8 intro ("data file is absent"), new panel-authoring paragraph (opening hero of plainest pages, one `data` prop, defined tokens and existing components only, `STATUS_PANEL_MISSING`); list items 2–3; validation checklist parenthetical corrected (plan D6 — Buffalo left it stale after f772a0b07).
- `.claude/skills/dev-build-astro/test/lead-trigger/projects/owned-none/src/components/StatusPanel.astro`, `…/shared-gtm/src/components/StatusPanel.astro` (test commit `82919badaf`, planning): Buffalo's minimal fixture panel verbatim; `distinct-ga4` already had one.

## Test-side commits (all before/alongside product code)

- `82919badaf` (planning): P/K self-test cases, fixture defaults, arch self-test panel write, fixture panels — `Test-Change:` trailers ×4.
- `3acc44e9d3` (implement, expectation correction): U1's self-test green except `A: no panel source in generator` — the check's own literals (`STATUS_PANEL_SOURCE`, `components_written`, plus check name) self-matched the file it reads (same shape as learnings 2026-09-27 self-match). Concatenated literals. Trailer cites real output.
- `542ffa3e29` (implement, expectation correction): the check *name* `'A: report has no components_written'` still contained the literal → renamed `'A: report drops the components key'`. Trailer cites real output.

Worker U1 returned the unpassable check as a mismatch (correct call); the two test commits are A's one wrong-expectation correction, one test file, each in its own trailer commit.

## Commands run

- `akrogon run-check --name gen-self-test -- node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` → `check gen-self-test: 0` `implementation/check-gen-self-test-1795216545027-2596415.log` (head `97c185d0f1`). Proves criteria 1, 2 (mechanical part), 3: fixture P halts + writes nothing; K exits non-zero with `STATUS_PANEL_MISSING` on authored-404/empty-forms, then exits 0 byte-identical with authored panel; report holds no `components_written`; source holds no panel source.
- `akrogon run-check --name sb-arch-source-checks -- npm run -s test:sb-arch-source-checks` → `check sb-arch-source-checks: 0` `implementation/check-sb-arch-source-checks-1795216560557-2613818.log`. Proves criterion 4 part 1 (`404-emitted-passes` PASS with the minimal panel).
- `akrogon run-check --name lead-trigger -- npm run -s test:lead-trigger` → `check lead-trigger: 0` `implementation/check-lead-trigger-1795216575361-2619801.log`, `lead-trigger: ok`, ~3 min. Proves criterion 4 part 2 (owned-none + shared-gtm generate/build/serve/spec green with panels).
- `akrogon verify` on head `97c185d0f1` → `verify leaf 97c185d0f1b14efd1768ad91e3366065cbc95b45: green`.
- `akrogon run-check --name gen-self-test-u1` (worker): exit 1, `implementation/check-gen-self-test-u1-1795216438775-2501769.log` — the unpassable self-source check, fixed by the test commits above.

## Done-criteria status

1. Missing panel halts with `STATUS_PANEL_MISSING`, exit ≠0, nothing written — proven (fixture P + K run 1, gen-self-test green).
2. Generator holds no panel source, report has no `components_written`, Step 8 says lock D2 — mechanical part proven (self-test own-source + report-key checks); Step 8 wording is the reviewing seat's read (model choice, no case).
3. Korvat shape after Step 8 — proven (K run 2: exit 0, authored 404 byte-identical, `StatusPanel.astro` exists).
4. Not-found self-test + lead-trigger fixtures pass with minimal panels — proven.

## check.fix — 2026-11-21

Input: `review-B.md` check.repair entry. F1 (Step 8 missing "existing components") repaired by B in `195ac0219f`. Handed to A: **F2** — P and K no-write checks left `src/components/StatusPanel.astro` unobserved, so a write-before-throw passed green (B's probe `check-review-b-panel-write-probe-1795216766865`).

Repair: plan.md `## Implementation notes` records the corrected rule (a writes-nothing case names every reachable write site). `db52632b0` extends `P: nothing written` and `K: nothing written` to assert the panel path absent; shown red on the replayed break (`check gen-self-test-f2-violation: 1`, `implementation/check-gen-self-test-f2-violation-1795216932680-2911833.log`, both checks FAIL), green on the real code (`check gen-self-test: 0`, `implementation/check-gen-self-test-1795216938345-2913615.log`). No product change — the production throw already precedes every write site.

Post-repair state: base `0977bcd96b`, head `db52632b0fb443280ae473d688bb241fd13cd7a5`. `akrogon verify` green on `db52632b0`. Arch and lead-trigger inputs untouched by this repair; their greens on `97c185d0` stand per the rerun rule.

## Known limitations / unverified criteria

- Step 8's authored-panel content is a model design choice by construction (plan D2) — unproven, reviewer reads the doc.
- Sibling leaves `status-page-schema-graph` and `status-page-obligations` edit the same files later; rebase-order overlap is recorded in design.md, not a defect here.
- No env, grant, paid or live stage used; no count lines; no advisory failures.
