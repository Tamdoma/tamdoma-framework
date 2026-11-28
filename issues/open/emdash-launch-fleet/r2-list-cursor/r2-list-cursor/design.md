# Design: r2-list-cursor

## Binding decisions, verbatim

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output, live runs only where a fixture cannot hold the defect; new walks and builds only, no migration of live state.
- 4a: framework fixes reach new builds and walks; repairing a consumer's live state or records is consumer work, recorded only.
- 5a: done-criteria run over recorded responses or local wrangler/workerd; an outside contract a leaf relies on is observed once at charting by the smallest read-only call; no live change.

Operator instruction in force (door message 2026-11-28, whole handed list): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: listing is a question with one right answer, decided by script over a synthetic response shaped like P1 (operator decision O2, 2026-11-29: no recorded real response, no live capture; this overrides 5a's recorded-response wording for this leaf). The outside contract (cursor present while more pages exist, absent on the last) is observed once at charting (P1); no live call in proofs. No fallback for a missing cursor beyond ending the loop, which is the observed last-page shape; no repeated-cursor guard (trust the observed contract, C's guard not taken in map-merged.md).

## Leaf architecture

- Owned: `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (`listR2Buckets`, the local response envelope type), `_shared/libraries/cf-transport/index.ts` (`CfResultInfo.cursor`), one test case in `dev-cf-workers-deploy/test/`.
- Consumers relying on the full list (read-only, unchanged): `deploy-core.ts` bring-up allocation and uploads bucket check, `emdash-profile.ts` permission read, `admin-emdash-fleet/scripts/run-setup.ts`, `run-register.ts`, `run-restore-drill.ts`. Their existing stubs return one page with no cursor, which the loop reads as the last page.
- Open for the plan: whether cf-rest reuses the transport's `CfEnvelope` or adds `result_info` to its local type (C suggested reuse); pick the one with fewer lines.
- Excluded: other single-page lists in cf-rest (B map P1): no report, recorded only.
