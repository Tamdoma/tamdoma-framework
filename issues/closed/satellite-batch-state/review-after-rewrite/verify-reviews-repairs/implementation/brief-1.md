# Sub-brief 1: U1 admission chain (wave 1)

Worktree: /home/ivan/.akrogon/worktrees/framework/verify-reviews-repairs-u1
Creation commit: 46d6aa0cbd6c3c93e75981c5d4eae33d55cf3b1f
Owned paths (edit nothing else): `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/schemas/blueprint.schema.yaml`, `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`
No prerequisite. No shared test resource.

## 1. Goal

Implement plan decisions D1, D2, D3 and the lane half of D6: `reviews_with`/`reviews_route` phase keys parsed, admitted and routed; declared in the blueprint schema and on `content-verify` in `satellite-network-v2.md`; the lane rule against restoring removed wording. Done-criteria 1 (partly; inject-context and validator proofs), and the lane rule from criterion "lanes/satellite.md".

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/phase-actor.test.ts` passes, including the four `reviews-with-admission-helpers` tests red at plan time: `normalizePhase` parses `reviews_with` lowercased and `reviews_route` verbatim; `phaseAdmitsSkill` admits the `reviews_with` skill; `phaseRouteForSkill` returns `reviews_route` for the `reviews_with` skill only; `formatPhaseSkillRefusal` names it.
2. `bun test ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts` passes: the real `satellite-network-v2.md` validates with both keys on `content-verify`; a typo key `reviews_wth` is rejected naming the unknown field.
3. `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` passes: the `handoff-schema-reviews-with-admission` positive case validates (`write-review-copy` on `content-verify`, no route); the control negative stays refused `skill-not-allowed-in-phase`.
4. `bun test ./.claude/hooks/tests/inject-context.test.ts` passes: `write-review-copy` naming `content-verify` resolves `## Subroutine: lanes/satellite` without leaking `lanes/website`.
5. `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` exits 0.
6. `lanes/satellite.md` gains one rule per D6 (wording in section 6 below).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (reread before editing)
- `.claude/hooks/infrastructure/phase-actor.ts` lines 150-330 (ParsedPhase, normalizePhase, phaseAdmitsSkill, phaseRouteForSkill, formatPhaseSkillRefusal, parseBlueprintPhases) — copy the `repairs_with` pattern exactly.
- `.claude/schemas/blueprint.schema.yaml` (item_fields list, `_schema_version: "1.0.5"`).
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (`content-verify` phase block, `## Close Branches` body section).
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` lines 33-75 and 305-320 — the pin already carries the keys (committed in the test commit); you only make it pass.
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` (the lane doc to extend).
- The red test blocks already committed: `.claude/hooks/tests/phase-actor.test.ts` `reviews-with-admission-helpers` describe; `.claude/hooks/tests/inject-context.test.ts` final test; `.claude/hooks/tests/validate-yaml-frontmatter.test.ts` final two tests; `.claude/hooks/tests/validate-handoff-schema.test.ts` final describe. Read them — they pin the exact semantics.

## 4. Change list and needed interfaces

- `.claude/hooks/infrastructure/phase-actor.ts`:
  - `ParsedPhase` gains optional `reviews_with?: string` and `reviews_route?: string`.
  - `normalizePhase` (inside `parseBlueprintPhases`): parse `reviews_with` lowercased exactly like `repairs_with`; parse `reviews_route` verbatim like `route`.
  - `phaseAdmitsSkill`: also admit when the normalized skill equals the phase's `reviews_with` (lowercased compare, same as repairs_with).
  - `phaseRouteForSkill`: return `phase.reviews_route` when the asked skill matches `reviews_with`; `phase.route` for the phase's own skill; undefined otherwise. `repairs_with` keeps returning undefined.
  - `formatPhaseSkillRefusal`: compose both fragments as present, e.g. `write-satellite-content (repairs_with write-satellite-batch) (reviews_with write-review-copy)`; each fragment appears only when its key exists.
- `.claude/schemas/blueprint.schema.yaml`: declare `reviews_with` and `reviews_route` as optional string phase item fields, mirroring `repairs_with`/`route`. Do NOT bump `_schema_version` (optional fields; the unknown-key rejection is version-independent).
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`: on `content-verify` add `reviews_with: write-review-copy` and `reviews_route: satellite` (in the frontmatter, after `repairs_with: write-satellite-batch`). In the `## Close Branches` body paragraph add one sentence: when the gate halts `VERIFY_COPY_REVIEW_DUE`, the walk dispatches `write-review-copy` scoped to the printed `unit_ids` inside `content-verify` and reruns the gate after the review's completion.
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`: add one rule in the lane's Process/rules area: when a repair brief carries `copy_findings`, do not restore what an item removed; flag a conflict with the writer brief without editing. Place it where the lane discusses repair briefs (the Input section names page briefs and repair context).
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`: no change expected — the test commit already pinned the keys. If the pin's expected literal mismatches what the blueprint carries, the blueprint is wrong, not the pin: return a mismatch, never edit the pin.
- Interfaces consumed unchanged: all callers of `phaseAdmitsSkill`/`phaseRouteForSkill` (handoff-resolver, handoff-route, subroutine-registry, verification-gates, validate-handoff-schema) work through the two functions and need no edits.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Red planned tests are the proof; a red that persists once your code is right is a mismatch returned to A, never a test fix. Exception: none.
- Do not bump the blueprint schema `_schema_version`; the design locks the fields as optional additions. Exception: none.
- Do not add composition conflict rules between `repairs_with` and `reviews_with` — the design declares none. Exception: none.
- Do not edit the pin in `test-satellite-network-blueprint.ts`; the test commit owns it. If it contradicts the blueprint, return a mismatch. Exception: none.
- Do not touch `validate-handoff-schema.ts`, `handoff-resolver.ts`, `context-build.ts` or any other caller — the design says they resolve through `phaseAdmitsSkill`/`phaseRouteForSkill` unchanged. If one does not, that is evidence of a real interface gap: return a mismatch with the evidence. Exception: a revised brief from A.
- Never run any `git stash` subcommand (shared stash across worktrees). To set work aside, commit it as WIP and before returning `git reset --soft <creation commit>` and make the unit's one commit. No exceptions.
- Restated: return a mismatch with evidence instead of changing scope or an interface; the only exception is a revised brief from A.

## 6. Ordered steps

Advisory size: about 5 files, under 40 turns.

1. Read the four red test blocks and the phase-actor.ts sections. Edit `phase-actor.ts` (criteria 1). Run `akrogon run-check --name u1-phase-actor -- bun test ./.claude/hooks/tests/phase-actor.test.ts`; expect green including the four previously red tests.
2. Edit `blueprint.schema.yaml` and `satellite-network-v2.md` (frontmatter keys + Close Branches sentence). Run `akrogon run-check --name u1-yaml -- bun test ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts` (criterion 2) and `akrogon run-check --name u1-pin -- bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` (criterion 5).
3. Run `akrogon run-check --name u1-handoff-schema -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` (criterion 3) and `akrogon run-check --name u1-inject -- bun test ./.claude/hooks/tests/inject-context.test.ts` (criterion 4). If admission now passes but the route resolution fails inside inject-context, investigate `resolveRouteName`/`subroutine-registry.ts` — they must resolve `reviews_route` through `phaseRouteForSkill` unchanged; if the plumbing reads `phase.route` directly somewhere, return a mismatch naming it.
4. Edit `lanes/satellite.md` with the copy_findings rule (criterion 6).
5. Make the unit's single commit on top of the creation commit and return.

## 7. Commands

Setup first (once): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `akrogon run-check --name u1-phase-actor -- bun test ./.claude/hooks/tests/phase-actor.test.ts`
- `akrogon run-check --name u1-yaml -- bun test ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`
- `akrogon run-check --name u1-handoff-schema -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `akrogon run-check --name u1-inject -- bun test ./.claude/hooks/tests/inject-context.test.ts`
- `akrogon run-check --name u1-pin -- bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`

Cite each `check <label>: <exit> <path>` line in your report. Never run `akrogon verify` or the full test suite.

## 8. Done-when, evidence and report

All six acceptance criteria green with cited check lines. One commit. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
