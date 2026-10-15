# Brief 4 — prior-disavow-lookup U4: review-stage recording

Worktree: /home/ivan/.akrogon/worktrees/framework/prior-disavow-lookup-u4 (to be created at the lane head). Plan D9.

## 1. Goal

Record one real `claude -p` session of route `review` proving the upload-confirmation stage calls `record-prior-upload.ts` and lands `status: uploaded` at `seo/<site>/disavow/`; commit the recording under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/`.

## 2. Acceptance criteria

1. `kit/fixtures/recordings/prior-disavow-lookup/capture.ts` exists, modeled on `kit/fixtures/recordings/coverage-unavailable-guard/capture.ts`, launches the `review` route via `launchSkillSession` + `createReplayConsumer` (committed HEAD), seeds a run whose `disavow-cumulative.txt` exists and whose review approval is recorded per `whole-skill-review.md`.
2. `recordings/prior-disavow-lookup/review-upload-confirm/` holds `input/`, `output/`, `prior-place/` (the recorded `seo/<site>/disavow/` contents), `session.json`, `transcript-child.jsonl`, `handoff.json`, `captures/`, `meta.json` — same layout fields the coverage-unavailable-guard recording carries.
3. `test/coverage-unavailable.test.ts` — the `prior-disavow-lookup recordings` describe passes (transcript contains `record-prior-upload.ts`; `prior-place/prior.yaml` contains `status: uploaded`; `prior-place/prior.txt` contains a `domain:` line).
4. `kit/fixtures/recordings/prior-disavow-lookup/README.md` documents source/revision/date/command like the coverage-unavailable-guard README.

## 3. Read-first list

- `kit/fixtures/recordings/coverage-unavailable-guard/capture.ts` — the template to copy; adapt: one stage `review`, seed from `kit/fixtures/canonical-pull/` (a complete run incl. disavow files) or a minimal run folder with `manifest.json` + `disavow-cumulative.txt`, whichever the `whole-skill-review` subroutine needs to pass its approval check.
- `subroutines/phases/whole-skill-review.md` — the procedure the child runs (upload confirmation before promote).
- `.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` :233-310 and its tail — the asserting test shape; your recording must satisfy the `prior-disavow-lookup recordings` describe.
- `.claude/workflow/scripts/lib/session-trace.ts`, `satellite-replay-consumer.ts` — launch/consumer APIs.
- `plan.md` D9; `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

- New `kit/fixtures/recordings/prior-disavow-lookup/capture.ts` + `README.md`.
- New `recordings/prior-disavow-lookup/review-upload-confirm/**` from the live run.
- Commit all of it.

Seed design (decide from the docs): the child route `review` needs `manifest_path`+`site_slug` inputs, recorded review approval (handoff `user_confirmation` or orchestrator checkpoint state), and a `disavow-cumulative.txt` at the run root. The canonical-pull fixture supplies a full run; a thinner seed is acceptable if the subroutine passes. The child's confirm step is exercised by the seeded approval + its procedure text.

## 5. Do-not

- No edits to subroutine docs, scripts, tests, or the spine recording — other units own those.
- No hand-patching of recorded output files; a failing capture is a mismatch with evidence.
- Test-matched paths (anything under `fixtures/`, `*.test.ts` — including `capture.ts`, `README.md` and every recording file): commit MUST carry one `Test-Change: <path> <reason>` trailer per added/changed file, citing "prior-disavow-lookup D9: review-stage recording".
- No `.env` reads or writes.

Restated: real capture only; trailers per file; mismatch over patching.

## 6. Ordered steps

1. Copy/adapt capture.ts for route `review`.
2. Run it in the background (real `claude -p`, ~5-10 min); poll until exit.
3. Run `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts -t prior-disavow-lookup`.
4. Commit everything with trailers.

Advisory: ~3 new files + recording output; under 40 turns plus capture wall time.

## 7. Commands

- `bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/capture.ts` (background).
- `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts -t prior-disavow-lookup`.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
