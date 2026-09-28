# Plan: batch-lane-trace (synthesis, slot B, debate off)

Direct synthesis from brief + locked design. No positions or rebuttals exist (`debate: no`).
Both blockers merged at HEAD (`batch-lane-module`, `gate-repairs` in `d45be55`): no ordering dependency.

Brief vs design: no conflict found. Design "Session trace module" is the contract for brief criterion 6.

Credentials: none. Design names no env variable; brief Needs is subscription-only, no API key or env value. No credential check to run.

## Read-first

- `.claude/workflow/scripts/run-slot-scratch.ts`, `check-slot-scratch-run.ts`, `shared-utils.ts`
- `.claude/workflow/scripts/run-effort-guard-live.ts` (fixture-consumer build pattern), `check-effort-guard-live.ts` (checker pattern)
- `.claude/skills/_shared/scripts/batch-lane.ts`, `repairs-envelope.ts`, `gate-repairs.ts`
- `.claude/skills/write-content/SKILL.md`, `subroutines/prep/extract-unit-specs.md`, `subroutines/prep/init-manifest.md`, `subroutines/finalize/sync-manifest.md`
- `.claude/skills/write-batch/SKILL.md`, `.claude/skills/meta-batch-slot-1/SKILL.md`
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts`, `subroutines/validation/run-content-quality.md`
- `.claude/skills/_shared/constants/meta-jargon-prohibitions.json`, `.claude/skills/_shared/constants/batch-slot-pool.json`
- `.claude/workflow/orchestrator/parallel.md` (round dispatch protocol, repair lane)
- `.claude/hooks/tests/check-slot-scratch-run.test.ts` (checker-test pattern), `.claude/hooks/tests/batch-scripts.test.ts`
- `issues/chart/batch-and-bash-lane/CHART.md`, `docs/reference-index.md`, `learnings/LESSONS.md`
- `.claude/hooks/posttool/dispatch-costs.ts` (capture-file naming behind `TAMDOMA_CAPTURE_HOOK_STDIN=1`)

Lessons applied: fork-concurrency distinct names launch together (2026-09-18); handoff `log_path` needs `YYYY-MM-DD-` prefix (2026-09-19); `bun test ./` prefix and `--isolate` as authoritative (2026-09-13, 2026-09-26); leaf artifacts to the authoritative checkout `issues/` tree (2026-09-13); no hardcoded foreign leaf paths, output dirs from flags (2026-09-23); surgical checksum update for the new test file only (2026-09-26); each plan-named fixture case grepped in its file (2026-09-18); design amendment coverage (2026-09-26, the Session trace module section is covered by D1).

## Concrete scenario

Trace seeds an 8 services x 5 locations matrix (40 `service-page`/`location-page` units, no person names, no `voice.vocabulary.use` exemptions). Real prep yields 5 batches of 8. One launcher session dispatches `meta-batch-slot-1..5` in a single message; all five write concurrently. Finalize syncs the manifest. Clean gate passes on all 40 files. The script appends `Our SERP results speak for themselves.` to unit `trace-svc01-loc1`, records before/after sha256. Mutated gate fails naming only that unit. `batch-lane.ts repair` emits one handoff holding only that unit. One slot-1 repair dispatch fixes it. Rerun gate passes. Checker exits 0 on the receipt.

## Decisions

- D1: `lib/session-trace.ts` carries the design interfaces verbatim (`SkillLaunch`, `SkillDispatchRecord`, `SessionRecord`, `launchSkillSession`, `TierCheck`, `checkChildTier`, `GateRecord`, `TraceReceipt<E>`). `launchSkillSession` runs one `claude -p` session with hook capture on and collects every Skill dispatch for its `session_id` (pretool capture for dispatch identity, `subagentstop-<agentId>` capture for the child transcript; timestamps from capture-file mtimes). `run-slot-scratch.ts` delegates its launch to it, asserts exactly one dispatch for its slot, and keeps its receipt shape, CLI and behavior. `check-slot-scratch-run.ts` delegates transcript/tier checks to `checkChildTier` with the existing failure strings and keeps its contrasting-session check, CLI and artifact.
- D2: Consumer is a fresh git-inited fixture repo at `.temp/batch-lane-trace/<run-id>/consumer/` (`<run-id>` = `<head7>-<timestamp>`), copied from the clean HEAD (`.claude/`, `integrations/`, `.spec` seeds with `!` injector lines rewritten to the consumer). Git-init anchors `batch-lane.ts` REPO, hooks and `resolveRepoPathField` at the consumer. The trace refuses a dirty tree first, so the copy equals the committed HEAD. The consumer is kept after the run as evidence; the receipt records `source_revision` plus sha256 of every bound artifact.
- D3: 40 seeded units via script-generated prep inputs (IA, business data, meta-mapping, wireframes, pre-computed word targets, entity vectors, research stub; no WebSearch at trace time). Real prep runs as one `write-content` route-`prep` session. Post-prep assertion: assignments hold exactly 5 batches, else the run fails with evidence. `batch-lane.ts create` is the partition boundary guard.
- D4: Four launcher sessions through `launchSkillSession` on the subscription with contrasting host tier (`--model sonnet --effort high`, the `run-slot-scratch` precedent): prep (1 dispatch), execution (5 slot dispatches in one message), finalize (1 dispatch), repair (1 dispatch on lowest free slot). Three gate runs are direct in-consumer `bun` invocations of `content-quality-core.runContentQuality` with real gate handoffs (script-backed-gate precedent from gate-repairs C8); repairs envelopes come from the core's built-in gate-repairs adapter. Per-session timeout 1800s, loud fail on timeout.
- D5: Slot overlap is measured, not claimed: `dispatched_at` = pretool capture mtime, `stopped_at` = subagentstop capture mtime (ISO, source noted in receipt). Overlap holds when `max(dispatched_at) < min(stopped_at)` across all five slot events.
- D6: Mutation is one documented body line containing prohibited term `SERP` appended to one unit after the clean baseline passes; `before_sha256`/`after_sha256` recorded. Repair goes through the gate's `repairs.json` via `batch-lane.ts repair` with the failing run's own gate handoff, then one slot dispatch. Rerun must accept.
- D7: Receipt is `TraceReceipt<BatchLaneTraceExtension>` (extension below). `pinned_tier` is captured at trace time from slot skill frontmatter. The checker requires: revision equals live HEAD; five-slot overlap; every manifest unit covered exactly once across initial-round handoffs; clean gate accepted; failing gate names only the mutated unit; repair handoff holds only that unit; rerun accepted; every dispatch transcript at the pinned tier; every recorded sha256 matches on re-read; slot-dispatch handoffs name `skill: write-batch`.
- D8: Checker CLI `check-batch-lane-trace.ts --receipt <path>`, exit 0/1. Package script `trace:check-batch-lane` runs it. Fixture tests in `.claude/hooks/tests/check-batch-lane-trace.test.ts`: 1 passing plus 11 negative (unrelated transcript; model mismatch; effort mismatch; non-overlapping slots; duplicate unit; missing unit; repair naming a second unit; stale gate evidence; gate passed after mutation; artifact changed after capture; revision mismatch). The live trace stays out of `framework:verify:core`; the fixture tests ride `hooks:selftest`. Checksum entry added surgically for the new test file only.
- D9: All trace-authored handoffs (prep, finalize, three gates) use date-prefixed `log_path` values; batch/repair handoffs inherit them from `batch-lane.ts`.
- D10: No agent or human doc is affected: no doc claims slot-scratch internals (grep verified), lane contracts are unchanged, and the trace is evidence, not a contract change.

## Needed interfaces

Session-trace module: verbatim design block (D1). New extension, defined here:

```ts
export interface BatchLaneTraceExtension {
  workspace: string;
  manifest_path: string;
  assignments_path: string;
  units: string[];
  batches: { batch_id: string; handoff_path: string; unit_ids: string[]; slot: string }[];
  slot_events: { slot: string; session_id: string; agent_id: string; dispatched_at: string; stopped_at: string }[];
  overlap: { overlap_start: string; overlap_end: string };
  pinned_tier: { model: string; effort: string; source: string };
  mutation: { unit_id: string; path: string; description: string; before_sha256: string; after_sha256: string };
  repair_handoff_path: string;
  artifact_sha256: Record<string, string>;
}
```

Trace CLI: `run-batch-lane-trace.ts [--scratch-root <dir>] [--out-dir <dir>]` (defaults under `.temp/batch-lane-trace/`); refuses dirty tree (exit 2); writes `<out-dir>/<run-id>/trace-receipt.json`; prints receipt path plus pass/fail summary. Checker CLI per D8.

## Acceptance criteria (checked before tests are derived)

- C1: dirty tree refused; consumer built from committed HEAD; 40-unit workspace seeded; exactly 5 prep batches.
- C2: real prep, writers, finalize, clean gate; one documented mutation with hashes; real failing gate; no forced verdict, no mocked gate.
- C3: every session via `claude -p` through `launchSkillSession`.
- C4: receipt binds sessions, tool-use/agent identities, child transcripts, handoffs, logs, gate artifacts, source revision; overlap derived from events.
- C5: checker exit 0 only on the D7 condition set.
- C6: shared helper owns launch and tier capture; both slot-scratch scripts keep CLI/behavior with passing tests; module path/exports exist; receipt is `TraceReceipt<E>` with overlap events in `extension`.
- C7: every negative fixture exits non-zero.
- C8: one live run at final HEAD; receipt path plus checker output in the implementation report.
- C9: `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Ordered checklist

1. `.claude/workflow/scripts/lib/session-trace.ts` (new, C6): verbatim design exports; capture collection with per-agent stop wait and timeout failure.
2. `.claude/workflow/scripts/run-slot-scratch.ts` (refactor, C6): delegate launch; same argv prompt shape, receipt, CLI.
3. `.claude/workflow/scripts/check-slot-scratch-run.ts` (refactor, C6): delegate to `checkChildTier`; same CLI, artifact, failure strings.
4. Run existing `check-slot-scratch-run.test.ts` plus `batch-scripts.test.ts` green (C6).
5. `.claude/workflow/scripts/run-batch-lane-trace.ts` (new, C1-C4): dirty refusal; consumer build; seed generation; prep session; `create`; 5-slot session; finalize session; clean gate; mutation; mutated gate; `repair`; repair session; rerun gate; receipt write.
6. `.claude/workflow/scripts/check-batch-lane-trace.ts` (new, C5, C7): D7 condition set; `--receipt`; exit 0/1; machine-readable result on stdout.
7. `.claude/hooks/tests/check-batch-lane-trace.test.ts` (new, C5, C7): 1 pass + 11 negative fixtures, each asserting its exit code and failure name; run via `bun test ./` path form.
8. `.claude/hooks/checksums.json` (one surgical entry for the new test file, C9).
9. `package.json` script `trace:check-batch-lane` (owned plumbing).
10. Live run at final HEAD; record receipt path plus checker output in the implementation report (C8).
11. `bun run hooks:typecheck` and `bun run hooks:verify` pass (C9).
12. Docs: no agent or human doc affected (D10).

## Concrete verification

- `bun .claude/workflow/scripts/run-batch-lane-trace.ts` then `bun .claude/workflow/scripts/check-batch-lane-trace.ts --receipt <receipt>` exits 0.
- `bun run trace:check-batch-lane -- --receipt <receipt>` exits 0.
- `bun test ./.claude/hooks/tests/check-batch-lane-trace.test.ts` green; `bun test ./.claude/hooks/tests/check-slot-scratch-run.test.ts` green.
- `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- `git status --porcelain` clean except intended files; `git grep -n "batch-lane-trace" -- .claude/workflow/scripts/` shows only the trace's own scripts.

## Implementation notes (2026-09-26)

- Trial runs (refines D2/C8): the trace refuses a dirty tree, so the trace worker validates via `wip:` commits on the leaf branch before each trial run; B runs the final recorded run at the final HEAD after the last code commit.
- Trace script structure (refines checklist 5): seed generation, overlap computation and hashing live in exported pure helpers so the worker can verify them with `bun -e` without launching sessions.
- Long commands (refines checklist 10): tool timeouts sit below trace runtime, so live runs go to background with output to a log file and polling, never a blocking foreground call.
- `checkChildTier` failure strings stay verbatim (`unrelated-child`, `no-assistant-requests`, `effort-missing`, `model-mismatch`, `effort-mismatch`) so existing tests pass unchanged (refines D1).
- The checker resolves the live HEAD with `git rev-parse HEAD` in `defaultRoot()` (refines D7).
- Authorized scope addition (2026-09-26, brief-3 mismatch): trial runs proved SubagentStop fires before PostToolUse on forked Skill calls, so the early-stop drain in `posttool-skill.ts` completes the dispatch before the child transcript flushes, records `unverified`, poisons hook state and blocks the remaining pooled slots. Brief-4 authorizes the minimal root-cause fix (shared fork-completion wait on the drain path, one regression test, surgical checksums) under operator Q6. No D-decision changed.
- Plan deviation recorded for review (2026-09-26, brief-3 mismatch): D4's single 5-dispatch execution session cannot produce measurable overlap on this host: B-verified pretool evidence from run d8ba21d shows `claude -p` 2.1.280 executes one turn's five Skill calls sequentially (20:19:15/20:22:15/20:25:22/20:28:34/20:31:28, results embedded in receipts). Redefining timestamps was rejected as claiming unmeasured overlap. Brief-5 authorizes five concurrent single-slot launcher sessions instead: genuine simultaneity, honest hook-mtime overlap, unchanged receipt shape and checker. Cost: session-scoped slot claiming is trivially contention-free across sessions, so the pool-contention path is not exercised; pins, render mode, coverage and overlap are.
- Repair round 1 (2026-09-26, review-B F1): C4 binding was incomplete (no logs or gate reports in `artifact_sha256`). Brief-6 repairs the trace script's artifact assembly (bind worker/gate logs, all reports, clean/rerun gate handoffs; fail loudly on missing artifacts; raw-buffer hashing), folds same-file nits (env scrub at startup, session-label comments) plus the test-file header count with surgical checksum, and re-runs the live trace at the new HEAD. No checker or lib change; no criterion weakened.

## Open limitation

This trace proves the write-content lane only; `dev-extract-batch` and `design-variant-batch` share the module but get no live run here. Receipt paths are absolute, so the checker verifies on the run machine. Writer output varies by run: the seeds are tuned so the recorded run's clean baseline passes, not guaranteed on every future re-run.
