# Report: supplied-url-inventory (implement, slot A)

## Outcome

Done-criteria 1–8 implemented across three units in one wave and proven green on committed head `26983ebfd2` (base `a64b41c5bb`). `akrogon verify` on the committed head: **green**.

## Refresh

- Opening refresh: no move (branch already at `970a4c8d42` base, test commit on top).
- Post-implementation refresh: `git rebase origin/main` moved base `970a4c8d42` → `a64b41c5bb`; 4 leaf commits replayed clean (`c880ae2be3`, `265bb66e3d`, `f59ee2865c`, `26983ebfd2`). Proofs rerun on the new head below.
- `AKROGON_BASE` after refresh: `a64b41c5bb5ef6b91eb67df066e62b2d89e8d43e`.

## Wave and worker returns

One wave, 3 units (plan's grouping; disjoint owned paths, no shared test resource, no cross-dependencies). Each worker committed only its owned files on a detached worktree; commits cherry-picked serially onto the lane.

- **U1** (worker Aragorn, brief-1): `build-redirect-inventory.ts` + `existing-url-inventory.schema.json`. Worker commit `9e56033c3`, cherry-picked as `265bb66e3d`. Sequential arg parser accumulating `--url-list`, source gating, list folding (scheme + www/apex twin, `?`/`#` strip, `#!` refused, `//` collapse, all offenders named), `--prior-map` ingestion against the approved-map schema with both-origins refusal, merged `{source, found_in}` entries, `sources[]` records (sha256 file kinds, `run_id`/`crawl_end` crawl), `version: "1.1.0"`, summary `lists[]`/`prior_map`. Worker's kept runs: `check u1-fixtures: 1` (46/47, sole fail = U2's surface string) and `check u1-tsc: 0`.
- **U2** (worker Pippin, brief-2): `redirect-contract.ts` + `verify-redirect-continuity.ts`. Worker commit `5f91e3ed`, cherry-picked as `f59ee2865c`. Inventory types to the 1.1.0 shape; three strings ("Inventory URL is unclassified", "absent from the inventory", `coverage_basis.surface` → "eligible prior HTML and PDF server paths …"). Worker's kept runs: `check u2-tsc: 0`; `u2-fixtures` red only on U1-in-flight surfaces, simulated PASS under a provisional schema.
- **U3** (worker Gimli, brief-3): `prep/redirect-inventory.md`, `test-audit-technical-seo/SKILL.md`, `extension.yaml`, `extension.md`, `test-verify/subroutines/verify/redirect-continuity.md`, `dev-build-redirects/subroutines/phases/propose-map.md`. Worker commit `91c48f4a`, cherry-picked as `26983ebfd2`. `target_url` optional; new optional `old_origin`/`url_lists_root`/`approved_redirect_map_path` (plain `type: path`, no `path_class` per plan D9); `scope: redirect-inventory` variant; extension inputs per D10; doc wording. Worker's kept runs: `check u3-handoff: 0` (7 pass), `check u3-pretool: 0` (47 pass).

All worker worktrees removed after cherry-picks.

## Changed files and reasons

- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` — D1–D7 new source modes (U1).
- `.claude/skills/test-audit-technical-seo/schemas/existing-url-inventory.schema.json` — 1.1.0 shape (U1, D8).
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — inventory types (U2, D11).
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` — interface + three strings (U2, D11).
- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` — manifest + CLI docs (U3, D9).
- `.claude/skills/test-audit-technical-seo/SKILL.md` — `scope: redirect-inventory` variant, table row (U3, D9).
- `.claude/extensions/redirect-continuity/extension.yaml`, `extension.md` — phase inputs + doc (U3, D10).
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`, `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md` — "crawled" wording (U3).
- Tests (planning commit `c880ae2be3`, `Test-Change` trailers): `verify-redirect-continuity-fixtures.ts`, `validate-handoff-schema.test.ts`.

## Commands run and results

- `check pick-u1-suite` (post-cherry-pick U1): 46/47 — sole fail `coverage basis names the eligible prior URL set` (U2 string, resolved by next pick).
- `check pick-u2-suite` (post-cherry-pick U2): **47/47 pass** — criteria 1–7 all green on the lane.
- `check pick-u3-handoff`: **294/294 pass** — criterion 8 green.
- `check final-suite` on rebased head `26983ebfd2`: `bun run test:redirect-continuity` — tsc clean, fixtures 47/47.
- `check final-handoff` on rebased head: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 294/294.
- `akrogon verify` on `26983ebfd2`: **green** (full `checks` closure on fresh checkout).
- Wall time: `akrogon verify` ~15 min; fixture suite ~2 s; handoff suite ~3 s; others seconds.

## Done-criteria proof map

- C1–C4: new supplied-list tests in `verify-redirect-continuity-fixtures.ts` (entries/`found_in`/source records, folding, collapse+summary, refusals) — PASS in `final-suite`.
- C5: union/`found_in` test + retained crawl regression cases (recorded crawl, query-collision incl. new same-canonical arm, off-origin, canonical disagreement, hashbang) — PASS.
- C6: prior-map dispositions + foreign-origin refusal — PASS.
- C7: real CLI chain propose → freeze → emit → verify, two runs with `--prior-map` carrying first-run rules — PASS.
- C8: two new `handoff-schema-write-destination` tests (list inputs without `target_url`; rerun with existing folder/map; `target_url` alone) — PASS in `final-handoff`.

## Known limitations

- `report.inventory.crawl_timestamp` survives on the in-memory crawl report only (never emitted); kept for the locked run-binding assertion. Emitted files carry `sources[].crawl_end`.
- `classified_200_count`/`excluded_200` report field names kept per design (B's LR1 dissent recorded in design; surface text now says "prior").
- `extension.yaml` `description` and SKILL.md `produces` `existing-url-inventory` description still say "crawled" — out of plan scope, noted for review.

## Unverified criteria

None.

## check.fix round 1 (2026-11-12)

B's F1: the new list-folding behavior lacked a deliberate-break recording on the implemented code (planning reds only showed pre-implementation flag rejection). One temporary edit disabled the www fold (`apexOf` returned the host unchanged) in `build-redirect-inventory.ts`:

- `check fix-break-wwwfold: 1` — `implementation/check-fix-break-wwwfold-1794511842353-4043241.log`. Exactly one test red: `list rows fold http, https and the www twin into the origin and offenders stop the run` — `https://www.example.com/a` refused as off-origin, exit 1, no inventory written. All other 46 tests still pass.
- Edit reverted (`git diff` empty, tree clean); `check fix-green-wwwfold: 0` — `implementation/check-fix-green-wwwfold-1794511850510-4046623.log`. 47/47 green on head `26983ebfd2`.

No product change, no test change, no new commits; head stays `26983ebfd2e54848fdcb747b89c21209c58b0a92`.

## Operator blockers / grants

None; `grants: []`, no paid or live operations. No `.env` access.
