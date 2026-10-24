# Upgrade recovery

## Question

Q1. #374: delete the third-branch halt, or separate pure planning from persistence?
Q2. #365: release seed-source duplicates for selected upgrade targets, or add an explicit reassignment operation?
Q3. #374 also observed no failed network-build ledger entry: should halts raised in `render-sites.ts` `renderSites` before the per-site loop (the `ensureNetworkAssignments` prepass, `planFavicons`) write the failed `network-build` phase_log entry, or stay exit-code-only?

### Carries

- Host scripts run current source, so these fixes reach pinned networks without a new renderer.

## Findings

- #374 A: delete the halt at `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts:652-662`. Both accepted branches plan `toVersion` and `:668` onward validates the target table. B conceded, keeping invalid-profile and module rejection and recording prepass halts in failure accounting. (A,B after B4)
- #365 A: upgrade targets are not protected against duplicate release (`protectedFlag` `:756`). B conceded the selected upgrade supplies reassignment intent, and corrected scope: profile duplicate protection at `:856-873` must change too, releasing only selected targets and keeping review and fixture records and untouched sites. (A,B after B5)
- Maps: `issues/chart/hook-evidence-integrity/slots/map-merged.md` K2, `map-B.md`, `map-rebuttal-B.md`.
- Fork exchange 2026-10-23 (fresh A 6d3b0426, B restarted): `slots/upgrade-recovery-brief-B.md`, `upgrade-recovery-B.md`, `upgrade-recovery-merged.md`, `upgrade-recovery-rebuttal-B.md`.
- Q1: built upgrade-listed render targets plan `to_version` whatever their file version; step 2 still validates the target table. (A,B)
- Q2: releasable = render target AND upgrade-listed AND `source=seed`, even when built; one predicate shared by pair and profile dedupe; the surviving halt names the upgrade route. (A,B)
- Q3: `cast-satellite-status-report/scripts/gather-network-state.ts` reads the latest failed phase_log entry as the halt, so a prepass halt with no entry leaves STATUS naming the previous run's halt. (A) Record one failed `network-build` entry for `planFavicons` and prepass halts, then rethrow. (A,B)
- B rebuttal: upgrade-listed non-targets should group at their file version in every case, not only the third-version case. A keeps the non-target branch unchanged: #374's run had every site as a target, and the current file==record grouping reserves future occupancy during batch upgrades.

## Taken

Autopilot, A's pick 2026-10-23 (not operator words): `1a 2a 3a`.

- Q1 1a: in `ensureNetworkAssignments` step 1, a built upgrade-listed target plans `to_version` whatever its file's `renderer_version`; the "matches neither" halt is deleted. Kept: no-upgrade mismatch halt, step-2 module/profile validation, theme-mode check, source parsing. The non-target branch of step 1 is unchanged. Reason: the target-table validation already rejects invalid files, so the extra check guards nothing and only strands half-upgraded sites. Rejected 1b (persist after render): needs a new delivery path for photo gate and frozen bundles, and does not recover already-stranded files. Standing dissent: B would also change the non-target branch to always group at the file version.
- Q2 2a: one shared protection predicate for pair and profile dedupe; a built `source=seed` site that is both a render target and upgrade-listed is releasable; review/fixture records and every untouched site stay protected and win collisions; same-version upgrades qualify; the surviving two-protected-holders halt names the colliding sites and the upgrade route. Reason: upgrade intent already authorizes reassignment, and release/redraw code exists. Rejected 2b (separate reassignment operation): more flags and a second route while upgrade still deadlocks. No dissent.
- Q3 3a: `renderSites` appends one failed `network-build` phase_log entry through `appendPhaseLog` when `planFavicons` or the `ensureNetworkAssignments` prepass halts, then rethrows the original halt; no site-render entry; `dev_source` writes nothing; `RENDERER_VERSION_UNAVAILABLE` deferral unchanged. Reason: STATUS reads failed entries, so exit-code-only leaves a stale halt shown. Rejected 3b (exit-code-only). No dissent.

