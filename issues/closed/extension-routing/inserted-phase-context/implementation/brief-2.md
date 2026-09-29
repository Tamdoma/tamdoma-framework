# Brief 2: injector rewrite plus fixture plus subprocess tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/inserted-phase-context-u2` (created by B at leaf HEAD after unit 1 lands). Owns exactly: `.claude/skills/_shared/scripts/inject-context.ts`, `.claude/extensions/fixture-extension-proof/extension.yaml`, `.claude/hooks/tests/inject-context.test.ts`. Prerequisites: unit 1 landed (provides `resolveHandoffPhaseDetailed`).

## 1. Goal

Implement plan D6-D7: `inject-context.ts` resolves the route through the shared lookup over effective phases, the fixture's inserted phase declares a non-default route, and subprocess tests prove AC1-AC4 end to end.

## 2. Numbered acceptance criteria

1. `resolveRouteName` keeps order argv, then `handoff.route`, then shared lookup, then `default`. No `handoff.blueprint` returns `default` before any lookup. Otherwise it calls landed `resolveHandoffPhaseDetailed(handoff, argvSkill || handoff.skill, { repoRoot: scriptRoot })` where `scriptRoot` is the existing script-derived root; any non-resolved status fails via existing `fail()` with the reason. Batch lane untouched.
2. Dead raw-blueprint code is gone: `findBlueprintFile`, `blueprintDirs`, local `BlueprintPhase` type. Grep proves it.
3. Fixture: `route: fixture-final` added to the `fixture-evidence-capture` phase in `extension.yaml`, directly after its `scope:` line. Production extension gates stay green.
4. C1 test: per-test mkdtemp spec root holding root `orchestrator/state.md` (`mode: blueprint`, `blueprint: global/fixture-extension-proof`, `selected_extension_ids: [fixture-extension-proof]`); blueprint-mode handoff for phase `fixture-evidence-capture`, skill `test-verify`, no `route`; run `test-verify`; output contains `## Subroutine: verify/render-coverage` and does NOT contain `verify/image-coverage`. Red-on-base evidence captured by reverting only `inject-context.ts` to base in this worktree (base code never touches the new lookup, so that single-file revert reproduces base behavior): expect failure naming the phase as not found in the blueprint.
5. C2: same spec-root style fixture with `mode: blueprint`, `blueprint: local-business-website`, and the `selected_extension_ids` key omitted. Phase `seo-planning`, skill `test-audit-technical-seo`, no `route` loads `planning-local` subroutines (`planning/meta-tag-generation` present). Same handoff plus `route: crawl` loads `phases/whole-skill-crawl` and not the planning entries. Existing `information-architecture` default test and unknown-phase test use the C2 fixture.
6. C3 subprocess: unknown phase fails naming phase plus blueprint; empty spec root (no state) fails with the missing-state reason; state `local-business-website` with handoff `global/fixture-extension-proof` fails naming both blueprints; mode `direct` carrying blueprint plus phase fails naming the mode.
7. C4: root state with `workspace: global` plus `workspaces/global/orchestrator/state.md` holding the C1 selection; temp decoy root with a same-named blueprint lacking the inserted phase, used as both `CLAUDE_PROJECT_DIR` and subprocess cwd; run succeeds with the C1 assertions, proving script-root resolution.
8. Whole `inject-context.test.ts` file passes; section 7 command exits 0; ad-hoc `tsc --noEmit` over `inject-context.ts` is clean (no committed gate covers that file).

## 3. Read-first list

- This brief plus plan D6-D7 (copied above, authoritative for this scope).
- Landed `.claude/hooks/infrastructure/handoff-route.ts` (`resolveHandoffPhaseDetailed` signature; if it differs from section 4, stop and return a mismatch).
- `.claude/skills/_shared/scripts/inject-context.ts` (resolveRouteName, script root, batch lane to avoid).
- `.claude/hooks/tests/inject-context.test.ts` (run/writeHandoff helpers to extend with per-test spec roots).
- `.claude/extensions/fixture-extension-proof/extension.yaml`, `.claude/workspaces/website/blueprints/local-business-website.md` (seo-planning), `.claude/skills/test-audit-technical-seo/SKILL.md` (`planning-local`, `crawl` routes), `.claude/skills/test-verify/SKILL.md` (`fixture-final` route).
- Pattern to copy: subprocess `run()` with `cwd` plus env in `.claude/hooks/tests/direct-variant-route.test.ts`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- `inject-context.ts`: import `resolveHandoffPhaseDetailed` from `../../../hooks/infrastructure/handoff-route` (same direction `batch-lane.ts` already uses); rewrite `resolveRouteName` per AC1; delete dead helpers per AC2.
- `extension.yaml`: one added line per AC3.
- `inject-context.test.ts`: per-test spec-root helper (extend `run()` to accept a spec root); new tests per AC4-AC7; fixture updates per AC5.
- Needed: `resolveHandoffPhaseDetailed(handoff, skill, opts?)` returning `resolved` with `phase` (read `phase.route`, default when absent) or a reason-carrying status; `TEST_SPEC_ROOT_ENV` behavior already in the file's helpers.
- Chunks that must land first: unit 1. Paths owned: the three listed above. Shared test resources: none (per-test mkdtemp roots; never write into the real repo).

## 5. Do-not, reasons and exceptions

- Do not touch `handoff-route.ts`, `phase-actor.ts`, or any other source: the lookup API is unit 1's contract. Exception: none; if the API cannot express AC1, return a mismatch with evidence instead of editing it.
- Do not touch other fixtures, the batch lane, `checksums.json`, or any doc: scope stays inside the three owned paths so verification stays independent. Exception: none.
- Do not add `harness/` imports or change the tests' bun:test style: the file is subprocess-based by design. Exception: none.
- Do not change scope or an interface versus this brief: return a mismatch naming the conflict, the actual code, and the smallest brief correction. Exception: a revised brief from B authorizing the change.
- Restated: unit 1's API is read-only because two units share it; owned paths only because wave verification must stay independent; mismatches come back to B because only B may revise the brief, except when B issues a revised brief.

## 6. Ordered steps

1. Read the landed lookup signature and the three owned files (AC1-AC3).
2. Write the C1 test first; capture red by reverting only `inject-context.ts` to base, then restore (AC4).
3. Implement the `inject-context.ts` rewrite plus dead-code deletion (AC1-AC2).
4. Add the fixture line; run the C1 test to green (AC3-AC4).
5. Write C2, C3-subprocess, C4 tests plus `:90`/`:118` fixture updates; run the whole file to green (AC5-AC7).
6. Run ad-hoc `tsc --noEmit` on the script and the section 7 command (AC8).

Advisory size: 3 files, under 14 turns; work clearly beyond it returns a mismatch with evidence, not a silent overrun.

## 7. Commands

Required, with base supplied by B:

```text
AKROGON_BASE=8d50d8af8d27e16240fcf16a88d4fa98674499e4
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus targeted runs on owned scope only: `bun test ./.claude/hooks/tests/inject-context.test.ts`, `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` (fixture regression), and ad-hoc `tsc --noEmit` on the script. Never the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC1-AC8 hold: order preserved with effective-phase source, dead code deleted, one-line fixture, C1 red-then-green with the locked assertions, C2/C3/C4 subprocess green, whole file green, section 7 green. Paste command results including the red capture in the return. No separate end-to-end artifact beyond the tests. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
