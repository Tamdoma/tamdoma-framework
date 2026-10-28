# Review B: sync-units-node-path

Date: 2026-10-28. Phase: check.review. Verdict: **ready**.

Base: `3dacef9c6a68cc8f328958cf665dfd3fa90596f2`.
Reviewed head: `190c3d148e147072050226ea88d2b71003f828e4`.

## Findings

No Fixes, Nits or operator actions.

- **F1 — Binding and counts:** root map → `units` sequence → direct unit map pairs makes nested member IDs unreachable. IDs work independently of key order. Counts use those same bound rows. `unitStatus` remains the authority and `selectUnits` is unchanged.
- **F2 — Writes:** parse errors stop before selection, outcome reads or writes. Descending source-range edits preserve unrelated source text. Missing `updated` and missing unit `status` remain untouched as planned. Installed `yaml` scalar composition code confirms ranges describe source tokens.
- **F3 — Scope and docs:** reviewed all four changed files and both commits against brief C1–C3 and plan D1–D7. Read the reference index, skills area, parallel runbook, sync-manifest subroutine and recorded composition manifest. No documented behavior changed. No AREA file or lesson file changed.

## Verification

Read every cited log below through `akrogon log`. Implementation proofs ran after the final test, product and dependency changes. No planned case was removed, skipped or disabled beyond the plan's explicit sync-only selections. No proof-command correction was recorded or needed.

| Evidence | Criterion and observation | Kept result |
|---|---|---|
| E1 | C1/C2/C3b: nested members before/after status, reordered ID, root-only counts, comments, indent 0/2, parse refusal without writes | `check sync-tests: 0 implementation/check-sync-tests-1793151493549-1335116.log` — 6 pass |
| E2 | C2: outcome authority, byte preservation and enclosing-unit binding | `check sync-scripts: 0 implementation/check-sync-scripts-1793151501620-1337868.log` — 4 pass |
| E3 | C3a: recorded scoped sync, invalid selections refused without writes | `check sync-rewrite: 0 implementation/check-sync-rewrite-1793151506543-1339514.log` — 11 pass |
| E4 | Red-first evidence: previous walker leaves template/reordered units pending and accepts broken YAML | `check new-sync-tests-red: 1 implementation/check-new-sync-tests-red-1793151291165-1215969.log` — both new cases fail at intended violations |
| E5 | Configured checks on reviewed head | `akrogon verify` run `94452a54-bf84-4c56-9c1c-1c4f91e177a9`, setup 0, cheap 0; `implementation/check-cheap-1793151546188-1345000.log` |
| E6 | Additional real CLI probe: selected quoted status changes, unselected status/member bytes/comments remain identical, CRLF and Unicode preserved, output reparses, counts cover two root rows, at both indent styles | `check review-B-scalar-fidelity: 0 implementation/check-review-B-scalar-fidelity-1793151642206-1392497.log` |

E6 used the existing scratch-repo helper and `bun --eval` assertions after the configured setup under the install lock. Both scratch repositories were cleaned in `finally`. The probe compared the whole output against the original with only the selected status token and root timestamp replaced. No code changed during review, so existing configured-check evidence was retained.

## Test-Change trailers

Changed-file classification checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The only existing test path changed is `.claude/hooks/tests/batch-lane-fixtures.test.ts`.

Commit `5d3aabf3661e419e46d9c7ca2672784bdee39b43`:

```text
Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts added two sync criterion cases (template members binding, parse refusal); no existing expectation changed.
```

Accepted: the diff only adds the two cases required by the brief. No existing expectation, fixture or recorded output changes. Product commit `190c3d148e147072050226ea88d2b71003f828e4` changes no test path and needs no trailer.
