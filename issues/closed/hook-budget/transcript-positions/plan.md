# Plan: transcript-positions (slot A, plan.synthesis)

## Read-first paths

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `transcriptLines`, `denialKindsForTranscript`, `callingTranscriptPath`, `claimSlotDispatch`, `reconcileDeniedDispatchesInState`, `reconcileDeniedDispatches`, `openPendingInlineCompletion`, `openDeclaredOutputWindow` record creation
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`, `SlotDispatch`, `PendingInlineCompletion`, `AttemptRecord`
- `.claude/hooks/infrastructure/hook-state.ts` — facade re-exports
- `.claude/hooks/pretool/pretool-skill.ts` — `runAdmission` reconcile ordering, `reconcileOneInline`, three blocking-scope refusal sites
- `.claude/hooks/pretool/declared-output-window.ts` — `openDeclaredOutputAuthority` (dispatch-identity input, stamp site)
- `.claude/hooks/posttool/posttool-skill.ts` — pending-inline entry creation (~line 243)
- `.claude/hooks/posttool/skill-completion.ts` — `recordEffortEvidence` (~line 867)
- `.claude/hooks/infrastructure/effort-evidence.ts` — `InlineObservationInput`, `readTranscriptEntries`, `findInlineInterval`, `buildInlineEvidence`
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` — `reconcilePendingEntry`, `rebuildInput` (legacy unverified records keep `startPosition: null`)
- `.claude/workflow/scripts/advance-phase.ts` — `decide` (calls `reconcileDeniedDispatchesInState` inside `withProgression`), `main` (`withLeaseLock` wrapper)
- `.claude/hooks/tests/slot-dispatch.test.ts`, `close-attempt-records.test.ts`, `phase-advance-decisions.test.ts` — denied/claim/collision suites (spawn helpers, `fs` spies already used for read counting in `close-attempt-records`)
- `.claude/hooks/tests/posttool-skill.test.ts`, `effort-evidence.test.ts`, `effort-evidence-reconcile.test.ts` — inline-interval suites
- `.claude/hooks/tests/fixtures/denied-dispatch/` — transcript fixtures (p5/p8/kinds)

Gaps: none blocking. Lesson `learnings/history/2026-10-10-env-cwd-guard-vs-in-process-pins.md` applies — tests use the existing `spawnSync` + `setTestSpecRoot` pattern, never env re-pinning in-process.

## Decisions

- **D1 — Position model.** New `TranscriptPosition` type `{ path: string; byte: number; dev: number; ino: number }` in `hook-state-core.ts`. `SkillDispatch` gains `admission_position` (immutable, stamped at PreToolUse on the resolved calling transcript before the Skill call ran) and `scan_position` (mutable watermark the reader advances). `SlotDispatch` gains `transcript_path?: string | null` (raw stdin path or explicit null) and `scan_position`. `PendingInlineCompletion` gains `start_position?: TranscriptPosition | null`. A record gains `transcript_unavailable?: true` when no calling transcript can be resolved/stamped — the record is then exempt from reconcile and from the blocking scope (its verdicts are today's: no history read ever resolved it).
- **D2 — One reader in `hook-state-tracking.ts`.** `denialKindsForTranscript` is replaced by a position-aware reader: group candidate pairs by resolved transcript path, open once per path, normalize the start offset back to a line boundary (mid-line stamps re-read the completed line — this is how criterion 3's half-written line resolves later), consume only complete lines, substring-prefilter for wanted tool_use_ids before `JSON.parse`. Per record, only lines at byte ≥ its `scan_position.byte` resolve it. `collectDeniedDispatches` (pure IO, no lock) returns resolutions + per-record next watermarks + the unreconciled key set (absent or invalid position: dev/ino mismatch or size < byte). `reconcileDeniedDispatchesInState(state, collected)` keeps only the apply half: per record it re-validates that the live `scan_position` still equals the collect-time position, then retires/conflicts/advances `scan_position` past consumed complete lines. `reconcileDeniedDispatches(sessionId)` = `readHookState(true)` → collect → one `mutateHookStateStrict` apply. Input `transcriptPath`/`agentId` fallback dies: resolution binds stored caller fields only (an input path cannot be bound per record).
- **D3 — Blocking scope.** `openDeclaredOutputWindow`: an *unfinished* same-key record with a resolvable path but no valid `scan_position` refuses naming the reconcile command (checked before the blueprint overlap refusal). `claimSlotDispatch`: a held claim with `transcript_path` non-null but no valid `scan_position` refuses a claim on its slot naming the command; the session-cap refusal names the command when any counted claim is in that state. `transcript_path === null`/absent claims and `transcript_unavailable` records keep today's verdicts with no command name (expiry-only, replacement-allowed) — criterion 6's carve-out dominates criterion 5's wording for unreconcilable entries. All refusals surface through the existing `claimSlotDispatch` throw → `runAdmission` catch → fail-closed `exitBlock` diagnostic, so the command name reaches the block ledger.
- **D4 — Slot claims stamp at claim time.** `claimSlotDispatch` writes `transcript_path` (or `null`) and `scan_position` (fstat stamp when a path was given) on the new claim. The collision inspection reads the held claim's stored path + `scan_position` tail (instead of today's whole-file read of the input path) and advances the claim's `scan_position` inside the mutation under the same identity + position re-validation that exists today.
- **D5 — advance-phase collect.** `main` calls `collectDeniedDispatches` (all records) inside `withLeaseLock` before `withProgression`; `decide` takes `collected` as a new parameter and passes it to `reconcileDeniedDispatchesInState`. Conflicts feed the same `denialConflicts` refusal set.
- **D6 — Bootstrap command = `bun .claude/hooks/scripts/reconcile-transcript-positions.ts`** (design's open question: name chosen; it reuses `reconcileDeniedDispatchesInState` apply, and the answer to "one strict mutation per transcript" is *one mutation total*: all reads are collected outside the lock, then a single `mutateHookStateStrict` applies retirements, position stamps, claim releases/stamps and pending-entry copies, re-validated per record). Scope per criterion 6: dispatch records without a valid `scan_position` get one substring-filtered full read (position 0 normalized) through the same reader, denials resolved by the shared apply, kept records stamped at the consumed end; records with no resolvable path get `transcript_unavailable: true`; claims with a stored non-null `transcript_path` get the same full-read endedness scan (ended → released inside the apply, kept → stamped); `transcript_path: null`/absent claims are skipped; pending-inline entries lacking `start_position` copy their dispatch record's `admission_position` when one exists (never `scan_position` — that watermark may already sit past the interval start). Prints a JSON summary; exit 0 with unresolved records listed (unresolved ≠ failure).
- **D7 — Inline interval.** `InlineObservationInput` gains `startPosition?: TranscriptPosition | null`. `findInlineInterval` with a *valid* position parses forward from the normalized offset (bounded by the interval); with null/absent/invalid it locates the first line containing `start_tool_use_id` by substring scan and parses forward from there (positional-skill fallback — replaces `readTranscriptEntries`' whole-file parse for this reader). `posttool-skill.ts` stamps `entry.start_position = dispatch?.admission_position ?? null`. Threading sites: `pretool-skill.ts reconcileOneInline` (from `entry.start_position`), `skill-completion.ts recordEffortEvidence` (from `ctx.effortEvidence` else `dispatch.admission_position`), `effort-evidence-reconcile.ts reconcilePendingEntry` (from `entry.start_position`); `rebuildInput` stays `null` (legacy unverified records carry no position).
- **D8 — Position advance rule.** `scan_position` updates only inside a strict mutation, only to the end of consumed complete lines, only when the live position still equals the collect-time one. `admission_position` is never updated after stamping — bootstrap never invents it, so a pending entry can never be poisoned by a watermark that sits past its interval start.

## Interfaces

```ts
// infrastructure/transcript-position.ts (new, leaf-owned; no hook-state imports — shared by tracking + effort-evidence)
export interface TranscriptPosition { path: string; byte: number; dev: number; ino: number; }
export function stampTranscriptPosition(path: string): TranscriptPosition | null;   // statSync dev/ino/size; null on unreadable
export function positionHolds(pos: TranscriptPosition): boolean;                    // dev/ino match && size >= byte
export interface TranscriptTail { lines: { byte: number; text: string }[]; nextByte: number; dev: number; ino: number; }
export function readCompleteLines(path: string, fromByte: number): TranscriptTail | null; // normalizes to line boundary; null unreadable
export function firstLineOffsetWith(path: string, needle: string): number | null;   // substring locate, byte offset of first match
```

```ts
// hook-state-tracking.ts
export function collectDeniedDispatches(input: { sessionId?: string | null }): DeniedCollect;
// DeniedCollect: { resolutions: Map<key,{kind}>, advances: Map<key,TranscriptPosition>, unreconciled: Set<key> }
export function reconcileDeniedDispatchesInState(state, collected: DeniedCollect): DeniedDispatchReport; // signature change
export function reconcileDeniedDispatches(sessionId: string | null): DeniedDispatchReport;               // drops input arg
export function resolveCallingTranscript(record: Pick<SkillDispatch,'caller_transcript_path'|'caller_agent_id'|'session_id'>): string | null;
```

- `claimSlotDispatch` input unchanged; record written gains `transcript_path`, `scan_position`.
- `DispatchIdentity` gains `admission_position?: TranscriptPosition`; `transcript_unavailable` stamped on the record when the resolved path can't be fstat'd.
- `openDeclaredOutputAuthority` computes resolved path + stamp before `openDeclaredOutputWindow`.
- `findInlineInterval(transcriptPath, startToolUseId, startPosition?)`; `InlineObservationInput.startPosition?: TranscriptPosition | null`.
- `decide(args, state, snapshot, content, collected: DeniedCollect)`.
- Facade `hook-state.ts` re-exports the new functions and `TranscriptPosition`.

## Units and waves — serial-solo

Every wave holds one unit (U2 needs U1's core fields and shared reader; U3 needs U1's collect/apply and U2's entry field; U1 and U2 share `hook-state-core.ts`/`pretool-skill.ts`), so this run is serial-solo: A implements the plan itself, no workers.

### U1 — Denial/claim/close positions
Owns: `infrastructure/transcript-position.ts` (new), `infrastructure/hook-state-core.ts`, `infrastructure/hook-state-tracking.ts`, `infrastructure/hook-state.ts`, `pretool/pretool-skill.ts`, `pretool/declared-output-window.ts`, `workflow/scripts/advance-phase.ts`, `tests/transcript-positions.test.ts` (new), `tests/close-attempt-records.test.ts` (update: `dispatchRecord` gains `scan_position`, direct `reconcileDeniedDispatchesInState` calls gain collect), `tests/phase-advance-decisions.test.ts` (update: `seedDeniedRecord` stamps `scan_position` on the fixture transcript, `runDecide` collects), `tests/slot-dispatch.test.ts` (extend).
Lands first: nothing.

### U2 — Pending-inline positions
Owns: `infrastructure/effort-evidence.ts`, `posttool/posttool-skill.ts`, `posttool/skill-completion.ts` (input field only, per design note), `hooks/scripts/effort-evidence-reconcile.ts` (input field only), `tests/effort-evidence.test.ts` (extend), `tests/posttool-skill.test.ts` (extend).
Lands first: U1 (`PendingInlineCompletion.start_position`, `SkillDispatch.admission_position`, `firstLineOffsetWith`).

### U3 — Bootstrap command
Owns: `hooks/scripts/reconcile-transcript-positions.ts` (new), remaining cases in `tests/transcript-positions.test.ts`.
Lands first: U1 (collect/apply), U2 (entry field to copy).

## Criterion → observation map

The brief's done-criteria are the acceptance criteria; proofs run at the real module/CLI boundary with scratch transcripts and state built in the test (standing-design). All sizes: seconds. Rerun trigger for every row: change under the unit's owned surfaces — no model, outside stage or recording involved, so the recorded-output rule never fires.

| # | Criterion | Proof (test : command) | Size | Condition checks |
|---|-----------|----------------------|------|------------------|
| 1 | Same verdicts: retire at next admission, release on collision, refuse close on denial conflict | Existing denied/liveness/conflict suites updated to positions must give identical verdicts — `slot-dispatch.test.ts` (denied-retry, cap, nested, keep-kinds, liveness), `phase-advance-decisions.test.ts` (retire-at-close, conflict kept+reported), `close-attempt-records.test.ts` (one-open-per-transcript, per-transcript decisions). Command: `bun test .claude/hooks/tests/slot-dispatch.test.ts .claude/hooks/tests/phase-advance-decisions.test.ts .claude/hooks/tests/close-attempt-records.test.ts` | min | D2/D3 could break retirement/refusal ordering: the red-first clause is proven by C2's byte test failing on base (base reads the whole file for one open call). D4's in-lock identity re-check is preserved verbatim; the existing race test keeps covering it. |
| 2 | Admission reconcile, slot-collision, phase-close reads bounded by appended tail | `transcript-positions.test.ts`: `fs.readSync` spy keyed by fd→path counts bytes for the transcript while (a) `reconcileDeniedDispatches` retires one positioned record, (b) `claimSlotDispatch` releases an ended positioned claim, (c) `collectDeniedDispatches` resolves a close-time record — each asserts bytes ≤ tail + slack and < file size. Command: `bun test .claude/hooks/tests/transcript-positions.test.ts` | s | D2 could re-read history (group from min position → per-line byte ≥ record position floor keeps the bound; asserted). Traced unbreakable: whole-file `readFileSync` is deleted from the denial path, so no code path can re-add a full read without a new call site. |
| 3 | Half-written last line unconsumed; later read resolves | Same file: transcript ends mid-JSON; reconcile leaves record and leaves `scan_position` before the fragment; append the remainder + `\n`; next reconcile resolves and retires. Second case: position stamped mid-line (file ended mid-line at admission), line completes, reconcile resolves (D1 normalization). Claim variant: result lands after a partial line, collision releases. | s | D2/D6 could consume the fragment (assert watermark < fragment start) or skip normalization (assert mid-line stamp resolves). Temp-edit red: reader yields the carry as a line → position advances past the fragment → case red. |
| 4 | Shrink or dev/ino change invalidates; stale offset never resolves | Same file: truncate below position → same-key retry refused naming the command; replace the file (rm+write, fresh denial for the same id placed *before* the old offset) → refusal stands, record never retires from the stale read. Claim variant: replaced file containing an "ended" result for the held id → collision still refuses naming the command. | s | D2 could check only size (a same-size replace would slip through): dev/ino asserted. D3 could name the command but still apply the stale resolution (assert record kept). |
| 5 | Unpositioned record/claim blocks only same-key retry, its slot, its cap count; refusal names command; others proceed | Same file: unpositioned unfinished record + same-key `openDeclaredOutputWindow` → naming-command refusal; unpositioned claim → same-slot collision refusal naming command, and cap refusal naming command when it counts; `transcript_path: null` claim → plain `slot occupied` (no command); unrelated-session reconcile leaves the unpositioned record and opens its transcript file zero times (`openSync` spy). Spawn case in `slot-dispatch.test.ts`: pretool over an unpositioned claim blocks with the command name in output. | s | D3 could block too widely (unrelated-key and unrelated-session cases assert proceed) or too narrowly (each of the three refusal shapes asserted). |
| 6 | Outside-hooks command reconstructs all position-less state; null-path claims out of scope; next admission doesn't re-read | Same file: seed legacy record (denial stamped, no position), legacy claim with path + appended result, legacy claim with `transcript_path: null`, pending entry whose record carries `admission_position`; run `bun .claude/hooks/scripts/reconcile-transcript-positions.ts`; assert record retired, claim released, null-path claim untouched, entry `start_position` equals the record's `admission_position`; then `reconcileDeniedDispatches` over the stamped records reads ≤ small tail (`readSync` spy — no bootstrap-sized read repeated). | s | D6 could stamp `admission_position` for legacy records (would poison entries — asserted absent) or skip claim stamping (asserted). |
| 7 | Inline interval parses forward from stored position; id-substring fallback without one | `effort-evidence.test.ts`: positioned `findInlineInterval` returns the interval and `readSync` shows bytes bounded by the tail (prefix lines never read); null position finds the interval via substring locate; absent start id → empty open interval, same as base. `posttool-skill.test.ts`: deferred entry's `start_position` equals the record's `admission_position` — proven poisoned-watermark-safe by advancing `scan_position` past the call's result *before* posttool runs, then asserting the entry still holds the earlier admission byte (temp-edit red: copying `scan_position` instead → red); positional skill (no dispatch) → `start_position: null` and reconcile still verifies through the fallback (existing positional test, kept). Command: `bun test .claude/hooks/tests/effort-evidence.test.ts .claude/hooks/tests/posttool-skill.test.ts .claude/hooks/tests/effort-evidence-reconcile.test.ts` | min | D7 could bind the entry to the wrong file when resolved ≠ raw path (assert `start_position.path === entry.transcript_path` else null → fallback); could let invalid position parse from a stale offset (invalid position → fallback, traced: `positionHolds` gates every positioned parse). |

## Test-commit contents (red-first)

All new/updated tests land in one commit on the leaf branch before product code. Red on base is structural for criteria 2–7 (functions and fields don't exist or reads are unbounded). Deliberate-break demonstrations recorded beside their condition above:

- C3: reader consuming a partial trailing line → position test red.
- C4: dropping the dev/ino check → replaced-file case red.
- C7: posttool copying `scan_position` for the entry → watermark case red.

### Red recorded at planning

- `akrogon run-check --name tp-red-4 -- bun test ./.claude/hooks/tests/transcript-positions.test.ts ./.claude/hooks/tests/effort-evidence.test.ts ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/slot-dispatch.test.ts ./.claude/hooks/tests/close-attempt-records.test.ts` → exit 1, `check tp-red-4: 1` at `implementation/check-tp-red-4-1793263893297-2761556.log`: 27 fail / 100 pass — 15 new transcript-positions tests red (`collectDeniedDispatches is not a function`, missing `transcript_path`/`scan_position`/`start_position` fields, `Module not found reconcile-transcript-positions.ts`), 2 new posttool tests red, 5 updated close-attempt tests red, 2 new slot-dispatch cases red.
- `akrogon run-check --name tp-red-final -- bun test --isolate <the five files + phase-advance-decisions, failure-path-close, phase-aware-residue>` → exit 1, `check tp-red-final: 1` at `implementation/check-tp-red-final-1793263941303-2764639.log`: 131 fail / 129 pass — every `runDecide` call site fails `collectDeniedDispatches is not a function` on base (the decide signature change), plus the 27 above.
- Isolation note: running these files in one `bun test` process without `--isolate` produces env-clobber cascades (pre-existing, unrelated to this leaf); all proof commands use `--isolate` or single files.

Docs: none affected — the refusal messages themselves name `bun .claude/hooks/scripts/reconcile-transcript-positions.ts`; no doc lists hook scripts.

Env: no credentials named by the design; `akrogon status` `Missing:` check N/A.

## Implementation notes

2026-10-29 (A, implement):

- The design's `admission_positions` map landed as a field instead: the dispatch record already carries `admission_position`, so posttool copies `dispatch.admission_position` onto the pending entry's `start_position` and no second store exists.
- `scan_position`'s admission-time value is the byte just past the call's own tool_use line (`stampAdmissionPosition`), not the transcript size: a denial already appended when admission runs (canned transcripts, host-stamped blocks) stays inside the resume window. A call id that never appears stamps at EOF.
- The same-key refusal fires for any unfinished record whose position cannot hold, not only blueprint-mode records; the blueprint-mode check only gates the historical refusal message. Records with `transcript_unavailable` or no resolvable transcript keep the old verdicts.
- `denied_position` is stamped on every resolved record (denied or not) at its resolving line; `scan_position` never moves backward when a tail's nextByte sits before a later record's own start.
- claimSlotDispatch gains `agent_id` so claims bind the resolved calling transcript (agent lane included); pending-inline `start_position` is explicit `null` for record-less dispatches.
- The bootstrap command exits 2 when nothing needs reconstruction, 0 when it wrote at least one position or released a claim.

## Report

See `implementation/report.md`.
