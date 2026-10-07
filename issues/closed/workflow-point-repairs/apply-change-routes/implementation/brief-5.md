# Brief 5: live-proof runner, evidence checker, and diff helper

## 1. Goal

Plan U5/D5-D6. Build the leaf's proof tooling: one runner that rebuilds the trusted consumer from the leaf worktree commit and launches real `apply-change` skill sessions, one checker that re-verifies evidence and exports committed replay recordings, and one shared diff helper both the checker and the replay test use.

## 2. Acceptance criteria

1. `.claude/workflow/scripts/lib/apply-change-diff.ts` exports `assertDiffTouchesOnlyTarget(caseName: 'compositions'|'write-content', changed: Record<string,{before:string;after:string}>)` and `diffTrees(before: Record<string,string>, after: Record<string,string>): Record<string,{before:string;after:string}>` (changed or created/deleted paths only). Rules: exactly one changed path; for `compositions` that path must end with `custom/homepage.json` and parsing before/after JSON must differ only at `sections[i].variant` for the section with `component === 'comp-section-service-area-grid'`; for `write-content` the path must end with `drain-cleaning.md` and the changed line range must stay inside the first paragraph (the lines containing `Our licensed plumbers clear drains fast.` — accept a same-paragraph replacement). Throws a descriptive error on any violation.
2. `.claude/workflow/scripts/run-apply-change-proof.ts`: `--case compositions|write-content|all --evidence-dir <abs>` (default `.temp/apply-change-proof/evidence` under the leaf worktree) + `--help`. Per case: (a) require clean worktree at the leaf path (the checkout containing this script's repo root — resolve via `git rev-parse --show-toplevel` from cwd, which is the leaf worktree); (b) `createAcceptanceConsumer({ root: <leafWorktree> })` rebuilds `.temp/proof-34b/consumer`; (c) copy `.claude/hooks/tests/fixtures/apply-change-routes/{compositions,writing}` into `<consumer>/.temp/apply-change-proof/`; (d) snapshot every file under the case's target dir (`{relpath: content}`); (e) write the handoff JSON (below); (f) `launchSkillSession({consumer: CONSUMER_ROOT, prompt: 'Invoke the Skill tool with skill "<skill>" and args "<abs handoff path>". Then stop.', model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false})`; (g) snapshot again, `diffTrees` → changed map; (h) write `<evidence-dir>/cases/<case>/` with `handoff.json`, `changed-files.json`, `evidence.json` (fields: `case`, `session_id`, `argv` (record.argv), `cwd`, `started_at`, `finished_at`, `wall_seconds`, `model`, `leaf_revision`, `consumer_revision`), and copy the worker log file (`outputs.log_path`) when it exists. A launch error still writes `evidence.json` with `launch_error`.
3. `.claude/workflow/scripts/check-apply-change-proof.ts`: `--evidence-dir <dir> [--record]` + `--help`. Per case dir: evidence parses, `changed-files.json` passes `assertDiffTouchesOnlyTarget`, and the recorded `handoff.json` passes `validateHandoffSchema(handoff, handoff.skill, createHandoffValidationContext())` (`valid === true`). With `--record` and every case passing: copy `handoff.json`, `changed-files.json`, and `meta.json` (`{model, argv, captured_at: finished_at, session_id, leaf_revision}`) into `.claude/hooks/tests/fixtures/apply-change-routes/recordings/<case>/` under the current checkout; refuse `--record` when any case fails.
4. Both scripts are single-file Bun scripts with `import.meta.main` guards where the pattern fits; library logic lives in `lib/apply-change-diff.ts`. `--help` output names the exact usage. No new dependencies.
5. Typecheck clean: `bunx tsc --noEmit` on the touched files per repo convention (run `bun run hooks:typecheck` and confirm no new errors attributable to these files; pre-existing baseline errors are not yours to fix — cite baseline behavior if it was already red).

## 3. Read-first

- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer`, `CONSUMER_ROOT`, `checkConsumerTrust`, `DirtyWorktreeError`.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `SkillLaunch`, `SessionRecord`.
- `.claude/workflow/scripts/run-context-acceptance.ts` :1040-1090 — launch pattern (`launchCase`), argv shape comment.
- `.claude/workflow/scripts/check-context-acceptance.ts` :1-50 — checker/evidence/--record pattern to imitate.
- `.claude/hooks/scripts/validate-handoff.ts` — validator entry usage.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

New files only:

- `.claude/workflow/scripts/lib/apply-change-diff.ts`
- `.claude/workflow/scripts/run-apply-change-proof.ts`
- `.claude/workflow/scripts/check-apply-change-proof.ts`

Handoff shapes the runner writes:

- compositions: `{$schema:'handoff-v1', id:'apply-change-compositions', skill:'design-create-compositions', mode:'direct', route:'apply-change', objective:'Change the variant of the section whose component is comp-section-service-area-grid in custom/homepage.json from "base" to "alt". Change only that one prop in that one file.', inputs:{composition_maps_path:'.temp/apply-change-proof/compositions/composition-maps'}, verified_inputs:['composition_maps_path'], outputs:{log_path:'.temp/apply-change-proof/logs/compositions.log.md'}}`
- write-content: same envelope, `skill:'write-content'`, `inputs:{content_path:'.temp/apply-change-proof/writing/pages/drain-cleaning.md'}`, `verified_inputs:['content_path']`, `objective:'In drain-cleaning.md rewrite the first paragraph so the sentence about drain clearing speed reads "Our licensed plumbers clear drains same-day." Change only that passage.'`, `log_path:'.temp/apply-change-proof/logs/write-content.log.md'`.

Interfaces: `launchSkillSession` returns `SessionRecord {argv, cwd, session_id, dispatches}` and throws with the session id embedded in the error (see `sessionIdFromError` in run-context-acceptance — reuse that extraction approach inline). The consumer path is trusted path-keyed; trust check happens inside `createAcceptanceConsumer`.

## 5. Do-not

- Do not modify `context-acceptance-consumer.ts`, `session-trace.ts`, `run-context-acceptance.ts`, or `check-context-acceptance.ts` — import them. Reason: proven harness stays untouched; parallel work is file-disjoint.
- Do not run a live `claude` session yourself — the runner exists to be run in Wave 3 by A. You may run `--help` and a dry `--case compositions` without launch only if it stops before `launchSkillSession`; otherwise verify by typecheck and code review only.
- Do not add flags, case lists, or record layouts beyond the spec — no multi-skill generality. Reason: two cases only, YAGNI.
- Do not read or write `.env` or `~/.claude.json` — trust check is the lib's job.
- If `launchSkillSession`'s signature differs from `SkillLaunch {consumer, prompt, model, effort, skipPermissions}`, adapt to the real signature rather than inventing options.

## 6. Ordered steps

1. Write `lib/apply-change-diff.ts` (criterion 1) — pure functions, no I/O beyond JSON.parse.
2. Write `run-apply-change-proof.ts` (criterion 2) — reuse `createAcceptanceConsumer`/`launchSkillSession`; keep the per-case flow linear.
3. Write `check-apply-change-proof.ts` (criterion 3).
4. `bun run hooks:typecheck` and confirm no new errors from your files.
5. `<script> --help` for both scripts exits 0 with usage.
6. Run the changed-tests command; paste results.

Advisory size: 3 files (~450 lines total), under 35 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify` plus `bun run hooks:typecheck` and both `--help` invocations.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and the checks command exits 0. Commit one commit on your worktree HEAD with message `apply-change-routes: live-proof runner, checker and diff helper`, return the commit ID, and fill below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
