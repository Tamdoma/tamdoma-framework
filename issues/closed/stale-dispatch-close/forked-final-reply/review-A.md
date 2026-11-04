# review-A: forked-final-reply

Slot A, check.review (initial). Base `7720675756`, reviewed head `9299173af4`.
Diff: `.claude/hooks/scripts/recheck-completion.ts` (+86/-14) and
`.claude/hooks/tests/lost-receipt-replay.test.ts` (+273/-2).

Verification evidence read: `implementation/report.md` proofs —
`check ffr-criteria: 0` (7/7), `check ffr-regression2: 0`, `check ffr-final: 0`
(108/108 on `9299173af4`), `akrogon verify` green on head. Proof ordering is
sound: the only product change after the green runs was a comment deletion.

Docs/AREA checks: no `AREA.md` in the diff; no docs or skill file names the
old no-ledger handback-only rule — the header comment (D7) is the live
contract and now names the final-reply terminal correctly.

Findings judged against plan decisions D1–D7 and brief done-criteria 1–3.
D1–D4 match the implementation: refusal order is launches → handback accept →
offer `unknown` → null terminal → `ended` → `offered` → accept; reason
strings match plan and tests. `replayDeferred` keeps handback-only via the
`terminalShape` marker on post-inspection refusals (pre-inspection reasons
unchanged), matching old behavior including `trailer-c4b`'s lock. D3 passes
`lastMessage` into both forked routes. `terminalReplyText`'s empty-text belt
line is unreachable but harmless.

## Fixes

### F1 — `terminalReplyText` indexes raw lines; `terminal.index` counts parsed entries

`legacyTerminalEvidence` calls `terminalReplyText(transcriptPath,
terminal.index)` (recheck-completion.ts:500). `terminal.index` is `last.index`,
the index into the `entries` array `readTranscriptEntries` returns —
built by pushing only lines that `JSON.parse` (effort-evidence.ts:523-535).
`terminalReplyText` instead indexes `content.split('\n').filter(non-blank)`,
which keeps malformed lines. One unparseable non-empty line anywhere before
the terminal entry shifts the index: `lines[terminal.index]` then returns the
malformed line (→ `entry === null` → `reply === null` → refusal `worker
transcript final-reply entry carries no text`) or a different parsed line
(→ wrong text → `lastEntryClosesRun` mismatch → EFFORT_UNVERIFIED deferral).

- Source: a real worker `.jsonl` transcript holding one malformed line before
  its final reply — torn or interleaved JSONL writes are exactly the
  lock-contention premise of this leaf (#533's writes were lost the same
  way).
- Consequence today: a transcript that does end on an `end_turn` final reply
  refuses or defers; the stale forked dispatch stays stuck — the bug this
  leaf exists to close.
- Criterion hit: brief done-criterion 1 (a qualifying no-ledger attempt must
  complete; it refuses instead).
- Repair: locate the entry the same way `readTranscriptEntries` indexes it —
  iterate non-empty lines, `parseTranscriptLine` each, count only parsed
  entries — or hoist the reader so the index cannot diverge. One reproducing
  test (malformed line before the final reply) shown red then green.

## Nits

(none)

## Verdict: fix
