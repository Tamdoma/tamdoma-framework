# Implementation report: dataforseo-keyword-commands

## Grant count lines

Grant: readiness `grants[0]` (operator 2026-11-15, signposts N3). Bound: at most $0.50 total and at most 10 API requests for this leaf, counting every request that reaches a paid endpoint. Prior use read from plan.md: 0 launches, 0 requests, $0.

1. Launch 1, `keywords_data/google_ads/keywords_for_keywords/live`, slot A, count so far 0 requests / $0, unit: requests and USD. Pre-check: 0 + 4 ≤ 10 and $0 + $0.10 ≤ $0.50. Outcome: done 2026-11-15T19:35:57Z, 1 request (1 attempt), HTTP 200, task 20000, cost $0.09, manifest `manifest-20261115T193557.443-c9272e65.json`, answer `keyword-ideas-af94937de7f7f55c.json`, `check capture-keyword-ideas: 0`. Total so far: 1 request, $0.09.
2. Launch 2, `keywords_data/google_ads/search_volume/live`, slot A, count so far 1 request / $0.09. Pre-check: 1 + 4 ≤ 10 and $0.09 + $0.10 ≤ $0.50. Outcome: done 2026-11-15T19:36:12Z, 1 request (1 attempt), HTTP 200, task 20000, cost $0.09, manifest `manifest-20261115T193612.946-9793d6fa.json`, answer `search-volume-1da777debb6d0e1d.json`, `check capture-search-volume: 0`. Total so far: 2 requests, $0.18 of $0.50.

No retries or repeat calls. No bound warning was needed and the stop_line was never approached. Headroom left: 8 requests, $0.32.

## Base and head

Base `a6069248b019a5f95627b83e8aa8f7b494926c7a` (refresh at the start and before verify: branch already on `origin/main`, no move). Head `9c12e042cd7493573f3732d12daa9b715d48342d`. Commits: `dfc187125` tests (planning), `71178dc01` U1 product, `9c12e042c` U2 recordings.

Mode: serial-solo (every plan wave holds one unit), so A implemented with no workers.

## Changed files

- `integrations/dataforseo/shared.ts` — `PaidSpec.validateTask?`, called in the pre-request field loop (D4). Exported `requireTaskLocation` (D5).
- `integrations/dataforseo/commands/keyword-ideas.ts` (new) — D1, D2, D3, D6 (1 to 20 seeds, then location).
- `integrations/dataforseo/commands/search-volume.ts` (new) — D1, D2, D3, with `requireTaskLocation` as its check.
- `integrations/dataforseo/index.ts`, `config.yaml` — register both commands (D9).
- `integrations/dataforseo/README.md` — two command lines plus the refusal clause (D9). This was the only doc the plan named.
- `integrations/tests/fixtures/dataforseo/keyword-ideas-live.json`, `search-volume-live.json` (new) — real captures, byte-equal (`cmp`) to the answer files in `implementation/live-capture/outputs/`. Inputs are in `implementation/live-capture/inputs/`.

## Criterion → proof (all on `9c12e042c`)

| # | Command | Result |
|---|---|---|
| 1 | `akrogon run-check --name c1 -- bun test ./integrations/tests/dataforseo.test.ts -t 'keyword-ideas'` | 5 pass, `check c1: 0 implementation/check-c1-1794771389903-2037950.log` |
| 2 | `akrogon run-check --name c2 -- bun test ./integrations/tests/dataforseo.test.ts -t 'search-volume'` | 4 pass, `check c2: 0 implementation/check-c2-1794771390115-2038064.log` |
| 3 | `akrogon run-check --name c3 -- bun test ./integrations/tests/dataforseo.test.ts -t 'keyword command refusals'` | 4 pass, `check c3: 0 implementation/check-c3-1794771390272-2038171.log` |
| 4 | `akrogon run-check --name c4-suite -- bun test ./integrations/tests/dataforseo.test.ts` | 60 pass, 0 fail, `check c4-suite: 0 implementation/check-c4-suite-1794771390587-2038254.log` |
| 4 | `akrogon run-check --name c4-verify -- bun run integrations:verify` | `integrations: ok`, `check c4-verify: 0 implementation/check-c4-verify-1794771390775-2038338.log` |
| 1, 2, 4 | the two live captures through `integrations/_runner.ts` (count lines above) | `check capture-keyword-ideas: 0 implementation/check-capture-keyword-ideas-1794771364466-2036868.log`, `check capture-search-volume: 0 implementation/check-capture-search-volume-1794771375596-2037283.log` |
| all | `akrogon verify` | `verify leaf 9c12e042cd7493573f3732d12daa9b715d48342d: green`, 21 s wall |

Live facts: keyword-ideas returned 1,636 ideas, 162 with null `search_volume`, `data.location_code` 1022764. search-volume returned all three phrases with `search_volume: null` at 21167, so the criterion 2 contingency capture was not needed.

Deliberate break on the real product: removed the `spec.validateTask?.(task, index)` call. Result: `check break-validate-hook-removed: 1 implementation/check-break-validate-hook-removed-1794771397457-2038663.log` (3 of 4 refusal cases red; the coordinate case stays green because the allowed-field check catches it, per D3). Reverted, tree clean. The planning-era per-condition reds are in `plan.md`.

Unchanged planned proof commands: no proof command was corrected.

## Known limitations

- `keyword-ideas-live.json` is 5.5 MB, not the ~1 MB plan.md guessed, because each idea carries `monthly_searches`. The repo already commits the 9.9 MB `locations-us.json`.
- Recordings show one metro and one state. Town-level volume stays unproven, as the design's P34 limit says.
- Unverified criteria: none.
