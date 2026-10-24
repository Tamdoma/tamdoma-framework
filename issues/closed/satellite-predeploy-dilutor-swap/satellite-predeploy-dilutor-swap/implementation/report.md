# Implementation report: satellite-predeploy-dilutor-swap

Base: `965b2b47c` (after two refreshes: `bce7309df` → `3bd424ed8` → `965b2b47c`). Head: `1fffce22e`. Mode: subagents, 7 workers over 3 waves; all worktrees removed.

## Changed files and reasons

- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `CycleSite` union (`baseline:'none'` variant), `cycleBaseline`, `addOpenCycleSite`, `appendCycleIdeas` (D1/D4).
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — `cycle_site` `oneOf` of the deployed/none variants (D1).
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (new) — the opener: `network_id` + failed URL, fit axes computed directly, `PREDEPLOY_FIT_PAGE_MISSING`/`PREDEPLOY_NO_CANDIDATES` halts before writes, create/append modes, `not_covered` receipt (D2-D4).
- `.claude/skills/write-satellite-content/scripts/update-units.ts` — `choiceSourceState`, tolerant `isValidChoiceFile` (`bodyOf` + `replace_url`), `resolveDilutorEntry` (D5/D6).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — per-site swap-apply pass (`applyDilutorResolutions`): `dilutors.json` write, manifest patch, `setIdeaOutcome` apply/reject; `updateFindings` reimplemented on `resolveDilutorEntry`; `repairBrief` projects the resolved pending idea as applied (D7/D8).
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — `resolveCycleSite` delegates dilutor resolution to `resolveDilutorEntry`; same swaps/outcomes (D6).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `isValidChoiceFile` call adapted to new signature (D5).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `weave-manifest.json` upsert after page/evidence writes; `dilutor_swap_count_mismatch` skipped when `replaceCount === 0` (D9).
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — `maybeHashIdenticalUpdate` reads `cycleBaseline`; `null` returns early (D10).
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` — `discard_sites` = named ∩ open ∩ baseline-bearing; `halt_sites` = every other named site (D10).
- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` — `UPDATE_BASELINE_MISSING` on `baseline === null` before snapshot read; compare uses the resolved `baseline` (D10).
- `.claude/workspaces/seo/satellite-network/runbook.md`, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`, `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` — docs (D12).

## Commands run and results

- `akrogon verify` head `1fffce22e`: **green** — `check cheap: 0 .../check-cheap-1792746303586-1231390.log`, receipt `verify leaf 1fffce22e: green`.
- `check postrebase-suites: 0` — 220 pass/0 fail across the 10 touched test files.
- `check postrebase-deploy: 0` — `redeploy-reconcile.test.ts` 22 pass including `no-baseline cycle entry`.
- `check typecheck: 0` — `bun run hooks:typecheck` clean.
- Docs proof: `grep -l predeploy-dilutor-swap runbook.md check-dilutor-liveness.md` matches both files.
- `check wave3-suites: 0`, `check wave3-deploy-redeploy: 0`, `check crit4-lane2: 0`, `check wave2-opener: 0`, `check u1-purity: 0`, worker-side `check reject-branch-full/discard-update-full/redeploy-full/predeploy-test-final/finalize-full2/prepare-full2/assemble-test: 0` — all cited in the implementation folder logs.

## Done-criterion → evidence

1. Three-site open — `predeploy-dilutor-swap.test.ts` criterion 1 green (`check postrebase-suites`).
2. Empty candidate set halt + byte-identical ledger — criterion 2 green (same).
3. Second URL appends into open entries — criterion 3 green (same).
4. Real `--at content-review` swap chain — `verify-network.test.ts` criterion-4 test green end to end (`check crit4-lane2`, `check postrebase-suites`): choice unit → swap repair on real `assemble-page.ts` → `repairs: []`, `applied` outcome, `dilutors.json` swap, manifest row rebound.
5. Deploy close — `redeploy-reconcile.test.ts` `no-baseline` test green (`check postrebase-deploy`): flat `wrangler deploy`, snapshot published, entry `deployed`.
6. Reject split — `reject-branch.test.ts`/`discard-update.test.ts` `no-baseline` tests green (`check postrebase-suites`).
7. Docs — grep match above.

## Mismatches and repairs during the pass

- U1: worker initially made the new mutators write through to the ledger to satisfy my return-value-discarding tests; A reverted to pure mutators and fixed the tests (commit `0cb89bbd3`, `Test-Change:` trailer).
- U2 mismatch: committed criterion-5 test expected the versions pipeline; a `domain_ready` first deploy actually runs flat `wrangler deploy`. Test corrected (`84a94934c`), plan text was already right.
- U3 mismatch: `writePageFile` home calls missed the `kind` arg. Fixed (`634be3bf7`).
- U5 collateral: `update-units.test.ts` called the retired `hashOf` signature; adapted to `bodyOf` with real bodies (`1fffce22e`, `Test-Change:`).
- U5 typecheck debt: `discard-update.ts` mismatch message read unioned fields; now reads the resolved `baseline` (`1fffce22e`).
- Criterion-4 fixture corrections in the same commit: prep brief must carry the old dilutor (real `swapMap` source); evidence hash covers `'\n'+body.trimStart()`.

## Known limitations / unverified criteria

- `resolveDilutorEntry.applied` keeps the `judged_sources.length > 0` guard (matches pinned finalize behavior; vacuous-true on empty sources is unreachable since empty sources can't produce a swap).
- Append mode: a never-deployed site added to the open cycle gets an empty `ideas` entry its first run even when it cites — consistent with design's "empty `ideas` where nothing cites" membership rule; a rerun for the same URL would append.
- `cycle_id` second-resolution compact ISO could collide on two create runs in one second (unreachable in practice).
- `applyDilutorResolutions` patches manifest rows only for slugs it swaps; a manifest-invalid pre-existing file still fails assemble as before.
- No unverified criteria.

## Wall time

Pass wall time ≈ 75 minutes; `akrogon verify` ≈ 4 minutes (size: minutes, recorded).

## check.fix 2026-10-23 (slot A)

Refresh: prior reviewed base `965b2b47c`, prior reviewed head `1fffce22e`; handed-off base `200f6b96c`, handed-off head `498c3f77c`. Rebase clean; the 3 new main commits are unrelated (photo-gate leaf). B's repair pass landed reproduction + fix commits for F1 (`bb8e1f1da` test / `cb92e5bc8` fix, new cycle members continue through the idea-append path) and F2 (`590ad490e` test / `498c3f77c` fix, ordered swap resolution in assemble).

### F3 proof-command correction (plan.synthesis rule)

- Old commands: every `bun test` proof in `plan.md`'s Criterion → proof table spelled the file argument `bun test .claude/skills/...` (six invocations across criteria 1–6).
- New commands: same invocations with `./` — `bun test ./.claude/skills/...` — everything else unchanged.
- Reason: under the pinned Bun, an un-prefixed `.claude/...` file argument matches zero test files ("filters did not match any test files", exit 1) — a departure from the repo's configured runner semantics, not a product red. The `./` spelling selects the same files.
- Equivalence guard: same files, same `-t` filters, same cases. Green run on handed-off head `498c3f77c` — `check fix-planned-proofs: 0` (`check-fix-planned-proofs-1792746980893-1920567.log`): criterion-1/2/3 cases, criterion-4 `dilutor swap` chain, criterion-5 `no-baseline` deploy, both criterion-6 `no-baseline` cases — one test each, all pass.
- Deliberate break: `baseline: 'none'` in the opener's create-mode site map was flipped to a deployed-variant object; `check fix-break-guard: 1` (`check-fix-break-guard-1792746993246-1932216.log`) — criterion-1 case fails as designed. Reverted; `check fix-revert-green: 0`.

The docs proof command (`grep -l "predeploy-dilutor-swap" .claude/workspaces/... check-dilutor-liveness.md`) already uses valid paths and stands uncorrected.

### Limitation cleared

The append-mode empty-ideas limitation recorded above was B's F1 and is fixed at `cb92e5bc8`: newly-added never-deployed cycle members get their pending `dilutor_refresh` idea in the same run.
