# Review A: same-package-call-refusal

- Base: `70541b90a287e78ab4197943eab49f2ab910e5d6` (origin/main)
- Reviewed head: `210caaa02` (leaf commits `85cce1450` tests + `210caaa02` product)
- Verdict: **nits**

## Verification evidence

`akrogon run-check` receipts on the reviewed head:

- `check call-refs: 0 .../check-call-refs-1792588303728-1829514.log` — 13/13 pass; production-tree test clean after removal; both synthetic `same_package` cases pass.
- `check manual-close: 0 .../check-manual-close-1792588306128-1830546.log` — 16/16 pass; C5/C6 land on `url-indexing` with null gate.
- `check cadence: 0 .../check-cadence-1792588309535-1830966.log` — 8/8 pass.
- `check contracts-verify: 0 .../check-contracts-verify-1792588310026-1831037.log` — no `unknown-phase`/`unclassified-phase` findings.
- `akrogon verify`: `verify cheap: 0 .../check-cheap-1792588407246-1845046.log`; `verify leaf 210caaa02e37edf43d58a3b0362fbabcc4e46f94: green`.
- Plan-time deliberate break: `check call-refs: 1 .../check-call-refs-1792588169398-1706547.log` — the three shipped `seo-fix-call` calls failed `same_package` before removal.

## Criteria

- C1 (phase removal, contract classification): met — `seo-fix-call` gone from all three frontmatter lists and tables; handoff rows re-pointed to `seo-audit-call → url-indexing` keeping PCC-×15/×37/×37 codes; `contracts:verify` green confirms every kept phase classified.
- C2 (same-package refusal): met — `same_package` reason added; extension-inserted calls checked via `parseAllSelectablePhases`; cross-package (`seo/technical-seo-audit`, `strategy/journey-strategy-audit`) clean; shipped tree clean.
- C3 (advance to url-indexing, no gate): met — C5/C6 green; `armManualCheckpointGateForPhase` arms only manual checkpoints, so landing on the worker phase arms nothing.
- C4 (runbook rule + checkpoint presentation): met — paragraph added to `blueprint-call.md`; all three `url-indexing` checkpoint items name `website/technical-seo-fix` and `dev-index-urls` Direct Mode.

## Docs check

- `blueprint-call.md` (changed): reviewed — same-package rule stated, refusal named.
- `framework-overview.md` (changed): flow diagram updated; the only diagram reference to the removed phase.
- `orchestrator.md` line 85 call row: still accurate — cross-package calls still exist (`seo/technical-seo-audit`, `strategy/journey-strategy-audit` extension).
- `docs/extensions.md` field list: `invokes_blueprint` still a valid extension phase field.
- `technical-seo-fix` blueprint: unchanged per design; no caller references inside it.
- `skill-dependencies.yaml:336` mentions the audit→`technical-seo-fix` deliverable consumption — still accurate (the fix walk consumes the audit pack when run separately).
- `meta-create-extension` subroutine mentions `invokes_blueprint` as a field — field list, no call-flow claim.
- No `AREA.md` files in the diff.

## Findings

### Nits

- **N1** — `blueprint-call.md` new sentence reads "refuses a `invokes_blueprint` target" (article "a" before a code token; elsewhere the doc uses "an `invokes_blueprint`" would read better). Nit: cosmetic grammar, no wrong claim, no reader misdirection.
- **N2** — Contract row ids were renamed (`seo-fix-indexing-handoff` → `seo-audit-indexing-handoff`) where plan D1 said "keep its id". Nit, not a defect: ids are opaque to `contracts:verify` (only `failure_code` uniqueness is enforced), nothing references row ids outside the tables (verified by grep), and the rename matches the new edge. The plan's D1 resolved the open question permissively ("may keep"), not as a lock on the string.
- **N3** — `framework-overview.md` diagram line `(then SEO Fix runs as its own walk)` — accurate but terse; the operator-facing detail lives in the checkpoint items. No wrong claim today.
- **N4** — C8 test locates the checkpoint item via the first `url-indexing`-matching line under `## User Checkpoints`; if a later reorder put another `url-indexing` mention first the case could check the wrong line. Nit: holds against current files and the failure mode is a false pass only after an unlikely reorder.

No Fixes. No `AREA.md` paths to verify. No lesson lines touched.

## Test-Change trailers (noted for completeness; B judges)

`85cce1450` carries three `Test-Change:` trailers, one per changed old test
file, each citing its done-criterion.
