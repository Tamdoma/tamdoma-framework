# Report: content-prune-replan (implement, slot A, serial-solo)

## Commits

- `f82cfe5d5` test: criterion tests (planning pass).
- `43f45c670` feat: product code — `prepare-briefs.ts`, `finalize-network.ts`, `SKILL.md`.

Base `7ed70ac92` (origin/main; refresh before and after implementation was a no-op). Head `43f45c670`.

## What changed and why

`prepare-briefs.ts`:
- `keepSetSlugs(sitemapSlugs, ideas, rejectedIdeaIds?)` exported — the one shared keep-set (D1): sitemap slugs plus `ideaSlug(entry)` of pending `new_article` ideas not in `rejectedIdeaIds`.
- `isNetworkLedgerSchemaValid(ledger)` check after `readNetworkLedger`, halting `PREP_LEDGER_SCHEMA_INVALID: <path>` (D2; `readNetworkLedger` only JSON-parses).
- `resolveSiteIdeas` returns `keepSet`; page-idea groups outside it emit no unit/brief (D3 — a written brief for a removed slug would survive pruning and violate C1; the idea stays pending and rejects `SOURCE_MISSING` next run).
- `pruneSiteContent` deletes non-keep-slug files in `bodies/`, `pages/`, `evidence/`, `briefs/`, `briefs/repairs/` per affected site, after the whole resolution pass and before writes, so it also runs on resume (D4). `dilutor-choice-*` briefs and `update-choices/` exempt (D7).

`finalize-network.ts`:
- Assembly loop and `loadSite(siteRootAbs, keepSet)` admit keep-set slugs only — stray evidence is never assembled and never collected into refusals (D5).
- `slugOrder` = sitemap order filtered by evidence, then sorted pending non-sitemap keep slugs; `extras` append removed (D5).

`SKILL.md`: `phases/prep` row names the stale-content removal.

## Done-criterion proofs (all green on head `43f45c670`, via `akrogon run-check`)

| Criterion | Command | Check |
|---|---|---|
| 1 (+3, +4 kept/choice/idempotent halves) | `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'C1: re-plan drop'` | `check C1-prepare: 0` |
| 2 (incl. C's no-rewrite and rejected-keeps-nothing) | same, `-t 'C2: pending new_article'` | `check C2-prepare: 0` |
| 3 (existing behavior intact) | same, `-t 'stale choice file\|request.json match'` | `check C3-C4-prepare-existing: 0` |
| 4 | covered inside C1's rerun assertions + `request.json match` | same logs |
| 5 | `bun test --isolate ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t 'C5:'` | `check C5-finalize: 0` |
| 6 | prepare file, `-t 'C6:'` | `check C6-prepare: 0` |
| 7 | finalize file, `-t 'C7:'` | `check C7-finalize: 0` |

Regression: both full test files run green (40/40 prepare, 16/16 finalize) before commit.

Full suite: `akrogon verify` on `43f45c670` → `verify leaf 43f45c670113c47d8db77117aa2f206dcacef02b: green`.

Log paths under `implementation/` beside this report (`check-<name>-*.log`).

## check.fix (2026-10-28, slot A)

Rejected merge attempt `867146cc-5d64-4d2a-95d4-10e45ceb5348`: recorded command `bun run framework:verify` exit 1 (log `implementation/check-verify-1793227802814-1505288.log`), rejected run base `a61f027e0`, head `1df213e35`.

Finding F2 (B, handed to A): five pre-existing cases in `expected-work.test.ts` and `verify-network.test.ts` wrote pages/evidence for slugs outside their fixture sitemaps; the keep-set filter excluded them and they halted `FINALIZE_EVIDENCE_MISSING` before their intended checks.

Reproducing command (B's, run on the rejected head): `bun test --isolate ./.claude/skills/write-satellite-content/test/expected-work.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'invalid page input stops|a site with evidence but no link-plan|AC7.4 unknown proper noun|a parenthesized dilutor URL survives|R1.1 a refused client link'`.

- Red on rejected head `1df213e35` (base run `check B-merge-F2-red: 1`; A's confirmation `check A-F2-repro: 1` — same 5 failures).
- Repair commit `e6c603c41` (test inputs only): `writePlannedPage` appends PLANNED_SLUG as `blog_post` to the partner_business fixture sitemap; three verify-network cases add a `page-01` article sitemap root. No product code, no weakened keep-set.
- Green rerun on head `e6c603c41`: `check A-F2-repro-head: 0` (5/5); full files `check A-F2-regression: 0` (78/78); criterion tests `check A-criteria-rerun: 0` (8/8); `akrogon verify` → `verify leaf e6c603c41: green`.
- Refresh: `a61f027e0` base unchanged post-repair; prior reviewed head `551646e67`, handed-off head `e6c603c41`.

## Known limitations / unverified

- Design's recorded limit kept (D8): an applied `new_article` never appended to the sitemap leaves the keep-set next prep and is pruned; renderer already refuses it (CONTENT_ORPHANED).
- A pending idea on a removed sitemap slug emits no unit this run and settles `SOURCE_MISSING` on the next run — deliberate two-run settlement, no criterion covers the intermediate state.
- No wall-time commands beyond seconds-scale tests.
