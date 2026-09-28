# Plan: effort-dispatch-guard

Direct synthesis. `debate: no`, no positions or rebuttals. Source is brief plus locked design. No brief/design conflict found.

## Read-first

- `.claude/hooks/AREA.md`
- `.claude/workflow/AREA.md`
- `.claude/hooks/pretool/pretool-skill.ts`
- `.claude/hooks/posttool/skill-completion.ts`
- `.claude/hooks/posttool/posttool-skill.ts`
- `.claude/hooks/posttool/subagentstop-skill.ts`
- `.claude/hooks/posttool/posttool-taskstop-skill.ts`
- `.claude/hooks/infrastructure/hook-state-core.ts`
- `.claude/hooks/infrastructure/hook-state-tracking.ts`
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`
- `.claude/hooks/tests/pretool-skill.test.ts`
- `.claude/hooks/tests/subagent-stop-completion.test.ts`
- `learnings/LESSONS.md`

## Decisions

- D1: `effort-guard.ts` is pure. `evaluateDispatch` and `classifyEvidence` take values only. File and transcript reads live in callers and `effort-settings.ts` / `transcript-host.ts`.
- D2: Guard runs in `pretool-skill.ts` after `getSkillByName` plus the non-framework allow, before slot claim and before `runEnforcement`. First step in that block reconciles pending inline completions for the session, using this call's `tool_use_id` as the closing boundary.
- D3: Pin comes from frontmatter at `SkillInfo.path` via `extractFrontmatter`. Slot worker pin comes from `invocation.handoff.skill` read the same way. Missing `effort` blocks as `effort-pin-missing`.
- D4: Running version is the `version` of the assistant entry holding this call's `tool_use_id`, filtered by `session_id`. Wait up to 3 s for the entry. Not found means `unknown` and blocks as `host-version-unknown`. `claude --version` is report-only.
- D5: Evidence is classified and persisted in `completeDispatch` right after `claimDispatch`, before the killed-worker return and every other terminal branch. `finalizeDispatchRecord` still releases the slot on all branches.
- D6: Inline sync path stores `pending_inline_completions[dispatch_id]` and never calls `completeDispatch` directly. Reconcile runs at the next Skill PreToolUse and in the CLI. It uses atomic take, then classifies, appends the record, then calls `completeDispatch` once.
- D7: Effort failures are keyed per `dispatch_id` and checked in `verification-gate-failure.ts` alongside the single ordinary gate. A Skill spawn is blocked while any entry exists unless it re-runs the same skill, phase, and handoff path. Only a `verified` record for that `dispatch_id` or its re-run clears it.
- D8: Evidence and decision stores are append-only JSONL. Reconcile appends with `source: cli-reconcile` and `supersedes` set to the earlier `record_id`. It never edits earlier lines and applies deferred progression or pending inline completion exactly once.
- D9: Tests use literal-input unit tests for pure rules plus real hook processes on fixture payloads with temp hook-state files. No mocked state layer. Fixture skills carry their own pins so tests pass before `opus-effort-pins` merges.
- D10: Live proof uses a scratch consumer under `.temp/` with four runs. The check script correlates by `session_id`. Below-floor host blocking is proved by fixtures only because the host is 2.1.280 with no older binary installed.
- D11: No changes to Read, Write, Edit, or Bash matchers, no new `.claude/settings.json` hook entries, no writes to personal/project/managed settings, no pin or generator edits.

## Interfaces

- Frontmatter keys: `model`, `effort`, `batch:` marks a worker. Slot names match `isSlotSkillName` (`meta-batch-slot-<n>`).
- `EFFORT_ORDER = ['low','medium','high','xhigh','max']`, `HOST_VERSION_FLOOR = '2.1.280'`.
- Guard reasons: `host-version-below-floor | host-version-unknown | effort-override-mismatch | effort-cap-below-pin | model-not-available | slot-worker-pin-mismatch | effort-pin-missing`.
- Only `CLAUDE_CODE_EFFORT_LEVEL` counts as an effort override. Lowest readable `maxEffortLevel` applies. Unreadable sources (`--settings`, server-managed, MDM, org cap) are listed as `unknown` and never block.
- Model check: allow when the effective readable `availableModels` includes the pinned id or a resolving alias. A managed list applies alone. No readable list means allow.
- `SkillDispatch.expected_pin: { model, effort }`. `PendingSkillStop` gains `agent_transcript_path?` and `effort_level?`. `HookStateData` gains `pending_inline_completions`, `effort_failures`, `deferred_progressions`, each keyed by `dispatch_id`.
- `dispatch_id = <session_id>:<tool_use_id>`, stable from launch. `expected` is launch-time pin, never re-read frontmatter. For slot dispatch, `expected` is the worker pin.
- Fork completeness: transcript exists, every assistant entry matches `agentId` and `sessionId`, last assistant entry has `stop_reason: end_turn`. Multi-entry final responses count. No text equality against `last_assistant_message`.
- `verified` needs completeness plus every assistant entry at expected model, expected effort, and `version >= floor`, with `hook_effort_level` equal where present. Disagreement on complete evidence is `mismatch`. Missing transcript, lagging `tool_use` ending after 5 s wait, or zero assistant entries on a fork is `unverified`.
- Inline interval starts at the `tool_result` for `start_tool_use_id`, includes tool round trips, ignores user `tool_result` records, and closes at the next Skill `tool_use` or a real operator prompt (`type: user`, `isSidechain: false`, `isMeta` not true, `isCompactSummary` not true, no `tool_result` block). Closed with zero assistant entries is `no-model-request`. `lane: script` alone never implies it. Never-closed stays pending; CLI records `unverified` with `interval.end: null` and applies no completion effects.
- Evidence record in `specPath('orchestrator','effort-evidence.jsonl')`: `schema: effort-evidence/v1`, `record_id`, `dispatch_id`, `session_id`, `dispatch_kind`, `skill`, `worker`, `handoff_path`, `tool_use_id`, `agent_id`, `transcript_path`, `interval`, `expected`, `observed { models, efforts, hook_effort_level, host_versions, assistant_messages }`, `status`, `reason`, `source`, `supersedes`, `recorded_at`.
- Decision record in `specPath('orchestrator','effort-guard-decisions.jsonl')`: `schema: effort-guard-decision/v1`, `recorded_at`, `session_id`, `tool_use_id`, `skill`, `worker`, `decision`, `reason`, `detail`, `slot_claimed`.
- `effort_failures[dispatch_id] = { skill, phase, handoff_path, status: mismatch|unverified, record_id }`.
- New state helpers: `openPendingInlineCompletion`, `takePendingInlineCompletion`, `setEffortFailure`, `clearEffortFailure`, `listEffortFailures`, `putDeferredProgression`, `takeDeferredProgression`. `holdPendingStop` and `drainPendingStop` carry the new evidence fields. Ordinary `setPendingVerificationGate` / `resolveVerificationGate` stay unchanged.
- `CompleteDispatchContext` gains `effortEvidence`. Progression needs `logPath && !verificationGatesFailed && !hasHaltOrFailedEarly && effortEligible`, where `effortEligible` is true only for `verified` or `no-model-request`. `unverified` stores `deferred_progressions[dispatch_id]`; `mismatch` defers nothing.
- Block output exits 2 with the reason code and a fix line. For `host-version-below-floor` the fix line is "restart the Claude Code session".

## Acceptance criteria

- AC1: Pure guard unit tests cover every brief case 1: env override mismatch and match, lower/higher/equal caps, lowest-of-many, versions below/at/above floor, unreadable version, transcript-host attribution cases, model allow/block plus managed-overrides-user, slot/worker mismatch, missing pin, unreadable sources reported as `unknown` without blocking.
- AC2: Real-hook `pretool-skill.test.ts` exits 2 for env mismatch, lower cap fixture, below-floor transcript entry, and slot/worker mismatch; each appends a decision record with `decision: block`, reason, and `slot_claimed: false`, and leaves no `SlotDispatch`; matching pinned dispatch and non-framework skill exit 0.
- AC3: `subagent-stop-completion.test.ts` appends exactly one evidence record per run and releases the slot in every case: verified fork, multi-block verified fork, effort mismatch, missing/lagging transcript as `unverified` with deferred progression, killed worker with no log, mismatch with passing ordinary gates, early-stop drain, TaskStop derived or `unverified`.
- AC4: Inline tests prove deferred completion, multi-round-trip `verified` with one `completeDispatch`, idempotent reconcile, operator-prompt boundary, zero-assistant `no-model-request`, never-closed pending plus CLI `unverified` with `interval.end: null`, and `lane: script` with assistant entries not treated as `no-model-request`.
- AC5: Failure tests prove two concurrent failures block with both listed, unrelated success clears neither, single reconcile clears only one, and a re-run of the failed skill and phase is allowed.
- AC6: `effort-preflight.ts --transcript --session-id --tool-use-id` prints JSON with `env_override`, `caps[]`, `available_models[]`, `unreadable_sources[]`, `running_version`, `installed_version`, `floor: 2.1.280`, exits 0, and reports `unknown` without an attributable entry.
- AC7: `effort-evidence-reconcile.ts` upgrades `unverified` to `verified` in a fresh process from persisted `transcript_path`, `interval`, and launch-time `expected`, appends with `source: cli-reconcile` and `supersedes`, applies deferred work once, and survives frontmatter changed after launch.
- AC8: `check-effort-guard-live.ts --scratch-root --receipts` writes `.temp/effort-dispatch-guard/live-run.json`, exits 0, shows one verified fork and three blocks each with decision record, error `tool_result` naming the reason, and no `SlotDispatch` for that session. Raw captured input with an override does not count.
- AC9: `bun run hooks:verify`, `bun run hooks:typecheck`, and `bun run lint` pass; `hook-runtime-overhead.test.ts` and `enforcement-parity.test.ts` stay green; `.claude/settings.json` gains no Read, Write, or Bash hook entry.

## Ordered checklist

1. `.claude/hooks/infrastructure/effort-guard.ts` new pure rules, order, floor, comparator, `evaluateDispatch`, `classifyEvidence` → AC1.
2. `.claude/hooks/infrastructure/effort-settings.ts` new read-only settings and env reads plus unreadable source list → AC1, AC6.
3. `.claude/hooks/infrastructure/transcript-host.ts` new running-version lookup and inline interval boundaries with waits → AC1, AC2, AC4.
4. `.claude/hooks/infrastructure/effort-evidence.ts` new transcript resolve, completeness, record build, append → AC3, AC4, AC7.
5. `.claude/hooks/infrastructure/hook-state-core.ts` add `expected_pin`, pending-stop evidence fields, `pending_inline_completions`, `effort_failures`, `deferred_progressions` → AC3, AC4, AC5.
6. `.claude/hooks/infrastructure/hook-state-tracking.ts` carry held fields, add keyed inline/failure/deferral helpers → AC3, AC4, AC5, AC7.
7. `.claude/hooks/infrastructure/hook-state.ts` re-export new helpers → AC3, AC4, AC5.
8. `.claude/hooks/posttool/skill-completion.ts` add `effortEvidence`, classify after claim, gate progression, defer on `unverified`, keep slot release → AC3, AC4, AC5.
9. `.claude/hooks/pretool/pretool-skill.ts` reconcile pending inline first, guard before slot claim, persist launch-time expected, append decision record, exit 2 with fix line → AC2, AC4, AC8.
10. `.claude/hooks/posttool/subagentstop-skill.ts` read `agent_transcript_path` and `effort.level`, wait up to 5 s for completeness, pass evidence to `completeDispatch` and `holdPendingStop` → AC3.
11. `.claude/hooks/posttool/posttool-skill.ts` drain held evidence, replace inline `completeDispatch` with `openPendingInlineCompletion` → AC3, AC4.
12. `.claude/hooks/posttool/posttool-taskstop-skill.ts` derive `<dirname>/<session_id>/subagents/agent-<agent_id>.jsonl` and pass evidence → AC3.
13. `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` block on any effort failure, list all, allow same skill/phase/handoff re-run → AC5.
14. `.claude/hooks/scripts/effort-preflight.ts` JSON report, exit 0 → AC6.
15. `.claude/hooks/scripts/effort-evidence-reconcile.ts` no-arg fresh-process upgrade, supersede, apply deferred work once → AC7.
16. `.claude/workflow/scripts/run-effort-guard-live.ts` four scratch runs plus receipts in `.temp/effort-dispatch-guard/runs.json` → AC8.
17. `.claude/workflow/scripts/check-effort-guard-live.ts` correlate by `session_id`, write `live-run.json`, exit 0 only on full match → AC8.
18. `.claude/hooks/tests/effort-guard.test.ts` new literal-input guard cases → AC1.
19. `.claude/hooks/tests/transcript-host.test.ts` new attribution, trailing metadata, resumed-session cases → AC1.
20. `.claude/hooks/tests/effort-evidence.test.ts` new inline interval, reconcile idempotence, boundary, `no-model-request`, never-closed cases → AC4.
21. `.claude/hooks/tests/effort-failures.test.ts` or `enforcement-parity.test.ts` concurrency, unrelated success, single clear, re-run allow → AC5.
22. `.claude/hooks/tests/pretool-skill.test.ts` extend with real-hook block/allow cases and decision-record assertions → AC2.
23. `.claude/hooks/tests/subagent-stop-completion.test.ts` extend with all completion paths, one record each, slot released → AC3.
24. `.claude/hooks/tests/posttool-skill.test.ts` extend with inline deferral assertions → AC4.
25. `.claude/hooks/tests/slot-dispatch.test.ts` plus pinned slot/worker fixtures and running-version transcript → AC2.
26. `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json` update slot cases around 123-180 for pinned fixtures → AC2.
27. `.claude/hooks/checksums.json` regenerate last after all hook writes → AC9.

## Verification

- `bun test ./ .claude/hooks/tests/effort-guard.test.ts ./ .claude/hooks/tests/transcript-host.test.ts ./ .claude/hooks/tests/effort-evidence.test.ts` from repo root.
- `bun test ./.claude/hooks/tests/pretool-skill.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/slot-dispatch.test.ts` from repo root.
- `bun .claude/hooks/scripts/effort-preflight.ts --transcript <fixture> --session-id <id> --tool-use-id <id>` and assert AC6 keys.
- `bun .claude/hooks/scripts/effort-evidence-reconcile.ts` on an `unverified` fixture and assert superseding `verified` record plus once-only effects.
- `bun .claude/workflow/scripts/run-effort-guard-live.ts --scratch-root .temp/effort-dispatch-guard-live`, then `bun .claude/workflow/scripts/check-effort-guard-live.ts --scratch-root .temp/effort-dispatch-guard-live --receipts .temp/effort-dispatch-guard/runs.json`.
- `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run lint`.
- `git diff -- .claude/settings.json` shows no new Read, Write, or Bash hook entry.
- Use `./`-prefixed test paths. Never run real hooks against the checkout cwd. Regenerate checksums after the final hook-tree write.

## Open limitation

Unreadable effort sources (`--settings`, server-managed settings, MDM, org cap) are reported but never block, so the guard enforces only readable caps and the env override.

## Dependencies

Merge prerequisite: `opus-effort-pins`. Build and fixture tests stay independent because fixtures carry their own pins. Do not merge or release this leaf before that leaf lands or every unpinned slot dispatch blocks with `effort-pin-missing`.

## Credentials

None. The design names no secret variables and no human prerequisite beyond the operator's logged-in `claude` CLI at 2.1.280 for the live run.

## Docs

No agent or human doc is affected.

## Implementation notes (2026-09-23)

- Pin-less dispatches persist an `unverified` evidence record but are not enforcement-gated: they progress normally. Refines D5. Reason: pretool already blocks `effort-pin-missing` at launch, so completion only sees pin-less dispatches from pre-guard launches or legacy tests; gating them would break existing completion behavior that the plan requires to stay green (AC9). All real skills carry pins since `opus-effort-pins` merged at base. REVISED in check.fix round 1: positional skills also carry launch-time pins after the repair (posttool/bind frontmatter read, see below); pin-less at completion now truly means only pre-guard launches or legacy tests.
- The progression `if (logPath && !verificationGatesFailed && !hasHaltOrFailedEarly)` line keeps its literal shape with `effortEligible` nested inside. Refines D5. Reason: `verification-gates.test.ts` source-greps the literal line.
- The pretool guard skips entirely when stdin lacks `session_id`, `tool_use_id`, or `transcript_path`. Refines D2. Reason: the `host-version-unknown` block applies when attribution was attempted against a readable transcript and the entry was not found; with no attribution fields the guard cannot run. Production stdin always carries them, so only legacy and test inputs hit the skip. The plan checklist updates only slot fixtures (step 26), so skipping preserves AC9 for all other baseline cases.

## Repair notes (check.fix round 1, 2026-09-23)

- Review-B F1: the effort-failure re-run match normalizes only the invocation handoff path while the stored path keeps its raw leading-slash form, so exact re-runs block. Repair normalizes both sides. Refines D7. No criteria change; AC5 gains a leading-slash regression case.
- Review-A F1: positional skills had no launch-time pin at completion (inline: no record at all; forked: unguarded `unverified`). Repair reads the frontmatter pin at posttool deferral and at fork bind, treating those reads as launch-time (seconds after pretool, never re-read at reconcile). Refines D5/D6. No criteria change; AC3/AC4 gain positional cases.
- Review-A N2 intent confirmed: launch failures record guarded `unverified` and block until re-run, consistent with "unverified never a pass". No change.
- Review-B N1 declined: allow records only for dispatches that proceed past the guard is the better semantic; no AC requires records for other-gate blocks. No change.
