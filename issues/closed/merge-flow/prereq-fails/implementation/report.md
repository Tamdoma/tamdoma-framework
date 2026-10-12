# Implementation report: prereq-fails

Base: `83e0a1a21` (AKROGON_BASE) · Head: `99a602fc6` · Mode: delegated, one wave of 3 workers (U1/U2/U3, disjoint paths, no shared resources, no inter-unit deps).

## Commits on the leaf branch

| Commit | What | Seat |
|---|---|---|
| ef52186c2 | proof tests (prereq-fails.test.ts + deny-symlink-preload.ts), committed red before product code | A (plan.synthesis) |
| b8a15ff02 | U1: page-measure exports resolveBrowserBinary; run-fixtures chrome case fails MISSING_PREREQ + `--only` filter | worker u1 (cherry-picked ea52063) |
| 1896f7855 | U2: manifest-enforcement / csp-spine / variant-count MISSING_PREREQ; check-variant-count-proofs message | worker u2 (cherry-picked 5ad6fbb) |
| af963a552 | U3: lens-closure MISSING_PREREQ; test:cf-pages-deploy explicit 8-file list; smoke reason comment | worker u3 (cherry-picked 9d0c7f9) |
| d9a6ccea4 | A's correction: smoke-reason regex matched across a comment line wrap — split into atoms | A |
| 99a602fc6 | verify-aliases: allowedOrphans set covering the deliberately-excluded smoke file | A |

## Changed files and reasons

- `.claude/skills/_shared/libraries/page-measure.mjs` / `.d.mts` — export `resolveBrowserBinary` so the gate reuses the live resolver (D2).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — chrome case uses `resolveBrowserBinary`, fails `MISSING_PREREQ(headless Chrome)` on null; `--only <substring>` filters executed cases (`captureCase` wrapper; non-matching print `SKIP <name>`) (D2).
- `.claude/hooks/tests/manifest-enforcement.test.ts` — skip catch → `MISSING_PREREQ(unprivileged symlink creation)` throw (D3).
- `.claude/hooks/tests/csp-spine.test.ts` — `describe.skip`/placeholder removed; `load()` throws `MISSING_PREREQ(csp-spine stage-1 recording)` (D4).
- `.claude/hooks/tests/variant-count-proofs.test.ts` — three early-return guards deleted; `check-variant-count-proofs.ts` missing-evidence message carries `MISSING_PREREQ(variant-count recordings)` + provide hint (D5 + implementation note).
- `integrations/tests/lens-closure-proof.test.ts` — skip catch → `MISSING_PREREQ(unprivileged symlink creation)` throw (D6).
- `package.json` — `test:cf-pages-deploy` names the 8 non-smoke test files explicitly (D7).
- `.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts` — reason comment added; `CF_SMOKE_TEST` routing skip untouched (D8, criterion 4).
- `.claude/hooks/tests/verify-aliases.test.ts` — `allowedOrphans` for the deliberately-excluded smoke file: the closure-orphan check exists to catch accidental drops; this exclusion is the leaf's done-criterion, recorded in place.
- `.claude/hooks/tests/prereq-fails.test.ts`, `.claude/hooks/tests/harness/deny-symlink-preload.ts` — the criterion proof file and preload (plan D9).

## Commands run (evidence)

- Criterion proof `bun test ./.claude/hooks/tests/prereq-fails.test.ts` → **11 pass / 0 fail, 20s**. Each MISSING_PREREQ break case ran the real removed-prerequisite path (scratch PATH without Chrome/blepsis, stage-1 rename, fs-denying preload, empty replay dir).
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'headless chrome'` → `PASS rendered-review prep captures real pages through headless chrome`, exit 0, ~17-19s wall (real Chrome + blepsis capture).
- `bun test ./.claude/hooks/tests/manifest-enforcement.test.ts ./.claude/hooks/tests/variant-count-proofs.test.ts` → 11 pass (worker-verified, rerun by A during pick).
- `bun test -t 'stage 1' ./.claude/hooks/tests/csp-spine.test.ts` → 3 pass.
- `bun test -t 'symlinked evidence path' ./integrations/tests/lens-closure-proof.test.ts` → 1 pass.
- `bun run test:cf-pages-deploy` → 98 pass / 0 fail across 8 files; smoke file absent from the run.
- Check `parity` → 23 pass, exit 0.
- Check `contracts` → exit 0 (pre-existing `outputs_written` shape warnings in test-audit-backlink-portfolio subroutines).
- Check `cheap` → exit 0 (includes typecheck; the `resolveBrowserBinary` .d.mts declaration typechecks).
- Check `selftest` (`hooks:selftest`) → **3555 pass / 0 fail, 283s wall**. First run had 1 red (`verify-aliases` closure-orphan flagging the intentionally excluded smoke file); fixed by the allowedOrphans whitelist commit, rerun green.
- Check `test_changed` → run by each worker (`akrogon run-check --name 'test_changed' --leaf <leaf>`), exit 0 (parity 23 pass, contracts warnings only).

`test` check (parity + contracts, per its definition) is covered by those two runs. `merge_checks` (`verify`) not run — merge-only per protocol.

## Done-criteria → evidence

1. Five proofs fail MISSING_PREREQ with prerequisite removed → `prereq-fails.test.ts` criterion-1 describes, all 5 pass.
2. Each runs and passes with prerequisite present → criterion-2 describes + the per-file runs above.
3. Smoke file out of merge coverage with reason recorded → criterion-3 describes + `test:cf-pages-deploy` output (8 files, no smoke).
4. Routing skips stay → criterion-4 describe asserts the lighthouse `process.exit(0)` skip and `CF_SMOKE_TEST` `test.skip` gate still present.

## Known limitations

- `run-fixtures.ts --only` prints filtered cases as `PASS SKIP <name>` (status pass with SKIP-prefixed name) rather than a distinct skip status — CaseResult has no third state and adding one was bigger than needed; the proof asserts on the real case's PASS line and the MISSING_PREREQ failure, which is unaffected.
- The deny-symlink break proofs patch `fs` via preload rather than revoking OS permission — recorded in plan.md's open limitation; the exercised code path is the real one.
- `prereq-fails.test.ts` renames the committed `stage-1` recording for ~1s; safe because `bun test` runs files sequentially (verified empirically and by absence of `--parallel` in the selftest command).

## Unverified criteria

None — all four criteria proven green above.
