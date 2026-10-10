# Brief 3: U3 live landing runs, recordings, spine stage 4 and voice-stop replay

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/landing-writing-brief-u3`, detached at the lane HEAD that already holds U1 (skill rewrite) and U2 (`landing-writer-context.test.ts`). Work and commit only there.

## 1. Goal

Prove the rewritten landing writer with real `claude -p` runs on the landing fixture, record them, and replay them in committed tests. This covers plan decisions D11-D14 and the deliberate break of D15 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/landing-writing-brief/plan.md` (read D11-D15 and the Implementation notes there).

Done-criteria served: 1 (real dispatch context), 3 (voice stop), 4 (page title), 5 (copy-verify passes), 6 (spine stage 4 in `bun run hooks:selftest`).

## 2. Acceptance criteria

1. Driver `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case <happy|stop|neutral>` exists and runs every case once on the committed skill tree.
2. Each case builds its own scratch consumer with `createReplayConsumer(<evidenceDir>)` from `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`.
   - evidenceDir: `<worktree>/.temp/client-voice/landing-writing-brief/<case>-sonnet-5-5-high`. The grant fixes this marker. Pass the evidence root in from the CLI or a constant naming the grant, and never derive any other output path from a leaf slug.
   - Before any launch, apply `consumer.env` to `process.env`, then delete `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, `CLAUDE_CODE_EFFORT_LEVEL`, `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` from `process.env`.
   - Write `<consumer>/.claude/settings.local.json` with `availableModels: ["claude-sonnet-5-5", "claude-opus-5-5"]`, merged into any existing file, never clobbering it.
3. Seeding, from `/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/landing/`:
   - Copy `business/` to `<consumer>/.spec/shared/business/`.
   - Copy `campaign.md` to `<consumer>/.spec/shared/business/campaigns/brief.md`.
   - The four campaign values (offer_description, target_audience, primary_pain, cta_goal) go in as handoff inputs.
   - Seed orchestrator and workspace state for blueprint `advertising-landing-page`, copying the shape of `run-batch-lane-trace.ts:109-170`.
   - `stop` and `neutral` delete `brand/approved-copy.md` from the consumer. The fixture has no `voice.md`.
   - `neutral` adds `inputs.neutral_draft_approval: "operator, 2026-10-08, approved neutral draft for fixture run"`.
4. Sessions run one at a time per consumer through `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), parent model claude-sonnet-5-5, effort high. Before every session, call seedHookState and releaseSessionLease as `run-batch-lane-trace.ts:420-427, 471-474, 610-612` do.
   - `happy` runs three sessions:
     1. copy-prep: skill `write-draft-landing-copy`, route `prep`. `wireframe_path` is the campaign brief path, recorded as plan N8.
     2. copy-execution: route `execution`, `wireframe_path` is prep's `section-sequence.md`.
     3. copy-verify: skill `test-verify`, route `writing`, pinned claude-opus-5-5/medium by its own frontmatter. `phase_handoff_path` is the execution handoff and `previous_phase_handoff_path` is the prep handoff.
   - `stop` and `neutral` run copy-prep only.
   - Each launch prompt: `Invoke the Skill tool with skill "<skill>" and args "<handoff rel path>". Then stop.`
5. Each case records into `.claude/hooks/tests/fixtures/client-voice-spine/landing/<case>/`:
   - `meta.json`: capture command, source revision (`consumer.revision`), ISO date, parent pin, and the expected child pin per dispatch.
   - The session record JSON per session.
   - The pretool, posttool and subagentstop captures per dispatch.
   - Each child transcript (`.jsonl`) and handoffs.
   - The deliverables and logs the child wrote under the consumer `.spec/workspaces/...` paths, with relative paths kept.
   - The child's final return text.
   - Make captured absolute consumer paths relative where tests need them. Never hand-edit recorded content otherwise.
6. `.claude/hooks/tests/client-voice-spine.test.ts`:
   - First run `git fetch origin && git show origin/main:.claude/hooks/tests/client-voice-spine.test.ts`. If it exists there, return a mismatch with that output instead of creating the file.
   - Otherwise create it. Its header comment carries the six-stage table from the design (copy the table below).
   - Every stage or lane not owned here is `test.todo('<stage>: blocked, owner <leaf> not merged')`.
   - Stage 4 landing is real replay asserting:
     1. `checkChildTier` passes for every writer dispatch at claude-sonnet-5-5/high and the copy-verify dispatch at claude-opus-5-5/medium, against its committed child transcript.
     2. The recorded copy-execution child transcript contains none of the forbidden tokens. Import or copy the token list from `landing-writer-context.test.ts`, and export it from there if needed.
     3. Every section named in the recorded `section-sequence.md` has a section in `landing-page.md` with non-blank, non-placeholder copy (no `[...]` bracket prompt).
     4. The hero in `landing-page.md` has a Page Title line distinct from its Headline line.
     5. The recorded copy-verify log reports PASS.
7. `.claude/hooks/tests/landing-writer-voice.test.ts` replays the other two cases with a tier check on each:
   - `stop`: the return text contains `MISSING_VOICE_SOURCE`, and no prep deliverable (`awareness-and-offer-mode.md`, `section-sequence.md`, `trust-signal-plan.md`) exists in the recording.
   - `neutral`: those prep deliverables exist, and the log mentions the neutral-draft approval.
8. Model-judged check (D14), written to your report only, not committed:
   - Acceptable case: the `happy` `landing-page.md` sounds like `brand/approved-copy.md`, sells the free month-end close review to the one audience, and invents no number absent from `business/info.md`, `campaign.md` and `customers/testimonials.md`. List every number in the page and its source.
   - Unacceptable case: write a short planted draft in the old formula (second person every sentence, "even if" benefits, fragments, an invented "47%"). Judge it with the same rubric and show it fails.
   - Compare any exact-wording approved line used in the page byte for byte.
   - Page title: does it name the offer's main concepts and entities (month-end close review, restaurant books, Ledgerline), and is it persuasive?
   - State what stays unproven: conversion performance.
9. Deliberate break (D15): after the spine test is green, temporarily re-add `../_shared/libraries/copywriting/joanna-wiebe-methodology.md` to the landing SKILL.md as a `context_loading.always` library. Run `bun test --isolate .claude/hooks/tests/landing-writer-context.test.ts`, paste the red output, then revert. Do not commit the break.
10. Cleanup on success and on failure (grant cleanup):
    - `rm -rf <worktree>/.temp/client-voice/landing-writing-brief/`.
    - Remove the `~/.claude.json` `projects` keys whose path starts with that folder, rewriting the JSON with jq or bun with all other keys preserved.
    - Absence check: `test ! -e .temp/client-voice/landing-writing-brief` and `jq -r '.projects | keys[]' ~/.claude.json | grep -c 'client-voice/landing-writing-brief'` prints 0.
    - Paste the results.
11. `bun run hooks:typecheck`, `bun test --isolate .claude/hooks/tests/client-voice-spine.test.ts .claude/hooks/tests/landing-writer-voice.test.ts .claude/hooks/tests/landing-writer-context.test.ts` and the section 7 command pass.

Stage table for the spine header:

| Stage | Owner leaves | Kind |
|---|---|---|
| 1 research write gate | business-output-authority | script, real |
| 2 research | voc-research-step, local-area-facts | model, replayed |
| 3 prep | website-writing-brief, voc-research-step, local-area-facts, selected-page-rewrite | model replayed, scripts real |
| 4 write | website-, landing-, pitch-, satellite-writing-brief (one entry per lane) | model, replayed |
| 5 review | copy-review-step | model, replayed |
| 6 verify | copy-gates-cleanup | script real, test-verify replayed |

## 3. Read first

- `.claude/workflow/scripts/lib/session-trace.ts` (whole file, 230 lines).
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:1-175`.
- `.claude/workflow/scripts/run-batch-lane-trace.ts:100-175, 415-475, 487-625` (state seeding, handoffs, lease, session loop).
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` and `.claude/hooks/tests/composition-spine.test.ts:40-120, 260-360` (recording layout, tier replay, labelled stages).
- `.claude/skills/write-draft-landing-copy/SKILL.md` (as rewritten by U1) and `subroutines/sections/hero.md`.
- `.claude/skills/test-verify/SKILL.md` and `subroutines/verify/content-writing-coverage.md`.
- `.claude/hooks/tests/landing-writer-context.test.ts` (U2).
- The fixture folder in criterion 3.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

- Interfaces:
  - `createReplayConsumer(evidenceDir, {root?, env?, claudeJsonPath?}): Promise<ReplayConsumer>` returns `{root, revision, env, ...}`. It refuses a dirty tree, so commit first.
  - `launchSkillSession({consumer, prompt, model, effort, skipPermissions?}): Promise<SessionRecord>`.
  - `checkChildTier(record, {path, entries}, {model, effort}): TierCheck`.
  - Captures live at `<consumer>/` + `CAPTURE_REL` inside session-trace.
- Owned paths:
  - `.claude/hooks/tests/fixtures/client-voice-spine/**`
  - `.claude/hooks/tests/client-voice-spine.test.ts`
  - `.claude/hooks/tests/landing-writer-voice.test.ts`
  - An export-only edit of `.claude/hooks/tests/landing-writer-context.test.ts`, if you need its token list.
- Lands first: U1 and U2 (already on your HEAD).
- Shared test resource: the operator's Claude Code login and the `.temp/client-voice/landing-writing-brief/` scratch area.
- Grant (`readiness.yaml` grants[0]):
  - Operations: launchSkillSession writing runs on the landing fixture, spine stage 4 recording, scratch cleanup.
  - Bounds: each listed run once on the final commit, reruns only after a code fix, no loops, no parallel copies of the same run. At most 6 consumers.
  - Stop line: never read or write real client folders, never deploy, push or publish.
  - Effects: model-usage billing, scratch files and trust entries.

## 5. Do-not

- Do not edit the landing skill, the blueprint or any `_shared` script. A writer defect found by a run goes back to A as a mismatch with the evidence (return text, transcript excerpt). Reason: U1 owns the prompt, and a fix there invalidates recordings. Exception: a revised brief from A.
- Do not run more than one session per consumer at a time, and never run two copies of the same case. Reason: session lease and grant bounds. Exception: none.
- Do not rerun a case without a code change in between. Reason: grant bound. Exception: a session that died from a provider error (overloaded, 429/5xx, network drop) may be relaunched once, and you record both attempts.
- Do not use the Agent tool to produce runs. Reason: the harness forces subagents to Sonnet, so their tier is unproven. Exception: none.
- Do not commit `.temp/`, the deliberate break, or any file outside the owned paths. Do not print or read any `.env` file. Reason: grant stop line and secrets rule. Exception: none.
- Do not hand-patch recordings to make a test pass. Reason: the chain rule says re-record, never patch. Exception: none.

These protect prompt ownership, the grant bounds and recording integrity. The only exception is a revised brief from A, plus the one provider-error relaunch.

## 6. Ordered steps

1. `cd` to the worktree and run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`. Check `origin/main` for the spine file (criterion 6).
2. Write the driver (criteria 1-5) and commit it, so the tree is clean for `createReplayConsumer`.
3. Run `--case stop`, then `--case neutral`, then `--case happy`. Wait on each process's exit, and record wall time and `total_cost_usd` per session from the claude JSON result. On a writer defect, stop and return a mismatch.
4. Write the spine and voice tests on the recordings (criteria 6, 7), and run them green.
5. Do the judgement (criterion 8) and the deliberate break (criterion 9).
6. Clean up (criterion 10). Run section 7 and criterion 11, then commit recordings and tests with message `test(landing): record and replay client-voice landing runs`. Use no co-author line.

Advisory size: about 4 new files plus recordings, under 60 turns. Live sessions take minutes each.

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/landing-writing-brief-u3 && AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when and report

Done when criteria 1-11 hold with pasted results. Return the commit IDs. The report includes:
- Per session: wall time, cost, the child model and effort seen, and the return text.
- The criterion 8 judgement.
- The criterion 9 red output.
- The cleanup absence results.
- Grant reference `readiness.yaml grants[0]`, and the consumers created with their paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
