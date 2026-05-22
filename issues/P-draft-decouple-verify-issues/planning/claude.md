# Position

This sibling is the merge-ordering unblocker for the existing satellite-network framework verification failure. Its plan should stay focused on relocating the fixture source and proving `framework:verify` can run without `issues/satellite-network/`.

# Recommended Direction

Keep this sibling as the pre-existing `test:satellite-network-blueprint` ENOENT unblocker and as a blocking Phase Contracts row for `.claude/workspaces/seo/blueprints/satellite-network.md` and `framework:verify` satellite-network blueprint fixture lane, enforced by `framework-verify` at `framework-verify-script` with evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

# Risks

The main risk is softening the issue into general verification cleanup. The refresh keeps the literal ENOENT and framework-wide unblock claim visible so the implementation pass does not drift.

# Simpler Alternative

Do the direct relocation and guard extension only; no shared registry loader and no sibling absorption.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/seo/blueprints/satellite-network.md` and `framework:verify` satellite-network blueprint fixture lane.
- [ ] Required literals are present: enforced_by: framework-verify, blocks_at_kind: framework-verify-script, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] For this unblock row, the planning brief keeps the `test:satellite-network-blueprint` ENOENT and framework-wide unblock claim visible.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- 2026-05-20 — Initial independent planning position written from `planning/plan.md` and live repo evidence (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`, `package.json`, `.gitignore`, `git ls-files .spec/`). Did not read `planning/codex.md`.
