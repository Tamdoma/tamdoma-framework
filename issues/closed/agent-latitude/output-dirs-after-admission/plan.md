# Plan: output-dirs-after-admission

Debate: no (state.yaml). Direct synthesis from brief.md and design.md at AKROGON_BASE 4eb9edec6.
Credentials: the design names none. `akrogon status` prints no `Missing:` line.
Brief/design conflicts: none.

## Read first
- `.claude/hooks/pretool/pretool-skill.ts` `runAdmission` (the only product function moved)
- `.claude/hooks/pretool/declared-output-window.ts` `openDeclaredOutputAuthority`
- `.claude/hooks/infrastructure/hook-state-tracking.ts` `openDeclaredOutputWindow`, `closeDeclaredOutputWindow`, `releaseSlotDispatch`
- `.claude/hooks/infrastructure/step-baseline.ts` `captureStepBaseline` (git status over declared roots)
- `.claude/hooks/tests/pretool-skill.test.ts` describe `pretool-skill-resume-gate` > `declared output directories after admission`
- `.claude/workflow/orchestrator.md:9` (Skill lane order, the one affected doc)
- `docs/reference-index.md` > `.claude/hooks/AREA.md`; `learnings/LESSONS.md` 2026-10-12 line (admission-created path). That lesson stays true: an admitted dispatch still gets its `deliverable_dir` created at admission.

## Decisions
- D1. Target order in `runAdmission`: effort guard, host version, resume and retired dispatch, log collision, slot claim, effort-guard allow record, `runEnforcement` (a block releases the slot, as today), `openDeclaredOutputAuthority`, directory creation, `storeExpectedPin`, allow. Creation moves inside the existing `try`, directly after `openDeclaredOutputAuthority`. Nothing else moves.
- D2. Open question "does opening the window need the directories": no. `buildDeclaredOutputAuthority` stores path strings. `captureStepBaseline` runs `git status --porcelain -uall -- <roots>`, which accepts absent pathspecs, and hashes only existing files. Authorization and preparation are already separate, so no split is needed.
- D3. A mkdir failure throws `Error('Could not create declared output directory <target>: <error message>')` instead of the WARN-and-continue. The existing catch prints it to stderr (`[pretool-skill] Enforcement error, blocking: ...`) and refuses. The refusal therefore carries the declared path and the OS error (for example `ENOTDIR`).
- D4. Failure release. A `windowKey: string | null` is set once `openDeclaredOutputAuthority` returns. The catch releases the slot (unchanged), and when `windowKey` is set it calls a new `abandonDeclaredOutputWindow(windowKey)` in `hook-state-tracking.ts` (re-exported from `hook-state.ts` beside `closeDeclaredOutputWindow`). That function deletes `active_declared_output_windows[key]` and `skill_dispatches[key]` in one `mutateHookStateStrict`. Why not `closeDeclaredOutputWindow` alone: `openDeclaredOutputWindow` also writes an unfinished `skill_dispatches` record, and for a blueprint-mode handoff the next admission throws "unfinished dispatch record" until TTL. That is the leftover state criterion 3 forbids. When `openDeclaredOutputAuthority` itself throws (for example an overlapping blueprint refusal), `windowKey` stays null and the other attempt's window and record stay untouched.
- D5. Open question `storeExpectedPin`: it can throw (`mutateHookStateStrict` lock or write failure). It runs after the window and the directories, inside the same `try`, so it takes the D4 release path.
- D6. Open question "does any enforcement rule read the output directories": no. `context-embed` reads unit spec inputs and `manifest-enforcement` reads a manifest input under `.spec/`. No rule reads `deliverable_dir` or the log parent. Moving creation after `runEnforcement` is safe.
- D7. Open question "completion path after admission closes the window": a refused Skill call never runs, so no PostToolUse completion fires for it. `closeDeclaredOutputWindow` already no-ops on a missing key, and the completion lookups treat a missing `skill_dispatches` record as null. Nothing trips.
- D8. The outside-repo lexical skip stays as is. `handoff-schema` already refuses `..` and absolute declared paths during `runEnforcement`, so after D1 an outside path is refused before creation. The skip remains as a second guard.
- D9. The creation comment changes to describe the new place ("after admission and the declared-output window, so the worker can write into them"). The effort-guard allow record and the block lines (block-ledger) are untouched.
- Limitation: `stampOverlapRoots` may have written `overlap_roots` onto other live records during the failed attempt's window open. D4 does not remove those stamps. They are overlap evidence, not a refusal, so they block no later dispatch.

## Interfaces
- New: `export function abandonDeclaredOutputWindow(normalizedHandoffPath: string): void` in `hook-state-tracking.ts`, exported through `hook-state.ts`.
- Changed: `runAdmission` order and catch (D1, D3, D4). No signature change.

## Waves
Serial-solo. One unit, so A implements the plan with no workers.

Wave 1, unit U1:
- Owns: `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/workflow/orchestrator.md`
- Shared test resource: none (temporary fixture repo per test)
- Depends on: the test commit on this branch
- Checklist:
  - [ ] D1 move creation after `openDeclaredOutputAuthority`, inside the `try`
  - [ ] D3 mkdir failure throws with path and error
  - [ ] D4 `abandonDeclaredOutputWindow` added and called from the catch only when `windowKey` is set
  - [ ] D9 comment updated
  - [ ] Doc: `.claude/workflow/orchestrator.md:9` order becomes "validates the handoff against the Skill-applicable enforcement rules, opens the handoff's path-scoped declared-output window, and creates the declared output directories". No other agent or human doc is affected.

## Criteria and proof
All criterion tests live in `.claude/hooks/tests/pretool-skill.test.ts` > `declared output directories after admission`. Each runs the real `pretool-skill.ts` hook as a subprocess on a recorded handoff in a temporary repository and reads back the disk and `.hook-state.json`. Proof command for every row (size: seconds, about 1s for the block, about 30s for the whole file):

`akrogon run-check --name criteria -- bun test --timeout=30000 ./.claude/hooks/tests/pretool-skill.test.ts`

Rerun trigger for every row: any change to `pretool-skill.ts`, `declared-output-window.ts`, `hook-state-tracking.ts` or `hook-state.ts`.

| # | Criterion | Test | Before / after | Failure it catches | Red evidence |
|---|---|---|---|---|---|
| 1 | Refused at admission leaves no new directory | `an enforcement-blocked dispatch creates no output directory and keeps an existing one` (handoff-schema block on a handoff without `id`); `an effort-guard-blocked dispatch creates no output directory`; existing `blocks Skill dispatch when log_path already holds a DONE log` and `... complete batch-log fixture` (log collision, assert the deliverable dir is absent) | Before: deliverable dir absent. After the block: still absent | Creation before enforcement leaves empty dirs a later step reads as a run that produced nothing | Base: `error: enforcement-blocked dispatch must not create the deliverable directory` (check red-base: 1 implementation/check-red-base-1792158842007-1616653.log). Guard case is green at base. Deliberate break (mkdir before the effort guard): `error: guard-blocked dispatch must not create the deliverable directory` (check red-break-guard: 1 implementation/check-red-break-guard-1792158851183-1617599.log) |
| 2 | Admitted dispatch has both dirs before the worker, inside the open window | `an admitted dispatch has its output directories inside the open window and keeps existing contents` | Before: log parent absent. After exit 0: log parent present, one window whose `directory_roots` holds the deliverable dir and `exact_paths` the log | Moving creation drops it or leaves it outside the window | Green at base. Deliberate break (no mkdir): `error: log parent present when the hook allows` (check red-break-admitted: 1 implementation/check-red-break-admitted-1792158852151-1617760.log) |
| 3 | Uncreatable dir refuses with path and error, releases slot and window, and a retry is admitted (B) | `a directory that cannot be created refuses the dispatch and releases its slot claim and window` (slot `meta-batch-slot-9`, a file where the deliverable dir's parent should be, then remove the file and retry) | Before: file at `output-dirs/blocker`. After: exit 2, stderr has the path and `ENOTDIR`, no `slot_dispatches`, no window, no `skill_dispatches` record. Retry: exit 0, dir present | A WARN-and-continue dispatch, or a leaked claim, window or record that refuses the retry | Base: `error: expected exit 2, got 0 stderr=` (check red-base: 1 implementation/check-red-base-1792158842007-1616653.log) |
| 4 | Pre-existing dirs survive refused, failed and successful dispatches | Assertions inside tests 1 (existing log parent with `kept.txt`), 3 (existing `output-dirs/blocker` path) and 2 (existing deliverable dir with `kept.txt`) | Pre-existing content present before and after | A cleanup that deletes directories it did not create | Covered by the red runs of its host tests above. No product code deletes directories, so no separate break exists |
| 5 | Outside-repo declared dir never created | `an output directory outside the repository is never created` (absolute `<tempRoot>-outside`) | Before: absent. After: exit 2, absent, in-repo log parent absent | Creating outside the repo | Base: `error: refused dispatch creates no in-repo log parent` (check red-base: 1 implementation/check-red-base-1792158842007-1616653.log). Deliberate break (outside-repo skip removed at base): `error: outside-repo directory is not created` (check red-break-outside: 1 implementation/check-red-break-outside-1792158852881-1617916.log) |

Deliberate breaks were applied to `pretool-skill.ts` in the working tree only and reverted with `git checkout` before the test commit.

## Verification for implement
1. `akrogon run-check --name criteria -- bun test --timeout=30000 ./.claude/hooks/tests/pretool-skill.test.ts` exits 0 (whole file, which also keeps the resume-gate and log-collision expectations).
2. Regression on the touched state module: `akrogon run-check --name window-slot -- bun test --timeout=30000 ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/slot-dispatch.test.ts` exits 0.
3. The configured `checks.cheap` command exits 0 (typecheck included).
4. Design break: moving creation back before `runEnforcement` turns test 1 red (re-observed from the base run above).
