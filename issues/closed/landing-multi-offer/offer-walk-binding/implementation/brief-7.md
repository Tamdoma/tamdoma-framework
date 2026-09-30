# Brief U7: repair remainder — sweep inferred-phase inputs (F2 follow-up)

## 1. Goal

Fix a corner regression introduced by U6's F2 sweep: the sweep reads original `input`, so a conflicting project value in an inferred active phase's inputs is never checked (pre-U6 code caught it via the merged draft unless masked). The sweep must use the phase-resolved input, with a regression test proving it.

## 2. Numbered acceptance criteria

1. `draft()`'s conflict sweep resolves phase inputs from `resolvedInput` (the phase-resolved input `createDraftHandoff` merges), so inferred-phase project values are enforced; explicit-phase behavior is unchanged.
2. New regression test in `handoff-resolver.test.ts`: a phaseless draft inferring an active phase whose inputs carry `project_name: 'other-slug'` throws `PROJECT_BINDING_CONFLICT` under bound `offer-a`; the test fails (RESOLVED) on the pre-fix sweep.
3. Full targeted file green (66 tests), `bun run hooks:typecheck` clean, section 7 command green.

## 3. Read-first list

- `.claude/hooks/infrastructure/handoff-resolver.ts`: `draft()` sweep (U6 code), `resolveDraftIdentity` inference branch, `effectivePhaseInputs`, `createDraftHandoff` merge.
- `.claude/hooks/tests/handoff-resolver.test.ts`: `setBlueprintState` (workspace derived from qualified name), `tempRoot` `.claude` copy layout, `boundLandingState`-style state setup, `assertThrowsWith`.
- Live facts (verified, do not re-derive): `createTempProjectRoot` sets in-process `CLAUDE_PROJECT_DIR` to the temp root, so `readBlueprint`/`parseBlueprintPhases` see fixture files the test writes under `<tempRoot>/.claude/workspaces/global/blueprints/`; bare blueprint names match qualified state via `blueprintNamesMatch`; inference requires `skillName` equal to the active phase's skill.
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Chunks that must land first: U6 (landed in this worktree as its HEAD commit). Paths this unit owns: `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/tests/handoff-resolver.test.ts`. Shared test resource: none.

Fix contract: in `draft()`'s sweep, read all four sources from `resolvedInput` instead of `input` (identical for existing/overlay/context sources; correct for phase inputs). One-spot change; no new helpers.

Regression test contract: write fixture `test-pb-infer.md` (frontmatter `bindings: [offer_slug]`, `project_binding: offer_slug`, one phase `p1` with skill `test-subroutine-stub` and `inputs: {project_name: other-slug}`) into the temp global blueprints dir; `setBlueprintState('global/test-pb-infer', 'p1', {offer_slug: 'offer-a'})`; phaseless `draft()` with `skillName: 'test-subroutine-stub'`, bare `blueprint: 'test-pb-infer'`, manifest requiring string `project_name`; expect `PROJECT_BINDING_CONFLICT`. `restoreWorkspace()` in `finally`.

## 5. Do-not, reasons and exceptions

- Do not restructure the sweep or rename anything: this is a one-spot correction, and churn risks new corners. Exception: none.
- Do not ship the fixture outside the temp root: it is test scaffolding written at test time, never a repo file. Exception: none.
- Do not weaken any existing test: all 65 stay green as written. Exception: none.
- Do not touch any other file, and do not touch `.claude/hooks/checksums.json`: A regenerates checksums after landing. Exception: none.
- Mismatch with evidence goes back to A instead of a scope change; the exception is a revised brief from A authorizing that change.
- Restated: one-spot fix, temp-only fixture, no test weakening, owned files only, no checksums, without a revised brief.

## 6. Ordered steps

1. `handoff-resolver.test.ts` (AC2): add the inference regression test; show red (RESOLVED instead of throw).
2. `handoff-resolver.ts` (AC1): switch the sweep to `resolvedInput`; show green.
3. Run the full targeted file, `bun run hooks:typecheck`, and the section 7 command.
4. Commit only the two owned files (on top of this worktree's HEAD commit).

Advisory size: 2 files, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=633e9b22046d03d2540198eac737f433f8005951
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root after `bun install` there.

## 8. Done-when, evidence and report

Done when AC1-AC3 hold with pasted red proof, green runs, and command output. Report the commit ID plus the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
