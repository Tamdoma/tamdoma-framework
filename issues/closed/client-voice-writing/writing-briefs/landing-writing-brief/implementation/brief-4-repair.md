# Brief 4: U4 re-record the landing runs after the offer-scope fix (check.fix round 1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/landing-writing-brief-u4`, detached at lane HEAD `836c4ba11`. Work and commit only there.

## 1. Goal

Repair review-B F1 (in `review-B.md` in this folder). In the old happy draft, the approved homepage hero "Your books, closed by the 10th. Every month." was the free review's headline. Benefit 3, "Know your prime cost before the month is over", was also a monthly-service outcome sold as a review benefit. The offer is one past month reconciled, plus a one-page list of what was wrong and what it cost.

A fixed the prompt in `836c4ba11`. Writer brief item 4 now says the headline, benefits and proof promise only what this offer delivers, and that approved lines or quotes about other services stay what the client does. Your job:
- re-record the live runs on this commit
- replay them green
- redo the D14 judgement with an explicit offer-scope check

## 2. Acceptance criteria

1. Run `stop`, `neutral` and `happy` once each on `836c4ba11` with the existing driver:
   - Use `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case <case>`.
   - All three are rerun because the Writer brief is in the SKILL.md body every route reads, and the plan's restart boundaries say a code fix invalidates every earlier recording.
   - Each case replaces its directory under `.claude/hooks/tests/fixtures/client-voice-spine/landing/<case>/` whole. Delete the old one first, and never mix old and new files.
   - Keep every recording on source revision `836c4ba11` by moving finished case dirs aside while the next case runs, as in round 2.
2. Replay green: `bun test --isolate ./.claude/hooks/tests/landing-writer-context.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/landing-writer-voice.test.ts`. The spine test reads the copy-verify log by a dated file name. If the new log's name differs, update only that path to the recorded name, citing the new recording.
3. D14 judgement on the new `happy` `landing-page.md`, written to your report only. Use the same rubric as `brief-3.md` criterion 8, plus an offer-scope check:
   - Quote the hero Headline, Subheadline and every benefit headline.
   - For each, say whether the free review (one past month reconciled, one-page list of what was wrong and what it cost) delivers it. Cite the campaign line that supports it.
   - The exact-wording homepage hero line may appear only where the page presents it as Ledgerline's ongoing service, never as what the review gives.
   - A testimonial outcome counts only if it is attributed to the client's service, not to the review.
   - List every number on the page with its source.
   - The planted old-formula draft still fails.
4. If the new happy draft still sells a service outcome as the review's promise, stop and return a mismatch with the quotes. Do not rerun without a code change.
5. Clean up per `brief-3.md` criterion 10, on success and on failure, and paste the absence results.
6. Commit the recordings and any spine path update as `test(landing): re-record landing runs after offer-scope fix`. Use no co-author line.

## 3. Read first

- `brief-3.md` (criteria 2-5, 8, 10 and section 5 still hold) and `brief-3-round2.md` in this folder.
- `review-B.md` F1.
- `.claude/skills/write-draft-landing-copy/SKILL.md` Writer brief.
- The fixture `campaign.md` and `business/brand/approved-copy.md` at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/landing/`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md` and `worker-protocol.md`.

## 4. Change list

- Owned paths: `.claude/hooks/tests/fixtures/client-voice-spine/landing/**`, plus the one copy-verify log path in `.claude/hooks/tests/client-voice-spine.test.ts` if it changed.
- Shared test resource: the operator's Claude Code login and `.temp/client-voice/landing-writing-brief/`.
- Grant: `readiness.yaml grants[0]`. Each case runs once on this commit, which is allowed because a code fix landed. At most 6 consumers, never in parallel.
- Lands first: `836c4ba11` (already on your HEAD).

## 5. Do-not

- Do not edit the landing skill, the blueprint, `_shared` scripts or the driver. Reason: A owns the prompt, and a driver change would make the recordings mixed-revision. Exception: a revised brief from A. A driver defect goes back to A as a mismatch.
- Do not hand-edit recordings or assert exact generated sentences. Reason: chain rule, and function over form. Exception: none.
- Do not rerun a case without a code change. Reason: grant bound. Exception: one relaunch after a provider error (overloaded, 429/5xx, network drop), with both attempts recorded.
- Do not use the Agent tool for runs, print `.env` files, use bare `git stash`, or commit `.temp/`. Exception: none.

## 6. Ordered steps

1. Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.
2. Run `stop`, then `neutral`, then `happy`. Wait on each process's exit, and record wall time and `total_cost_usd` per session.
3. Replay (criterion 2), judge (criterion 3), clean up (criterion 5) and commit (criterion 6).
4. Run section 7 and `bun run hooks:typecheck`.

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/landing-writing-brief-u4 && AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when and report

Done when criteria 1-6 hold with pasted results. Return:
- the commit ID
- a per-session table (wall time, cost, child model and effort, return text)
- the D14 judgement with the offer-scope table
- the cleanup absence results
- the consumers created

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
