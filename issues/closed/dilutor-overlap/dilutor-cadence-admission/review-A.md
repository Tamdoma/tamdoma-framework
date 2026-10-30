# Review A: dilutor-cadence-admission

- Base: `841baa1b55ae34b8ac7e062c662ea864af64906c`
- Reviewed head: `22ab9453664e3340f5a572c02216e54c9772f4d0`
- Verdict: **nits**

## Evidence

- `akrogon verify` on reviewed head: green receipt (`verify leaf 22ab945366: green`, recorded in implementation/).
- `check cap-criteria` — `bun test --isolate ./.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts`: 34 pass (`implementation/check-cap-criteria-1793304626409-748342.log`). Covers all four done-criteria legs, including refusal names site/idea/URL, ledger hash unchanged, non-keeper over-cap listing, apply-commit candidate_urls.
- `check real-inputs` — `bun ./.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts`: ok (`implementation/check-real-inputs-1793304486740-734009.log`). Real ledger consumers green against the corrected recorded proposal.
- `check run-fixture`: ok (`check-run-fixture-1793304497871-734706.log`).
- `check chain-replay`: 2 pass (`check-chain-replay-1793304616740-748166.log`).
- `check cap-siblings`: 13 pass on `predeploy-dilutor-swap.test.ts` + `dilutor-site-cap.test.ts` (`check-cap-siblings-1793304603096-747824.log`) — consumers of the two shared-file signature edits stay green.
- `check cap-break`: deliberate-break run red on C1a/C2a/C2b exactly (`check-cap-break-1793304509731-737391.log`); context-field break red on C3a/C3b (output quoted in report).
- `bun run hooks:typecheck`: clean.
- AREA.md in diff: none (11 files, no area files).

## Judgment against brief/design/plan

- Refusal fires per fit URL and per candidate via `maySiteTakeUrl` with `DILUTOR_SITE_CAP` naming `site:idea:url`; `admitDilutorUrls` reserves in run order, so the one-slot-later-site leg works. `requireCitation` still runs first, keeping `UNKNOWN_*` diagnostics. `replace_url` is never admitted — matches the tally's "new admission" semantics.
- Tally seeds once per run after the open-cycle gate; pending-cycle reservations are unreachable by design, matching the shared contract's input shape.
- Context derives carried/over-cap/remaining through the same `projectedDilutorTally` + `dilutorKeepers` + `deployedSiteIds` the merged rule defines; keeper test expectation was corrected to site-5 (deployed site-1/site-2 + ledger order site-4), consistent with `dilutorKeepers` semantics.
- `deployedSiteIds` narrowing reads only `sites[].site_id` and `phase_log[]`; `SatelliteNetworkConfig`/`NetworkLedger` and the cadence `Ledger` all satisfy it — verified by typecheck and both consumer suites.
- `dilutorTally` mutation during a refused run is in-memory only; the ledger-unchanged assertion holds (proven by the C1a/C2a/C2b hash checks).
- Report records base/head, both Test-Change trailers with sources, deliberate-break evidence, and limitations.

## Nits

- **N1** — `per-site.md` says a URL outside `dilutor_urls` "must have a positive count in `dilutor_url_remaining_admissions`". A URL absent from the map (never carried, thus not tallied) has an implied count of 3 but reads as inadmissible under a strict lookup. Reproduction: producer drops a fresh citation URL because it is missing from the map. Deferred: the conservative reading is safe (engine is the gate; producer only over-filters); criterion-4 test asserts rule presence, not this nuance. Promotes to a Fix if a producer transcript shows fresh URLs dropped on this wording.
- **N2** — `subroutines/prep/load-proposal-context.md`'s "It prints:" list omits `dilutor_urls`, `over_cap_dilutor_targets` and `dilutor_url_remaining_admissions`. The enumeration reads exhaustively but the new fields are undocumented there. Deferred: the fields are named in `per-site.md` and `quickref.md` where they are used; the list elsewhere in the repo is likewise non-exhaustive.
- **N3** — `configOrder` for `dilutorKeepers` is ledger site order, not the real config's site order. The ledger seeds sites in config order and no mechanism today reorders them, so the two coincide. Deferred: promoting evidence would be a path that mutates `ledger.sites` order relative to config; none found.

## Fixes

None.
