# Brief 5 (U5): Live completion-audit proof in the trusted consumer

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/placeholder-binding-scope-u5`
Base: leaf HEAD after waves 1–2 land (the leaf commit hash will be supplied by A in the task text; rebuild the consumer from exactly that commit).

## 1. Goal

Plan D10, done-criterion 4: one real `test-audit-deliverable` run on a known-acceptable deliverable raises no completion finding; one on a known-unacceptable deliverable raises a completion finding. Both runs launch with `launchSkillSession` `{ skipPermissions: false }` in the operator-trusted consumer at `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, rebuilt from the leaf commit, with a Sonnet 5.5 child. The report records model, date, capture command and both outputs, and states borderline wording stays unproven.

## 2. Acceptance criteria

1. Consumer rebuilt at the supplied leaf commit: `cd <consumer>` shows `.claude/` matching `git archive <leaf-sha> .claude` content (spot-check `test-audit-deliverable/SKILL.md` contains the new completion-rule wording), and `git -C <consumer> rev-parse HEAD` matches prior consumer state (keep its git dir; `git init` only if absent).
   - Rebuild recipe from the recorded proof-34b method: `git archive <leaf-sha> .claude package.json integrations shared docs | tar -x -C <consumer>` (plus `tsconfig*.json`, `bunfig.toml`, `biome.json`, `package.json`, `bun.lock`, `CLAUDE.md`, `README.md`, `learnings/`, `issues/` absent is fine — archive whatever paths exist in the commit); `node_modules` stays a symlink to the framework repo's `node_modules` (create if absent). Never write under `.env*` — no env file exists and none is created.
2. Two fixture deliverables under the consumer's `.spec/testing/` area (paths matching spec-path patterns, e.g. `.spec/testing/deliverables/test-audit-deliverable/`):
   - acceptable.md: a finished report deliverable whose body quotes client copy — a sentence like `The client's placeholder page said "Coming Soon" and "[Name]" placeholders in their draft.` — all sections complete.
   - unacceptable.md: a published body section literally left as `[Client Name] provides [service]` (authored content unfinished).
3. Handoff JSON for `test-audit-deliverable` at a `.spec` path in the consumer, `handoff-v1` schema, inputs `target_skill`, `deliverable_paths` naming the fixture, outputs `log_path`/`deliverable_path` under `.spec/` — copy the shape from `.claude/workflow/scripts/run-batch-lane-trace.ts:530-560`.
4. Two real launches via `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) from a small throwaway runner script in `$TMPDIR`: `{ consumer: '<consumer path>', prompt: 'Run the test-audit-deliverable skill with handoff <handoff path>.', model: 'claude-sonnet-5-5', effort: 'low', skipPermissions: false }`. Wait for each session's terminal result; record the `SessionRecord` (stdout/transcript path it returns).
5. Outcomes: acceptable run's audit raises no completeness/placeholder completion finding; unacceptable run's audit raises a completion finding on the `[Client Name] provides [service]` body. Judge from the child session's own audit output/report (the QA report file the skill writes, or its printed verdict in the transcript).
6. Write `<leaf>/implementation/proof-test-audit-deliverable.md` recording: model (`claude-sonnet-5-5`), date, leaf commit, consumer path, the exact runner command, both session outputs (verdict + evidence lines or transcript paths under `$TMPDIR`), and the sentence: borderline wording between quoted client copy and authored incompleteness stays unproven.
   - leaf path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/placeholder-scope/placeholder-binding-scope/implementation/proof-test-audit-deliverable.md` — write this file directly (it is a leaf artifact, not a code file; do not commit it).

## 3. Read-first

- `.claude/workflow/scripts/lib/session-trace.ts` — `SkillLaunch`, `buildArgv`, `launchSkillSession`, `SessionRecord`.
- `.claude/workflow/scripts/run-batch-lane-trace.ts:530-560` — handoff fixture shape.
- `issues/chart/fork-context-size/slots/proof-34b-2-C.md` — the recorded trusted-consumer recipe and prior run notes.
- `.claude/skills/test-audit-deliverable/SKILL.md` — required inputs, output paths, the new completion rule.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths:
- No repo source edits. Artifacts: consumer filesystem state, fixture files under consumer `.spec/`, runner script under `$TMPDIR`, and the leaf `implementation/proof-test-audit-deliverable.md`.

Interfaces used: `launchSkillSession(launch: SkillLaunch): Promise<SessionRecord>`.

## 5. Do-not

- Never open, read, print, or write `.env` or `.env.*` anywhere.
- Never pass `--dangerously-skip-permissions` — `skipPermissions: false` produces `--allowedTools Skill`; keep it.
- No commits for artifacts: the proof file and fixtures are not committed; the consumer is a scratch checkout.
- Do not run the skill inside the framework repo or leaf worktree — only inside the trusted consumer.
- Do not widen the probe to other wording or other skills.
- If the child session never invokes the audit or errors before judging, that run is failed evidence — record it and report; do not fabricate the outcome. Operator-only blockers (e.g., missing auth) are reported as blockers, not worked around.

## 6. Ordered steps

1. Rebuild consumer at the supplied leaf commit (criterion 1); verify with the spot-check.
2. Write the two fixture deliverables + handoff JSON in the consumer.
3. Write the runner script in `$TMPDIR` (imports `session-trace.ts` from the framework repo path; Bun resolves it). Launch the acceptable run; wait for exit; inspect transcript/QA report.
4. Same for the unacceptable run.
5. Compose the proof file at the leaf path with all recorded fields.
6. Nothing to commit; return results. If `bun run` of the runner needs `node_modules`, run with cwd inside the framework repo root so resolution works, or use an absolute import path.

Advisory size: ~5 files, under 30 turns. Two live model sessions — each is a slow run; wait on exit status, never on a fixed sleep.

## 7. Commands

No `test_changed` gate applies (no source changed). Verification = criteria 1–6 evidence; run `bun test` only if you touch repo code (you should not).

## 8. Done-when

Proof file written, both session outcomes recorded with transcript paths, results pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
