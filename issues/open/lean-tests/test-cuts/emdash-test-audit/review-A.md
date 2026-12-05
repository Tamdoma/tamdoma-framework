# Review A — emdash-test-audit (initial, check.review)

Base: `e6e6ec18ec0797941731736245c6675730b4d8dc` (origin/main after implement-end rebase). Reviewed head: `2ffe8456a3a48cafe34aeb68e3c0d7b73cb1fbd6`.

Diff shape: 47 files changed, +483/-1404. 44 test-classified paths (7 full deletions incl. fixture files, 37 modifications) + kit/emdash/local-dev.ts product edit + offer-hub.ts helper edit + 2 learnings files. No docs/AREA.md files in the diff; no behavior-documenting page exists for the internal test-boot helper beyond the kit README, which makes no claims about boot retry behavior — no documented behavior changed.

## Evidence inspected

- `implementation/report.md` + `implementation/yield-and-dispositions.md` — read in full.
- All 13 verdict tables — read selectively (t0-u1, t2-u1, t2-u3 in depth) plus row-level greps across the rest; objection/answer quality sampled on the seed mode-invariance family and the backup-site DUP family: objections attack the weakest point (input-identity, unplanted arms) and answers name what was read (source lines, fixture contents, plant logs). Not rubber-stamped.
- A1: my own parser run reproduced `tables=13 rows=1293 files=98` valid, matching `check impl-a1-table-validation-final: 0`.
- A4: `git diff base...HEAD --stat` over the three protected files is empty — verified myself, byte-unchanged.
- A8: extracted `git log` trailers vs `git diff` test-classified paths myself: exact 44/44 set equality, zero missing/extra.
- A5: read the full cause-fix diff of `local-dev.ts` and `offer-hub.ts`: astro collision detection + one retry on a freshly probed port, wrangler early-exit retry once, dev-log tail carried in the throw message (the lesson 2026-12-01 applied mechanically at the exact point of harm). Forced red/green plant pair cited (`check-t0u1-causefix-astro-collision-red/-green`); post-fix green reruns cited per R file. The fix removes the mechanism rather than retrying blindly — the collision retry fires only when the lock proves the child incremented away from the requested port.
- Spot-checked executed deletions against the live tree: write-profile `staticDistDir` case gone with catcher `both trees` present; first-boot reversed `media bad headers fails` present while `cache headers pass` gone; redirect-split 7 cases remain with independent-table catcher; cache-proof-live.test.ts absent (runner scripts correctly retained per D13); gallery-1.jpg absent with deterministic generation in build-seed.test.ts reading exactly the committed-file-absence condition; IMAGE_TOO_LARGE negative dir contained only the jpg at base, so its disappearance is correct.
- F1's wiring check (372 pass over verify-aliases/on-demand/spawn-scan), fixture before/after expect-count pairs (identical counts), size scan (nothing over 2 MB in leaf areas; 512 KB leaf-root scan clean of test data), and trailer verification — all cited logs exist in implementation/ (369 check logs total).
- The in-lane spine.test.ts failure and its disposition: read the failing output (FIRST_BOOT_SIGNED_IN_LEAK at spine.test.ts:117 inside the 19-minute parallel conversion lane), the isolated retry green (2/2, `check impl-final-spine-test-retry: 0`), and the standalone full spine green (`check impl-final-spine-full2: 0`). The leaf diff touches no cache/fetch/serve logic reachable by check 6; the protected spine.test.ts is byte-unchanged. The leaf's only product diff adds boot retries, which cannot make an anonymous copy change after a signed-in fetch — mechanism mismatch. Accepted as inconsistent flake with the thin-evidence caveat recorded as Nit N3.
- `akrogon verify` green receipt exists for the reviewed head `2ffe8456a3`.
- Lesson addition conforms to the lesson rule (mechanism/date/history line + history file with case/evidence/learning); it is an addition, not a removal, so no Retire-exit proof is owed.

## Fixes

None.

## Nits

- N1 — end-offer case removals are guard-wrapped, not body-deleted. X3 implemented the 17 end-offer deletions as `if (cliTarget !== null)` / `if (target.kind !== "on_site")` guards inside the shared `endSuite` body because three suites share one body; the executions are verifiably gone (junit per-suite counts), catchers verified present, lanes green. Deferred because: the executions — the thing the verdicts actually owned — are removed, coverage loss is zero, and the alternative (duplicating the shared body into three independent describes to allow literal deletion) is a riskier restructuring than the verdicts justify. Promotes to a Fix if a reader is ever confused into editing the dead-in-function-suites bodies as if live, or if a fourth suite is added that silently re-includes them — a one-line comment at the guard sites naming them as audit-removed executions would close it cheaply.
- N2 — the audit-era record names a byte-copy path `test/emdash-kit/site/src/emdash/local-dev.ts` that does not exist in the tree (kit consumers import the kit file directly). Impeccable fix alignment in practice — there is exactly one local-dev.ts and it is the edited one — so this is a record-wording nit, not a fix defect. No promotion path needed beyond accurate reporting.
- N3 — the FIRST_BOOT_SIGNED_IN_LEAK flake judgment rests on one occurrence under max host load plus two green reruns. The mechanism (anonymous HTML differing before/after a signed-in page load) is timing-sensitive by construction, but one occurrence cannot exclude a rare real regression in the serving path. Promotes to a Fix (against product, not this leaf) if the code appears again in any lane on main.
- N4 — one objection wave ran 4 workers against the 3-worker cap (process rule in worker-protocol). No artifact impact; recorded here so the deviation is visible to B rather than only in A's own report.

## Verification notes

- No paid or live operations exist anywhere in this leaf; budget comparison vacuous.
- `implementation/report.md` runs the planned proofs through the commands plan.md names; no planned test is skipped, filtered or disabled — deletions are the leaf's purpose and each carries its verdict chain.
- All green proof runs postdate the final content of the files they exercise (implement-end reruns on the rebased head).

Verdict: nits
