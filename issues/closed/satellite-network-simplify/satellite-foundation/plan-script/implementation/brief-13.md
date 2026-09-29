# Brief 13 (repair): legacy image-bootstrap fallback when slot-plan.json is absent

## 1. Goal

Repair review-A F1: `load-model.mjs` requires `06-images/slot-plan.json`, which nothing on the
legacy v1 path produces, breaking the design exclusion that legacy networks keep their per-site
phases until they finish. Restore legacy behavior with a fallback that derives the slot plan
in-memory; no orchestrator, blueprint, or phase-input-map change.

## 2. Numbered acceptance criteria

1. `loadModel` with `06-images/slot-plan.json` absent derives the slot plan in-memory via the moved
   planner (`planImageSlots` from `arch-plan-satellite-network/scripts/slot-planner.ts`, the same
   module the new route uses) and proceeds; no new derivation code, no duplicated slot rules.
2. `loadModel` with the file present keeps current behavior exactly (read, schema-validate,
   `SLOT_PLAN_SCHEMA_DRIFT` / `SLOT_PLAN_DRIFT` on mismatch).
3. The fallback does not write `slot-plan.json` (legacy sites gain no new artifact; re-derivation is
   deterministic and cheap).
4. A legacy-path test runs the full bootstrap (`runBootstrap`) with no slot-plan file present and
   asserts byte-identical `image-manifest.json`, helper prompt, SVGs, and page folders versus the
   slot-plan-fed path on the same inputs.
5. `design-bootstrap-image-slots/SKILL.md` Step 1 no longer claims the slot plan is required input
   written only by the plan route; it documents the fallback (plan-route file preferred, derived
   when absent). Grep proves no remaining "never derives" claim in the skill docs.
6. All pre-existing `design-bootstrap-image-slots` tests pass; the brief-6 parity test still passes.
7. Correction to the finding (record, do not dispute): the legacy halt is the typed
   `MISSING_INPUT: [slot_plan]`, not an untyped ENOENT; the contract break stands regardless.

## 3. Read-first list

- Review-A F1 (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/review-A.md`)
- `.claude/skills/design-bootstrap-image-slots/scripts/{load-model,run-bootstrap}.mjs`
- `.claude/skills/design-bootstrap-image-slots/libraries/build-image-model.mjs`
- `.claude/skills/arch-plan-satellite-network/scripts/slot-planner.ts` (`planImageSlots` import)
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` (Step 1 + Step 2 claims)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: `load-model.mjs` (fallback branch); `SKILL.md` (+ any subroutine repeating the claim);
tests in the image-slot skill's `test/` dir.

```ts
// already exported by slot-planner.ts — import, do not copy
export function planImageSlots(args: { persona: Persona; pageSchema: SiteSchema; geography: string }): SlotPlan;
```

The repo runs skill scripts under bun (`.mjs` importing `.ts` is already proven by the parity
test). If the worker finds a production node-only invocation path, return a mismatch with evidence
instead of duplicating derivation.

## 5. Do-not, reasons and exceptions

- Do not duplicate slot rules or derivation logic. Reason: single producer (D7). Exception: a
  mismatch with node-runtime evidence.
- Do not touch the orchestrator wrapper, blueprint registration, or phase-input-map.json. Reason:
  the fallback makes them unnecessary. Exception: none.
- Do not change new-route behavior when the file is present. Reason: D7/D13 pin it. Exception: none.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: derivation stays single-source because D7 requires it; legacy dispatch files stay
  untouched because the fallback covers them; present-file behavior stays pinned because the fixture
  proves it; `issues/` stays untouched because the lifecycle rejects it; scope changes come back as
  mismatches unless B revises this brief.

## 6. Ordered steps

1. Fallback branch in `load-model.mjs`, absent/present tests first, red then green (criteria 1-3).
2. Legacy byte-parity test full bootstrap (criterion 4).
3. SKILL.md + subroutine claim updates with grep proof (criterion 5).
4. Suite reconciliation (criterion 6); run section 7.

Advisory size: about 4 files, under 20 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new and touched test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted red/green outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
