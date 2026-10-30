# Second final-shape check, slot C: hook-work Correction 2026-10-29 (defects only)

Checked 2026-10-29 against HEAD 4561e7959c source. Only the correction mechanisms.

## D1. The stored inline position is taken at the wrong moment.

Evidence (source, HEAD): the pending-inline entry opens in the PostToolUse hook (`posttool-skill.ts`, `openPendingInlineCompletion` call after the Skill tool returns), and `findInlineInterval` opens the interval only when it sees the `tool_result` entry carrying `startToolUseId`. A byte position captured "when it opens" is therefore taken after that Skill call completed, on whichever side of the host's transcript flush of that `tool_result` line the hook happens to run. When the line is already flushed, parsing forward from the stored position never sees the start entry, the interval never opens, and the completion stays pending forever. When it is not yet flushed, it works. The correction replaces an unbounded scan with a flush-timing race.

Replacement sentence: "The pending-inline entry carries the admission byte position stored on its dispatch record at PreToolUse (the Q1 position, taken before the Skill call ran), so the start `tool_result` always sits after the position; for positional skills with no dispatch record, the entry records that no such position exists and the scan falls back to locating the start line by id substring before parsing forward."

## D2. Stamping `GateRun` does not attempt-scope `recordGateRun`'s side effects.

Evidence (source, HEAD): `recordGateRun` (`hook-state-tracking.ts`) does more than write the run record. In the same mutation it deletes `unknown:` triage problems for that skill, gate and phase and retires earlier checker findings owned by that gate and phase. None of that is keyed by attempt. Under the correction the worker calls the runner during its dispatch, so a predecessor attempt's findings retire before this attempt completes, and a same-skill, same-phase attempt's run retires findings the consuming completion has not judged. Adding session and `opened_at` fields to the run record makes consumption attempt-aware while the retirement side effects stay attempt-blind, which is the half that can lose findings.

Replacement sentence: "The runner writes run records only; retiring earlier findings and clearing unknown problems for a gate moves to `completeDispatch` at consume time, applied to the set it actually consumes for its own attempt."

## D3. "Invalidated by replacement" is undetectable with the data the Taken lines store.

Evidence: the position mechanism stores a byte offset bound to a resolved transcript path. Shrink is detectable by comparing file size to the offset. Replacement of the file at the same path at equal or larger size is not detectable from path plus offset; nothing in Taken or the correction stores a file identity. The bootstrap correction routes replacement-invalidated positions to the explicit command, but no stored field can raise that condition, so a replaced transcript would be read from a stale offset and silently miss the denial line.

Replacement sentence: "Each stored position also carries the transcript file's device and inode from the same `fstat` that took its size; a mismatch on either, or a size below the position, invalidates it and routes the record to the bootstrap command."

## D4. The bootstrap correction does not state which admissions block.

Evidence: the correction says admission "stays blocked for the affected record", but one cursorless record can affect admissions beyond its own handoff: an unretired denied dispatch keeps its slot claim live, and the session slot cap counts all live claims for the session (`claimSlotDispatch`, `hook-state-tracking.ts`), while the same-key unfinished-record refusal affects only its own handoff. After a consumer snapshot update, every live record and claim in the persisted state lacks a position, so the two readings differ operationally between "only same-key retries block" and "this session can dispatch nothing until the command runs". No Taken or correction line picks one, and the block message naming the command exists in neither path today (the cap refusal is a bare `throw`).

Replacement sentence: "A record or slot claim without a valid position blocks exactly the admissions its unreconciled state can change: a same-key retry, a claim on its slot, and any claim while it counts toward the session cap; those refusals name the bootstrap command, and all other admissions proceed without reading its history."
