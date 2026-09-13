# Implementation report: wireframe-traceability-script

## What landed

- `scripts/verify-section-traceability.ts` (new): the real gate. Flags `--manifest --output --research --ia [--json]`; exit 0 PASS / 1 FAIL / 2 usage-or-IO. Reads `manifest.units[]` (`status === 'complete'`), `units` absent/non-array → exit 2 naming `units`. Gate logic verbatim from the old fixtures script: sidecar existence, public↔sidecar ID parity both directions, `source_tier` enum, `source_name` resolution, consensus waivers.
- `scripts/verify-section-traceability-fixtures.ts`: stripped to a feeder — `expected.json` discovery, `assertHookParse` over every `wireframes/*.md`, `spawnSync(process.execPath, [gate, …, '--json'])` per scenario.
- 9 fixture manifests converted `templates:` → `units:` rows; new `fixture-multi-stem` (SERVICE-AREA → county + city rows) with pass and `unbacked-section` scenarios.
- `contracts.md`: `units[]` example with split rows, multi-stem prose, `manifest.yaml` named authoritative stem list, SERVICE-AREA/SERVICE-AREA-COMBO marked expandable.
- `finalize/section-traceability.md`: Steps 1-5 → script invocation, non-zero → HALT with printed codes.
- `process-wireframing.md`, `compute-template-batches.md`, `wireframe-merge.md`: per-row/per-stem wording, split `unit_id` convention.
- `package.json`: both scripts added to `skills:typecheck`.

## Tests run

- `bun run test:section-traceability` → 11/11 scenarios PASS.
- `bun run skills:typecheck` → exit 0.
- `AKROGON_BASE=33223fd343b1b84dd0aaa1eee07ab6f09d121a3b bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio only).
- `bun run hooks:selftest` → 1507 pass, 0 fail.
- Manual gate invocations (worker 1): all 9 fixture roots produce expected verdicts/codes; missing flag/file/`units` → exit 2.

## Known limitations

Per plan: consensus coverage enforced per emitted stem (waiver mechanism covers legitimate omission); split-stem naming comes from the IA/worker; downstream skills reading the contracts.md mapping table directly still miss split stems until they switch to `manifest.yaml` (contract now names it authoritative; converting readers is out of scope).

## Unverified criteria

None.

## Repair round 1 (check.fix)

Findings: F1 (B) / N1 (A) — `kit/quickref.md:24` stale "One wireframe per template type" rule; N2 — `wireframe-merge.md:49` per-template wording.

Repair `72436846b` (before `dabb2e90c`): quickref.md rule → "One wireframe per manifest row (one per emitted stem). A template type may expand to multiple stems; `manifest.yaml` is the authoritative stem list."; quickref.md:16 "per template type" → "per wireframe"; wireframe-merge.md:49 "no template types" → "no manifest rows".

Tests: `bun run test:section-traceability` → 11/11 PASS; `hooks:parity` → 36/0; `contracts:verify` → ok.
