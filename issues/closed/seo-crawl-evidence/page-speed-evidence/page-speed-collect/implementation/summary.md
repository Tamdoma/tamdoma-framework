# Implementation summary — page-speed-collect

## What landed (lane `page-speed-collect`)

- `be7bb0a77` `feat(pagespeed): collect command, PSI+CrUX clients, resumable pagespeed.json` — new `integrations/pagespeed/` (`index.ts`, `config.yaml`, `README.md`, `shared.ts`, `commands/{collect,doctor}.ts`), `.env.example` `PAGESPEED_API_KEY=` section, 8 `recorded-*.json` fixtures.
- `5f41a7cec` `docs(seo-audit): ingest reads pagespeed.json; crawl runs pagespeed collect` — ingest Run Artifacts row, `pagespeed_all` handler removal, triage CSV→JSON wording, `C3. Collect Page Speed` step in whole-skill-crawl.
- `18b60938e` `test(pagespeed): recorded-run fixture from live pull + collect` — verbatim `pagespeed.json` + provenance + `raw/internal_all.csv` from the locked live run.

## Decisions implemented

- D1–D10: slot model, statuses, holds, retries (10s/30s/60s ×3), sequential PSI (bounded ≤4, simple), CrUX pacing 500 ms, atomic temp+rename writes after every slot, resume merge (`pending` for unseen URLs only, retried-class gate).
- D11: `parsePagespeedFile` hand-rolled schema in `shared.ts`; `setPagespeedRuntimeForTests` seam (fetch/sleep/now).
- D12–D13: doc edits per plan.
- D14: `redact` strips the key and `key=` param from every logged/stored string.
- D15 / R1 (deviation, recorded): `doctor` command exists because `_internal/config.ts` requires `doctor` when `commands` is declared; it reports env presence only, no live calls.

## Live evidence (U3)

Run `2026-10-14T01-59-22Z-91825afd` on `mdconsultingny.com` under chart lock `.seo-crawl-evidence-lock`: pull full tier → collect → `processed: true`, `full_lab_coverage: true`, 54 measured lab slots, 56 `no_data` field slots, remote run + instance folders dropped (`Test-Path` False), lock released. Fixture at `integrations/tests/fixtures/pagespeed/recorded-run/`; ingest replay findings at `evidence/ingest-replay/findings.json` (6635 findings; `pagespeed` 55 incl. coverage + unmeasured-slot listing; `data_not_available` for field no_data and absent conditional exports).

## Known limitations

- PSI slots execute sequentially (within the ≤4 bound; ~15 s/call → ~14 min collect on 27 URLs). A later pass could add a small pool if the bound hurts.
- Quota-endurance behavior proven only against `handwritten-429.json` (R5); live run never hit quota.
- `api_error.reason` stores `status + message`; `request_url` (key-stripped) stored separately.
- `recorded-run` field data is all `no_data` — site below CrUX threshold; no positive field fixture from a real small site.
