# Slot B leaf review

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4f91ef10-305a-44df-ae84-485298d68c62/scratchpad/handoff/busy-seat-evidence/`. CHART.md and fork references are under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/busy-seat-evidence/`. Other source paths are relative to `/home/ivan/Work/infra/akrogon/` unless stated otherwise. Reviewed read-only on 2026-10-02, starting with INTAKE.md and the live surfaces before CHART.md and the forks.

## Disagreements

### B1. The parser contract misses the incident's Pi tools

**Files:** `log-tail/brief.md:6-7,15-16`; `log-tail/design.md:43`.

**Evidence:** In `~/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-emdash-launch--/2026-10-01T10-40-07-084Z_01a0f70c-cfac-7437-a9a0-f4ec47260613.jsonl:8`, the shell call is `bash` with `arguments.command`, not `exec`. The incident contains 531 such calls. At line 422, a `bash` result has `isError: false` but `details.capture.termination: {kind: "exit", exitCode: 1}`. Lines 684 and 686 similarly record exit 143 and 2. Native edits use `arguments.path` and `arguments.edits`, as at line 461. The draft specifies wrapped `exec` for Pi shell targets and exit status, so following it loses the incident's commands and can label failures `ok`.

**Proposed change:** Specify native Pi `bash` command extraction and the recorded termination field alongside wrapped `exec`. Include an unmodified incident recording, with capture provenance, in the parser's acceptance evidence. Test a native non-zero exit with `isError: false`, native reads/edits, and the newer wrapped format. This is evidence coverage for the reported incident, not a request for general historical compatibility.

### B2. One wrapped call is not one shell operation or one completed process

**Files:** `log-tail/brief.md:4-7,9`; `log-tail/design.md:42-43`.

**Evidence:** The live Codex log `~/.codex/sessions/2026/10/02/rollout-2026-10-02T12-45-55-01a0fc38-7cb2-7f31-8388-738b9b09bf4b.jsonl:18` wraps three commands in one `exec` using `Promise.allSettled`. Its line 460 has several output blocks with different outcomes, including an exit 1 and a returned `session_id` without an exit code. Line 466 uses `write_stdin` to collect later results. This review's own Codex log also pairs two shell commands with one outer call. Thus `output[1].text` is not necessarily the only result, and a matching outer result does not prove that its child command finished. Commands can also be expressions or variables rather than a literal `cmd` value.

**Proposed change:** Define how multiple operations and output blocks are represented and associated, including asynchronous continuations. A pending child must remain visibly pending even after the outer tool returns. Never execute log source to recover arguments. For source that cannot be associated reliably, expose that uncertainty instead of guessing a command or reporting `ok`. Add recorded batched and pending-command cases, not only four isolated `false`/`echo` calls. If the selected one-line interface cannot carry these cases, settle that interface before handoff.

### B3. The summary removes evidence the unchanged loop rule needs

**Files:** `log-tail/brief.md:5-8`; `log-tail/design.md:42`; `busy-rule-log/brief.md:6`.

**Evidence:** The incident's edits at lines 461, 485 and 487 target the same `launch-core.ts`, with different `oldText`/`newText` changes. Their results at lines 462 and 488 both start with the same successful replacement message. The draft prints the path and success line but none of the change, making different edits indistinguishable and an edit-undo cycle unobservable. Six distinct incident shell commands also share the same first 120 characters, including commands at lines 125, 883 and 887. The live Busy rule at `skills/watch-issues/SKILL.md:40` requires the same command or edit with the same result, or an edit-undo cycle. Shortened text does not establish that identity.

**Proposed change:** Preserve compact identities for the complete command and edit before/after values alongside the readable excerpt, and mark shortened text. Define an error excerpt that exposes the actual failure rather than merely an output envelope or an unrelated first line. Add cases proving that different commands sharing a prefix remain distinguishable and that an edit followed by its inverse retains that evidence. Keep loop judgment with the watch agent.

### B4. Reading an actively appended log has no defined failure behavior

**Files:** `log-tail/brief.md:9,17`; `log-tail/design.md:42`; `busy-rule-log/brief.md:6`.

**Evidence:** `herdr agent list` identified `wA:pCB` as working while its Claude JSONL was being appended during this review. `herdr agent read wA:pCB --lines 80` returned `agent_not_idle`, confirming that the proposed consumer targets active sessions. The contract handles an unmatched call and an unknown format but does not distinguish an unfinished final JSONL record from a corrupt completed record. It also defines no watch behavior when a path existed during observe but cannot be read afterwards, or the summarizer fails. The fork's `log-reading.md:31` makes a missing log a per-seat gap, not a reason to lose the whole fire.

**Proposed change:** Define a snapshot read: process complete records, leave an unterminated final fragment for the next fire, and report malformed completed records with path and line. Specify the per-seat unavailable/error outcome in the Busy rule, with the chosen visible context and an evidence-gap report. A read or parse failure alone must not justify steering, and other seats must still be judged. Add tests for a partial final record, completed corruption, and a file disappearing between observe and consumption. No wait, clock, or retry loop is needed.

### B5. The recorded herdr fixture and temporary HOME requirements conflict for Pi

**Files:** `seat-log-path/brief.md:15`; `seat-log-path/design.md:38,42`.

**Evidence:** The live herdr list contains real pane IDs, CWDs and session IDs. The fork's Pi probe at `forks/busy-evidence.md:23` returned an absolute path beneath the real `~/.pi/agent/sessions/`, and deleted that session directory afterwards. Changing HOME relocates Claude/Codex lookup, but cannot relocate a Pi `kind: path` value. The draft requires replaying recorded JSON without hand-patching it while also proving an existing Pi log through a temporary HOME. It leaves the implementer to create files at recorded machine paths, alter the recording, or invent an unspecified test seam.

**Proposed change:** Separate the immutable recorded-response schema proof from deterministic filesystem/path-resolution cases using typed local inputs and temporary files. State that distinction in the criterion and design. The positive Pi case must prove use of the supplied path while keeping all test filesystem access inside its temporary tree. Do not require edits to raw outside recordings or recreation of their original session directories.

### B6. The chain has no named spine or complete test-discovery contract

**Files:** `CHART.md:3-13`; `log-tail/brief.md:9`; `log-tail/design.md:41`; `busy-rule-log/brief.md:14`.

**Evidence:** `seat-log-path` produces the path consumed by the real `log-tail` script in the proposed join test. `/home/ivan/.claude/skills/chart-issues/assets/shapes.md:172` requires a named spine command, stage table and stage integration criteria for such a chain. The chart has none. The current `skills/watch-issues/package.json:13` runs only `scripts/observe.test.ts`. The log-tail leaf owns changing that command to cover its new test, while busy-rule-log owns a later join test but excludes package.json. A script listing only the two producer files would meet log-tail's wording and omit the consumer test.

**Proposed change:** Name `bun test scripts` in `skills/watch-issues` as the suite command, record the real observe and log-tail stages and their recorded outside inputs, and make log-tail set package `test` to discover the whole scripts suite. Require busy-rule-log's join test in that suite, with actual producer invocations and independent expected results. Identify SKILL.md as the loop-rule owner. The join proves wiring, not the watch agent's judgment or steering reliability.

### B7. Subpackage typechecking is not the registered blocking typecheck

**Files:** `seat-log-path/brief.md:16`; `log-tail/brief.md:18`.

**Evidence:** Read-only `akrogon config` at the registered akrogon root reports blocking `typecheck: bun run typecheck`. Root `tsconfig.json:6` includes only `src/**/*.ts` and `tests/**/*.ts`. The skill's separate tsconfig includes `scripts/*.ts`. Therefore the root check does not typecheck the changed skill scripts. The criteria require the same command text at a different CWD without naming how that check becomes part of blocking validation. Shapes lines 132 and 170 require a blocking command or a leaf-owned test.

**Proposed change:** Give the skill typecheck a leaf-owned executable test invoked by the existing blocking test suite, or explicitly arrange a blocking check for the subpackage with an accepted owner. Name its CWD and the scripts property it proves. Do not count the root typecheck as evidence for these scripts or leave configuration work ownerless.

## Accepted parts

- `ISSUE.md` and all three `state.yaml` files: no disagreement.
- The Taken answers, no-clock locks, retained notifier, leaf split, dependency direction and log-tail's summarization-only role: no disagreement.
- `seat-log-path`'s production mapping and missing-session behavior, apart from B5's test contract: no disagreement.
- `busy-rule-log`'s primary log evidence, secondary visible screen, and unchanged action limits: no disagreement, subject to the evidence and failure cases above.
