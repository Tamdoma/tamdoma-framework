# Brief 5 (U5): spine stage 1, docs, checksums

## 1. Goal

Create the client-voice writing chain spine test with stage 1 (research write gate) running the real hooks, and stages 2-6 reported as todo, never passed. Update the two docs the diff makes stale. Regenerate `checksums.json` once. Plan decisions D9, D10, docs checklist.

## 2. Numbered acceptance criteria

1. New file `.claude/hooks/tests/client-voice-spine.test.ts`. In its own temp root (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_MODE`), stage 1 runs the real `pretool/pretool-skill.ts` and then the real `index.ts`:
   - A Skill dispatch of a fixture skill whose `produces` lists `/.spec/shared/business/voc/research.md` and `/.spec/shared/business/facts/local.md`, with a handoff listing `voc/research.md` in `outputs.business_paths`, exits 0. A Write with `agent_id` to `.spec/shared/business/voc/research.md` then exits 0.
   - Under the same window, a Write with `agent_id` to `.spec/shared/business/brand/voice.md` exits 2 with `[tamdoma][BLOCK][user-phase-write]`.
   - A dispatch whose handoff lists `/.spec/shared/business/brand/voice.md` (not in `produces`) exits 2 with `handoff-business-path-undeclared`.
2. Stages 2-6 are `test.todo` entries, one per stage, each titled with the stage name and `blocked: <owner leaves> unmerged`. Owners from the design table:
   - 2 research: voc-research-step, local-area-facts
   - 3 prep: website-writing-brief, voc-research-step, local-area-facts, selected-page-rewrite
   - 4 write: website-, landing-, pitch-, satellite-writing-brief
   - 5 review: copy-review-step
   - 6 verify: copy-gates-cleanup
3. `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` shows stage 1 passing and 5 todo, with 0 fail.
4. `.claude/docs/validation.md` "Write-Lane Enforcement":
   - In the declared-output window paragraph, add one sentence. Admitted `outputs.business_paths` grant exact business-file authority to forked callers (non-empty agent id), after the from-client and symlink denials. Neither `log_path` nor `deliverable_dir` ever grants business authority.
   - Extend the reachability sentence. A business `produces` entry counts as reachable only when it is an exact file declared by that skill, outside `from-client/`.
5. `.claude/workflow/orchestrator/handoff-schema.md` Outputs:
   - Add a `business_paths` row to the table: optional string array of exact files under `/.spec/shared/business/`, each listed in the skill's `produces`, never a directory or `from-client/`. Dispatch validation refuses others with `handoff-business-path-invalid` or `handoff-business-path-undeclared`.
   - In the "normal worker Write/Edit lane" paragraph, add one sentence: each `business_paths` entry grants exact-file authority in the business folder.
6. `.claude/hooks/checksums.json` is regenerated last with `bun .claude/hooks/scripts/generate-checksums.ts`. The diff touches only entries for files changed on this lane, plus the new spine file and the `_generated` stamp, if the script tracks those.

Keep doc edits to these sentences. No other doc changes.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/AREA.md` (temp-root rule)
- `.claude/hooks/tests/business-write-process.test.ts`: the declared business output tests U2 added (fixture skill `test-business-research`, dispatch plus write helpers). Copy that setup. If a shared test helper already exists for it, import that instead.
- `.claude/hooks/tests/declared-output-window.test.ts` (`runPretool`, `runWriteLane`)
- `.claude/hooks/tests/composition-spine.test.ts` (header comment style for a spine file)
- `.claude/docs/validation.md:63-71`, `.claude/workflow/orchestrator/handoff-schema.md:227-240`
- `.claude/hooks/scripts/generate-checksums.ts`
- Lesson: fixture `log_path` values use a dated `YYYY-MM-DD-` filename prefix.

## 4. Change list and needed interfaces

- Live behavior is already on the lane (U1-U4): window `business_paths`, gate allowance `declared-business-output`, and admission errors `handoff-business-path-invalid` and `handoff-business-path-undeclared`.
- Owned paths: `.claude/hooks/tests/client-voice-spine.test.ts` (new), `.claude/docs/validation.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/hooks/checksums.json`.
- Prerequisites: U1-U4 in your worktree HEAD. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any hook source or any other test file. U1-U4 own them and have landed.
- Do not write stand-in assertions for stages 2-6. The design says unmerged stages report blocked, never passed, and `test.todo` does that.
- Do not hand-edit `checksums.json`. Use the generator so it matches the files exactly.
- If live behavior does not match criterion 1, return a mismatch with the failing output. Do not fix hook source. The exception is a revised brief from A.

Restated: hook source is owned and landed elsewhere. Stand-ins would count as passing. The generator owns the checksum format. A behavior mismatch goes back to A unless A revises the brief.

## 6. Ordered steps

1. Write the spine test. Run `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts`. It should be green (1 or more pass, 5 todo).
2. Deliberate break: change the stage 1 expectation for `brand/voice.md` to exit 0 and confirm red. Revert, then paste both outputs.
3. Edit the two docs.
4. Run `bun .claude/hooks/scripts/generate-checksums.ts`. Check `git --no-pager diff --stat .claude/hooks/checksums.json` and the changed entries.
5. Run `bun run hooks:typecheck` and the command in section 7.
6. Commit only this chunk. No Test-Change trailer is needed, because the only test file is new. If the akrogon test-file rule matches `checksums.json`, add `Test-Change: .claude/hooks/checksums.json regenerated for files changed on this lane; no expectation changed`.

Advisory size: about 4 files and under 14 turns.

## 7. Commands

```sh
AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Done when criteria 1-6 pass with the break evidence pasted, the typecheck is clean, the changed-test command is green and one commit exists. Return the commit ID with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
