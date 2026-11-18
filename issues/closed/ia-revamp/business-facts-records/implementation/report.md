# Implementation report: business-facts-records (slot A)

Mode: subagents, one wave of three units (U1, U2, U3), each in a detached worker worktree at `/home/ivan/.akrogon/worktrees/framework/business-facts-records-u<N>`. All three worktrees are removed.

## Base, head and refresh

- Base `a6069248b019a5f95627b83e8aa8f7b494926c7a` (origin/main, unchanged).
- Implement start head `ace728b738` (planning commit). Refresh at start: fetch origin, rebase no-op, base and head unchanged.
- Final refresh after the wave: fetch origin, `origin/main` still `a6069248b0` and an ancestor of HEAD, so no rebase. The branch did not move.
- Committed head `d7ddcff88efda4010812eb5210c7c104b870d5a6`.

## Commits

- `dae1a5e482` U1 (worker `b0dc79d432`): business facts reader, check and gbp-profiles build scripts.
- `469df3cfca` U2 (worker `b72c01eebf`): `locations --list ads` saves the Google Ads location list.
- `d7ddcff88e` U3 (worker `4d37602bc0`): record steps in Phase 1, facts check in admin-add-business-records, halt lane and docs.

No test or fixture changed during implement.

## Changed files and reasons

- `.claude/skills/admin-add-business-records/scripts/business-facts.ts`: types (`GbpOffice`, `GbpProfiles`, `ServicesFacts`, `MarketFacts`), `BusinessFactsError`, readers `readGbpProfiles`, `readServicesFacts`, `readMarketFacts`, `readLocationNames`, and the shared office and `read_place` check `checkGbpProfiles` used by both CLIs (D1-D6).
- `.claude/skills/admin-add-business-records/scripts/check-business-facts.ts`: check CLI; `--scope local` without the record exits 1 with `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml`; exit 0 prints `ok` (D7).
- `.claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts`: build CLI with the identity guard; stops print one `CONFIRMATION_REQUIRED` line per office and nothing on stdout (D3, D8).
- `integrations/dataforseo/commands/locations.ts`: one `LISTS` mapping; `--list ads` uses `keywords_data/google_ads/locations/<cc>` and writes `locations-ads-<cc>.json`; any other value throws `DataforseoInputError` before the request (D9).
- `integrations/dataforseo/README.md`: `locations` line names `--list serp|ads` and the Ads file; one Run example.
- `.claude/skills/admin-add-business-records/SKILL.md`: `Bash` for the check only, optional inputs `facts_scope`, `facts_serp_list`, `facts_ads_list`, Step 3 runs the check after any `facts/` write and returns `HALT: BUSINESS_FACTS_INVALID: <check line>` on refusal, record shapes (D12).
- `.claude/workflow/orchestrator/halt.md`: `facts/gbp-profiles.yaml` and `facts/market.yaml` recovery cases; `facts/services.yaml` never halts (D12).
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`: Phase 1 action 4 with the record steps (local 1-8, national and e-commerce 1, 7, 8) (D11).
- `.claude/skills/AREA.md`, `docs/reference-index.md`: one line each (docs checklist).

## Worker returns and mismatch

- U2 returned complete on first pass. Criterion 3 of brief-2 (bad `--list` refused) was shown by a one-off check, not a committed test; no done-criterion requires it.
- U3 returned mismatch F1: `validate-handoff-schema.test.ts:1990` rejects new `type: object` manifest inputs, so the planned object input `facts_check` turned that test red. A refined D12 in plan.md Implementation notes (three flat inputs, no catalogued debt), revised brief-3 lines 12 and 45-51, and reran U3, which amended to `4d37602bc0` with the lint green.
- U1 returned complete. Its noted behaviors: a confirmation with a different place id stops that office even when the guard found no issue; when the shared office check fails, the build names the first failing office only.

## Commands and results

Worker targeted runs (logs under `implementation/`):
- `check u1-facts-check: 0 implementation/check-u1-facts-check-1794772541615-2597072.log`, `check u1-typecheck: 0 implementation/check-u1-typecheck-1794772541140-2595404.log`
- `check u2-dataforseo: 0 implementation/check-u2-dataforseo-1794772357457-2466492.log`
- `check u3-contracts: 0 implementation/check-u3-contracts-1794772567957-2606715.log`, `check u3-blueprints: 0 implementation/check-u3-blueprints-1794772445122-2533997.log`, `check u3-lane: 1 implementation/check-u3-lane-1794772580097-2607465.log` (only the C7 case, U1 script absent in that worktree)

After each cherry-pick on the leaf branch:
- `check pick-u1: 1 implementation/check-pick-u1-1794772599572-2625344.log`: 39 pass, 1 fail, the C7 case at its `halt.md` assertion (U3 not yet picked).
- `check pick-u2: 0 implementation/check-pick-u2-1794772604867-2629462.log`: dataforseo + ia-spine, 60 pass.
- `check pick-u3: 0 implementation/check-pick-u3-1794772610934-2630496.log`: business-record-lane, validate-handoff-schema, blueprint-team-record, blueprint-phase-split, inject-context, 365 pass.

Criterion proofs on `d7ddcff88e`:

| Criterion | Command | Result |
|---|---|---|
| C1, C3, C4, C8, C9 | `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | `check proof-ia-spine: 0 implementation/check-proof-ia-spine-1794772631621-2641365.log` (10 pass) |
| C2, C5, C6 | `bun test --isolate ./.claude/hooks/tests/business-facts-check.test.ts` | `check proof-business-facts-check: 0 implementation/check-proof-business-facts-check-1794772632254-2641700.log` (29 pass) |
| C7 | `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts` | `check proof-business-record-lane: 0 implementation/check-proof-business-record-lane-1794772633415-2642162.log` (11 pass) |
| supporting | `bun test --isolate ./integrations/tests/dataforseo.test.ts` | `check proof-dataforseo: 0 implementation/check-proof-dataforseo-1794772633714-2642750.log` (50 pass) |

Each was red at planning (logs in plan.md) and is green now.

`akrogon verify` on `d7ddcff88efda4010812eb5210c7c104b870d5a6`: `verify leaf d7ddcff88efda4010812eb5210c7c104b870d5a6: green`, wall time 27s.

## Grant count lines

No DataForSEO request was sent during implement. Every worker run replays recordings. The grant record stays as plan.md "Grant count lines": 5 of 5 paid requests, $0.027 of $0.10, plus the free Ads list GET G4 with its strict-reading warning.

## Known limitations

- L1-L4 as in plan.md. L2: the skill's own run of the check (SKILL.md Step 3) is model-executed procedure and is reviewed as text.
- The blueprint record steps 2-7 are main-session procedure. Their commands match the scripts' flags but are not run end to end by a test beyond the spine, which runs the same scripts on the fixtures.

## Unverified criteria

None. Every done-criterion proof is green on the committed head.
