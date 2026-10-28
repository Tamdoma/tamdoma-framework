# Design: unit-path-authority

## Binding decisions, verbatim

### Design lane (issues/chart/satellite-design-lane/forks/design-lane.md, `## Taken` and `## Taken (correction, 2026-10-27, leaf review)`; A's autopilot picks, not operator words)

**Q1 (A's pick).** The manifest unit is the only identity authority for a unit's output path and input paths. Output `path` stays output_dir-relative and resolves once through resolveOutputDir; `spec_path` and `context_paths` use the repo-relative convention prepare-briefs.ts already emits, and design-prep's manifest switches to it. evaluateUnits and revisionsMatch hash the same normalized repo-relative strings plus bytes, read from the manifest unit; the item overlay no longer supplies identity fields. design-prep builds each handoff item's path/spec_path from its manifest unit in one construction, so the item can never name different dependencies (B's rebuttal adopted: the invariant is established at the producer, no extra evaluator check). unitPathOf's absoluteness heuristic is deleted. Records written under the old spelling stay stale and their units redispatch; no hash migration. Reason: one authority removes both the doubled path and the input-hash mismatch. Rejected: leading slash in design-prep only (leaves #439), dual-hash acceptance (second acceptance path), stamping old rows current (forges evidence). Dissent: none standing.
**Q1 correction (A's pick).** Outcome records written before the fix stay stale; no automatic redispatch and no migration. Stated limit: a consumer network already stuck at network-homepage-design re-runs check-site-design.ts on each package and re-enters at network-build, or names the sites for redesign. New dispatches after the fix record and re-check current.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: decisions Q2-Q6 (other leaves of this issue); locks B-frozen, B-built, B-contact (renderer and contact decisions; this leaf touches neither).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: proof runs the real producers (design-prep.ts, batch-lane.ts create) on a temporary fixture network inside the test, then the real evaluator and advance-phase; no hand-written outcome rows. The bug fix shows the doubled-path and stale-hash cases failing first. No machinery is built.

## Leaf architecture

Owned: `.claude/skills/_shared/scripts/unit-outcomes.ts` (`unitPathOf`, `inputPathsOf`, `inputRevisionFor`, `evaluateUnits`, `revisionsMatch`, `resolveDeclaredPath`), `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (manifest unit `spec_path` writer and handoff item construction only), their tests.

- Coordinates: manifest `output_dir` resolves through `resolveOutputDir`; unit `path` is output_dir-relative; `spec_path` and `context_paths` are repo-relative (the convention `write-satellite-content/scripts/prepare-briefs.ts` and `batch-size-fit.ts` already use). Physical reads use the existing `_shared/libraries/repo-paths` helpers; hash keys are normalized repo-relative strings.
- Consumers relying on the changed state: `advance-phase.ts` `checkManifestRule` (reads `unfinishedUnits`), `batch-lane.ts` create/retry (reads `unitStatus`), `record-homepage-chain.ts` (records homepage units). Open for the plan: confirm each reads identities only through the evaluator after the change.
- design-prep builds each `work.items[]` path/spec_path from its manifest unit through one function, so items and manifest cannot differ.
- Open for the plan: list every other manifest producer (grep `output_dir:` writers) and confirm its `spec_path` already is repo-relative; any that is not is changed in this leaf.
- Excluded: handoff id and log path format (design-attempt-identity), directions validation (directions-revalidation).
- Stated limit: outcome records written before the fix stay stale. A consumer network already stuck at network-homepage-design re-runs `check-site-design.ts` on each package and re-enters at network-build, or names the sites for redesign. No migration, no automatic redispatch.
