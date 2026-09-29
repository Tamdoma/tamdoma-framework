# Brief 4: repair hermeticity trip plus root-state fixture shape

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/inserted-phase-context-u4` (created by B at leaf HEAD). Owns exactly: `.claude/hooks/tests/inject-context.test.ts`. Prerequisites: units 1-3 landed.

## 1. Goal

Repair the two findings B recorded against the landed tests: the `hooks-selftest-hermeticity` failure on the C4 rebind line, and the C2/C3 fixture shape drifting from locked plan D7b (no-workspace root state).

## 2. Numbered acceptance criteria

1. The C4 `run()` call site carries a comment on an adjacent line stating the child sandbox binding, e.g. `// specRoot binds TAMDOMA_TEST_SPEC_ROOT for the child; CLAUDE_PROJECT_DIR/cwd are the decoy.` The `hooks-selftest-hermeticity.test.ts` case `explicit child project-root rebinds preserve or deliberately bind sandbox state` passes.
2. The six `writeWorkspaceBlueprintState(root, 'website', 'local-business-website')` sites (tests `blueprint handoff resolves phase to its declared list via default`, `blueprint phase resolves its declared route over effective phases`, `handoff route overrides the phase-declared route`, `handoff blueprint that disagrees with state`, `direct-mode handoff carrying blueprint and phase`, `unknown blueprint phase`) become root-state style: `writeBlueprintState(root, 'website/local-business-website')` with handoff `blueprint: 'website/local-business-website'`. The mismatch test keeps handoff `global/fixture-extension-proof`. No `writeWorkspaceBlueprintState` call with `local-business-website` remains.
3. Rationale (do not re-litigate): a bare website-package blueprint name cannot resolve without an active workspace (`resolveBlueprint` returns null; B proved root-state plus bare name fails `unreadable-blueprint`, while root-state plus the qualified name loads `planning-local`). The qualified name preserves D7b's locked no-workspace root-state structure.
4. Whole `inject-context.test.ts` file passes (25 tests), `hooks-selftest-hermeticity.test.ts` passes, section 7 command exits 0.

## 3. Read-first list

- This brief (authoritative for this scope).
- `.claude/hooks/tests/inject-context.test.ts` (the six sites plus the C4 call).
- `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` (the ±4-line window rule: a `CLAUDE_PROJECT_DIR:` line needs `...process.env`, `TAMDOMA_TEST_SPEC_ROOT`, or `...invalidEnvironment` nearby).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- `inject-context.test.ts` only: one comment line plus six fixture-call conversions (state helper and handoff `blueprint` string each).
- Chunks that must land first: units 1-3 (landed). Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not touch any other file: this is a test-only repair and the lane is otherwise green. Exception: none.
- Do not weaken any assertion or rename any test: the repair is fixture shape plus one comment. Exception: none.
- Do not change scope or an interface versus this brief: return a mismatch naming the conflict, the actual code, and the smallest brief correction. Exception: a revised brief from B authorizing the change.
- Restated: one file only because the lane is green elsewhere; assertions frozen because criteria are locked; mismatches come back to B because only B may revise the brief, except when B issues a revised brief.

## 6. Ordered steps

1. Read the C4 call site and the six fixture sites (AC1-AC2).
2. Add the binding comment; convert the six sites per AC2 (AC1-AC2).
3. Run `inject-context.test.ts`, `hooks-selftest-hermeticity.test.ts`, then the section 7 command (AC4).

Advisory size: 1 file, under 6 turns; work clearly beyond it returns a mismatch with evidence, not a silent overrun.

## 7. Commands

Required, with base supplied by B:

```text
AKROGON_BASE=8d50d8af8d27e16240fcf16a88d4fa98674499e4
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus targeted runs on owned scope only: `bun test ./.claude/hooks/tests/inject-context.test.ts` and `bun test ./.claude/hooks/tests/hooks-selftest-hermeticity.test.ts`. Never the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold: hermeticity green, root-state fixtures, file green, section 7 green. Paste command results in the return. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
