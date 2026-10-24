# Design: satellite-upgrade-recovery

## Binding decisions, verbatim

Fork `issues/chart/satellite-version-pins/forks/upgrade-recovery.md` Taken (autopilot, A's picks 2026-10-23, not operator words):
- "Q1 1a: in `ensureNetworkAssignments` step 1, a built upgrade-listed target plans `to_version` whatever its file's `renderer_version`; the "matches neither" halt is deleted. Kept: no-upgrade mismatch halt, step-2 module/profile validation, theme-mode check, source parsing. The non-target branch of step 1 is unchanged. Reason: the target-table validation already rejects invalid files, so the extra check guards nothing and only strands half-upgraded sites. Rejected 1b (persist after render): needs a new delivery path for photo gate and frozen bundles, and does not recover already-stranded files. Standing dissent: B would also change the non-target branch to always group at the file version."
- "Q3 3a: `renderSites` appends one failed `network-build` phase_log entry through `appendPhaseLog` when `planFavicons` or the `ensureNetworkAssignments` prepass halts, then rethrows the original halt; no site-render entry; `dev_source` writes nothing; `RENDERER_VERSION_UNAVAILABLE` deferral unchanged. Reason: STATUS reads failed entries, so exit-code-only leaves a stale halt shown. Rejected 3b (exit-code-only). No dissent."

Fork `issues/chart/satellite-version-pins/forks/split.md` Taken: four standalone issues, `blocked-by: []`. This leaf owns #374 only.

Excluded binding decisions: Q2 duplicate release (`protectedFlag`, profile dedupe) belongs to `satellite-upgrade-seed-release`; favicon eligibility inside `planFavicons` belongs to `satellite-pinned-favicons`; the non-target branch of step 1 stays unchanged (locked).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no live, outside or model call is under test, so every criterion is proven by the skill's own `bun:test` tests on hand-built network fixtures in temporary roots. Each bug criterion shows its test red on the base and green after. No machinery is built or extended. Tests read the frozen renderer tables and real source functions; none keeps a hand-copied list of another file's entries. Consequential negative cases are the done-criteria below, not cases added later.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` `ensureNetworkAssignments` step 1, target branch for built upgrade-listed sites, and the step-1 paragraph of its doc comment. `buildRecordVersion` may lose its last target-branch caller; it stays while the non-target branch uses it.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` `renderSites`: narrow handling around the `planFavicons` call and the existing prepass `try` that records the failed entry with the existing `appendPhaseLog` shape used at the end of `renderSites`, then rethrows. Ledger write failures propagate.
- Tests in `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` and `run-render-sites.test.ts`.

State changes and consumers:
- Built upgrade-listed targets now migrate from any file version. Consumers: step 2 validation (unchanged, rejects modules and profiles absent from the target), `photo-gate.ts` (calls the same prepass with the upgrade). The upgrade-intent ledger note written before the prepass in `renderSites` is unchanged.
- A failed `network-build` entry may now name a halt raised before any render. Consumer: `cast-satellite-status-report/scripts/gather-network-state.ts` reads the latest failed entry as the halt. Open for the plan: the entry's `site_id` (the halt's site when it carries one, else null) and `input_hash` (same expression as the end-of-run entry).
- Photo-gate prepass halts are excluded (its own failure path is unchanged).
