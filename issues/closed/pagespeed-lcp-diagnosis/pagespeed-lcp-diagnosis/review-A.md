# Review A: pagespeed-lcp-diagnosis

Base: `fbc38bcc002140c2a71ec3e4c425aec7c4e1c8f5`. Reviewed head: `922aa373aaa81c15c97d4f1152c2bad7f4c8388d` (commits `edeb3641b` tests, `922aa373a` product).

## Diff vs plan

- `parseLcpDiagnosis(audits)` in `collect.ts` matches D1–D4: audit located by id `lcp-breakdown-insight`; node/table items located by `type ===` membership, never offset; rows read by keys `subpart`/`duration` → `duration_ms`, item order preserved; whole key `null` on absent audit, `scoreDisplayMode === 'notApplicable'`, or non-record `details` / non-array `details.items`; per-half `null` when node or table item is missing; missing node scalars write `null` (no invented strings); table present with zero usable rows → `subparts: []` (D4's flagged choice).
- `shared.ts` matches D5: exported `LcpDiagnosis`, `lcp_diagnosis?: LcpDiagnosis | null` optional on `LabSlotMeasured`; `validateLabSlot` untouched.
- D6 holds: no `rank-pagespeed.ts` or `recorded-run` change; ingest/triage docs untouched.
- Exclusions respected: nothing carries the element into findings.json or the remediation plan (Off route); no CLS culprits, no `metricSavings` generic retention, no `LCP === 0` guard change.

## Done-criteria vs tests

1. Recorded replay carries H1 element + both subparts — test `lcp_diagnosis > recorded PSI replay…` red at `plan-collect-lcp` (exit 1, `lcp_diagnosis: undefined`), green at `impl-collect-lcp` (30/30, exit 0). Satisfied, red-before/green-after as the criterion names.
2. Three derived-copy shapes — sibling cases cover no-node (element null, subparts kept), selector-only/no-table (subparts null, `snippet`/`node_label` null not invented), absent audit and `notApplicable`+`details:null` (whole key null beside `lighthouse_version`). All red→green on the same runs. Satisfied.
3. `lcp_diagnosis` reaches `pagespeed-ranked.json`; keyless files still rank — T7 asserts verbatim pass-through plus `recorded-run` still ranking with the key absent; `bun test --isolate ./integrations/tests/pagespeed.test.ts` also named and green. Satisfied. T7 was green at plan (spread + tolerant validator); the plan recorded that, no red claim made.

Condition checks CD1–CD5 each have a discriminating case and a recorded temporary-violation red in plan.md; the violation implementation was discarded before the test commit (verified: product code only appears in `922aa373a`).

## Evidence

- `implementation/check-impl-collect-lcp-*.log`: 30 pass / 0 fail.
- `implementation/check-impl-rank-lcp-*.log`: 20 pass / 0 fail.
- `implementation/check-cheap-*.log`: `akrogon verify` → `verify leaf 922aa373a…: green`.
- Report maps every criterion to its proof; no paid launches, no grant counts — consistent with the artifacts (no `capture-*` pairs beyond run-check logs, all `check <label>:` lines present).

## Docs

No AREA.md in the diff; integrations' `AREA.md` is not touched and `integrations/pagespeed/README.md` documents only statuses and the run flow — no documented behavior changed (the new key is an additive field on `measured` slots; no page describes measured-slot contents). No documented-behavior change found.

## Checks

No red check with any cause: verify receipt green on the reviewed head. No retries or known-red judgment needed.

## Verdict

`ready` — no Fixes, no Nits.
