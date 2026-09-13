# Review B: state-authority

Base `7e08439ca`, reviewed head `9490db0f` (19 files, +355/−48). Debate off (`debate: "no"`), no position artifacts expected.

## Verification evidence

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 48 pass, 1 skip (credential-gated smoke), 0 fail.
- `bun run test:satellite-network-blueprint` — all PASS incl. `eighteen-phase-walk: walked=18 site-1=domain_ready`.
- `bun run hooks:selftest` — 1333 pass; `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `test:migrate-deploy-workers:typecheck` — clean.
- `bun run hooks:parity` — 13 pass; `contracts:verify` — ok; `hooks:verify-mojibake`, `test:image-prop-wiring` — pass.
- `skills:generate-schemas` — regenerated `deploy-error.schema.json`, diff is exactly the code swap.
- `grep -rn LEDGER_STATE_NOT_BUILT .claude/` — zero hits.
- `bun run hooks:verify` fails at `hooks:verify-libraries` (`library-target-uncovered` on `write-content/SKILL.md → finalize/sync-manifest`); reproduced identically on clean base `7e08439ca` via stash — pre-existing, unrelated.

## Criteria check

1. Table module exists with all 14 enum states; `ledger.ts`, `force-reset.ts`, `satellite-ledger.ts` import it; `site-state.test.ts` asserts enum↔table parity both directions. Met.
2. `writeSiteState` validates, no-ops on self-write, stamps timestamps; `recordPhaseCompletion` maps the three named phases; blueprint walk proves `building → built → audited → domain_ready` end to end. Met.
3. Preflight requires `domain_ready` with `expected_state`/`actual_state` context; rollback lands on `domain_ready`; runbook cites `lib/site-state.ts`. Met.
4. Fixture advances via the real `writeSiteState` under a per-fixture `TAMDOMA_TEST_SPEC_ROOT`; `planned` site halts with the contract code (new test). Met.
5. All suites pass except the pre-existing `hooks:verify-libraries` failure (see N1).

## Findings

No Fix findings.

Nits:
- N1 — `hooks:verify` is red at base (`library-target-uncovered`, `write-content` skill). Done-criterion 5 names it; per the red-baseline lesson the criterion reads as "no new errors," which holds. Not a defect of this diff.
- N2 — `wrangler-runner.ts` `env: { PATH: process.env.PATH }` on `assertWranglerVersion` was outside the brief's change list but is a one-line spawn-environment fix required for the suite to run on Linux (17 pre-existing failures at base; `Bun.spawn` resolves `cmd` against startup PATH). Consistent with the existing `env` pattern in the same file's `run`.
- N3 — `recordPhaseCompletion` writes phase log and site state in two non-atomic ledger writes; a crash between them leaves a `completed` entry without the state advance. Matches the file's existing non-atomic writer pattern; the phase log remains truthful.
- N4 — Deliberate behavior widenings, all covered by tests: force-reset now refuses `building`/`tearing_down`/`archived`/`aborted` (previously only `live`/`handed_off`); `writeHaltReasons` refuses `archived`/`aborted`; `writeHandoffState` requires `live`. Each is the table applied as designed.
- N5 — `building`, `awaiting_approval`, `approved` have no writer (declared states; site-mode approval unimplemented in gate scripts). Recorded as the plan's open limitation.

## Verdict

nits
