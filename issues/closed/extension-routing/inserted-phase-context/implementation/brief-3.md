# Brief 3: lookup unit tests for duplicate shapes

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/inserted-phase-context-u3` (created by B at leaf HEAD after unit 1 lands). Owns exactly: `.claude/hooks/tests/handoff-route.test.ts` (new). Prerequisites: unit 1 landed (provides `resolveHandoffPhaseDetailed`).

## 1. Goal

Implement plan D8: in-process unit tests proving AC3 duplicate-name disambiguation plus wrapper behavior and explicit-root isolation against temp repo roots. No real-repo duplicate fixture exists, so this file is the only coverage for these shapes.

## 2. Numbered acceptance criteria

1. Temp repo root holds `.claude/workspaces/global/manifest.yaml` plus one blueprint `handoff-route-dup-proof` with phases: `dup`/`test-verify` scope `a`, `dup`/`test-verify` scope `b`, `dup2`/`test-verify`, `dup2`/`dev-build-astro`. State goes into the sandbox spec root (preload-provided): `mode: blueprint`, `blueprint: handoff-route-dup-proof`, no workspace. No `CLAUDE_PROJECT_DIR` juggling: repo reads use the explicit root param.
2. `dup` without scope yields `ambiguous` with a reason naming phase, count, blueprint, needing scope; with scope `a`/`b` resolves to that scope's phase.
3. `dup2` with skill `test-verify` resolves to that skill's phase; with `dev-build-astro` to the other; unknown phase yields `not-found` naming phase plus blueprint.
4. `resolveHandoffPhase` returns the phase for a resolving carrier and `null` for ambiguous, not-found, and non-blueprint-mode carriers; `resolveHandoffRouteEntries` on an unresolvable carrier still returns the skill's `default` route (regression pin).
5. Explicit-root isolation: the synthetic blueprint resolves with `{ repoRoot: tempRoot }` and yields `unavailable` without it (the name is unique to the temp root).
6. Whole new file passes under both plain and `--isolate` runs; section 7 command exits 0.

## 3. Read-first list

- This brief plus plan D8 (copied above, authoritative for this scope).
- Landed `.claude/hooks/infrastructure/handoff-route.ts` (signatures; if they differ from section 4, stop and return a mismatch).
- Pattern to copy: `writeSyntheticWorkspaceBlueprint` in `.claude/hooks/tests/phase-actor.test.ts` (manifest plus blueprint shape).
- `.claude/hooks/infrastructure/paths.ts` (`rootSpecDir`, `resetWorkspaceCache` for per-test state writes).
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (why the sandbox spec root is already isolated per file).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- Create `.claude/hooks/tests/handoff-route.test.ts` only: helpers building the temp repo root and sandbox state, then the AC2-AC5 cases in `bun:test` style.
- Needed: `resolveHandoffPhaseDetailed(handoff, skill, opts?)`, `resolveHandoffPhase(handoff)`, `resolveHandoffRouteEntries(handoff, skillName)`; `HandoffRouteCarrier` fields `mode/blueprint/phase/scope/skill`.
- Chunks that must land first: unit 1. Shared test resources: none (unique blueprint name; sandbox spec root is per-process). Consumed output: the landed lookup signatures.

## 5. Do-not, reasons and exceptions

- Do not touch any source file: the lookup API is unit 1's contract. Exception: none; if a case is inexpressible, return a mismatch with evidence instead of editing source.
- Do not set `CLAUDE_PROJECT_DIR`, write into the real repo, or reuse an existing blueprint name: isolation must come from the explicit root param plus a unique name. Exception: none.
- Do not add permanent fixtures or `harness/` helper changes: the temp root is built inline in this file. Exception: none.
- Do not change scope or an interface versus this brief: return a mismatch naming the conflict, the actual code, and the smallest brief correction. Exception: a revised brief from B authorizing the change.
- Restated: sources are read-only because two units share the API; no env juggling because the root param is the mechanism under test; mismatches come back to B because only B may revise the brief, except when B issues a revised brief.

## 6. Ordered steps

1. Read the landed lookup signatures and the synthetic-blueprint pattern (AC1).
2. Write temp-root plus sandbox-state helpers (AC1).
3. Write ambiguous/scope, skill-split, and not-found cases (AC2-AC3).
4. Write wrapper, entries-regression, and isolation cases (AC4-AC5).
5. Run the file plain and with `--isolate`, then the section 7 command (AC6).

Advisory size: 1 file, under 8 turns; work clearly beyond it returns a mismatch with evidence, not a silent overrun.

## 7. Commands

Required, with base supplied by B:

```text
AKROGON_BASE=8d50d8af8d27e16240fcf16a88d4fa98674499e4
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus targeted runs on owned scope only: `bun test ./.claude/hooks/tests/handoff-route.test.ts` and `bun test --isolate ./.claude/hooks/tests/handoff-route.test.ts`. Never the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC1-AC6 hold: all duplicate and wrapper cases green in both runner modes, isolation proven, section 7 green. Paste command results in the return. No separate end-to-end artifact beyond the tests. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
