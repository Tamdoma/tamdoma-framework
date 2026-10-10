# Cheap checks: merged view, 2026-10-10

Sources: cheap-checks-B.md, cheap-checks-C.md, A's inspection. HEAD b7ff45e46.

## Agreed

- M1 (A,B,C). Move `test:schema-version-bumps` from rest-a (package.json:163) into `framework:verify:fast` (:166), run once across fast and core, and update `fastBaseline` in verify-aliases.test.ts:11-22.
- M2 (A,B,C). Seats do not run full `framework:verify` (round 3 1a). The selector stays with selector-lock. Fail-fast stays with fail-fast. Fast keeps showing every failure.
- M3 (A,B,C). Today `test` and `test_changed` repeat parity and contracts (config.yaml:8-13). Remove the duplication. `merge_covers` changes in the same edit as `checks`, because akrogon refuses a covered name that is not a check (akrogon src/config.ts:65-77).
- M4 (B,C). A planted lint, typecheck and missing-schema-bump defect each fail the configured pre-merge command. Run time is recorded with no ceiling.
- M5 (B,C). The three core-suite defects (unit-outcome-evaluator, motion-coverage-probes, log-facts-reader) stay merge-only here. unit-outcome-evaluator failed in hooks:selftest, which seats already run (C).

## Disagreements

- X1. One entry or named checks.
  - (B) One entry. `checks.test_changed` runs `framework:verify:fast` with its AKROGON_BASE guard. Remove the other check names. `merge_covers: [test_changed]`. One list, no second list to drift.
  - (C) Named checks: lint, the 4 typechecks, schema-version-bumps and the 2 secret-env validators, each its own `checks` name. hooks:selftest stays its own name. verify-aliases.test.ts reads config.yaml and asserts `checks` equals fast's members plus test_changed, and `merge_covers` equals `checks` minus test_changed. Reason: a red named check tells the seat which suite failed without reading a bundle log. The added set measured about 8 s per run (2026-10-10, load 2.35 on 32 cores).
  - (A) Leans C. The equality assertion removes B's drift concern. Both options still run hooks:selftest at every check (B E8: 154.7 s).
- X2. Lint at the repo root (C P1). `bun run lint` (`biome lint .`) exits 1 wherever issue worktrees or `.temp` proof copies hold nested biome.json files. Linting the declared roots (`.claude integrations shared`, biome.json:10-19) exits 0 in 0.7 s. B does not address it.
- X3. Base for the schema gate (C P4). schema-producer-gate.ts:98 uses `git merge-base main HEAD`. In a seat worktree, local `main` can be 50-235 commits behind the stack base (#207). (C) resolve from AKROGON_BASE. (B E4) moving the gate keeps its real base semantics, and replacing it with a similar diff check changes the proof.
- X4. Main red on secret-env-index (C P6, Q1). A checked 2026-10-10: local main fails env-example-drift, but origin/main 26320418e passes (temp worktree, exit 0). The formspark integration declares the names. Local main was 9 commits behind. Not a base-red today.
- X5. Bun runtime (C Q2). Running Bun 1.4.2 against a pin of 1.4.2-canary.20261008.1 (package.json:242, per C). C proposes a runtime assert in the cheap set. B does not address it. (A) It touches load-flakes and the stall record. Raised, not settled here.
- X6. Scope of the outcome (B Q1, R7). Cheap checks catch 6 of the 10 merge-only defects (lint x4, schema x2). The core-suite class needs selector-lock or a chosen pre-merge proof. The leaf must say which classes it covers.
