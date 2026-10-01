# emdash-launch spine recordings (r10, 2026-10-01, emdash 1.0.1)

Read-only captures from the live r10 worker
(`https://emdash-launch-r10.withered-silence-050f.workers.dev`) plus L4/L5
outputs from the r10 gated launch. Frozen evidence for spine stages 2 and 4.
Re-record only when an outside call changes (then update this file).

- `l4-preflight.json` — `runEmdashPreflight` output (read-only rerun, same account).
- `l4-prep.json` — emdash prep evidence (`workers-prep.json` as written).
- `l4-bringup.json` — emdash bringup evidence with wrangler invocation
  stdout/stderr bodies trimmed to lengths (argvs intact; secret values are never
  in argv — `secret put` takes names only, values via stdin).
- `l5-gate.json` — gate record (credential-free by construction: ids + proofs
  only) plus `launch.json` gate/close steps.
- `check2-crawl-compare.json` — recorded result of the real `crawl-compare.ts`
  run against the live r10 worker and its approved build (read-only GETs):
  exit code, stdout, `.compare-report.json` and `.crawl-manifest.json`.
  Stage-4 check-2 replay returns this exit code and stdout.
- `check3-cache.json` — `sequence` (warm edge reads) plus `cold_pairs`
  (cache-busted fresh keys showing MISS then HIT; read-only, no purge needed).
  Stage-4 check-3 replay asserts health on `sequence` and the MISS→HIT
  transition on `cold_pairs`.
