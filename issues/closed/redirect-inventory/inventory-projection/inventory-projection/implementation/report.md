# Implementation report: inventory-projection

Base: `cd84da883` (origin/main; rebase onto it moved nothing — branch was already ahead of it). Committed head: `60270e28d`.

## Changed files and reasons

| Commit | File | Why |
|---|---|---|
| `2d275e1c8` | `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` | Synthesis commit: nine criterion tests + updated CSV fixtures (Content Type column, new messages, `{ inventory, summary }` call sites) — `Test-Change` trailer. |
| `8a3938601` | same | A's correction of wrong planned-test expectations (worker u1 R1/R2): `materializeMappingDecisions` needs an existing `decisions.yaml`, `buildProposedMap` an existing `pagesRoot`; `assert` gained `asserts condition` — `Test-Change` trailer citing the observed output. |
| `60270e28d` | same | `assert` became a function declaration for TS2775 — `Test-Change` trailer citing the tsc log. |
| `d6c65dbeb` | `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` | U1 (worker `inventory-projection-u1`, cherry-picked `3e42a9882`): lib parser import, required `Content Type`, status/media-type/hashbang classification, fragment-free `pageUrl` + canonical, per-path coalescing with `distinct query variants`/`disagree on canonical` failures, `InventorySummary`, `buildInventoryReport`, `--crawl-root`, `{ outputPath, summary }` CLI line. |
| `364a8e6fa` | `verify-redirect-continuity.ts`, `verify/redirect-continuity.md`, `extension.md`, `prep/redirect-inventory.md` | U2 (worker `inventory-projection-u2`, cherry-picked `1707cd2e9`): eligible-paths coverage wording, prep subroutine records JSON summary in execution log. |
| `3951c20a8` | `verify/redirect-continuity.md` frontmatter | A: doc made stale by the diff — description still said "every crawled 200 URL". |

## Commands run and results

- Refresh: `git fetch origin` + `git rebase origin/main` — no movement needed; base/head recorded above.
- Lane fixtures after u1 pick: `check lane-fixtures-u1: 1 …/check-lane-fixtures-u1-1792287570752-806676.log` — 34/1, sole red = sibling-owned coverage-basis test (expected mid-wave).
- Lane fixtures after u2 pick: `check lane-fixtures-all: 0 …/check-lane-fixtures-all-1792287572999-807623.log` — 35/0.
- Criterion 3 `bun run test:redirect-continuity`: `check redirect-continuity: 0 …/check-redirect-continuity-1792287641431-830881.log` (tsc + 35 fixtures, green).
- `akrogon verify` head `60270e28d`: `verify cheap: 0 …/check-cheap-1792287675293-833046.log` → `verify leaf …: green`.

## Criterion proof

1. Replayed recorded crawl → 6 entries, `%C3%A9` in source/original/canonical, balanced summary, `buildProposedMap` accepts the written file — `recorded real crawl…` PASS; CLI summary — `CLI prints the classification summary` PASS (both logs above).
2. Synthetic variations — `eligible projection…` (assets/PDF/status), `missing Content Type…`, `anchor rows coalesce…`, `anchor rows with disagreeing canonicals…`, `hashbang rows…`, `distinct HTML and PDF query variants…` all PASS in the same log.
3. `bun run test:redirect-continuity` green incl. narrowed surface — same log.
4. Deliberate breaks, each observed then reverted via `git checkout`:
   - private parser without BOM strip → `check break1-private-parser: 1 …/check-break1-private-parser-*.log` — replay + media tests + CLI red on `\uFEFFAddress` heading (criterion-1 red).
   - media-type filter dropped → `check break2-no-media-filter: 1` — asset test red (`distinct query variants` on `/assets/style.css`).
   - fragment throw restored → `check break3-fragment-throw: 1` — both anchor tests red.

## Worker returns

- u1 `3e42a9882`: all owned tests green in its worktree except the sibling-owned coverage test; reported two planned-test defects (R1: test called `materializeMappingDecisions` on a missing file and `buildProposedMap` on a missing `src/pages`; R2: `assert` did not narrow → TS18048). Both were wrong expectations in my synthesis test, fixed by A in `8a3938601`/`60270e28d` under the exception rule; no interface change.
- u2 `1707cd2e9`: its coverage test green, previously-green tests green, remaining reds sibling-owned only. No limitations.

## Known limitations / unverified criteria

- `--crawl-root` bypasses `latest.json` deliberately (plan D7); `latest.json`/manifest/raw resolution and `runSeoSpiderCrawl` are untouched, matching the held run-binding leaf.
- Real public-crawl proof remains unverified per the brief's "Not promised" clause; run binding waits on the held leaf.
- No missing credentials: `akrogon status` shows no `Missing:` env lines; `env_names: []`.
