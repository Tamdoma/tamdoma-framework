# Report 1: producer-side site state (state-authority)

Changed files and reasons:
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts` (new) — `SiteState`, `SITE_STATE_TRANSITIONS` (D1 edge list verbatim), `canTransitionSiteState`, `canForceResetSiteState`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — added `writeSiteState` (table-validated, self-write no-op, `SATELLITE_SITE_NOT_FOUND` on unknown site, stamps `last_updated_at` + root `updated_at`); `writeHaltReasons` now validates each `-> halted` edge (already-halted sites may update `halt_reason`); `writeHandoffState` validates `live -> handed_off` and throws `SATELLITE_SITE_NOT_FOUND` on unknown site.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — `PHASE_COMPLETION_SITE_STATE` map + `recordPhaseCompletion` (completed phase-log entry, mapped `writeSiteState` when `siteId` set, then `recordLedgerTransition`).
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` — refusal via `canForceResetSiteState(site.current_state)`; `handed_off === true` flag check kept.
- `.claude/hooks/tests/site-state.test.ts` (new) — enum<->table parity, transition spot checks, `writeSiteState` valid/invalid/self-write/unknown-site, `writeHaltReasons`/`writeHandoffState` validation.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — `recordPhaseCompletion` mapped-phase advancement, unmapped phase, null `siteId`.
- `.claude/hooks/tests/force-reset.test.ts` — `archived` site added to fixture + refusal assertion.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — `validatePhaseWalk` per-site phases via `wrapper.recordPhaseCompletion` (network/foundation stay on `appendPhaseLog` with `site_id: null`), asserts site-1 ends `domain_ready`; `validateForceResetEnvelope` now resets a `halted` site-2 because `building` has no `-> building` edge.
- `.claude/workspaces/seo/satellite-network/runbook.md` — State Machine section cites `lib/site-state.ts` as site-state authority; notes `domain_ready` precedes `deploying`.

Tests run:
- `bun test --isolate ./.claude/hooks/tests/site-state.test.ts ./.claude/hooks/tests/orchestrator-wrapper.test.ts ./.claude/hooks/tests/force-reset.test.ts` — 26 pass, 0 fail.
- `bun run test:satellite-network-blueprint` — all PASS, `eighteen-phase-walk: walked=18 site-1=domain_ready`.
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings only).
- `bun run hooks:selftest` — 1333 pass, 0 fail across 89 files.
- `bun x -p typescript@5.6 tsc --noEmit -p tsconfig.hooks.json` plus a strict per-file tsc over the four touched .ts sources — exit 0.

Known limitations:
- `building` has no `-> building` edge in the authoritative D1 list, so `canForceResetSiteState('building')` is false: force-reset now refuses `building` sites too, beyond the brief-noted `tearing_down`/`archived`/`aborted`. The blueprint envelope test was adjusted to reset a `halted` site.
- The brief's `bun test <paths>` command needs `./` prefixes and `--isolate` here: un-isolated multi-file runs collide on the cached `repoRoot()`/`CLAUDE_PROJECT_DIR` (verified failing on base via stash, pre-existing).
- `bun run hooks:typecheck` cannot run as scripted (no local tsc; latest tsc rejects `moduleResolution: node`); verified with pinned `typescript@5.6` instead.

Unverified criteria: none.
