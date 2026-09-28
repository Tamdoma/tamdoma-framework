# Review B: manual-gate-entry

Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`
Reviewed head: `20f76cd4e5e9dab09888430f0f0e9a2895af84b2`
Debate: no, so no positions or rebuttal artifacts are expected.

## Scope checked

7 files, +650/-9: `hook-state-checkpoint.ts` (arming plus entry and approval wiring), `hook-state.ts` (re-export), `posttool-core.ts` and `advance-phase.ts` (destination arming), `run-fixture-network.ts` (`TO_GATE` rewrite), `manual-gate-entry.test.ts` (new, 5 tests), `checksums.json` (3 refreshed plus 1 added). No `AREA.md` in the diff. `resolve-gate.ts` untouched per the design exclusion. V1 fixture line `:499` intact.

## Findings

No Fixes. No Nits.

F1 (checked, not a finding): the full `--to-gate` run exits 1 at `per-site-audit` with `planned_page_missing` for the same two routes on final head. This is definitionally independent of this leaf: the failing step runs before the `TO_GATE` block, and no leaf runtime code executes on the fixture step path. Identical signatures are logged for clean main, unmodified lane HEAD, and final head (`logs-u2/main-baseline.log`, `logs-u2/head-baseline.log`, `logs-b/fixture-togate-lane.log`). The rewritten block itself is proven by the verbatim harness. Not a defect in this diff, so not a Fix.

## Verification evidence

First-hand reruns on the reviewed head:

- `bun test --isolate ./.claude/hooks/tests/manual-gate-entry.test.ts` → 5 pass, 0 fail, 57 expects
- `bun test --isolate ./.claude/hooks/tests/phase-actor.test.ts` → 34 pass, 0 fail
- `bun implementation/logs-b/togate-harness.ts` → HARNESS PASS, gate fields exact, index 11, pending block present
- `grep -rln "parseBlueprintPhases(" .claude/hooks` outside tests and scripts → only `phase-actor.ts`
- Recomputed all 4 touched `checksums.json` entries with exported `generateChecksum` → MATCH
- `grep setCheckpointGate` in `admin-satellite-approve/scripts/` → no matches; `SKILL.md` holds only the Must-Not prohibition; fixture holds only the `:499` v1 line
- Read the full test file: real advance, real approval, real entry, no mocks of the unit under test; red log shows 4 fail on base with the main replay among them

Accepted from the report without rerun (no branch changes since, logs at this head): `hooks:selftest` 1882 pass exit 0, `hooks:parity` 17 pass, `contracts:verify` ok, `hooks:typecheck` clean.

Plan and design conformance: D1 signature preserved with entry served by a module-internal phase-direct split forced by the effective-phase closure test; D2 predicate and D3 idempotency exact; all four D4 sites arm inside their existing transaction with cohort-final gating intact; D5 completing-skill block byte-untouched; D6 fixture path proven; D7 single test file; D8 surgical checksums. Brief N1 naming note respected. Design exclusions honored.

Docs: opened `interaction-checkpoints.md` (`:35`, `:273`). No documented behavior changed: the skill-completion arming claims hold verbatim, and no page claims anything false about manual phases.

## Verdict

ready
