# Review A: rejects-assert

- Base: `83e0a1a21c774425d61b92464c2feeb393702383`
- Reviewed head: `cb9cc19160516b48c5b9b8ca31f705e9eb6bd35a` (one commit, 14+/2- in one file)
- Diff scope: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` only — plan's sole owned path. Clean worktree.

## Judgment

### D1/D2 conformance
Both `await expect(runPrep(...)).rejects.toMatchObject(...)` blocks replaced by `let thrown: unknown` + try/catch + `expect(thrown).toMatchObject(...)`. Matcher literals byte-identical to the removed ones (`UNCHANGED_OUTPUT_FAILED`; `UNCHANGED_OUTPUT_NOT_COMPARED` + `context.uncompared_routes`). Catch assigns to `thrown`; matcher sits outside the catch — a resolving `runPrep` leaves `thrown === undefined`, and `expect(undefined).toMatchObject` fails ("received value must be a non-null object"), matching design D3 and the sibling pattern at :6386/:6458. All downstream gate/deployError/log assertions untouched; other `.rejects` uses (e.g. :6599) untouched per exclusion.

### Done-criteria
1. Under 10s on this machine: `time bun test -t 'UNCHANGED_OUTPUT_FAILED' ...` real 4.636s; `-t 'protected live-built route is dropped'` real 4.664s (`implementation/logs/ra-t1.log`, `ra-t2.log`). Proven.
2. Same error code/context: identical `toMatchObject` payloads plus unchanged downstream assertions, all green. Proven.
3. Refusal is load-bearing: deliberate break (`halt` → no-throw in `halt-codes.ts`) made `runPrep` resolve through both halt paths; both proofs failed at `expect(thrown).toMatchObject` (`ra-mut1.log`, `ra-mut2.log`). Reverted, uncommitted; post-revert rerun green at 4.40s/4.30s (`ra-final.log`). Proven.

### Checks
`test_changed` (parity + contracts), `selftest` (3544 pass), `cheap` (`framework:verify:cheap` incl. typechecks/lint) — all exit 0, logs under `implementation/logs/`. Contract warnings in `test-audit-backlink-portfolio` are pre-existing, unrelated to the diff. No `checks` command covers `deploy-core.test.ts`; plan named the direct `bun test` invocations as proofs.

### Docs / AREA.md
No AREA.md or doc in the diff; no documented behavior changed — the change is assertion style internal to two tests.

### Trailer
`Test-Change:` names the exact path, cites leaf design 1a and its chart source, states no expectation semantics changed. Correct.

## Findings

None. No Fix, no Nit — the diff is exactly the locked decision, all three criteria carry direct evidence, and the deliberate break proved the proofs catch a resolving `runPrep`.

## Verdict

`ready`
