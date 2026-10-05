# Implementation report: delivery-live-check

Base: `f9fab1274` (`AKROGON_BASE`). Head: `8b3ef1e6a`. Mode: delegated, three worker units in serial waves plus a lane commit.

## Changed files and reasons

- `.claude/hooks/infrastructure/context-delivery.ts` (new, U1 `35c323d87`) — `checkContextDelivery` + `classifyDelivery`: reads the forked child's first sidechain user prompt from `agent_transcript_path`, classifies `persisted`, `shell-disabled` (policy replacement or literal `!` line), `pages-differ`, `incomplete` (missing/swapped/hash-mismatch), `transcript-unreadable`, `prompt-ambiguous`, `check-error`. Imports `PAGE_COUNT`/`FINGERPRINT_PATTERN` from `context-pages.ts` via the untyped-require precedent — no second copy of the format.
- `.claude/hooks/tests/context-delivery.test.ts` (new, U1) — 23 tests feeding real transcript files built with `paginate`.
- `.claude/hooks/tests/harness/paged-prompt.ts` (new, U2 `3942e01f6`) — `pagedPrompt`/`forkPromptEntry` built from `paginate`, independent of the checker.
- `.claude/hooks/posttool/skill-completion.ts` (U3 `b2e6fec3e`) — the check runs in `completeDispatch`, gated on `dispatch !== null && isHandoffSkill && ctx.effortEvidence?.kind === 'fork'`; failures and throws become `deliveryEvidence`, suppress verification gates and progression, outrank the killed-run text, and still finalize the record. `CompleteDispatchContext.skillFailure` added.
- `.claude/hooks/posttool/posttool-failure-skill.ts` (U3) — `classifySkillFailureText` keeps the actual error text, appending `permissions.allow` (`Bash(bun:*)`) only on permission-refusal text and workspace trust only on untrusted text; feeds both PostToolUseFailure branches and `skillFailure` on the no-agent path.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` (U2 + U4 + U3) — paged prompts in fork writers and at five stop call sites; new delivery-a..h tests (persisted veto with sub-8s bound, missing transcript, check-error, delivery-over-killed precedence, held-stop drain, slot occupancy on both failure branches, trust suffix) plus one assertion on test 2h.
- `.claude/hooks/tests/session-lease-replay.test.ts`, `phase-advance-replays.test.ts`, `effort-failures.test.ts`, `effort-evidence-reconcile.test.ts`, `dispatch-outcome.test.ts`, `.claude/skills/write-satellite-content/test/phase-close.test.ts` (U2 `3942e01f6`, U4 `16426ce0b`, U3) — paged prompt fixtures; `dispatch-outcome :266` and `effort-failures` `forkEvidence(null)` cases now expect `context-delivery transcript-unreadable` (criterion-4 contract: missing transcript is a failure, never a pass).
- `.claude/hooks/AREA.md`, `.claude/hooks/checksums.json` (`8b3ef1e6a`) — one Key-files line; checksums regenerated last.

Audited, unchanged: `satellite-live-replay-batch-phase.test.ts` (stubbed path never reaches `completeDispatch`), `effort-evidence.test.ts` (unit-level calls only), `step-commit-disposition.test.ts` and `dispatch-outcome.test.ts` non-fork calls (no `agent_id`, no fork evidence), `check-batch-lane-trace.test.ts`, `check-slot-scratch-run.test.ts` (trace-checker CLIs, not hooks), ghost/duplicate stops.

## Commands run

- `bun test ./.claude/hooks/tests/context-delivery.test.ts` — 23 pass, 0 fail (U1 worktree and lane).
- `bun test` on each changed test file — green after every unit (U2/U4 reports: subagent-stop-completion 37→45, session-lease-replay 10, phase-advance-replays 48, satellite-live-replay-batch-phase, effort-evidence 48, effort-failures 27, effort-evidence-reconcile 6, dispatch-outcome 17, step-commit-disposition 4, phase-close 4).
- `bun run hooks:typecheck` — clean.
- `bun run hooks:parity` — 17 pass, 0 fail (949ms).
- `bun run contracts:verify` — ok (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio` fixtures only).
- `bun run hooks:selftest` — 2113 pass, 0 fail, 102s (wall time, the only minutes-sized command; per-file `bun test` is the iteration boundary per plan).
- `bun .claude/hooks/scripts/generate-checksums.ts` — 266 checksums written.
- Deliberate break (plan D8): order check commented out → `swapped pages` red (`22 pass, 1 fail`); restored → 23 pass. Recorded by the U3 worker at `sa-4` transcript.

## Evidence against done-criteria

1. Good paged prompt completes as today — context-delivery good cases plus the unchanged fork tests (2b/2c/2d, 1109+ series, phase-advance) run through the check and progress normally.
2. Documented shapes — persisted marker (#122 shape), policy replacement, literal `!` line; no-fork cases flow through the Skill failure record (criterion 5 path).
3. Reason words — `shell-disabled` names `disableSkillShellExecution`, `persisted` names `bashOutputMaxChars`, `pages-differ`, `incomplete` asserted per case.
4. Gates/progression skipped, reported via `failure_evidence`, no retry; missing/unreadable/ambiguous transcript and thrown checks all record failure (check-error covered via the 'null'-line case inside `completeDispatch`, not the outer catch); veto asserted inside the 8s hook timeout.
5. Both PostToolUseFailure branches keep the actual error text with conditional allow-rule/trust suffixes; slot occupancy asserted cleared on unbound failure and on the completing stop after a bound failure.
6. The stage runs in `bun run hooks:selftest` on hand-written inputs.

## Repair entries

- check.fix (2026-10-05, merge-returned): merge's `framework:verify` exited 2 on `skills:typecheck` and five satellite/emdash test subcommands — `node_modules/markdown-it` absent in the leaf worktree (dependency drift, declared in `package.json`/`bun.lock`, present neither in leaf nor base worktree installs). No code change: `bun install --frozen-lockfile` (599 packages, 411ms) restored it. Re-run results, all exit 0: `skills:typecheck` clean; `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations`, `test:satellite-content` (256 pass) green; `test:audit-satellite-network` green after a background run (lighthouse passes exceed the 600s foreground cap; first run timed out mid-suite, second exited 0); `test:emdash-kit` green including `cold-install.test.ts` (the earlier nested-install failures disappeared with restored dependencies). Logs under `$TMPDIR/dlc-fix/`. No commits — no file changes.
- Base/head unchanged by this repair: head remains `0f2dfafcc` (B's repairs `6a998ab01`/`606ed897c`/`2241d667a`/`83638e0f6`/`cd632b790` plus rebase were already landed and verified by B: selftest 2121 pass).

## Known limitations and unverified criteria

- Host-failure shapes are documented, not recorded from real runs (plan's open limitation; context-acceptance records and fixes detection in its branch if shapes differ).
- For pinned dispatches `recordEffortEvidence` reads the transcript before the check; a non-object JSONL line there aborts through the existing warning catch before `check-error` can record — pre-existing `buildForkEvidence` fragility, unchanged by this leaf; the check-error path is exercised via an unpinned worker.
- `joinBodies` assumes exactly one host newline separating consecutive page outputs (the proven P1/P2 shape and how `paginate` emits them); a host inserting more produces `incomplete`, which is the safe verdict.
- No unverified criteria; no live run in this leaf (design: not approved).
