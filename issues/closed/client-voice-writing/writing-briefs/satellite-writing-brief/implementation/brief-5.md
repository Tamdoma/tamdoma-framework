# Brief 5 (check.fix F1): writing brief fact clause, then re-record stage 4

## 1. Goal

Review-B F1: the recorded `walking-back-after-a-knee-injury` page states recovery claims that no brief fact supplies. Examples are "The next morning matters most", "If the knee is noticeably worse the day after, you did too much", and "A healing knee can make you unsteady, and a fall can set recovery back".

The brief for an `info_or_blog` site has no topical facts. `supplied_facts` is author fields only, and `provider_context` is null. The `blog_post` kind still asks for "concrete advice", so the writer had no defined alternative to inventing claims.

This unit tells the writer what to do with a claim the brief's facts do not back, then records stage 4 again from one real run. Plan decisions: D5, D6, D10 and note N7. Brief done-criteria 3 and 5.

## 2. Acceptance criteria

1. In `.claude/skills/write-satellite-content/kit/quickref.md` `## Writing brief`, directly after the line `- Facts come only from the brief's ...`, add exactly this bullet:
   `- Anything those facts do not back is never stated as fact: no general claims about causes, risks, outcomes, costs, timelines or rules. Write it as what the author did (from supplied_facts) or as something the reader should check or ask.`
   Keep every other line unchanged. Put code backticks around `supplied_facts`.
2. In `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-blog_post.md`, change step 3 to:
   `3. \`h2-sections\`: H2 sections with concrete steps the reader can take, check or ask about, within the writing brief's facts.`
3. `bun run test:satellite-content` and `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` pass after the edit.
   - The spine's (a) case compares prepared briefs, and briefs do not change.
   - If a test asserts the old wording, it is outdated by review-B F1. Update it with a `Test-Change:` trailer citing "review-B F1: writer fact clause".
4. Commit those edits as one commit, with no co-author line. Example subject: `write-satellite-content: state unbacked claims as checks or questions, not facts`.
5. On that committed HEAD, with a clean tree, run the recorder once: `bun .claude/workflow/scripts/record-satellite-write-stage.ts`.
   - Run it in the background and wait on its exit status, never on a quiet log. Record the wall time.
   - It replaces `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/`.
   - `meta.json` must show `source_revision` equal to the commit from step 4, child `claude-sonnet-5-5`/`high`, and `tier_checks` pass.
6. Commit the new recording as a second commit, with no co-author line.
   - Files under `.../satellite-write/recording/` are fixtures, so this commit needs one `Test-Change: <path> review-B F1: re-recorded after the writer fact clause` trailer per changed or deleted existing file.
   - Generate the trailer list from `git diff --cached --name-status`, covering modified (M) and deleted (D) paths. Added files need none.
7. After the recording commit, `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` passes (5 pass, 8 todo). `bun run hooks:selftest` exits 0.
8. Cleanup holds: `test ! -e .temp/client-voice/satellite-writing-brief`, and `jq -r '.projects | keys[]' ~/.claude.json | grep -c '.temp/client-voice/satellite-writing-brief'` prints 0.

## 3. Read first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/satellite-writing-brief/review-B.md` (F1 and F2)
- The plan.md notes N2, N4 and N7 in the same folder
- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/README.md`
- `.claude/workflow/scripts/record-satellite-write-stage.ts`, its usage and exit behavior only
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces

Owned paths:
- `.claude/skills/write-satellite-content/kit/quickref.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-blog_post.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/**`

Lands first: nothing. The worktree HEAD (`012cdaaf5`) already carries B's F2 recorder cleanup fix.

Shared test resource: the operator's Claude Code login under grant 2026-10-07. The grant allows `claude -p` on `claude-sonnet-5-5` and at most 6 scratch consumers under `.temp/client-voice/satellite-writing-brief/`. This unit uses 1 consumer and makes 1 run.

## 5. Do-not

- Do not hand-edit recorded model output, and do not change the seed or the fact boundary. Review-B F1 forbids both, and the chain rule allows only real recordings.
- Do not run the recorder on uncommitted code. Run it once only. Rerun only after a code fix, and never in a loop or in parallel copies. These are the grant bounds.
- If the run fails, do not fix it yourself and do not rerun. Return the error, the session id and the log path as a mismatch. The exception: a failure caused by a bug in the recorder code may be fixed in its own commit and rerun once, and the report records both.
- Do not judge or edit the pages for truth. Seat A owns the D11 judgment.
- Never read or write real client folders, never deploy, push or publish, never open `.env` files, and never use Agent-tool subagents for the run. This is the grant stop line.
- Do not touch `.claude/hooks/checksums.json`, other writer docs, prep, assemble or verify. Write nothing under `/home/ivan/Work/infra/tamdoma/framework/issues/open/`. A owns those, and the issue folder stays off the branch.

The reasons above stay attached: the chain rule, the grant bounds and stop line, A's judgment ownership, and lane-owned files. A revised brief from A is the only exception.

## 6. Steps

1. Edit the two files (AC1, AC2). Run the tests in AC3, then commit (AC4).
2. Run the recorder once in the background and wait on exit (AC5).
3. Commit the recording with trailers (AC6). Run the spine and selftest (AC7). Check cleanup (AC8).

Advisory size: 2 files plus the recording, under 30 turns.

## 7. Commands

Run `bun install --frozen-lockfile` once first. The changed-test command:

```
AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Report

Return:
- both commit IDs
- the recorder session id(s), wall time, exit status and created paths
- the cleanup check output
- the path of the new knee page body

Then fill these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
