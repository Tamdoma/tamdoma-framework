# Brief 6: spine stage 6 and capture driver (U6)

## 1. Goal

Replace the stage 6 `test.todo` in `client-voice-spine.test.ts` with real tests, and add the capture driver that records one real `content-writing-verify` run on the stage 5 reviewed website pages. Plan decision D11, criterion C6, B2-B3. You write and commit the code only. A runs the live capture afterwards on the final commit, so tests (c) and (d) stay red in your worktree because the recording does not exist yet.

## 2. Acceptance criteria

1. `describe('stage 6: verify', ...)` has no `test.todo`. It holds four tests:
   - (a) The real CLI `check-writing-pages.ts` on the stage 5 reviewed website pages (`fixtures/client-voice-spine/review/website/after/`) prints `{"findings":[]}` and exits 0.
   - (b) For each prefix in `.claude/skills/_shared/constants/render-ready-prohibitions.json` (read from the file, not hard-coded), a copy of those pages with the prefix planted in one heading exits 1 with exactly one finding, `check: 'authoring-label-leak'`, naming the planted page.
   - (c) The recording at `fixtures/client-voice-spine/verify/website/01-verify/` replays: exactly one dispatch, skill `test-verify`; expected child equals `declaredPin(repoRoot, 'test-verify')`; `tierOf(rec, pin)` is `{ pass: true, failure: null }`; the child transcript has a Bash tool_use whose command contains `check-writing-pages.ts`, and its matching tool_result is not an error and contains `"findings":[]`; `verify/website/verify-log.md` matches `/^## Final Verdict\s+PASS\b/m`; `return.txt` starts with `PASS`.
   - (d) `verify/website/meta.json` has `pin` equal to the live test-verify pin and a 40-hex `source_revision`.
2. (a) and (b) run the CLI as a separate process with a temp project root (use the spine's existing `makeRepo` and `runScript`, which set the project dir). The temp root holds: `.spec/workspaces/website` restored from the stage 4 happy recording (`WEB_WS`), the reviewed pages from `review/website/after/` copied over the copy root `.spec/workspaces/website/deliverables/writing/pages/hollow-brook`, `.spec/shared/business/` from `fixtures/client-voice-spine/website/business`, and a gate handoff with the same `inputs` as `review/website/02-verify/handoff.json`. Do not call `checkWritingPages` in process (repo-root cache, 2026-09-28 lesson).
3. New `fixtures/client-voice-spine/scripts/capture-verify.ts` with `--case record` and `--case cleanup`. Usage error exits 2.
   - Evidence root `.temp/client-voice/copy-gates-cleanup/`. The consumer dir is `website-<pinLabel>` (`website-opus55-medium` at today's pin), built the way `capture-review.ts` `prepareConsumer(dir, null)` does: `createReplayConsumer`, `mergeAvailableModels`, `applySessionEnv`, then delete every `REPLAY_TEST_RELS` path.
   - record places, in this order: `writeSpecRoots` for `{ workspace: 'website', blueprint: 'local-business-website' }`; business from `website/business` to `.spec/shared/business`; `website/inputs` to `.temp/website-inputs`; `restore` of the stage 4 website workspace recording into `.spec/workspaces/website`; then the reviewed pages from `review/website/after/` restored over the copy root; then `review/website/01-review/handoff.json` restored to `.spec/workspaces/website/orchestrator/handoffs/review-website-001.json` (the `previous_phase_handoff_path`).
   - It runs one `runSession` with label `verify`, skill and pinSkill `test-verify`, phase `content-writing-verify`, handoff id `stage-6-website-verify-001`, the same `inputs`, `scope`, `route` and `verified_inputs` shape as `capture-review.ts` `verifyHandoff('website', ...)`, and `outputs.log_path` `/.spec/workspaces/website/logs/testing/test-verify/<today>-hollow-brook-content-writing-verify.md`.
   - It records with `recordSession` into `<evidence>/website/` (giving `01-verify/`), copies the log to `verify-log.md`, writes `meta.json` (`capture_command`, `source_revision: consumer.revision`, `recorded_at`, `pin`, `parent: PARENT`, `claude_version`, `sessions[]`, same fields as `capture-review.ts` `writeMeta` minus `lane`), then copies the evidence dir to `fixtures/client-voice-spine/verify/website/`.
   - A failed session keeps its evidence under the scratch path and the script exits non-zero. No retry.
   - cleanup calls `cleanup(EVIDENCE_ROOT, EVIDENCE_ROOT)` and exits 0 only when it returns true.
   - Import what you need from `capture-shared.ts` and `capture-review.ts` (`pinLabel` is exported there). Do not edit either file. If something you need is not exported, copy the few lines into `capture-verify.ts` rather than edit them.
4. `client-voice-spine.test.ts:1217`: the literal `'joanna-wiebe-methodology'` is built by concatenation (`'joanna-wiebe' + '-methodology'`), so the C1 grep does not match the guard (2026-09-27 lesson).
5. The `[paragraph-rhythm]` attachment exclusion at about :906-909 is removed along with its comment. Then run stage 4. If the website writer-context test turns red because the recorded stage 4 transcript carries that retired hook's messages, restore the exclusion with the token built by concatenation and a comment that names no retired name, and report which path you took with the red output.
6. `fixtures/client-voice-spine/recordings/README.md` gets one short section for the stage 6 recording: driver, layout (`verify/website/{01-verify/,verify-log.md,meta.json}`), the capture command, that it is one real run under the grant, and that it is never hand-edited.
7. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts` with no args exits 2 with the usage line. `bun run hooks:typecheck` passes.

## 3. Read-first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` (the pattern: `LANE_CONFIG.website`, `verifyHandoff`, `runLane` verify part, `prepareConsumer`, `writeMeta`, `runRecord`, `main`)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (`runSession`, `recordSession`, `cleanup`, `REPLAY_TEST_RELS`)
- `.claude/hooks/tests/client-voice-spine.test.ts`:
  - :138-200 `readJson`, `makeRepo`, `runScript`
  - :340-430 website stage 4 helpers and `expectWebsitePages`
  - :880-930 stage 4 website session and writer-context tests (the exclusion)
  - :1060-1215 stage 5 helpers (`reviewRecorded`, `reviewSession`, `sessionAt`, `tierOf`, `expectRecordedVerify`) and the stage 6 todo
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/handoff.json` (gate handoff shape)
- `.claude/skills/test-verify/scripts/check-writing-pages.ts` (CLI contract: exit 0/1/2, `{"findings":[...]}`)
- `.claude/hooks/tests/check-writing-pages.test.ts` (how the CLI case spawns with a temp root)
- `.claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md`
- `learnings/LESSONS.md` lines for 2026-09-27, 2026-09-28, 2026-10-08

## 4. Changes and interfaces

Owned paths:
- `.claude/hooks/tests/client-voice-spine.test.ts` (stage 6 block, :1217 literal, :906-909 exclusion, any new imports)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts` (new)
- `.claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md`

Stage 6 helpers may reuse `sessionAt` and `tierOf`. Add a small `verifyRecorded(...rel)` path helper that throws when the file is missing, the same way `reviewRecorded` does, so a missing recording fails and never skips.

## 5. Do-not

- Do not run `capture-verify.ts --case record`. A runs it once on the final commit under the grant. Running it here spends the one allowed run on the wrong commit.
- Do not create files under `fixtures/client-voice-spine/verify/`. Do not fabricate or hand-write a recording.
- Do not edit stage 5 tests or `review/**` recordings (D12), `capture-shared.ts`, `capture-review.ts`, or `check-writing-pages.ts`.
- Do not read or write `.env` or `.env.*`. Do not touch `~/.claude.json`. Do not push.
- If an interface above does not fit the real data, return a mismatch with evidence.

Reasons: the live run is bounded to one on the final commit, recordings are verbatim, and stage 5 and the script belong to other units.

## 6. Steps

1. Write stage 6 (a)-(d) and run the spine file. (a) and (b) must pass. (c) and (d) must fail on the missing recording path. Paste both.
2. Prove (b) catches a break: temporarily drop one prefix from the plant loop's expectation or plant nothing, see red, revert. Paste the red line.
3. Write `capture-verify.ts`, run it with no args (exit 2), run `hooks:typecheck`.
4. Make the :1217 and :906-909 edits and rerun the spine file.
5. Add the README section.
6. Commit.

Advisory size: 3 files, under 30 turns.

## 7. Commands

```sh
cd <your worktree>
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts
bun run hooks:typecheck
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts; echo "exit $?"
```

If the spine run stalls with no output, check `ps` for a zombie `bun` child and SIGTERM it (2026-10-08 lesson).

## 8. Done-when and report

Criteria 1-7 have pasted results, with (c) and (d) red only on the missing recording. Commit on your worktree's detached HEAD. The commit changes an existing test file, so it ends with:
- `Test-Change: .claude/hooks/tests/client-voice-spine.test.ts stage 6 todo replaced by tests (a)-(d) per brief criterion 6; retired-name guard literal concatenated and paragraph-rhythm exclusion <removed|concatenated> because the hook is deleted (copy-gates-cleanup D1)`

Never add a co-author line. Return the commit ID with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
