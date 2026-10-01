# Brief U1: shared predicate + Write/Edit adapter + unit tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/info-gathering-business-writes-u1`
Base commit: `50a0f0645`. Prerequisites landed: none. This unit owns every path below.

## 1. Goal

Implement plan D1, D2, D3, D4, D5, D8, D9, D10 for the Write/Edit side:
agents may write `.spec/shared/business/` only while the resolved phase name is
`info-gathering`, plus the project-init blank-template exception. Proves done
criteria C1, C3 (Write/Edit side) and the C5 test-update half.

## 2. Numbered acceptance criteria

- AC1: Write and Edit to a business path outside `from-client/` are allowed during
  resolved `info-gathering`.
- AC2: Write and Edit under `.spec/shared/business/from-client/` are denied during
  info-gathering with code `user-phase-write`.
- AC3: Business Write/Edit are denied in another user phase (`deployment-intake`),
  a system phase other than project-init, a skill phase
  (`information-architecture`), `mode: single`, missing state, unparseable state,
  invalid selection, and no current phase. Invalid selection keeps code
  `extension-selection-invalid`; the rest use `user-phase-write`.
- AC4: Phase is matched by name, not index: info-gathering still allows when its
  index shifts (extension-inserted phases before it, or a second blueprint with
  info-gathering at another index); a state/index name mismatch denies.
- AC5: During resolved `project-init`, Write with empty or whitespace-only content
  to a missing business path is allowed; populated new files, overwrites, every
  Edit, and any `from-client/` target are denied.
- AC6: Deny messages keep `[tamdoma][BLOCK][user-phase-write]`, name the resolved
  phase (or unavailable reason), and state writes open only during info-gathering.
- AC7: Symlink alias inside the root, alias into `from-client/`, alias outside the
  root, relative-path spellings and the `.spec/shared/business-x/` lookalike are
  all denied on the Write/Edit path.
- AC8: Old allows in `user-phase-gate.test.ts:194-218` are replaced case by case;
  no stale allow remains.
- AC9: `bun run hooks:typecheck` passes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/business-data-writes/info-gathering-business-writes/plan.md` (D1-D12, binding)
- `.claude/hooks/validation/validate-orchestrator-work.ts` (business gate ~:109-170)
- `.claude/hooks/index.ts` (`preWriteValidation` ~:140-160, drops operation/content today)
- `.claude/hooks/infrastructure/phase-actor.ts` (read-only `getCurrentPhaseActor`)
- `.claude/hooks/infrastructure/paths.ts` (`businessDir`, `normalizeRepoRelative`)
- `.claude/hooks/tests/user-phase-gate.test.ts` (fixture pattern to copy: temp root + real blueprint)
- `.claude/hooks/tests/validate-orchestrator-work.test.ts` (mini-blueprint fixture pattern)
- `.claude/workspaces/website/blueprints/local-business-website.md` (indices: project-init 0, info-gathering 1, information-architecture 2, deployment-intake 27, seo-audit-offer 45)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- New `.claude/hooks/validation/business-write-gate.ts`: exports a realpath helper
  plus `decideBusinessWrite`-style predicate owning phase, path and operation
  permission for both adapters (U2 will consume these exports; keep them small and
  stable, and report their exact signatures on return).
- `validate-orchestrator-work.ts`: rewire `resolveBusinessPathAccess` /
  `applyBusinessPathAccess` to the predicate; extend `ToolInput` with optional
  operation/existence/content fields and accept tool name `Edit` for the business
  check; keep every existing caller compiling.
- `index.ts`: pass the real tool name, target existence and proposed content into
  the business decision.
- `user-phase-gate.test.ts`, `validate-orchestrator-work.test.ts`: matrix updates.
- Interfaces: `getCurrentPhaseActor(): PhaseActorResolution` read-only
  (`unavailable`: missing-state, non-blueprint-mode, unreadable-blueprint;
  `invalid-selection`; resolved value or null); `businessDir()`;
  `normalizeRepoRelative()`; `fs.realpathSync` / `existsSync` / `lstatSync`.
  Real-path rule: resolve existing targets, else nearest existing parent; reject
  any symlink component in source/target/parent chain; strict root-boundary match;
  normalize `..`/separators first; phase permission never bypasses path protection.
- No consumed worker output. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch `classify-spec-bash-mutation.ts` or its test (U2 owns the Bash side;
  parallel edits to one file collide at pick).
- Do not add process tests (U3 owns the new file).
- Do not regenerate `checksums.json` (A does it once after the last hook edit;
  mid-wave regen goes stale).
- Do not edit docs (plan checklist 12: no doc is affected).
- Do not change `phase-actor.ts` (plan D10: read-only use).
- Do not add dependencies (stdlib covers realpath and fixtures).
- Return a mismatch with evidence instead of changing scope or an interface; the
  exception is a revised brief from A authorizing that change.
- Restated: exclusions keep waves pick-clean and the diff minimal; the only way
  past one is a revised brief from A.

## 6. Ordered steps

1. In the worktree, `bun install`, then read the plan decisions and the owned files (all ACs).
2. Derive the Write/Edit matrix tests first in `user-phase-gate.test.ts` (AC1-AC4,
   AC6-AC8): run them red with `bun test ./<file>`, then implement the predicate +
   validator + entry wiring until green.
3. Update the business case in `validate-orchestrator-work.test.ts` to the new
   matrix (AC1-AC3).
4. Add the project-init blank-template cases (AC5) and the symlink/lookalike cases
   (AC7), red then green.
5. Run `bun run hooks:typecheck` (AC9) and the section 7 command, then commit only
   this unit's paths.
- Advisory size: about 5 files, under 20 turns. Beyond that, return a mismatch
  with evidence, not a hard cutoff.

## 7. Commands

```bash
AKROGON_BASE=50a0f06451ff1bd911997083dea288ed24b83bce bun run hooks:parity && bun run contracts:verify
```

Targeted red/green loop (dev only): `bun test ./<owned-test-file>` from the worktree root.

## 8. Done-when, evidence and report

Done when AC1-AC9 hold with red/green evidence per test group, the section 7
command passes, and exactly this unit's paths are committed. Report the new
module's exact exported signatures (U2 consumes them).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
