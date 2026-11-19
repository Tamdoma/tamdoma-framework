# Plan: synthetic-turn-evidence

Scope: `collectObserved` in `.claude/hooks/infrastructure/effort-evidence.ts` skips assistant entries whose `message.model` is `<synthetic>` (host shape verified on this machine: `type:"assistant"`, `message.model:"<synthetic>"`, `message.stop_reason:"stop_sequence"`, no `effort`, zero `usage`; `version` present; `agentId` absent on main-lane entries). No other behavior changes. `classifyEvidence`, `readTranscriptEntries`, `inspectWorkerTranscript` and every other consumer keep reading the raw entries.

## Decisions

- D1: Filter inside `collectObserved` only: drop entries whose `message.model` is the literal string `"<synthetic>"` before the model/effort/version collection loop; `assistantMessages` = the filtered length. Both `buildForkEvidence` and `buildInlineEvidence` reach evidence counting through this one function, so one edit covers both paths. Attribution (`buildForkEvidence`'s `every(agentId/sessionId)`), completeness (`lastEntryClosesRun`, `findInlineInterval`'s `end`) and interval scanning are computed on unfiltered entries and stay as they are.
- D2: No change to `inspectWorkerTranscript` or `readTranscriptEntries`. `<synthetic>` entries remain visible to crashed-child detection; an entry ending on `stop_reason:"stop_sequence"` continues to satisfy the `ended` terminal shape (the existing `ended` fixture in `pruned-child-replay.test.ts` uses the same stop_reason).
- D3: One shared test helper `syntheticEntry()` added to `.claude/hooks/tests/effort-evidence.test.ts`, mirroring `assistantEntry()`: `type:"assistant"`, `message:{role:"assistant", model:"<synthetic>", stop_reason:"stop_sequence", content:[{type:"text",text:"No response requested."}], usage:{input_tokens:0,output_tokens:0}}`, `version:"2.1.312"`, no `effort`, no `isApiErrorMessage` flag needed. Fork cases carry `agentId:AGENT, sessionId:SESSION` (keeps the transcript "attributed" per criterion 1 and reproduces the #688 mismatch: with an attributed entry the completeness gate holds and `classifyEvidence` fires); inline cases carry none (main-lane host shape).
- D4: Criterion-4 proof adds one case to `effort-evidence.test.ts` calling `inspectWorkerTranscript` on a transcript whose last attributed entry is the `ended` shape with `model:"<synthetic>"` — the smallest boundary that names `<synthetic>` literally (existing `ended` cases use `claude-haiku-5-5` and cannot observe a synthetic-strip regression). The existing `ended-c1`/`ended-c2` cases in `pruned-child-replay.test.ts` are rerun as the "existing case keeps passing" proof; they are not modified.
- D5: Mismatch-reason pins: wrong-model asserts `reason:"model-mismatch"`, wrong-effort asserts `reason:"effort-mismatch"` (locked by `mismatchReason`'s unchanged order).
- D6: Module header comment gets one added line describing the skip (the header already documents what the evidence describes). No human doc names the counting behavior; the checklist below lists that line.

No credential names appear in the design (`env_names: []`, `akrogon status` shows no `Missing:` lines), no grants and no paid or live operations are required, and no earlier artifact holds count lines, so covered-launch prior use is none. A fork transcript whose only assistant entries are synthetic is complete only when the stop's `lastAssistantMessage` equals the synthetic text (e.g. `"No response requested."`); then it classifies `no-model-request`, otherwise `unverified` — a real open limitation consistent with design decision B, recorded for review.

## Read-first

- `.claude/hooks/infrastructure/effort-evidence.ts` — `collectObserved`, `buildForkEvidence`, `findInlineInterval`, `buildInlineEvidence`, `inspectWorkerTranscript`, `readTranscriptEntries`.
- `.claude/hooks/infrastructure/effort-guard.ts` — `classifyEvidence`, `EvidenceObserved`, `HOST_VERSION_FLOOR`.
- `.claude/hooks/tests/effort-evidence.test.ts` — `assistantEntry`, `forkAssistant`, `toolResultEntry`, `skillCallEntry`, `operatorPrompt`, `writeTranscript`, `forkInput`, `inlineInput`, `EXPECTED` (`claude-opus-5-5`/`medium`).
- `.claude/hooks/tests/pruned-child-replay.test.ts` — `ended` variant and `ended-c1`/`ended-c2` cases (existing child-proof cases).
- `.claude/hooks/AREA.md` — runner convention (`bun test` from repo root, `./` prefix, `--isolate`, `bun:test` only).

## Interfaces needed

None new. Test file additionally imports `inspectWorkerTranscript` from `../infrastructure/effort-evidence` (already exported).

## File/criterion checklist — waves

Run form: serial-solo (every wave holds one unit). Tests land before product code.

| Wave | Unit | Owned paths | Depends on |
|------|------|-------------|------------|
| 1 | U1 collector-skip + tests | `.claude/hooks/infrastructure/effort-evidence.ts`, `.claude/hooks/tests/effort-evidence.test.ts` | none |

Docs affected: `.claude/hooks/infrastructure/effort-evidence.ts` module header comment gains one line stating `<synthetic>` entries are skipped in evidence counting. No other agent or human doc describes the counting behavior; no doc changes beyond that line.

## Criterion proofs

All commands run from the worktree root. Proof commands per criterion run the leaf's own test file; each criterion's cases are shown in the state the design assigns (red-first for reproduced defects, green with one deliberate break for kept protections).

### C1 — attributed transcript with real turns + one synthetic verifies (red before, green after)

- Cases (new tests in `effort-evidence.test.ts`):
  - `buildForkEvidence`: `[forkAssistant(model=claude-opus-5-5,effort=medium), syntheticEntry(agentId=AGENT), forkAssistant]` — the attributed synthetic sits mid-transcript so the last attributed entry stays the real `end_turn` matching `lastAssistantMessage`. Assert `status:"verified"`, `assistant_messages:2`, `models:["claude-opus-5-5","claude-opus-5-5"]`, `efforts:["medium","medium"]`.
  - `buildInlineEvidence`: `[toolResult(START), assistantEntry, syntheticEntry(no agentId), assistantEntry, operatorPrompt]` — real main-lane shape. Assert `status:"verified"`, `assistant_messages:2`.
- Observation: `record.status` on records built by the product builders over real-shaped JSONL lines.
- Proof command: `akrogon run-check --name c1-verified -- bun test --timeout=30000 --isolate -t 'synth-c1' ./.claude/hooks/tests/effort-evidence.test.ts`
- Red-first: at base both cases fail `mismatch` (model count and effort count each miss the denominator). Recorded below.
- Deliberate break after fix: none needed beyond red-first (reproduced defect).
- Size: seconds. Rerun trigger: any change to `effort-evidence.ts`, `effort-guard.ts`, or the transcript entry shape.

### C2 — same transcript with one real turn on a different model or effort stays mismatch (kept protection)

- Cases: same transcripts as C1 with the last real entry's `model:"claude-sonnet-4-5"` (assert `status:"mismatch"`, `reason:"model-mismatch"`) and `effort:"high"` (assert `status:"mismatch"`, `reason:"effort-mismatch"`). Fork and inline.
- Green before and after.
- Deliberate break showing the guard catches over-skipping (recorded): widen the new skip predicate to `model !== "claude-opus-5-5"` — the wrong-model/wrong-effort real entries are skipped, `classifyEvidence` sees zero real entries and returns `no-model-request` instead of `mismatch`; both cases go red. Discarded before commit.
- Condition check: the only state the criterion guards ("a real entry disagreeing with the pin must reach the classifier") lives in `collectObserved`'s kept array; the break acts in that same function, so the case runs where the violation lives.
- Size: seconds. Rerun trigger: same as C1.

### C3 — complete all-synthetic interval is no-model-request; incomplete stays unverified

- Cases:
  - Inline closed: `[toolResult(START), syntheticEntry, syntheticEntry, skillCallEntry('toolu_next')]` — assert `status:"no-model-request"`, `dispatch_kind:"no-model-request"`.
  - Inline open: `[toolResult(START), syntheticEntry]` (nothing closes) — assert `status:"unverified"`, `reason:"interval-open"`. Kept protection (already green).
  - Fork complete: `[syntheticEntry(agentId=AGENT)]` with `lastAssistantMessage:"No response requested."` — assert `status:"no-model-request"`, `assistant_messages:0`. (Without the attribution or the matching stop text this reads `unverified`; the criterion's inline interval is the primary case, the fork leg is the same decision through the shared collector.)
- Red-first: the closed legs fail `mismatch` at base. The open leg is green at base and stays green.
- Deliberate break showing `no-model-request` survives the skip (recorded): a fix that only allowlists `<synthetic>` in the model check (the foreclosed design option) still fails the effort count → `mismatch`; covered by the red-first output itself since base behavior is exactly "count it". Additionally the C2 break (skip everything non-pinned) would collapse this to `no-model-request` for the wrong reason — C2's red under that break is what catches it.
- Condition check: "incomplete stays unverified" — `complete` is set by `findInlineInterval`'s `end`/`lastEntryClosesRun` upstream of `collectObserved`; the filter cannot reach it, so no case can fabricate completeness. Recorded as the traced reason plus the open-interval green case.
- Size: seconds. Rerun trigger: same as C1.

### C4 — crashed child ending on synthetic still judged ended (kept protection)

- New case in `effort-evidence.test.ts` `describe('inspectWorkerTranscript')`: transcript `[attributed syntheticEntry(timestamp)]` — last attributed entry is `type:"assistant"`, `stop_reason:"stop_sequence"`, no tool_use → assert `terminal.shape === "ended"`, `openLaunches` empty.
- Existing case rerun (the "existing case keeps passing" leg): `akrogon run-check --name c4-ended-existing -- bun test --timeout=30000 --isolate -t 'ended-c' ./.claude/hooks/tests/pruned-child-replay.test.ts` — `ended-c1`/`ended-c2` green before and after (these spawn `recheck-completion.ts`; size: up to ~2 min, known-slow file, acceptable once).
- Deliberate break (recorded): strip `<synthetic>` lines in `readTranscriptEntries` (the foreclosed design option) → `inspectWorkerTranscript` sees no entries, `terminal:null`, the new case goes red; `collectObserved` still counts real entries so C1–C3 stay green, proving only this case guards the sibling surface. Discarded before commit.
- Condition check: "stays visible to crashed-child detection" — the only place the skip could remove that visibility is a shared read path (`readTranscriptEntries`, `readTranscriptLinesForward`, `parseTranscriptEntry`); D1 confines the predicate to `collectObserved`, and the break above proves the case observes it.
- Size: seconds (new case), ~minutes (existing-case rerun). Rerun trigger: any change to transcript reading or terminal selection in `effort-evidence.ts`.

## Proof-command map

| Criterion | Label | Command |
|-----------|-------|---------|
| C1 | `c1-verified` | `bun test --timeout=30000 --isolate -t 'synth-c1' ./.claude/hooks/tests/effort-evidence.test.ts` |
| C2 | `c2-mismatch` | `bun test --timeout=30000 --isolate -t 'synth-c2' ./.claude/hooks/tests/effort-evidence.test.ts` |
| C3 | `c3-nomodel` | `bun test --timeout=30000 --isolate -t 'synth-c3' ./.claude/hooks/tests/effort-evidence.test.ts` |
| C4-new | `c4-ended-synthetic` | `bun test --timeout=30000 --isolate -t 'synth-c4' ./.claude/hooks/tests/effort-evidence.test.ts` |
| C4-existing | `c4-ended-existing` | `bun test --timeout=30000 --isolate -t 'ended-c' ./.claude/hooks/tests/pruned-child-replay.test.ts` |

Each `-t` filter selects exactly its committed `synth-cN`/`ended-c` cases; one `bun test ./.claude/hooks/tests/effort-evidence.test.ts` run covers C1–C4-new as the implement-end rerun.

## Red-first / break log

Recorded against base (no product change); `check <label>: <exit> <log>` lines from `akrogon run-check`:

- `c1-red`: `bun test -t 'synth-c1' ./.claude/hooks/tests/effort-evidence.test.ts` → exit 1. Fork and inline `synth-c1` both fail `Expected: "verified" / Received: "mismatch"` — the reproduced defect. `check c1-red: 1 .../implementation/check-c1-red-1795028045122-3733135.log`
- `c2-base`: `bun test -t 'synth-c2' ./.claude/hooks/tests/effort-evidence.test.ts` → exit 1. The two model legs pass; both effort legs pass `status:"mismatch"` but fail `reason` (`Expected: "effort-mismatch" / Received: "model-mismatch"`) because at base the synthetic entry is checked first by `mismatchReason`. Kept protection for the status; the reason pin lands green after the fix. `check c2-base: 1 .../implementation/check-c2-base-1795028049536-3743108.log`
- `c3-red`: `bun test -t 'synth-c3' ./.claude/hooks/tests/effort-evidence.test.ts` → exit 1. Fork-complete and inline-closed all-synthetic legs fail `Expected: "no-model-request" / Received: "mismatch"`; the open interval passes `unverified` at base (green both sides). `check c3-red: 1 .../implementation/check-c3-red-1795028054750-3753593.log`
- `c4-base`: `bun test -t 'synth-c4' ./.claude/hooks/tests/effort-evidence.test.ts` → exit 0. New ended-on-synthetic case green at base; its regression surface is proven by `c4-break`. `check c4-base: 0 .../implementation/check-c4-base-1795028056715-3757480.log`
- `c4-ended-existing`: `bun test -t 'ended-c' ./.claude/hooks/tests/pruned-child-replay.test.ts` → exit 0, `ended-c1`/`ended-c2`/`ended-c3`/`ended-c4`/`ended-c5` pass (5 pass, 1.63s) — the existing child-proof cases criterion 4 names. `check c4-ended-existing: 0 .../implementation/check-c4-ended-existing-1795028097451-3777262.log`
- `c4-break` (DB2, discarded): `<synthetic>` lines stripped inside `readTranscriptEntries` — the foreclosed design option — turns the new `synth-c4` case red (`Expected: "ended" / Received: undefined`, terminal null). The case observes the sibling surface no other new case reaches. `check c4-break: 1 .../implementation/check-c4-break-1795028062283-3761329.log`
- `c2-break` (DB1, discarded): `collectObserved` keeps only entries matching the pin (`model==='claude-opus-5-5' && effort==='medium'`), over-skipping real disagreements — all four `synth-c2` cases fail `Expected: "mismatch" / Received: "verified"`. The protection cases observe the over-filter violation inside the same function the filter lives in. `check c2-break: 1 .../implementation/check-c2-break-1795028088831-3772579.log`

After both breaks were reverted, `git diff` on `effort-evidence.ts` is empty; the test commit `85efb909a3` holds the cases only. C3-closed legs' red-first output is itself the foreclosed "count the entry" failure mode (model count and effort count both miss the denominator), so no separate allowlist-only break was needed.
