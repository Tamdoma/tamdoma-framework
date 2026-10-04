# Checks and acceptance: slot C

2026-10-04, HEAD 89714d0ae. Independent view. Did not read checks-A.md or B's file.

## Findings

- F1 The child's first prompt is readable at completion. A fork transcript's first line is `type: user`, `isSidechain: true`, and `message.content` is one string holding the rendered skill body with every `!` output in place. Probe transcript `...scratchpad-fcs-probe-c/289daeb2-.../subagents/agent-a456e595bf2ef8eec.jsonl`, line 0, 30,352 chars, version 2.1.289.
- F2 The completion path already receives that file. `subagentstop-skill.ts:54` reads `agent_transcript_path` and passes it to `completeDispatch` as `effortEvidence.transcriptPath` (`:84-90`). `effort-evidence.ts:120-136` already parses the fork transcript there for model, effort and host version.
- F3 The completion path already has a "this run does not count" outcome. `skill-completion.ts:101` records effort evidence, a `mismatch` sets an effort failure (`:296-303`), and progression runs only when `effortEligible` (`:150-159`). A failed run records `failure_evidence` and skips gates and progression (`:108-146`).
- F4 A slot's first prompt is not the plain build. `inject-context.ts:240-261` (`renderSlot`) prints the worker's body with the context placed inside it. A check that rebuilds and compares must rebuild the right one of two outputs.
- F5 `contracts:verify` is not inside `hooks:verify`. `package.json:164` lists `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `hooks:selftest`, `hooks:parity`, `hooks:verify-libraries`, `hooks:verify-mojibake`, `test:image-prop-wiring`. Routeless 5a says "inside hooks:verify".
- F6 Nothing runs at commit. `git config core.hooksPath` points to a Windows path that does not exist here (`D:\Code\Tamdoma\tamdoma-framework\.git\hooks`). The only workflow is `.github/workflows/release-branch.yml`. "Commit test" in the carries means `hooks:verify`, run by hand.
- F7 The injector test covers route resolution only. `hooks/tests/inject-context.test.ts` has 25 tests and none on size, pages or line length.
- F8 The failure path has a hook test for a launch failure (`subagent-stop-completion.test.ts:578`, "pre-agent launch failure closes window without progression"). It does not assert slot occupancy.
- F9 Logs already prove which subroutines ran. `validate-log-route.ts:1-16` requires one `Route:` line per log, and `skill-completion.ts:132` fails a log with residue coverage.

## Q1 The live first-prompt check

Where: inside `completeDispatch`, next to `recordEffortEvidence`, for `kind: 'fork'` only. One completion path (L3), no new hook.

How it reads: first line of `agentTranscriptPath`, `message.content` (F1).

What it compares. Three options:

- O1 Markers only: fail when the prompt holds `<persisted-output>` or a literal `!` line. Catches the issue's case. Misses a gap, a reorder and a duplicate.
- O2 Rebuild and compare full text (the delivery wording). Needs the slot/plain choice (F4), needs the route and state as they were at launch, and reads live files after the run. Any injected file the run changed gives a false failure. Unit briefs, the handoff and blueprint state all live in `.spec` and can change during a run.
- O3 Pages describe themselves. Each page line prints one short closing line with its page number and the hash and length of the full output it was cut from. The check takes the ten page bodies out of the first prompt and passes when: ten closing lines are present in order 1 to 10, all ten name the same hash, and the joined bodies have that hash. No rebuild, no read of live files, no route or state lookup, and the same code for slots and plain skills.

Recommendation: O3.

- It removes the false-failure question. The check never looks at files after launch.
- It catches one thing O2 cannot: a file that changed between page 3 and page 4. Under 4a that is the one real gap, and the ten pages then name different hashes.
- It changes the carried sentence "compares the delivered prompt to one fresh build" to "compares the delivered pages to the build each page was cut from". The purpose in delivery.md ("catches reorder, gaps and duplicates") is kept. This needs the operator's yes.

On mismatch: the run is recorded as failed with a reason word, gates and progression are skipped, and the orchestrator reports it (F3). No retry. Reason words:

- `context-shell-disabled`: no closing lines and the `!` lines are still literal. Names `disableSkillShellExecution`.
- `context-persisted`: `<persisted-output>` found. Names `bashOutputMaxChars` below 28,000 or a host ceiling change.
- `context-pages-differ`: hashes differ between pages (a source file changed during launch). Safe to rerun.
- `context-incomplete`: a page is missing, out of order, or the joined hash is wrong.

Pitfalls:

- P1 The check runs after the worker has done its work, so a broken delivery still costs one run. That is the accepted K4 shape. The pre-launch checks (handoff validation, version floor) carry the prevention.
- P2 The closing line must not be mistakable for content. Use a fixed prefix and take only the last line of each page.
- P3 The hash is over JavaScript string content, the same unit as the 28,000 limit.
- P4 Held stops (`holdPendingStop`) store `agent_transcript_path`, so the check still runs when the stop arrives before the receipt.

## Q2 Static gate

Covered by carries:

- S1 Every route and batch case under the limit, with a near-limit warning (3a).
- S2 Pages 1 to 10 joined equal one full build (delivery order contract).
- S3 No injected source line over a page (14a).
- S4 Every blueprint phase names a route (5a).
- S5 Hook test for slot release on failure (12a).

Missing:

- S6 A home. Put S1 to S3 in `inject-context.test.ts`, which `hooks:selftest` already runs. Add `contracts:verify` to `hooks:verify:core` (F5).
- S7 Skill shape: every handoff skill has exactly the ten page lines, in order 1 to 10, each the same strict call. `inject-context.ts:257` checks "exactly 1" only inside `renderSlot`, at run time. Make it a static test over all skills.
- S8 The live check's own unit test: good prompt, persisted marker, literal `!` lines, missing page, swapped pages, pages with different hashes.
- S9 What S1 walks. It must walk blueprint × phase × attached extension as well as each skill's routes, because the delivered set depends on the phase route and extension-inserted phases. Without this a new blueprint row can pass S4 and still be over.
- S10 Batch cases cannot be fully static. Unit briefs are written at run time. The static test covers the fixtures. The run-time size helper and `emitHandoffs` refusal (13a) cover the rest. Say so in the test, so nobody reads green as "all batches fit".
- S11 The near-limit number. Options: warn at 90% (252,000), or warn when a route grows over 10% since the last recorded size. Recommendation: one fixed number, 252,000, as a warning that prints the route and size. No recorded-size file to maintain.
- S12 The version floor refusal (19a) and the Direct-mode refusal (20a) need hook tests. Both are pre-launch checks with no test today.
- S13 F6: decide whether `hooks:verify` runs in the release workflow. Today a regression can reach a release branch without any run.

## Q3 Acceptance runs

All in an installed host, Claude Code, print mode with the Skill tool allowed, the way probes p9 and p10 ran. The leaf implementer runs them. The operator runs none unless noted. Pass always includes: live check passed, log has the route's `Route:` line and no residue (F9).

- A1 Fresh project, local-business blueprint, walked to the end of `data-extraction-prep`. Proves the changed route on a project with no prior state, and the permission behaviour of ten page commands under the framework's own settings and hooks. Run on 2.1.280 and on the current version. Pass: no permission prompt or denial for a page line in the transcript.
- A2 Heavy ordinary route: the largest route in the S1 report after the split (today `dev-build-astro` `analytics` is about 80,900 with four entries). Run on the D&R project copy. Pass adds: the log shows the last subroutine in the route ran. This is the late-section behaviour, proven by work done and not by a marker.
- A3 Heavy slot: one batch worker run with a batch that prep regrouped to fit. Pass adds: the assignments file shows the regroup, and each worker passes the live check.
- A4 Near the limit: a scratch fixture skill padded to about 275,000. Pass: live check passed, and the worker answers one question whose answer is in the last page. Run on 2.1.280 and current. This is the owed "near 280,000 arrives whole" proof.
- A5 Over the limit, refused before launch: the same fixture at 281,000. Pass: handoff validation refuses with `context-over-limit`, no fork starts.
- A6 Page failure after validation, on a slot skill. Validation and the page lines use the same builder, so a page failure needs a file that grows between the two. In the scratch project only, add a second PreToolUse hook after the framework's that appends to a fixture library. Pass: PostToolUseFailure fires, no SubagentStop, slot occupancy reads zero, the dispatch is recorded failed, no retry. This is the owed slot proof. No framework code changes for it.
- A7 Oversize handoff: a handoff of about 40,000 that spans two pages. Pass: live check passed and the worker uses a field from the handoff's end.
- A8 Each remaining leaf's own run (9a to 16a, 20a to 23a, 24a, 25a, 27a, 29c): one route run per changed route on a real project, same pass rule. These are leaf acceptance, listed here so the count is known.

Count: A1, A4 twice each, A2, A3, A5, A6, A7 once. Ten runs plus A8.

Cost: a full 280,000 prompt is roughly 70,000 input tokens per worker start at about 4 characters per token. That ratio is an estimate (map M17). A4 to A7 stop after one answer, so they cost about one prompt each. A1, A2 and A3 are real work runs and cost what those phases cost today plus the context that used to be lost. Record input, cache and output tokens and wall time from each transcript, before and after, as M17 asks.

## Q4 Proofs owed

- Slot occupancy back to zero: folds into A6, plus the hook test S5. F8 shows the existing test does not assert occupancy, so S5 is new work.
- Permission behaviour of ten page commands: folds into A1.
- One prompt near 280,000 arrives whole: folds into A4.

None stays separate. All three must pass before the leaves are called done, and A4 and A6 should run first, because a failure in either changes the delivery design.

## Missing forks

- M1 Live check form: O1, O2 or O3. O3 changes a carried sentence, so it needs a decision.
- M2 Mismatch outcome: fail the run (recommended, F3) or warn only.
- M3 Inline handoff skills. The check covers forks only. An inline skill's `!` output lands in the parent transcript. The destination names forked runs, so I recommend recording inline as out of scope.
- M4 Where `hooks:verify` runs (F6, S13).

## Most important

Make each page name the hash of the build it was cut from (O3). The live check then needs no rebuild, cannot fail because a file changed during the run, works the same for slots, and also catches a file that changed between two pages, which the rebuild check cannot see.
