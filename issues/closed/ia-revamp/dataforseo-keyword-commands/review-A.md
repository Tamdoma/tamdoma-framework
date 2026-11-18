# Review A: dataforseo-keyword-commands (check.review, 2026-11-15)

Base `a6069248b019a5f95627b83e8aa8f7b494926c7a`. Reviewed head `9c12e042cd7493573f3732d12daa9b715d48342d` (commits `dfc187125` tests, `71178dc01` U1, `9c12e042c` U2).

## Diff against plan

- D1, D2: two command files on `runPaidBatch`. The allowed lists match the 2026-11-15 docs, minus `location_coordinate`, with a comment giving the reason.
- D3: a coordinate is refused by the existing allowed-field loop (`shared.ts:290-293`).
- D4: `validateTask?` is called inside the same per-task loop, before fingerprints, the manifest write and any fetch (`shared.ts:295`). Existing commands pass none, so their behavior is unchanged. The other 54 pre-existing cases still pass in `c4-suite`.
- D5: `requireTaskLocation` requires an integer `location_code` or a non-empty `location_name`.
- D6: the 1-20 seed check is on keyword-ideas only, as the brief scopes it.
- D7: the save path is untouched.
- D8: recordings are byte-equal to the answer files (`cmp` in report). Inputs and manifests are kept in `implementation/live-capture/`.
- D9: `index.ts` and `config.yaml` agree. Registry `validateDeclaredCommands` passes through `integrations:verify` and the runner-entry test.
- Exclusions: no grouping, capping or head-term logic is present.

## Criteria

1. The replay case and the recording case assert byte-equal save, a `search_volume` key on every idea (1,636 ideas, 162 null), the request equal to the input, `data.location_code` 1022764 and the non-zero manifest cost. `check c1: 0`.
2. The recording holds 3 of 3 null volumes at 21167. The saved null-keyword list equals the recording's. `check c2: 0`.
3. Refusals for more than 20 seeds, a missing location, a coordinate, and a refused later task in a mixed list. Each asserts `DataforseoInputError`, no fetch and no manifest. `check c3: 0`. The deliberate break on the real product (validate call removed) gave `check break-validate-hook-removed: 1`.
4. Entry cases through `runIntegrationCli` for both commands, the module list of 7, and the whole file at 60 pass / 0 fail. `check c4-suite: 0`, `check c4-verify: 0`. The live captures also ran through `integrations/_runner.ts`.

`akrogon verify` green on `9c12e042c` (report). No code changed since, so no rerun.

## Grant count audit

2 launches, 2 requests, $0.18, against the bound of 10 requests and $0.50. This matches `check-capture-keyword-ideas-*.log`, `check-capture-search-volume-*.log`, the two `check_start`/`check_end` rows in `issues/timings.jsonl` (runs `7f3226ca…` and `cb73dab5…`, exit 0) and the two manifests with one attempt each. No unexplained paid activity. No fixtures to clean (read-only API).

## Docs

`integrations/dataforseo/README.md` documents both commands and the refusals, and it matches the code. `integrations/docs/*` describe the generic contract, and no documented behavior there changed. No `AREA.md` in the diff.

## Findings

- N1 (Nit): `requireTaskLocation` accepts a task holding both `location_code` and `location_name`, which the docs say not to combine. The concern is a task error from the API. It is deferred because no caller or record builds such a task today, and the API refuses it loudly. It becomes a Fix if a real input from keyword-research-skill sends both.
- N2 (Nit): `keyword-ideas-live.json` adds 5.5 MB (144,300 lines) to the repo because each idea carries `monthly_searches`. It is deferred because the brief requires the real recording committed, the repo already holds the 9.9 MB `locations-us.json`, and `akrogon verify` (lint included) is green. It becomes a Fix if clone or lint time shows a measured cost.

## Verdict

nits
