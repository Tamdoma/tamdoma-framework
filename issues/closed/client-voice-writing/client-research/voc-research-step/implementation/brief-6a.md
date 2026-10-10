# Brief 6a (U6a): capture drivers for research, website and landing

## 1. Goal

Make the recording drivers able to record, from real `claude -p` runs, the research skill (build, reuse, refresh, empty) and the website and landing writer lanes with research in place, plus the new no-customer-words cases. You write and typecheck the drivers and fixtures. You do NOT run them: A runs the live captures afterwards. Plan decisions D11, D12, IN2. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/client-research/voc-research-step/plan.md`.

## 2. Acceptance criteria

All live runs fit the operator grant: scratch consumers only under `.temp/client-voice/voc-research-step/<case>-<pin>`, at most 6 consumers in total for the leaf, one session per consumer at a time, lease released between sessions, never a real client folder.

1. New driver `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts`, modelled on `capture-website.ts` (copy its structure: createReplayConsumer, mergeAvailableModels, applySessionEnv with STRIPPED_ENV, REPLAY_TEST_RELS removal, seedHookState, validateHandoff, releaseSessionLease, runSession with launchSkillSession + checkChildTier against the SKILL pin, captureClaudeStdout, recordSession, writeMeta, cleanup with trust-entry removal and absence check, FAILURE_ROOT for partial runs).
   - `--case <build|reuse|refresh|empty>[+...]`. Cases joined with `+` run in order in ONE consumer, continuing live state.
   - Evidence root `.temp/client-voice/voc-research-step`, consumer dir `<cases joined>` with pin suffix `opus-5-5-medium` (e.g. `build-opus-5-5-medium+reuse-opus-5-5-medium+refresh-opus-5-5-medium`).
   - Blueprint `local-business-website`, workspace `website`, phase `info-gathering-research`, `current_phase_index` read from the consumer's blueprint (copy `phaseIndex`).
   - Seeds: build/reuse/refresh copy `.claude/hooks/tests/fixtures/client-voice-spine/website/business/` into the consumer's `.spec/shared/business/` once (first case). `empty` copies the new fixture `.claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/`.
   - Before `refresh`, the driver changes the offer in the consumer's business folder (one clear edit, e.g. rewrite the offer line in `business/info.md` or a services file to a different service line, marked FIXTURE). Record the edit as a script step.
   - Handoff per session: `$schema: handoff-v1`, `mode: blueprint`, `skill: write-research-voc`, `phase: info-gathering-research`, `route: default`, `blueprint`, an `objective`, `inputs: { business_data_path: <abs business dir>/ }`, `verified_inputs: ['business_data_path']`, `outputs: { log_path: <abs ws>/logs/research/write-research-voc/<YYYY-MM-DD>-<project>-<case>.md, deliverable_dir: <abs ws>/context/research/<project>/, business_paths: ['/.spec/shared/business/voc/research.md'] }`. The skill writes its draft to `<deliverable_dir>/voc-research-draft.md`; the write window covers `deliverable_dir` recursively and `log_path` exactly. Record the draft folder under `artifacts/workspaces/<workspace>/context`. Check the log category folder the skill's `workspace`/category implies (the write-lane checks `logs/<category>/<skill>/`); use the one `validate-handoff.ts` and the write lane accept. The log file name starts with `YYYY-MM-DD-`.
   - After each session the driver runs the real check script on the consumer's `voc/research.md` (when present) and records the stdout and exit status as a script step. It does not fail the run on `empty`; it fails when the case expects a file and none exists.
   - Recording per case under `.claude/hooks/tests/fixtures/client-voice-spine/research/<case>/`: `01-research/` with the same files capture-website records (transcript-child.jsonl, captures, handoff.json, claude-result.json, return.txt, session.json), plus `research-before.md` and `research-after.md` (copies of the consumer's `voc/research.md` before and after the session; write a file `research-before.absent` instead when there was none), plus `artifacts/workspaces/website/logs` and `scripts.json` and `meta.json` (capture command, source revision, date, claude version, parent, sessions with wall_ms and cost and expected_child).
   - Consumer-path tokenizing (`<consumer>`) as capture-website does.
2. New fixture business `.claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/` for the empty case: an invented business whose offer, audience and market do not exist anywhere (for example a FIXTURE studio that "recalibrates glimmerfold heliograph lanterns" for an invented guild in an invented town). Every file marks itself FIXTURE. Same folder shape as the website business fixture (business/info.md, audience or goals file, services, brand/voice.md, customers/testimonials.md saying none). Keep it small.
3. `capture-website.ts`:
   - New cases `no-voc` and `no-voc-approved` (prep only, like stop/neutral). `no-voc` seeds the business without `voc/research.md` and expects `NO_CUSTOMER_WORDS`. `no-voc-approved` seeds the same and passes `inputs.no_customer_words_approval: 'operator, <date>, approved drafting without customer words for the website fixture run'`.
   - happy, stop and neutral seed `voc/research.md` into the consumer's business folder from the committed recording `research/build/research-after.md` (fail with a clear message when that recording is missing: "capture research build first").
   - Chaining fix: prep-only cases (happy, stop, neutral, no-voc, no-voc-approved) reseed the business folder and clear the website workspace (deliverables, context, logs, handoffs) before they run, even when chained after another case, so `--case happy+stop+neutral+no-voc+no-voc-approved` runs in ONE consumer and each case records only its own work. refine/repair keep the existing continue-from-live-state behaviour.
   - Add `--evidence-root <dir>` (default stays `.temp/client-voice/website-writing-brief`) so A can run it under `.temp/client-voice/voc-research-step`. Cleanup and the absence check use the chosen root.
   - Add the new replay test files to `REPLAY_TEST_RELS` (`.claude/hooks/tests/research-voc-context.test.ts`, `.claude/hooks/tests/voc-research-check.test.ts`, `.claude/hooks/tests/landing-writer-voice.test.ts`, `.claude/hooks/tests/landing-writer-context.test.ts`) so a capture child cannot read them.
4. `capture-landing.ts`:
   - Replace the hard-coded `PHASE_INDEX` (`copy-prep: 2, ...`, wrong once `info-gathering-research` is inserted) with an index read from the consumer's blueprint, like capture-website's `phaseIndex`.
   - `+` chaining in ONE consumer, each case reseeding business, campaign brief and workspace before it runs (same rule as the website prep-only cases).
   - happy runs a real research session first: `write-research-voc` at phase `info-gathering-research`, route `default`, on the landing fixture business (same handoff shape as criterion 1, workspace `landing-pages`), then copy-prep, copy-execution, copy-verify. Session dirs become `01-research`, `02-copy-prep`, `03-copy-execution`, `04-copy-verify`. Record `research-after.md` in `01-research`.
   - stop and neutral seed `voc/research.md` from the committed `landing/happy` recording's `01-research/research-after.md` when it exists, else fail asking to capture happy first. They keep their voice-source behaviour.
   - New cases `no-voc` (no research file, expects `NO_CUSTOMER_WORDS`) and `no-voc-approved` (no research file, `no_customer_words_approval: 'operator, <date>, approved drafting without customer words for the landing fixture run'`), copy-prep only.
   - copy-prep and copy-execution handoffs carry `voc_research_path: <abs>/.spec/shared/business/voc/research.md` in `inputs` and `verified_inputs` (except when the file is absent, then put it in inputs but not verified_inputs; check what `validate-handoff.ts` requires for a required path input that does not exist, and make no-voc reach the writer so the writer itself halts).
   - Cleanup like capture-website: remove the consumer and its `~/.claude.json` trust entries on success and on failure, then the absence check. Keep `--evidence-root`.
   - Same `REPLAY_TEST_RELS` removal as capture-website (add it if missing).
5. `bun run hooks:typecheck` green. `bun run hooks:parity` and `bun run contracts:verify` green. `bun test --isolate .claude/hooks/tests/client-voice-spine.test.ts .claude/hooks/tests/landing-writer-voice.test.ts .claude/hooks/tests/website-writer-voice.test.ts`: paste the result. These replay old recordings and may fail on the new prompts; that is expected until A re-records, so just report which tests fail and why.
6. Each driver's header comment documents its cases and usage (this is the driver's documentation; match the existing style).

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (whole file, the pattern)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts`
- `.claude/workflow/scripts/lib/session-trace.ts` (launchSkillSession, checkChildTier)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`
- `.claude/skills/write-research-voc/SKILL.md` and `scripts/check-voc-research.ts`
- `.claude/skills/write-draft-landing-copy/SKILL.md` (inputs `voc_research_path`, `no_customer_words_approval`)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 0b
- `.claude/hooks/scripts/validate-handoff.ts`, `.claude/workflow/orchestrator/handoff-schema.md` (`business_paths`)
- `.claude/hooks/tests/fixtures/client-voice-spine/website/business/` (fixture shape)

## 4. Change list and interfaces

Owned paths: `scripts/capture-research.ts` (new), `scripts/capture-website.ts`, `scripts/capture-landing.ts`, `research/empty-business/**` (new), all under `.claude/hooks/tests/fixtures/client-voice-spine/`.

Interfaces A uses next:
- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts --case build+reuse+refresh` and `--case empty`
- `bun .../capture-website.ts --evidence-root .temp/client-voice/voc-research-step --case happy+stop+neutral+no-voc+no-voc-approved`
- `bun .../capture-landing.ts --evidence-root .temp/client-voice/voc-research-step --case happy+stop+neutral+no-voc+no-voc-approved`
- Recording layout: `research/<case>/01-research/{transcript-child.jsonl, captures/, handoff.json, claude-result.json, return.txt, session.json, research-before.md|research-before.absent, research-after.md}`, `research/<case>/{meta.json, scripts.json, artifacts/}`.

Prereqs: U1-U5 landed. Shared test resource: none for you (A owns the live runs).

## 5. Do-not, reasons and exceptions

- Do not run any capture, `claude -p` or browser command. Live runs are A's under the operator grant (no Agent-tool subagents for live runs). Exception: none.
- Do not edit or delete existing recordings, replay tests or `client-voice-spine.test.ts`. U6b rewrites them after A records. Exception: none.
- Do not edit skills, blueprints or hooks. Earlier units own them. Exception: none; return a mismatch if a driver needs a skill change.
- Do not read or copy any real client folder. Grant stop line. Exception: none.
- Do not add retries or loops around sessions. Grant bounds: each run once, reruns only after a code fix. Exception: none.
- Mismatch: return evidence instead of widening scope. Exception: a revised brief from A.

Reasons restated: grant and standing design, later unit owns tests, earlier units own sources, grant stop line, grant bounds.

## 6. Steps

1. Empty-case fixture business (criterion 2).
2. capture-research.ts (criterion 1). Typecheck.
3. capture-website.ts changes (criterion 3). Typecheck.
4. capture-landing.ts changes (criterion 4). Typecheck.
5. Commands in criterion 5.

Advisory size: 3 scripts plus a small fixture, under 50 turns.

## 7. Commands

Install first: `bun install --frozen-lockfile`.

Changed-test command:
`AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c 'bun install --frozen-lockfile && bun run hooks:parity && bun run contracts:verify'`

Plus `bun run hooks:typecheck`.

## 8. Done-when, evidence, report

One commit, repo style (e.g. `test(research): capture driver ...`), no co-author line. If `src/test-files.ts`-style rules treat files under `.claude/hooks/tests/` as test files, every changed existing file gets a trailer line, e.g.:
`Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts added no-voc cases, research seeding, evidence root flag and per-case reseed; no recorded expectation changed`
`Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts phase index read from the blueprint because brief done-criterion 8 forbids hand-edited phase indices; added research session, chaining and no-voc cases`

Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
