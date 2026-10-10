# Review A: business-output-authority (check.review)

- Base: `b2a54c47402d645c0d639b1ea7a152385af49ea2`
- Reviewed head: `5c5d8f472dab59341402b621ad171ea58af2154f`, worktree clean
- Verdict: **fix**. The only blocker is operator action OA1. There are no Fixes for the repair seat.

## Inputs read

`brief.md`, `design.md`, `plan.md` (D1-D10, N1-N4, implementation notes I1-I3), `implementation/report.md`, check-issue `ponytail.md`, and the full lane diff `git --no-pager diff b2a54c474...HEAD`.

## Verification

- The checks at this head come from `implementation/report.md`. The code has not changed since and no specific concern applies, so I did not rerun them.
  - Changed and consumer tests: 416 pass, 5 todo, 0 fail.
  - `hooks:typecheck` is clean.
  - `parity`: 23 pass, 0 fail.
  - `contracts`: `contracts: ok`.
  - `test`: green.
  - `selftest`: 2515 pass, 7 todo, 0 fail, 101s.
  - Logs are under `$TMPDIR/boa-checks/`.
- Admission trace. `pretool-skill.ts:351-370` opens the window only after `runEnforcement` allows.
  - The `handoff-schema` rule (`rules/handoff-schema.ts:64`) blocks when `validateHandoffSchema` is invalid.
  - `validateHandoffOutputs` → `validateBusinessPaths` runs whenever `outputs` is a record (`validate-handoff-schema.ts:1746`).
  - `validateHandoffSkillMatch` (:1294) ties `h.skill` to the invoked skill. A missing `h.skill` classifies against `produces: null`, which gives `undeclared`, so the handoff is refused.
  - Non-registry skills exit before enforcement (`pretool-skill.ts:411-420`) and open no window.
  - A handoff-only declaration cannot reach the window.
- Gate order (`business-write-gate.ts:286-308`): invalid-selection, then `rejected` (symlink, parent segment, lookalike, escape), then from-client, then the `declared-business-output` allowance, then info-gathering and project-init.
  - The allowance needs a non-empty agent id and an exact `business_paths` match.
  - It uses no phase name.
- Normalization. The window stores `normalizePath(raw)` (`.spec/shared/business/voc/research.md`). The gate matches `resolveBusinessRealPath(...).normalized`. Both U2's real-dispatch test and spine stage 1 prove the two forms meet.
- Reachability (`validate-write-lane-reachability.ts:106-110`): a business-path `declared-output` probe is reachable only when `classifyDeclaredBusinessPath` returns `declared`. The live repository scan stays clean.
- Bash probe, run at the reviewed head. This is the only Bash PreToolUse hook in `.claude/settings.json`:
  ```
  printf '{"session_id":"s1","tool_name":"Bash","agent_id":"a1","tool_input":{"command":"echo x > .spec/shared/business/brand/voice.md && rm .spec/shared/business/brand/voice.md"}}' \
    | CLAUDE_PROJECT_DIR=<tmp root> TAMDOMA_TEST_MODE=1 bun .claude/hooks/pretool/pretool-bash-lease.ts
  exit=0
  ```
  The `permissions.deny` list in `.claude/settings.json` covers only `rm -rf .spec*`-style commands. It does not cover `echo >` or a plain `rm`.

## Done-criteria

| # | Status | Test or evidence |
|---|---|---|
| 1 | met | `business-write-process.test.ts` "live window allows the exact declared Write with agent_id" (red at base, green at head) and spine stage 1 |
| 2 | met | `brand/voice.md`, no-agent and closed-window cases in `business-write-process.test.ts`. Undeclared handoff refused in `validate-handoff-schema.test.ts` `handoff-business-paths-admission` and in spine stage 1 through the real hook. Refusal codes are `user-phase-write` and `handoff-business-path-undeclared`. |
| 3 | **not met (Bash clause)** | The from-client, symlink, info-gathering and project-init cases are met (`business-write-process.test.ts` criteria 5-7, deliberate break turned red). The "Bash writes and deletes ... still refused" scenario fails live, per the Bash probe above. See OA1. |
| 4 | met | `declared-output-window.test.ts`, two real-dispatch tests (one path, two paths, no business root) |
| 5 | met in outcome | `write-lane-reachability.test.ts` accepts a declared entry and rejects from-client, directory and undeclared entries. `validate-spec-path.test.ts` accepts both research paths. Spec-path still accepts an undeclared business path. See Nit A-N1. |
| 6 | met | `client-voice-spine.test.ts`: stage 1 runs the real hooks inside `hooks:selftest`. Stages 2-6 are `test.todo` entries that are reported blocked and never counted as passed. No stand-in existed to delete (plan F6). |

## Operator actions

- **OA1. Brief criterion 3, Bash clause, cannot be met inside this leaf.**
  - Bash PreToolUse enforcement, including the business-folder refusal, was removed on purpose in `79465165d` on 2026-10-07 ("Remove Bash PreToolUse enforcement surface"). The only Bash hook left, `pretool-bash-lease.ts`, allows the write-plus-delete probe above (exit 0).
  - The criterion says "still refused", which assumes a refusal existed. It did not exist at base either, so this leaf causes no regression.
  - Restoring a Bash gate would reverse that removal. It is outside the design's owned surfaces (`design.md:79`) and outside the plan (N3). Neither seat can decide that change.
  - What I tried: I ran the probe above against the reviewed head as a forked caller (`agent_id` set) in a temp root.
  - Identity used: local hook run with no credentials.
  - Observed result: exit 0, no block.
  - Owner: operator.
  - **Exact operator action**, pick one:
    - Amend `brief.md` criterion 3 to drop "Bash writes and deletes to the business folder are still refused", recording the reason `79465165d`, then re-dispatch the leaf.
    - Open a separate leaf that restores Bash business-folder refusal.
  - This gates a done-criterion, so the verdict is `fix`.

## Fixes

None.

## Nits

- **A-N1. `validate-spec-path.ts` accepts every business path, including undeclared ones.**
  - Brief criterion 5 names spec-path as rejecting undeclared entries.
  - Why deferred: spec-path has no skill input (plan N2, D6). The outcome holds elsewhere. The runtime gate refuses undeclared writes, and the skill-aware reachability scan rejects undeclared `produces` entries.
  - Evidence that would promote it: a real Write or Edit route where spec-path is the only check that decides a business path, with the business gate skipped.
- **A-N2. Any forked caller can write a declared path while its window is live** (plan N4).
  - The window authorizes paths, as the existing log and deliverable lane does. It does not authorize one specific agent, because agent binding happens at PostToolUse.
  - Why deferred: the design asks for no identity binding, and other business paths stay refused.
  - Evidence that would promote it: a real concurrent dispatch where a different forked worker writes another skill's declared business path.
- **A-N3. `checksums.json` regeneration also refreshed 9 entries that were already stale at base, plus generator key reordering** (203-line diff).
  - The hashes are correct and the change follows D10.
  - Why deferred: it changes no behavior, and reverting those entries would record wrong hashes.
  - Evidence that would promote it: a check that reads `checksums.json` and fails on these entries.
- **A-N4. Spine stage 1 duplicates the fixture skill and dispatch helpers from `business-write-process.test.ts`.**
  - Why deferred: no shared test helper exists, and both copies pass.
  - Evidence that would promote it: the two copies drift, and one stops exercising the real hook.

## Docs

- `.claude/docs/validation.md` "Write-Lane Enforcement" (:67, :71) now states:
  - exact business-file authority for admitted `business_paths`, after the from-client and symlink denials
  - that `log_path` and `deliverable_dir` grant no business authority
  - the narrowed reachability rule

  This matches the code.
- `.claude/workflow/orchestrator/handoff-schema.md` Outputs has the `business_paths` row and the exact-file authority sentence. It matches `validateBusinessPaths` and the window builder.
- `invoke-contract.md` and `interaction-checkpoints.md` make no claim about business-write authority. I found no other documented behavior that changed.
- The diff contains no `AREA.md`.
