# Plan: delivery-live-check

Debate off (`debate: "no"`); synthesized directly from brief.md and design.md. The locked design is binding: the live check runs inside `completeDispatch` fed by `agent_transcript_path`, no new hook event, no rebuild at completion, no retry. The paged-injection base (fingerprint format, page constants, PostToolUseFailure path) already exists in this worktree.

## Read first

- `issues/chart/fork-context-size/INTAKE.md` — the #122 persisted-output shape (`<persisted-output>` + 2KB preview) the `persisted` reason must catch.
- `issues/chart/fork-context-size/forks/checks-acceptance.md` — binding agreements: check inside `completeDispatch`, failure reason words, hook-timeout bound, the two PostToolUseFailure branches.
- `issues/chart/fork-context-size/slots/proof-C.md` — proven first-prompt shape (`type: user`, `isSidechain: true`, string `message.content`), refusal tool-result text ("permission check failed"), ~$3.55 record.
- `issues/chart/fork-context-size/slots/proof-34b-2-C.md` — settings-allow failure shape; reason names the allow rule or trust only when the error shows it.
- `issues/chart/fork-context-size/slots/leaf-review-B.md` F5 — the documented disabled-shell replacement is `[shell command execution disabled by policy]`; classify it `shell-disabled`, not `incomplete`.
- `issues/chart/fork-context-size/slots/leaf-review-C.md` E8 — real host shapes unrecorded; hand-written inputs only, context-acceptance confirms later.
- `.claude/skills/_shared/scripts/context-pages.ts` — `PAGE_COUNT`, `FINGERPRINT_PATTERN` (:20), `fingerprintLine` (:22), `pageBody` (:28). The only copy of the format; import it, never duplicate it (hooks reach it via untyped `require`, precedent `validate-handoff-schema.ts:56-61`).
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatch` (:89), `CompleteDispatchContext` (:67-80), killed-run branch (:113-123), failure evaluator (:126-165), `finalizeDispatchRecord` + `releaseSlotDispatch` (:312-326).
- `.claude/hooks/posttool/subagentstop-skill.ts` — transcript path capture (:52-54), the warning-only catch at :93-96 the check must not fall into.
- `.claude/hooks/posttool/posttool-failure-skill.ts` — `extractFailureText` (:14-30), the two branches (agent-bound :58-66, no-agent :68-81).
- `.claude/hooks/posttool/posttool-skill.ts` — held-stop drain completing with `held.agent_transcript_path` (:143-170); the other transcript feed.
- `.claude/hooks/infrastructure/effort-evidence.ts` — `readTranscriptEntries` (:119) as the strict-JSONL precedent, `isOperatorPrompt` (:177) as the prompt-entry precedent.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordDispatchFailure` (:376), `isSlotSkillName` (:165), `releaseSlotDispatch` (:219).
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — forked-completion test harness: `writeForkTranscript` (:303), `runSubagentStop` (:205), `runPosttoolFailure` (:215); the `2h` launch-failure test (:578) asserts window closure but not occupancy or evidence text.
- `.claude/hooks/AREA.md` — non-obvious patterns: one test file per source module, checksums regenerated last.

## Interfaces

- Checker module `.claude/hooks/infrastructure/context-delivery.ts`:
  `checkContextDelivery(input: { transcriptPath: string | null; agentId: string | null }): { status: 'ok' } | { status: 'fail'; evidence: string }` — pure, synchronous, throws nothing (all internal errors become failures).
- `DELIVERY_REASONS = ['shell-disabled', 'persisted', 'pages-differ', 'incomplete', 'transcript-unreadable', 'prompt-ambiguous', 'check-error']` — the recorded reason words. The four brief words are fixed; the last three cover criterion 4's transcript/ambiguity/error failures (fail-closed, never a pass).
- `CompleteDispatchContext.skillFailure?: string` — the Skill failure text supplied by `posttool-failure-skill.ts`; present only on that path.
- `classifySkillFailureText(text: string): string` in `posttool-failure-skill.ts` — returns the error text plus a conditional suffix: mentions `permissions.allow` (`Bash(bun:*)`) when the text shows a permission pattern refusal, workspace trust when it shows an untrusted-workspace message. Never invents a cause.
- Shared test helper `pagedPrompt(buildText: string): string` and `promptEntry(...)` in `subagent-stop-completion.test.ts` (mirrors `fingerprintLine`/`paginate` behavior): builds a first-prompt string holding ten fingerprint-terminated pages, so fixture updates and the good case share one writer.

## Decisions

- D1 — New module `.claude/hooks/infrastructure/context-delivery.ts`, test file `.claude/hooks/tests/context-delivery.test.ts` (one test file per source module). It pulls `PAGE_COUNT` and `FINGERPRINT_PATTERN` from `../../skills/_shared/scripts/context-pages` via untyped `require` (that file is outside the hooks tsconfig set; `validate-handoff-schema.ts:56-61` precedent). It owns the classification rule; the constants stay single-sourced in paged-injection.
- D2 — Prompt extraction. Stream-parse the transcript JSONL; take the first `type: 'user'` entry carrying `isSidechain: true`, `agentId` equal to the dispatch's bound `agent_id`, `isMeta !== true`, `isCompactSummary !== true`, no `tool_result` block, and non-empty `message.content` (string or joined `text` blocks). File unreadable/unparseable or `transcriptPath` null → `transcript-unreadable (<agentId or 'no-path'>)`. Zero matching entries, or a matching-identity user entry that is not the first non-tool_result entry → `prompt-ambiguous`. This is the proven shape (proof-C: first line `type: user`, `isSidechain: true`); a first-prompt string is the only content trusted.
- D3 — `classifyDelivery(prompt: string)`, checked in this order:
  1. `prompt.includes('<persisted-output>')` → `persisted (bashOutputMaxChars below 28,000 or a host output-persistence change)`. Checked first because a persisted record is a certain diagnosis; no other shape legitimately contains the marker.
  2. `prompt.includes('[shell command execution disabled by policy]')` or a literal unexpanded page line (a line starting ``!`bun `` containing `inject-context.ts`) → `shell-disabled (disableSkillShellExecution)`. Covers both documented forms (leaf-review-B F5).
  3. Collect lines matching `FINGERPRINT_PATTERN`, parse page number `N`, declared `length` and `sha256` per line (one regex group parse, same module's format). All present fingerprints must share one `(sha256, length)` pair — any divergence → `pages-differ (<n> fingerprints, k distinct)`.
  4. `incomplete` (with detail): count ≠ `PAGE_COUNT` (`expected 10, found n`), numbers not ascending `1..10` (`order: <sequence>`), or joined-body failure: body_i = text strictly between fingerprint line i's newline and fingerprint line i+1's start, body_1 = the last `(total − Σbodies₂..₁₀)` chars before fingerprint 1. Joined `length` ≠ declared, or `sha256(joined)` ≠ declared → `incomplete (joined-body mismatch)`.
  5. else `ok`.
- D4 — Check wiring in `completeDispatch` (skill-completion.ts): immediately after `isHandoffSkill` is known and `closeSkillDeclaredOutputWindow` runs (after :103), when `dispatch !== null && dispatch.agent_id !== undefined && isHandoffSkill`, run `checkContextDelivery` inside `try/catch`. `transcriptPath` comes from `ctx.effortEvidence?.kind === 'fork' ? ctx.effortEvidence.transcriptPath : null`; agentId likewise. Catch → `check-error (<message>)`. A failure becomes `deliveryEvidence` joined into `failureEvidence` and forces `verificationGatesFailed = false`; gates, commit and progression skip exactly like the other classes. No early return: the log is still recorded and `finalizeDispatchRecord` still runs — existing machinery reports the reason and releases a claimed slot.
- D5 — Killed-run precedence: in the no-log branch (:118-123), `deliveryEvidence ?? skillFailureEvidence ?? killed-run text` becomes the recorded evidence, so a failed delivery on a log-less run still names its real cause.
- D6 — PostToolUseFailure keeps its real text (criterion 5): `posttool-failure-skill.ts` computes `classifySkillFailureText(extractFailureText(raw))`, records it via `recordDispatchFailure` in the agent-bound branch (existing :62 call keeps the enriched text) and passes it as `ctx.skillFailure` into `completeDispatch` in the no-agent branch. `skillFailure` overrides `failureEvidence` in `recordDispatchSkillFailure` — the actual error text is never replaced by "killed run" or a residue word. Slot release needs no new code: `finalizeDispatchRecord` releases on completion (no-agent branch), and the bound branch's SubagentStop completes the slot worker.
- D7 — Test updates wherever `completeDispatch` runs for a forked handoff dispatch: every fork transcript fixture gets a first `user` entry whose content is a valid ten-fingerprint paged prompt (the `pagedPrompt` helper). Audit list: `subagent-stop-completion.test.ts` (`writeForkTranscript`/`writeVerifiedForkTranscript`), `session-lease-replay.test.ts` (:288), `phase-advance-replays.test.ts` (:504-508), `satellite-live-replay-batch-phase.test.ts` (:220, verify), `effort-evidence.test.ts` (:334,:571 — confirm these never reach `completeDispatch`; leave untouched if so). Skills under test are `argument-kind: handoff` fixtures, so the check fires; the update is contract-correct, not a workaround.
- D8 — Deliberate-break proof (standing design): dropping the order check must turn the swapped-pages test red — the plan's verification records this mutation.
- D9 — No doc claims change: `.claude/hooks/AREA.md` gains one line under Key files for the new module; `skill-shape-contract.md` already names the fingerprint contract and needs no edit; no other agent or human doc is affected.
- D10 — Checksums: `bun .claude/hooks/scripts/generate-checksums.ts` is the last write to `.claude/hooks/` before the final commit (learned: regeneration after post-generation edits).

## Ordered checklist — waves

Wave 1 (1 unit):
1. U1 — `.claude/hooks/infrastructure/context-delivery.ts` + `.claude/hooks/tests/context-delivery.test.ts` (D1-D3). Checker and its unit cases on hand-written transcripts: good prompt, persisted marker, policy replacement, literal `!` line, missing page, swapped pages, mixed fingerprints, body mismatch, unpaged prompt, missing/corrupt/ambiguous transcripts.

Wave 2 (1 unit; needs U1's module):
2. U2 — `.claude/hooks/posttool/skill-completion.ts` + `.claude/hooks/posttool/posttool-failure-skill.ts` (D4-D6). Veto wiring, killed-run precedence, enriched failure text, `skillFailure` ctx field.

Wave 3 (1 unit; needs U2's behavior under test):
3. U3 — `.claude/hooks/tests/subagent-stop-completion.test.ts` extensions + fixture updates (D7): new tests for both PostToolUseFailure branches with slot occupancy and error-text retention, SubagentStop delivery veto (persisted transcript → `failure_evidence`, no progression), held-stop drain path, and `check-error` via an unreadable-path failure; update every fork transcript writer to prepend a paged `pagedPrompt` user entry. Audit-then-update `session-lease-replay.test.ts`, `phase-advance-replays.test.ts`, `satellite-live-replay-batch-phase.test.ts`, `effort-evidence.test.ts`.

Wave 4 (1 unit; needs all waves green):
4. U4 — `.claude/hooks/AREA.md` one line (D9), checksum regeneration last (D10), then `bun run hooks:typecheck && bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify`.

Shared test resource note: none beyond the `.temp` spec sandbox the harness already owns; units own disjoint paths per wave and ordering is by dependency, not by conflict.

## Done-criteria → proof

| # | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 good run completes as today | `bun test ./.claude/hooks/tests/context-delivery.test.ts` (good case) + existing subagent-stop fork tests green | false failure, wrong prompt pick, wrong body join | seconds | checker or transcript shape change |
| 2 detection on documented shapes | same file: persisted + policy-replacement + literal-`!` cases | misclassification vs documented host output | seconds | host shape change (context-acceptance re-records) |
| 3 reason words | same file: shell-disabled/persisted/pages-differ/incomplete cases assert the word and its named cause | wrong or missing reason word | seconds | classifier change |
| 4 gates skipped, fail-closed, bounded | `bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts` (new veto cases) | progression on failed delivery, catch-swallow, missing-transcript pass | minutes | skill-completion or SubagentStop wiring change |
| 5 failure text kept + slot released, both branches | same file (new PostToolUseFailure + occupancy assertions) | overwritten error text, leaked slot claim | minutes | posttool-failure or slot release change |
| 6 stage runs in spine | `bun run hooks:selftest` runs the new files under `.claude/hooks/tests/` | test file outside the selftest glob | minutes | test placement change |
| — regression floor | `bun run hooks:typecheck && bun run hooks:parity && bun run contracts:verify` | type drift, parity break, contract drift | minutes | any hook or schema edit |

Slow-run note: `hooks:selftest` is the longest step (minutes); per-file `bun test ./<file>` reruns are the iteration boundary — no suite restart needed mid-development beyond rerunning the changed test file.

## Acceptance criteria

Brief criteria 1-6 stand: a good ten-fingerprint paged prompt completes unchanged (criterion 1); detection matches the documented disabled-shell and persisted shapes, with no-fork cases reported through the Skill failure record (criterion 2); the four contracted reason words name their causes (criterion 3); failed delivery skips gates and progression, reports the reason, never retries, and every transcript/check failure is a failure including through the SubagentStop catch, bounded inside the 8-second hook timeout (criterion 4); pre-fork page-line failures keep the actual error text, name the allow rule or workspace trust only when the text shows it, and release a claimed batch slot through `finalizeDispatchRecord` on both PostToolUseFailure branches (criterion 5); all of it runs in `bun run hooks:selftest` on hand-written inputs (criterion 6).

## Open limitation

The two host-failure prompt shapes are documented, not recorded from a real run (leaf-review-C E8): `disableSkillShellExecution` and `bashOutputMaxChars`-below-28,000 acceptance were never run live. Detection is built to the documented shapes and the #122 intake; context-acceptance records real runs and fixes this detection in its branch if the real shapes differ. Recorded for review, not fixed here.

## Dependencies

`paged-injection` (declared `blocked-by`) provides the fingerprint format and page constants this leaf imports — already landed in this worktree. `context-acceptance` later replays real-host recordings through this stage. No ordering constraint beyond the internal waves.

## Blockers

None. `akrogon status` shows no `Missing:` lines; `readiness.yaml` grants none and none are needed — no live run and no credential is consumed in this leaf (design: no model-spend grant was approved).
