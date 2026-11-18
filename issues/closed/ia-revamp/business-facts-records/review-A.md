# Review A: business-facts-records (check.review)

- Base `a6069248b019a5f95627b83e8aa8f7b494926c7a`, reviewed head `d7ddcff88efda4010812eb5210c7c104b870d5a6`.
- Inputs: brief.md, design.md, plan.md (with Implementation notes), implementation/report.md, diff `a6069248b0..d7ddcff88e`.
- Verdict: **fix** (one Fix, F1). Recorded with `akrogon phase business-facts-records check.repair --slot A --verdict fix` → `recorded`.

## Verification evidence

- Criterion proofs on the reviewed head (implementation/report.md): `check proof-ia-spine: 0`, `check proof-business-facts-check: 0`, `check proof-business-record-lane: 0`, `check proof-dataforseo: 0`. The planned tests run through the commands plan.md names. No planned test or runner config was skipped, filtered or changed after planning. The implement commits touch no test file.
- `akrogon verify` on `d7ddcff88e`: green.
- No rerun here: the code has not changed since those runs.
- Grant audit: plan.md count lines G1-G4 match the four `check-capture-*` logs under `implementation/` and their `issues/timings.jsonl` entries. G4's strict-reading overrun of the request bound was warned before launch, so it is information only. Implement made no DataForSEO call. The worker runs replay recordings.
- `AREA.md` (`.claude/skills/AREA.md`, 40 lines): the new line's paths `.claude/skills/admin-add-business-records/`, `scripts/build-gbp-profiles.ts` and `scripts/check-business-facts.ts` exist. The other unresolved tokens in the listing are pre-existing placeholders or globs (`<business_data_path>/...`, `*-contract.ts`, `00-network/`).
- Docs: SKILL.md, halt.md, the three blueprints, the dataforseo README and reference-index describe the shipped flags and file names. I checked them against the scripts' `parseArgs` options and `locations.ts` `LISTS`.

## Findings

### F1 (Fix): an invalid `facts/` record written by the lane has no documented recovery

- Realistic source: the `MISSING_BUSINESS_DATA: facts/market.yaml` recovery that halt.md adds. The operator gives a market `read_place` as a region name. design.md L-a names operator-supplied region names such as "Western New York". That name is in neither saved list (0 matches in `locations-us.json` and `locations-ads-us.json`).
- Trace:
  1. SKILL.md Step 2 `Write`s `facts/market.yaml`.
  2. Step 3 runs `check-business-facts.ts`, which exits 1 with `PLACE_NOT_IN_LIST`, and the lane returns `HALT: BUSINESS_FACTS_INVALID`.
  3. The file now exists. halt.md says the lane "refuses to write a file that already exists ... never re-dispatch to overwrite". `business-write-gate.ts:302-312` denies any repeat Write or Edit on the lane, and agent business writes are closed outside `info-gathering`.
  4. halt.md's new line only says the halt "names the file, office or key, and field to fix". It does not say the invalid file stays or who can change it.
- Consequence today: past `info-gathering`, the orchestrator following halt.md has no path out. Redispatching is refused, and the invalid `market.yaml` stays where readers will throw on it. Only the operator can edit it (design C1: later changes are the operator's own edit), and nothing tells the orchestrator to send it there.
- Hits: criterion 6 (market.yaml checked the same way, through the D12 lane) and the D12 retrofit recovery. The `gbp-profiles.yaml` case is reached less often because the build already ran the same check on the same lists before the lane writes.
- Smallest fix: add one sentence to the `BUSINESS_FACTS_INVALID` line in halt.md. It should say the refused file was written and stays, the operator corrects or removes it (operator edit), and the check is rerun before the halted prep resumes.

## Nits

- N1: the blueprint record steps hard-code `--country us` and the `-us.json` list names. A non-US client would get the wrong lists, and the check would refuse every `read_place`, which is loud. Deferred because every fixture and named client is US. A non-US project entering these steps would promote it.
- N2: `build-gbp-profiles.ts` `normalizeWebsite` calls `new URL(value)`, so a schemeless `website` in the offices input (for example `buffaloexterminators.com`) crashes with an uncaught `TypeError` stack instead of an `INPUT_INVALID` line. It is loud, not silent. Deferred because the fixture inputs carry full URLs. A real `business/locations/<name>/info.md` holding a schemeless site that feeds step 3 would promote it.
- N3: the `--list` refusal for bad values (brief-2 criterion 3) is shown only by a worker's one-off check, not a committed test. It is not a done-criterion, and a bad value throws before any request.
- N4: the national and e-commerce blueprint steps drop the local step's note that both DataForSEO names must be in `.env` (`doctor` first). The free `locations` reads still need them. A missing credential fails loudly at the command.
