# Fork notes, log-path-owner, slot A

Written blind to B, C, D, 2026-11-12, HEAD aeb0b7f825.

## Evidence (A)

- E1 better-than-training, `.claude/hooks/validation/validate-orchestrator-work.ts` `validateWritePath`, read 2026-11-12: a write that `isSkillOutputPath` (→ `decideSkillOutputPath`) blocks is allowed when the caller has an `agentId` and `matchDeclaredOutputWindow` covers the path. A forked worker's declared log is in its window, so at write time `decideSkillOutputPath` never blocks it. Only the spec-path lane blocks a declared log.
- E2 `.claude/hooks/validation/validate-spec-path.ts` `validateSpecPath(filePath)` is the spec-path lane's whole judge (called from `.claude/hooks/index.ts`): registered categories from the skill registry, workspace = `activeWorkspace() ?? packageWorkspaceOf(path)`, then `decideSpecPath`. It needs only the path and the session, so dispatch can call the very same function. #594's refusal ("Unregistered category") and the 2026-09-19 lesson's refusal (undated filename) both come from it.
- E3 `validateOutputPaths` (validate-handoff-schema.ts) and `outputOverlayError` (handoff-resolver.ts) are two copies of security + root-prefix checks. Neither calls `validateSpecPath`.
- E4 `handoff-resolver.ts` draft: `id: existing.id || randomUUID()`; required outputs absent → MISSING + `provide_output` next step, no value.
- E5 Haiku inventory (A's delegate, 2026-11-12): about 20 runtime readers of `outputs.log_path` / `record.log_path` (pretool log-collision refusal and dispatch-record match, declared-output window, skill-completion NO_LOG and killed-run, verification-gates evidence, recheck-completion, hook-state-tracking exact paths, residue-triage, walk-receipt, log-facts, advance-phase). 51 SKILL.md files mention log_path. About 25 proof/replay scripts compose log paths themselves (UTC `toISOString().slice(0,10)`, some undated, one hard-coded date). Fixtures with undated `.spec/` log paths exist in hook tests.
- E6 real consumer logs on this machine (flexadur, 2026-06): `.spec/workspaces/website/logs/admin/admin-create-resume-state/…` and `logs/deployment/dev-cf-workers-deploy/prep-log.md` — orchestrators have guessed the category wrong and dropped the date before; the `<task>` part is a caller description (`flexadur-page-assembly-batch-3`).

## Q1 (A): pick (a)

- Pick (a): one builder in the registry (`skillLogPath`) makes the path; the resolver fills `outputs.log_path` when the caller gives none; dispatch runs the write lane's own judge on whatever path the handoff carries and refuses with the expected path. Reason: the producer stops guessing (4a), and every producer the resolver does not cover (≈25 scripts, hand-written and batch handoffs, the 2026-09-19 case) meets the same rule at the first cheap point by the same code the late step uses (7a). Cost: a dispatch refusal is a change to what blocks under N4, though it only refuses runs that could never finish (their log Write is refused, completion reports NO_LOG and skips gates).
- Rejected (b): fill only leaves every non-resolver producer in the late-failure shape; the 2026-09-19 case was a fixture producer, not the resolver.
- Rejected (c): moves about 20 readers, the log-collision key, 51 skill docs and every stored handoff, for no failure (a) leaves.

## Q2 (A)

- Layout: the same workspace rule the judge uses: `.spec/workspaces/<activeWorkspace>/logs/<category>/<skill>/` when a workspace is active, else `.spec/<category>/logs/<skill>/`. Category from `PREFIX_TO_CATEGORY` via the registry entry. Frontmatter `workspace:` is never read (it caused the guess).
- Date: UTC `YYYY-MM-DD`, computed once at fill; the worker writes the path it is given, so no midnight flip between resolver and worker. Matches the proof scripts and the UTC handoff id examples.
- Task: a slug of the handoff `id` (lowercase, runs of other characters to `-`, a leading timestamp dropped, length capped). The id is required and unique in the workspace's handoff history, so two same-day dispatches of one skill never meet the log-collision refusal. A caller may still give its own `log_path` (descriptive names like `…-page-assembly-batch-3` stay possible); dispatch judges it.
- Rejected: a new `log_task` field (one more input for a fact the id already carries); a fixed `run` slug (same-day collisions).

## Q3 (A): accept, as the write hook does

- Dispatch runs exactly `validateSpecPath`, the judge that blocks the write, and nothing more. Another skill's folder under a registered category is allowed at write (E1), so refusing it at dispatch would be a new rule nobody reported; the fill makes it unreachable through the resolver anyway. Rejected: also running `decideSkillOutputPath` or a folder-equals-skill test (a stricter rule than the write, a second judge that can drift).

## Q4 (A): one leaf

- One leaf: builder, resolver fill, dispatch judge, the resolver's duplicate check replaced by the shared `validateOutputPaths`, docs that spell log paths become one pointer, the 2026-09-19 lesson retired. Reason: one small destination; two leaves double the plan, review and merge cost (do more with less). If N4 answers the two items differently, the handoff review cuts the refused part from the one contract.
- Rejected: two leaves (producer, dispatch check). They are independently checkable, but splitting buys nothing while both wait on the same N4 row.

## Pitfalls (A)

- P1 hook-test fixtures with undated `.spec/` log paths go red when dispatch judges them: change each fixture to a valid path (a test that encodes the defect changes with the fix, 3a); `.temp/` fixtures stay untouched because the judge only covers `.spec/`.
- P2 rule drift: dispatch calls `validateSpecPath` itself, never a copy; a done-criterion feeds the builder's path for every registered skill, with and without an active workspace, to `validateSpecPath` and `decideSkillOutputPath`.
- P3 the refusal names the expected path from the builder, so the caller fixes it in one step.
- P4 the typed planner entry (open leaf mini-blueprint-entry) adds a `## Planner Log Location` rule; whichever lands second leaves one pointer (the leaf replaces every doc spelling present at its base).
- P5 lesson 2026-09-19 retires: dispatch refuses an undated `.spec/` log path before any worker side effect, a loud stop at the point of use.

## Questions the fork does not ask (A)

- None material. Proof scripts keep composing their own paths; the dispatch judge covers them, and moving them to the builder is optional cleanup outside the reported outcome.
