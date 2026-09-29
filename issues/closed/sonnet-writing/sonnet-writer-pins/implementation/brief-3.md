# Brief U3: batch-lane trace goes per-skill

## 1. Goal

Implement plan D7 and D8 on top of landed U1: the batch-lane trace reads declared pins per skill and runs sequentially under the session lease. Covers the code half of AC6 (B runs the live trace after this unit).

Binding facts: `write-content` is Sonnet/high, `write-batch` is Opus/medium (U1 state). Slot dispatches check against the worker pin (`write-batch` Opus/medium); direct dispatches check against their own skill pin (`write-content` Sonnet/high) — the same mapping as `buildGuardContext` in `pretool-skill.ts`. Handoff `skill === 'write-batch'` check stays. Failure codes `model-mismatch` / `effort-mismatch` / `overlap-mismatch` stay; `no-slot-overlap` no longer fails. Launcher stays `--model sonnet --effort high`. Lease release between orchestration sessions uses the shipped `bun .claude/workflow/scripts/release-session-lease.ts` with cwd = consumer.

## 2. Numbered acceptance criteria

- C1: `run-batch-lane-trace.ts` emits `extension.declared_pins` (write-content + write-batch pins read from the consumer checkout's SKILL.md files with file sources) instead of single `pinned_tier`; the 5 slot sessions run in a serial loop with lease release between orchestration sessions; hooks and lease stay enabled.
- C2: `check-batch-lane-trace.ts` verifies each dispatch against its mapped pin (slot → write-batch, direct → own skill), still rejects a wrong observed model or effort with the same codes, keeps `overlap-mismatch`, and passes sequential timestamps without overlap.
- C3: `bun test ././.claude/hooks/tests/check-batch-lane-trace.test.ts` passes: the passing fixture uses declared per-skill pins with mixed Sonnet/Opus dispatches; model and effort mismatch cases exist for both tiers; a sequential-timestamp fixture passes; `overlap-mismatch` negative stays.

## 3. Read-first list

- `.claude/workflow/scripts/run-batch-lane-trace.ts` (`readPinnedTier`, the `Promise.all` slot block, receipt assembly)
- `.claude/workflow/scripts/check-batch-lane-trace.ts` (extension type, `checkSlotOverlap`, `checkTier`)
- `.claude/workflow/scripts/lib/session-trace.ts` (`checkChildTier` — read only unless the helper needs the pin map)
- `.claude/hooks/tests/check-batch-lane-trace.test.ts` (fixture builder + 12 negatives)
- `.claude/hooks/pretool/pretool-skill.ts` (`buildGuardContext` slot→worker mapping — read only)
- This skill folder's `ponytail.md`
- Pattern to copy: existing `readPinnedTier` frontmatter parsing and the fixture `writeTranscript` helper.

## 4. Change list and needed interfaces

Needs U1 landed first; consumes U1's live pins. Owned paths: `.claude/workflow/scripts/run-batch-lane-trace.ts`, `.claude/workflow/scripts/check-batch-lane-trace.ts`, `.claude/workflow/scripts/lib/session-trace.ts` (only if `checkChildTier` needs the per-skill map; prefer leaving it untouched), `.claude/hooks/tests/check-batch-lane-trace.test.ts`. No shared test resource. Independent of U2's files.

Needed shapes: `declared_pins: Record<string, { model: string; effort: string; source: string }>` keyed by skill name (`write-content`, `write-batch`); `readDeclaredPins(consumer)` replacing `readPinnedTier`; checker resolves expected pin per dispatch via handoff skill for slot dispatches (`meta-batch-slot-N` → `write-batch`) and dispatch skill otherwise.

## 5. Do-not, reasons and exceptions

- Do not edit `contracts-verify.ts`, any SKILL.md, or U2's test files. Reason: other units own them. Exception: none.
- Do not disable hooks or the session lease, and do not invent a lease bypass. Reason: brief criterion 6 forbids it; release-then-take via the shipped script is the only handoff. Exception: none.
- Do not invent new failure codes or rename existing ones. Reason: the receipt contract stays stable for B's live run. Exception: return a mismatch instead.
- Do not run the live trace yourself. Reason: B runs it once from the final committed checkout. Exception: none.
- On any conflict between this brief and the live code or plan, return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: trace code attributes existing pins without changing what the pins are, because pin ownership sits with U1; any needed pin change arrives as a revised brief.

## 6. Ordered steps

1. Derive from C3: update the fixture builder to `declared_pins` with mixed Sonnet/Opus dispatches first, run red against the old checker, then update the checker per C2 to green.
2. `run-batch-lane-trace.ts`: add `readDeclaredPins`, serial slot loop with lease release between sessions, receipt with `declared_pins` (C1). Keep launcher args, gates, mutation, and artifact binding untouched.
3. Finish the trace test updates: mismatch cases for both tiers, sequential pass, kept `overlap-mismatch` (C3).
4. Run the section 7 command green.
5. `git add` only owned paths and commit with message `sonnet-writer-pins: per-skill batch-lane trace (U3)`.

Advisory size: 4 files, under 18 turns.

## 7. Commands

```bash
export AKROGON_BASE=12a6bd0a015a99cb0120af58116c50a1adb9de94 && bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root after `bun install`. Targeted `bun test ./...` runs from section 6 supply red/green evidence; this command is the final verification.

## 8. Done-when, evidence and report

Done when C1-C3 hold, the section 7 command passes, and the chunk is committed. Paste red/green for the trace test file and the final verification output. No live-trace artifact is required from this unit (B runs it). State limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
