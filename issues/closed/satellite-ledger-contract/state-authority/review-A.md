# Review A: state-authority

Base `7e08439ca`, reviewed head `9490db0f` (branch `state-authority`). Debate off; no positions/rebuttal artifacts expected or present. No `AREA.md` files in the diff.

## Verification evidence

- `bun test ./.claude/hooks/tests/site-state.test.ts` — 9 pass, 0 fail.
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 48 pass, 1 skip (credential-gated smoke), 0 fail.
- `bun run test:satellite-network-blueprint` — all PASS, `eighteen-phase-walk: walked=18 site-1=domain_ready`.
- `bun run hooks:selftest` — 1333 pass, 0 fail (with `--isolate`; a combined non-isolated run of two files fails on shared `TAMDOMA_TEST_SPEC_ROOT`, which is the harness's documented isolation assumption, not a diff defect).
- `bun run hooks:typecheck`, `bun run test:migrate-deploy-workers:typecheck` — clean.
- `bun run hooks:parity` — 13 pass. `bun run contracts:verify` — ok (pre-existing warnings only).
- `grep -rn LEDGER_STATE_NOT_BUILT` — zero hits outside `issues/`.
- Schema `$defs.site_state` enum (14 values) matches `SITE_STATE_TRANSITIONS` keys exactly; the new test asserts parity both directions.
- `deploy-error.schema.json` diff is exactly the halt-code swap.
- Skip-liveness path confirmed: `existingSkippedDeployLog` runs before `runPreflight` in `deploy-core.ts`, so a `deploying` site with a `LIVENESS_SKIPPED` log still bypasses the `domain_ready` gate; the two updated test expectations are correct.
- `writeHaltReasons` sole caller is `admin-satellite-reject/resolve-gate.ts`; `writeHandoffState` has no in-repo callers (pre-existing).

## Acceptance criteria

1. Table covers every enum value; all three consumers import it, private `Set` deleted; parity test exists. Met.
2. `writeSiteState` validates via table with the `HALT:` convention; `recordPhaseCompletion` advances the three mapped phases and skips unmapped/null-site. Met.
3. Preflight accepts exactly `domain_ready`, halts `LEDGER_STATE_CONTRACT_VIOLATION` with `expected_state`/`actual_state`; rollback lands `domain_ready`; old code gone; runbook cites `lib/site-state.ts`. Met.
4. Fixture advances `planned → built → audited → domain_ready` through the real `writeSiteState` under a per-fixture `TAMDOMA_TEST_SPEC_ROOT`; `planned` site halts with the contract code (test passes). Met.
5. All listed verification commands pass. Met.

## Findings

### Nits

- **N1 — `building` is now force-reset-refused, unlisted in plan D3's behavior note.** `canForceResetSiteState('building')` is false (no `building → building` edge), so the new predicate refuses `building` where the old literal check allowed it. The plan's note enumerated only `tearing_down`/`archived`/`aborted` as newly refused. The mechanism definition is unambiguous and the blueprint's `validateForceResetEnvelope` already works around it by pre-setting site-2 to `halted`, so this is a plan-note omission, not a defect: no writer emits `building` today, and an operator can halt then reset.
- **N2 — `halted` gained outgoing edges (`building, built, audited, domain_ready`) not enumerated in plan D1.** D1 specified `→ halted` inbound edges but left `halted`'s own targets unstated. The chosen set mirrors `planned`'s catch-up edges and is required for a halted site to advance when a phase reruns (force-reset writes no site state). Coherent inference, but a divergence from the plan's literal edge list.

### Fixes

None.

## Verdict

`nits`

## Merge rebase conflict (slot A, merge phase)

Rebase target: `origin/main` = `693fc1329` (`learnings: bun test path args need ./ prefix`). Rebasing `9490db0f6` onto it conflicts in two files; the rebase is left unfinished for B's repair:

- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` — upstream landed the real-anonymizer fixture (`runPipelineFromParts`, `NetworkConfig`, richer dist content; sibling leaf satellite-deploy-gates M2). Our side adds `TAMDOMA_TEST_SPEC_ROOT`, `networkLedgerPath`, `writeSiteState` advancement, `SiteState` typing, `chmod`, absolute `binDir`. Resolution must keep both: upstream's anonymizer pipeline plus our producer-side ledger advancement.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — upstream added `siteArtifactRoot` to the `network-paths` import (sibling leaf consumer-path-and-docs M6). Our side adds `writeSiteState` + `SiteState` imports and `recordPhaseCompletion`. Resolution: union the imports, keep `recordPhaseCompletion`.
- `wrangler-runner.ts` auto-resolved via previous resolution (staged, no action needed).

## Re-check after check.fix (slot A)

Repair diff reviewed via `git range-diff 7e08439ca..9490db0f6 693fc1329..3f9dc807d`. The leaf commit was rebased onto `origin/main` `693fc1329`; new head `3f9dc807d`.

Resolution correctness:
- `site-fixture.ts` keeps upstream's real-anonymizer pipeline (`runPipelineFromParts`, `NetworkConfig`, recorded `output_dist_hash` in phase_log) plus our `TAMDOMA_TEST_SPEC_ROOT`/`networkLedgerPath`/`writeSiteState` advancement and `SiteState` typing. `treeHash` import correctly dropped (upstream reads the real report). `chmod` retained for the shim.
- `orchestrator-wrapper.ts` unions imports: upstream `siteArtifactRoot` (used at :212) plus our `writeSiteState`/`SiteState`; `recordPhaseCompletion` intact.
- `wrangler-runner.ts` hunk correctly dropped — upstream already carries `env: { PATH: process.env.PATH }` at :96.
- `satellite-ledger.ts` merges upstream's Ajv imports with our `writeSiteState`/table validation.
- Halt-code surfaces now swap `LEDGER_STATE_NOT_BUILT` → `LEDGER_STATE_CONTRACT_VIOLATION` alongside upstream's `MISSING_HEADERS_NOINDEX_RULE` → `MISSING_RECORDED_HASH` rename; no collision.

Verification on `3f9dc807d`:
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 55 pass, 1 skip, 0 fail.
- `bun run test:satellite-network-blueprint` — PASS incl. `eighteen-phase-walk: walked=18 site-1=domain_ready`, force-reset cases.
- `bun run hooks:selftest` — 1338 pass, 0 fail.
- `bun run hooks:typecheck`, `bun run test:migrate-deploy-workers:typecheck` — clean.
- `bun run hooks:parity` — 13 pass; `bun run contracts:verify` — ok.

Earlier findings confirmed: N1/N2 unchanged (table semantics untouched by the repair). No defect introduced by the repair.

Re-check verdict: `nits`
