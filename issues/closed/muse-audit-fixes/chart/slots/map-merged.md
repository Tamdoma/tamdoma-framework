# Merged territory map: muse-audit (A = claude, B = codex), 2026-09-14

Sources: map-B.md (B), verify-A-1.md and verify-A-2.md (A). Audit line numbers are stale everywhere (both); live lines are in the source files.

## Verdicts

Ready as behavior-preserving leaves (both): B3, P1, P4, P5, P6, P9 (keep expiry prune, keep export), S1 (extract the exact policy, not the shared resolver), S2 (7 kinds, `write-` differs between branch and commit), S3, S4, S5, S6, S7, S8, S9, S10, S11 (does not fix B1 alone), S12 (tagged result keeps two distinct warn strings), S13, S17 (remove both hook-syntax rows and README line), S18 (keep getTiming, GATE_TYPES, GATE_STATUS; rewrite survivor tests' setup), S19, S20, C3.

Ready with corrected contract (both): P3 (schema reuse stays lazy: zero extensions and missing schema must not throw), S14 (helper carries `fatal` and pre-check warnings), S15 (7 invariant BLOCK keys incl. log-route; key order in CLI dump), S22 (typed import fails typecheck: TS2322 x2, TS2345; narrow caller contract, no casts), S24 (base holds only the 5-option intersection; real win is the skills/ahrefs/fingerprint trio).

Held on an operator question: B1 (Q1), P2 (Q2), B2 (Q3), P8 (Q4), C1 (Q5).

Drop as written:
- S23 (both): paths.ts and repo-paths differ on `./`, quotes, whitespace, root-equal; state keys compared through it.
- C4 (both): the two stats test different paths; resolve-first breaks absolute inputs.
- P7 (both): every hook is a one-shot bun process so the cache saves nothing in production (A); caching a success array hides later dir changes and collides with the closed fail-closed lock hook-rule-load-integrity (B).
- S21 (B; A: decisions unchanged but non-framework fast path pays load cost and error boundaries move): drop the eager-import conversion.
- C2 (B probe: `﻿﻿---...` yields `body` today, residue under the proposed formula; A read normalize as idempotent and was wrong): drop as written.
- S16 (both: readers already share parse; gain small; error contracts differ): drop.

## Locks carried (B, confirmed by A)
L1 fail-closed rule loading (closed hook-rule-load-integrity). L2 bun:test isolation and module ownership (closed hook-test-consolidation). L3 selftest blocking. L4 pending-log semantics (closed hook-ergonomics/pending-log-semantics). L5 hooks-reports-import handed off, tsconfig moduleResolution change deferred to toolchain bump. L6 open evidence-input-contracts leaves the pretool mkdir owner unchanged.

## Pitfalls carried (B, A concurs)
R1 concurrency test asserts valid JSON only, not retained fields. R2 reconciliation deletes previously observed keys after a re-read. R3 mutateHookStateStrict differs from writeHookState: no wrapped diagnostic, persists on no-op callback. R4/R5 two checksum registries; 45 CRLF baseline mismatches in checksums.json, regen from committed bytes, last write, and again after rebase (LESSONS 2026-09-13). R6 parity does not certify cache or concurrency equivalence. R9 C1 parallel runner must reap all children and fail on any.

## Grouping
B proposed ten destinations. A proposes five issues, one per verification surface, with parallel leaves inside:
1. hook-state-integrity: B1+S11 (one leaf), P9, state-support (S4 S9 S10 C3), gate-surface (S18 S19).
2. hook-resolution-reuse: P1, P3, P6+S8, S12, P4+S20, P5+S13.
3. hook-validation-surface: S14+S15, S17, S22, S3, S5+S6, S7, S1, S2, B2.
4. verify-toolchain: S24, C1.
5. integration-slug-escape: B3.
Difference is only issue count; leaf boundaries match B's.
