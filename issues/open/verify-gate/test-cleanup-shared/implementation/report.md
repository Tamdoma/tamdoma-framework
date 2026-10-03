# Implementation report: test-cleanup-shared

Base: `23fe386316be7f45e4d79e3eb171c936653a109c` (AKROGON_BASE)
Head: `babb09536` (3 commits on lane)

## Verdict table and old-to-new proof mapping

Full per-file/per-step tables with evidence commands live in:

- `implementation/verdicts-shared.md` — `_shared` + stray files: 28 test files/runners, 8 fixture families, 13 chain steps, all **keep** (locked-policy keeps included). Fail-fast runners enumerated; none repaired there.
- `implementation/verdicts-workflow.md` — `.claude/workflow` + no-path steps: 18 **keep**, 4 **open** (`run-satellite-update-replay.test.ts`, `fixtures-verify.test.ts`, `check-effort-guard-live.ts`, `run-effort-guard-live.ts` — pass/functional but wired to nothing; wiring is verify-aliases' composition decision, kept running unchanged).
- `implementation/verdicts-browser-integrations.md` — browser-core + integrations: 25 unit + 7 integration + 2 e2e + helpers + 12 integrations files, all **keep** except: 1 merge-replace (`lens-verify-closures.test.ts` partition-meaning byte-pin → semantics check, seeded-break transcripts pasted in fragment), 2 **advisory** (`render.parity`/`render.pipeline` — vacuous without the `06-unify-render-engine` fixture dir absent from this checkout; named signal user: that leaf's implementer), 1 advisory (`render-harness.mjs`, used only by the two advisory suites), 2 **open** (e2e replay specs needing `SATELLITE_*_EVIDENCE_DIR`; verified exit 127 without env, live in the replay lane).

Old-to-new mapping (the only changed check): byte-exact `PARTITION_MEANING` pin → key-set + `Resolved in Lens` semantics assertion. Old removed in the same edit; seeded break (key deleted) fails, benign rewording passes, restore passes. Transcript in `verdicts-browser-integrations.md`.

## Changed files and reasons

Lane commits:

- `f371f488f` — `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts`: three strict typecheck errors at base (narrowing lost through `isNonEmptyString` property guard + `halt` `never` not applied to the `return receipt` path). `!` at the already-runtime-guarded sites + `as DeployLog` on the unreachable-defensive return. Unblocks owned script `test:migrate-deploy-workers:typecheck` (real defect the check correctly caught; confirmed red on main at same base). Foreign file, minimal diff, documented.
- `542bd41f6` (U3) — `package.json` `test:integrations` widened `./integrations/tests/` → `./integrations/` (D6: `_internal/ssh.test.ts` was tracked but unreachable); `lens-verify-closures.test.ts` merge-replace above; `integrations/docs/add-integration.md` step 9 updated to the widened command.
- `babb09536` (U4) — collect-all conversion of 10 shared-owned runners (`integrations/verify.ts`, `verify-rule-consistency.ts`, `repo-paths/verify-fixtures.ts`, `motion-vocabulary/verify-fixtures.ts`, `verify-secret-env.ts`, `verify-secret-env-index.ts`+`-shared.ts`, `sanctions-register/verify-fixtures.js`, and per-case exception collection in `verify-validator-fixtures.ts`, `render-paragraph-coverage/verify-fixtures.ts`, `image-slot-coverage/verify-fixtures.ts`); 8 criterion-3 proof files (`collect-all.test.ts` per library + `integrations/tests/verify.test.ts`); browser-core socket brittleness fix (`stop-command`, `cdp-core-cli`, `wheel-scroll` tests point `BROWSER_CORE_RUNTIME_DIR` at a short mkdtemp — exercises the real `sockPath`/`RUNTIME_DIR` code path).

Deliberately not converted: `.claude/workflow/scripts/check-*` receipt verifiers document "first failure wins, stable kebab failure name" as their output contract, consumed by hooks-leaf fixture tests — kept unchanged (verdicts-workflow.md). `run-*` drivers are sequential stage pipelines, not case runners.

## Commands run with results

Criterion 1 (every owned area script exits 0 alone) — all exit 0 on lane head (logs `.temp/cleanup-sweep2/`):

contracts:verify, skills:scan, sections:scan, validators:rule-consistency, validators:verify-fixtures, validators:verify-mockup-coverage-fixtures, validators:verify-render-coverage-fixtures, validators:verify-image-slot-coverage-fixtures, validators:verify-repo-paths-fixtures, validators:verify-motion-vocabulary-fixtures, validators:verify-secret-env, validators:verify-secret-env-index, test:font-inputs, test:sanctions-register, test:satellite-network-blueprint, test:ahrefs-client, test:redirect-continuity, integrations:verify, test:integrations, test:migrate-deploy-workers:typecheck, ahrefs:typecheck, fingerprint:typecheck, lint, skills:typecheck — all 0. Wall time: ~6 min total sweep.
`(cd .claude/browser-core && npm test)` → 187 pass / 0 fail / 2 skipped, both under akrogon TMPDIR and TMPDIR=/tmp (~58s each).

Criterion 2 — the one changed check (PARTITION_MEANING merge-replace): seeded-break fail + restore pass transcripts in `verdicts-browser-integrations.md`; the collect-all conversions change reporting only, and U4 ran a seeded break per converted runner (`implementation/evidence-u4-seeded-breaks.log`).

Criterion 3 — 8 proof files, each seeds two failing cases through the real runner and asserts both names + non-zero exit, all pass:
`bun test` on the 7 `_shared` `collect-all.test.ts` + `integrations/tests/verify.test.ts` (also runs inside `bun run test:integrations`, 276 pass).

Criterion 4 — `bun run contracts:verify` exit 0; `bun run hooks:parity` exit 0 (17 pass). Also `checks.test` (`hooks:parity && contracts:verify`) satisfied by the above; `checks.parity`/`checks.contracts` individually green; `checks.selftest` (`bun run hooks:selftest`) ran inside U2's `hooks:verify:core` run: 2076 pass / 0 fail; `test_changed` resolves to the same two commands — green.

## Known limitations / unverified criteria

- `_shared` `collect-all.test.ts` proofs are not in any package.json glob; they run via `bun test ./<path>` and are proven here. Wiring them into a chain script is verify-aliases' composition scope.
- `run-satellite-update-replay.ts` and other live-session drivers can't be run standalone (spawn real sessions); their paired checkers are the covered surface. The 4 `open` rows keep running unchanged.
- e2e replay specs require operator env (`SATELLITE_*_EVIDENCE_DIR`) — verified to fail closed (127), `open` per brief.
- `test:migrate-deploy-workers:typecheck` failure was a real foreign defect (shutdown-core.ts), repaired minimally with a note for the owning leaf; no other foreign file touched.
- SKILL.md line-budget gate keeps running unchanged (held per design).

Worker reports folded in: briefs `implementation/brief-1..4.md`; fragments and evidence logs under `implementation/`.
