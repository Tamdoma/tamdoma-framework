# Brief U6 — spine stages 6, 7, 11, 12 + recordings

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/agent-content-extraction-u6` (all paths below are relative to it).

## 1. Goal

Replace the stage-6 script stand-in with a recorded real extraction run; run stages 7/11/12 real (plan D10). Proves brief criteria 2 (spine half), 9, 10 (spine half), 11.

## 2. Numbered acceptance criteria

- AC1: family writer sources grow the four criterion-2 structures (price list, feature rows, table, gallery framing) inside the existing sources (`intro`/`detail`/`extras`/`promise`/`cta`); no new sources; stage-2 recording and stage-5 suite stay green unchanged.
- AC2: `capture.ts` gains `--stage 6` (one real `dev-extract-batch` run over the fixture family; same LAUNCH pin sonnet-5-5/medium/`skipPermissions: false`; consumer path recorded in meta); stage-10 capture consumes `recordings/stage-6/output` instead of the script. Run `--stage 6`, then `--stage 10` (re-record for coherence: inputs = stage-6 output). Recordings never hand-patched.
- AC3: `stages.json`: stage 6 → recording, stages 7/11/12 → real, provenance naming artifacts. Both spine tests' stage-table lists updated.
- AC4: both spine tests replace the stage-6 script-parity describe with recording replay (dispatch count, child tier vs `dev-extract-batch` pin, structured-entries assertions for the four structures). Stage-2/3/5/10 assertions stay green.
- AC5: stage 7 describe runs U2's `check-extracted-entries.js` real over the recorded stage-6 output → zero findings.
- AC6: stage 11 describe builds a fixture Astro site from recorded stage-10 pages real (hermetic: no network, repo-pinned Astro, tmpdir only) and publishes `.build-published.json` per `dist-dir.js`.
- AC7: stage 12 describe runs typed render coverage real through `inputs.dist_root` → pass; plus a mutated-build negative (one scalar dropped from a template copy → red naming the scalar).
- AC8: `bun test --isolate` on both spine files passes; grep for `extract-template-family` in both spine files returns empty.

## 3. Read-first list

- `.claude/hooks/tests/composition-spine.test.ts` (stage table, stage-6 parity block ~line 1276, helpers `loadSession`/`transcriptEntries`/`skillPin`/`checkChildTier`)
- `.claude/hooks/tests/composition-authority-spine.test.ts` (same blocks, smaller file)
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` (LAUNCH pin, CONSUMER lane precedent, `stage2()`/`stage10()` to mirror)
- `.claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/plumbing.md` (source shape to extend)
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` (publish contract)
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (U2-landed CLI for stage 7)
- Copy this pattern: `capture.ts` `stage2()` (prompt/handoff/record/meta flow) for `--stage 6`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Must land first: U1 (worker instructions the recording runs), U2 (stage-7 CLI), U3 (stage-12 lib). Owned paths: both spine test files, `stages.json`, `capture.ts`, `family/content/` (writer sources only), `recordings/stage-6/` (new), `recordings/stage-10/` (re-recorded). Shared test resource: the fixture family + recordings (only this unit touches them).
Binding facts: `dev-extract-batch` pin is model `claude-sonnet-5-5`/effort `high` (tier check target). Preferred consumer `.temp/proof-34b/consumer`; on lane races use the `consumer-u4` precedent and record which in meta (plan D10). Re-record order is strict: 6 then 10. The `checkChildTier` import and session/meta writers already exist in the spine test + capture.ts — reuse.

## 5. Do-not, reasons and exceptions

- Do not hand-patch any recording (`output/`, `transcript-*`, `session.json`, `meta.json`) — re-record instead. Reason: locked standing rule. Exception: none.
- Do not add new writer sources or re-record stage 2 — stage-2 bindings must stay valid over grown sources. Reason: scope; stage 5 guards it. Exception: a revised brief from A if stage 5 cannot pass.
- Do not edit the committed stage-10 output pages by hand — coherence comes from re-recording. Exception: none.
- Do not touch U1/U2/U3/U4/U5 surfaces. Exception: none.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Reasons restated: recording integrity and scope boundaries keep the spine honest and siblings unblocked; the only exception path is a revised brief from A.

## 6. Ordered steps

1. Grow writer sources (AC1): add the four structures inside existing sources; run stage-5-relevant spine file → green (proves stage-2 bindings still cover grown sources).
2. `capture.ts --stage 6` (AC2 first half): mirror `stage2()`; dry-read the handoff (no run yet).
3. Live runs (AC2 second half): `--stage 6`, verify output structured; switch stage-10 capture to stage-6 output; `--stage 10`. Discard and re-record (never patch) on worker failure.
4. `stages.json` + both test files (AC3–AC5): table, replay describes, stage-7 real.
5. Stages 11–12 (AC6–AC7): hermetic build + typed coverage + mutated negative.
6. Full spine green + stand-in grep empty (AC8); run section-7 commands.
- Advisory size: 7 paths + 2 live runs, under 30 turns. Live runs are the slow steps; start them only after steps 1–2 are solid.

## 7. Commands

Run from the worktree, in order:
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`
- `export AKROGON_BASE=1d0f1c422d82de316c2ecaaf64b7ed20d33ce416` then `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- Targeted: `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` and `bun test --isolate ./.claude/hooks/tests/composition-authority-spine.test.ts`
- A runs criterion proof and every `checks` command separately; run only the above.

## 8. Done-when, evidence and report

Done when AC1–AC8 hold with pasted command results (include both recording meta paths and wall time of each live run). Commits changing the two existing spine test files each end with a `Test-Change: <exact path> <added stage-6/7/11/12 cases; no existing expectation changed>` trailer. Commit only this chunk in the worktree; return the commit ID, changed-test output, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
