# Brief-5: concurrent batch launchers (cap 4)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-5.md`.

## 1. Goal

Cut content-writing wall time (~85 min for 14 sequential batches) by
dispatching batch slot sessions concurrently, cap 4, without breaking
the session lease, receipt shape, or advance checks (operator request;
plan D4/N11 context).

## 2. Numbered acceptance criteria

- AC1: handoffs run in chunks of at most 4 concurrent launchers (chunk 1
  = first 4, awaited as a group, then chunk 2, ...). Proven by an
  injected-stub test: 6 fake handoffs observe max concurrency exactly 4
  then 2. No real `claude` sessions in tests, ever.
- AC2: `sessions[]` is recorded in handoff/slot order regardless of
  completion order (deterministic receipt). Test with out-of-order
  stub completions.
- AC3: failure handling is all-settle-then-throw: one launcher failing
  does not orphan the rest (in-flight launches are awaited to settle,
  bounded by their own timeouts), then the first error throws and no
  further chunk starts. Test asserts the join + the throw.
- AC4: the lease is released between dispatches: launch slot i, wait for
  its pretool capture (bounded wait, clear timeout error), release,
  launch next. Test with stub watcher/releaser asserts the
  launch→watch→release order per slot and no overlapping undispatched
  launchers.
- AC5: `launchSkillSession` behavior is byte-identical for existing
  callers (existing tests green); the new async export is covered by
  the new tests.
- AC6: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/workflow/scripts/lib/session-trace.ts` (full: `launchSkillSession`,
  capture collection, timeouts) — the file to split.
- `.claude/workflow/scripts/run-satellite-live-replay.ts`: `runBatchPhase`
  (~line 524), `releaseLease`, `launchChecked`, `readPinnedTier`
  (~line 242), `slotPoolSize` (~line 257).
- `.claude/hooks/infrastructure/session-lease.ts`: `withLeaseAdmission`
  (take-or-refuse, no waiting), `isLeaseScoped` (slot skills take the
  lease); `.claude/workflow/scripts/release-session-lease.ts` (exit 0
  whether held or not).
- `.claude/hooks/tests/check-satellite-live-replay.test.ts` (test style
  for this leaf's area).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. `.claude/workflow/scripts/lib/session-trace.ts`: split
   `launchSkillSession` into an async spawn plus collection. Add ONE
   export, e.g. `launchSkillSessionAsync(launch: SkillLaunch):
   Promise<{ done: Promise<SessionRecord> }>` (spawn returns at once;
   `done` resolves with the record using the existing run+collect
   logic unchanged); reimplement `launchSkillSession` as
   `await (await launchSkillSessionAsync(launch)).done`. No behavior
   change for existing callers (AC5). `SkillLaunch` is
   `{consumer, prompt, model, effort}`; `SessionRecord` keeps
   `{argv, cwd, session_id, dispatches}`.
2. `run-satellite-live-replay.ts` `runBatchPhase`: chunked concurrent
   launches (cap 4). Slot assignment keeps cycling `slot-1..poolSize`
   by handoff index (N12, unchanged); concurrency cap is independent.
   Per-slot flow inside a chunk: async launch → wait for that
   launcher's pretool capture under
   `<consumer>/.temp/hook-capture/pretool-*.json` (bounded ~120s,
   clear error naming the slot) → `releaseLease` → next launch.
   After a chunk settles, push records in slot order, then run the
   existing dispatch verification + single `completed` + advance
   unchanged. Failure: await the in-flight chunk to settle, then
   throw the first error without starting another chunk.
   Injection seams for tests: optional params object on an extracted
   `runBatchChunk`-style helper (or on `runBatchPhase` itself)
   carrying `launch`, `watchDispatch`, `release` callables defaulting
   to the real implementations.
3. `.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts`
   (new `bun:test`): AC1-AC4 with stubbed launcher/watcher/releaser
   (no sessions, no sleeps over ~50ms fakes). Nothing else.

## 5. Do-not, reasons and exceptions

- Do not run real `claude -p` sessions (subscription spend belongs to
  B's labelled run only). No exception.
- Do not change the receipt shape, `PhaseEvent` semantics (N4: one
  `completed` per phase), the checker, manifest handling, or
  `advanceChecked` (acceptance compares verbatim). Exception: none.
- Do not change `launchSkillSession` behavior (batch-lane-trace's
  module; other leaves call it). The split must be behavior-identical
  plus one additive export. Exception: return a mismatch with
  evidence; only a revised brief from B authorizes more.
- Do not widen scope to research/prep/repair/review launchers (single
  sessions; nothing to parallelize) or to overlapping-chunk
  scheduling (chunks are deliberate: simple, reviewable, 4x on the
  long pole). Exception: a revised brief from B.
- Restated: stub-tested concurrency only; receipt, checker, and
  advance paths stay byte-compatible; session-trace gains one export
  with identical existing behavior. Only a revised brief from B
  authorizes a scope or interface change.

## 6. Ordered steps

1. Read section-3 files; record current launch/collect boundaries. (AC5 support)
2. Write the new test file first with stubbed seams; run red (helper
   + export missing). (AC1-AC4 red)
3. Split session-trace (new export + thin wrapper); existing tests
   stay green. (AC5 green)
4. Rewrite `runBatchPhase` chunking + seams; new tests green one
   criterion at a time. (AC1-AC4 green)
5. `bun run hooks:typecheck`-cleanliness for touched files is B's
   full-suite step; run it once as a courtesy if fast, else leave it.
6. Section-7 command; paste results.

Advisory size: 3 files, under 20 turns. Work clearly beyond it returns
a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=e03b5ac4e3a6d132ea6d7a6a070f9674013c6786
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted `bun test ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts`
for red/green evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC6 hold with pasted red then green test output, the
concurrency/order/failure/release evidence, and a passing section-7
run. No end-to-end artifact is owed by this brief. Limitations and
unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
