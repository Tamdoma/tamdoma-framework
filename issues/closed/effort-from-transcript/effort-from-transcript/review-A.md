# check.review — slot A

Base: `01569d27e7` → reviewed head: `d1de88893` (test commit `fbfc5de729` red-first).
Verification evidence: `akrogon verify` green on `d1de8889` (report.md); criterion proofs re-run green in `check-effort-*` logs.

## Verdict: fix

## F1 — Fixture projection leaks real client output through `toolUseResult`

- **Source**: `capture-projection.ts` blanks `message.content` but not `toolUseResult`, and `buffalo-taskstop.jsonl` was committed as generated.
- **Evidence**: `.claude/hooks/tests/fixtures/effort-from-transcript/buffalo-taskstop.jsonl` line 171 carries `toolUseResult` = a full client sitemap dump (`about-us`, `bed-bugs__niagara-falls-ny`, `commercial-pest-control__government-buildings`, `locations__buffalo-ny__amherst` …); line 31 carries internal command output (`-rw-r--r-- 1 ivan ivan 5531952 … .md.render-coverage.json` + traceback); line 173 carries a raw hook error (`PreToolUse:Write hook error: … Malformed structured logs path`). Every other text field in the file is `[blanked]` — these three escaped the pass.
- **Consequence today**: client-identifying sitemap data (the leaf's whole point was keeping that record's content out of the repo) and internal host output are committed to a shared repo, contradicting the fixture's own README ("all text blanked").
- **Hits**: leaf scope — the projection exists only to replay record `8e7cf6e0` without shipping client text; criterion 1's fixture.
- **Repair direction**: blank `toolUseResult` string payloads in `capture-projection.ts` (keep `toolUseResult.success` — `joinBodies`/`checkContextDelivery` and the handback-tail read need it), then re-record via the README's capture command (source transcript still on this host). No hand-patching, per README.

## N1 — Unclaimed live-dispatch drain writes a second verified record

`applyDeferredProgression` passes `effortEvidence: input` when the live record is unclaimed, so `recordEffortEvidence` appends a duplicate `verified` record on top of the reconciler's `cli-reconcile` append (test asserts 3 records). Harmless: readers take the last per `dispatch_id`, both are verified and agree. Would promote to Fix if a consumer ever treats record count as identity.

## Docs/index

No docs or index file names `hook_effort_level`, `effort.level`, `EFFORT_UNVERIFIED` or `EFFORT_MISMATCH` (grep on `docs/` and `.claude/skills/` returns nothing); no documented behavior changed.

## Notes judged OK

- `clearEffortFailure` fact deletion reproduces `effortProblemId`'s `hardBreakKey('effort', phase, dispatchId, skill+' '+phase)` derivation exactly (writeHardBreakFact vs delete at `hook-state-tracking.ts:2249`).
- `EFFORT_MISMATCH` ordering: positional arm nests mismatch inside `!effortEligible`; `effortEligible` is false only on unverified/mismatch, so the ternary is unambiguous.
- `replayDeferred` consumes the deferred entry before the completer; a later block (delivery, gates, log) is the dispatch record's own failure path, not the deferral's — consistent with `GATE_UNRUN` re-store in reconcile.
- Deleted `effort_failure` gate-block tests: removal cites the deleted rule branch (leaf criterion 4); `effortFailureRerunMatch`/`clearMatchingEffortFailures` coverage survives in `record-less pending rerun` / `verified deferred rebuild` tests.
- `test-reconcile-worker` fixture gained `context: fork` — without it `isInlineSkill` routed the seeded fork deferral around `replayDeferred` (the route under test).
- No `learnings/LESSONS.md` lines touched; no AREA.md in the diff.
