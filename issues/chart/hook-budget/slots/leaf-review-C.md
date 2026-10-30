# Leaf review, slot C: hook-budget (disagreements only)

Read as the implementer against HEAD 4561e7959c, the Taken lines and both corrections in `issues/chart/hook-budget/forks/hook-work.md`, and the Leaf files and Preflight sections of `shapes.md`.

## transcript-positions

### TP1. Criterion 7 has consumers the leaf does not own, and the leaf that owns one of them has not accepted it.

The interval is not consumed only at `pretool-skill.ts`'s `findInlineInterval` probe. `buildInlineEvidence` calls `findInlineInterval` internally, and it is called from `skill-completion.ts` (`recordEffortEvidence`, for claimed inline dispatches completing through PostToolUse) and from `.claude/hooks/scripts/effort-evidence-reconcile.ts` (two sites, from pending entries). Its `InlineObservationInput` carries no position field. This leaf's owned surfaces list neither file, so either the new position parameter is optional and both evidence paths keep parsing whole transcripts at admission time, or the signature change lands in files owned by gate-runs-outside-hooks, whose design accepts pending-inline attempt identity but not position threading. Neither reading is stated.

Replace the design's owned-surfaces sentence for `effort-evidence.ts` with: "`.claude/hooks/infrastructure/effort-evidence.ts` (`findInlineInterval` and `buildInlineEvidence` take the stored position on `InlineObservationInput`), with the position threaded at all three construction sites: `pretool-skill.ts` reconcile (from the pending entry), `skill-completion.ts` `recordEffortEvidence` (from the dispatch record), and `effort-evidence-reconcile.ts` (from the pending entry); the `skill-completion.ts` change is the same file gate-runs-outside-hooks owns for consume-by-default, taken here for the input field only."

### TP2. A slot claim cannot store or recover a position: it has no transcript path, and its only caller may not have one.

`SlotDispatch` (`hook-state-core.ts`) is `{session_id, slot, handoff_path, tool_use_id?, claimed_at}`. Its only production caller is `pretool-skill.ts`, passing `transcript_path: transcriptPath ?? undefined`. The design adds "position, device, inode" to claim types but no path, and criterion 6 promises the bootstrap command reconstructs positions "for every record and claim without one". For a claim made while `transcriptPath` was null, nothing on disk says which transcript to reconstruct against, so criterion 6 cannot be met for claims as designed.

Replace criterion 6 with: "6. The explicit reconcile command, run outside hooks, reconstructs positions for every dispatch record without one and for every slot claim stamped with its claim-time transcript path, resolving their denials; a slot claim made without a transcript path stores that absence, is released only by the existing claim expiry, and is outside bootstrap scope; a following admission does not repeat the bootstrap read."

## admission-reads

### AR1. "Two fixed depths" is copied into the design from Taken but never enumerated, and only one depth produces registry entries in this repo.

Criterion 2 requires the same SKILL.md set as the base. On HEAD the registry holds 94 skills: every one at `.claude/skills/<name>/SKILL.md` (`ls .claude/skills/*/SKILL.md` gives 95 files, minus `_template`, which the walk skips). The only deeper SKILL.md files are five under `.claude/skills/_shared/libraries/<name>/`, and none reaches the registry because their directory names fail `SKILL_NAME_PATTERN` (prefix-anchored) in `skill-registry.ts`. An implementer cannot tell from the design what the second depth is, whether it must keep parsing those five files only to exclude them, or whether some consumer tree layout depends on a depth this repo does not exercise. That guess changes which consumer-installed skills exist at runtime.

Replace "skill catalog discovery at its two fixed depths, recursive walk deleted" in the design's Leaf architecture with: "skill catalog discovery reads `.claude/skills/<dir>/SKILL.md` for entries at that one depth (following symlinked skill dirs, skipping `_template`, same directory order so first registration still wins); the `_shared/libraries` SKILL.md files are not at catalog depth and are no longer read; any other catalog depth must be named here before handoff or it does not exist."

### AR2. Criterion 1 cannot be met as written for `latestVersionStamp` on a malformed transcript.

Criterion 1 requires the same results as the base while reading only from the end. The base goes through `readTranscriptEntries` (`effort-evidence.ts`), which returns null for the whole transcript if any line parses to a non-object JSON value, so the base returns no version stamp on such a transcript however clean its tail is. A tail reader cannot reproduce that result without scanning every line, which is the cost the leaf removes. `evaluateHostVersion` in `pretool-skill.ts` decides admission on null versus a version string, so the two readings admit differently on a corrupt transcript, and no line in the brief or design picks one.

Replace criterion 1 with: "1. `sessionTranscriptEnded` and `latestVersionStamp` return the same results as the base on the same transcripts, including a transcript whose last line is longer than the first read window, while reading only from the end back to the needed boundary; one named exception: a transcript containing a line that parses to a non-object JSON value, where the base returned no version stamp, now returns the tail's version stamp (red-first: base reads the whole file)."

## gate-runs-outside-hooks

### GR1. No owned surface persists a gate's outcome or findings for completion to consume.

`GateRun` (`hook-state-core.ts`) has no pass/fail field and no produced-finding field, and the correction adds only identity fields (session, window_key, opened_at). Today outcomes live in the in-memory `{failed, produced}` return of `runVerificationGates` inside `completeDispatch`, while findings persist as `pending_verification_gates` entries keyed by gate and finding id with no attempt stamp, plus triage problems whose `dispatch` is the window key. The design never says which of these the runner writes and the consumer reads, so a passed gate and a failed gate write indistinguishable records, and criterion 4 ("judges those results as today") and criterion 5 (another attempt's run not consumed, while its pending findings sit in the same attempt-blind map) cannot be met from the designed state.

Add to the design's Leaf architecture, after the `hook-state-core.ts` item: "`GateRun` also gains the run outcome and the produced finding ids for that gate; pending findings recorded by the runner carry the same session and `opened_at`, and `completeDispatch` in consume mode derives failed/produced solely from runs and findings stamped with its own attempt, ignoring unstamped or other-attempt entries."

### GR2. The design's open question reopens an option its own binding decisions foreclose.

Design, State relied on: "Open for the plan: how a worker runs a suite longer than its Bash call limit (repeat the resumable runner, or background mode)". Taken rejects "detached/async runner (new lifetime owner)", copied verbatim into this same design, and criteria 2 and 3 already decide the resumable-repeat shape. Leaving background mode open invites the plan to build the foreclosed lifetime owner.

Replace that clause with: "a worker whose Bash call limit is shorter than the suite repeats the resumable runner until it reports the complete set; no background or detached mode."

### GR3. Direct-mode behaviour is left open, and under the designed runner it can never complete.

The runner resolves a live dispatch record and refuses a missing one (criterion 2). A direct-mode completion (`dispatch: null` in `completeDispatch`, phase `direct-mode`) has no record, so no runner invocation can ever produce its attempt-bound set and every such completion records its gates unrun with no executable path to clear them, where the base executes them inline. The design lists this as "Open for the plan", but it changes the completion contract for every direct (non-blueprint) gated dispatch, and Correction 2's inline-recovery line already contains the deciding rule for recordless recovery.

Replace "and how direct-mode completions (no phase) behave" with: "direct-mode completions (no dispatch record, no phase) follow the Correction 2 recordless-recovery rule: completion records the gates unrun with the retained ctx (session, handoff path, `ctx.opened_at`), and the runner accepts that retained selector in place of a live record."
