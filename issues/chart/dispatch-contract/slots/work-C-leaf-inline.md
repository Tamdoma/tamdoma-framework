---
leaf: inline-dispatch-finish
slot: C
review: implementer-verification
head: aeb0b7f825a
verdict: defects-found
---

# Leaf-review evidence: inline-dispatch-finish (slot C)

Verified against HEAD aeb0b7f825a. Findings keyed by the review's numbered checks.

## F1 — Criterion 3 checkpoint half cannot pass (blocks implementation)

Criterion 3: "refused by advance-phase.ts with the recheck command in the
message, on the plain advance route and on the checkpoint approve route."

- Plain route OK: `decide()` (.claude/workflow/scripts/advance-phase.ts)
  computes `records = blueprintPhaseRecords(...)` then hits
  `refuse('this phase advances from its completion')` (:865) when every
  record is unfinished. `recordReplayHint(record)` (:323) appends
  `; recheck with ` + `replayCommand(record)` (hook-state-tracking.ts:1940
  builds `bun .claude/hooks/scripts/recheck-completion.ts --step <phase|skill>
  --session --window --opened_at`). The records list is in scope at :865.
- Checkpoint approve route is NOT advance-phase.ts: it is the user-prompt
  path `handleCheckpoint` -> `controls.resolveCheckpointGate` ->
  `resolveGateTransition` (userprompt-controls.ts:140-193;
  hook-state-checkpoint.ts:333-547). The gate only arms from a completion
  (`checkedProgression` writes `state.checkpoint_gate` on
  `matchedPhase.checkpoint`, posttool-core.ts:416-436;
  `armManualCheckpointGateForPhase` arms on entry ONLY for
  `skill === 'manual'`, hook-state-checkpoint.ts:224-230). A forgotten
  Return means no completion, so no gate, so `handleCheckpoint` returns
  false at :141-144 (gate not actionable) and APPROVE is a plain prompt;
  no refusal anywhere on the route.
- Even if approve were reached with no persisted gate,
  `resolveGateTransition` returns `{status:'resolved', gate:null}`
  silently (hook-state-checkpoint.ts:338-343).
- advance-phase.ts on a checkpoint phase refuses earlier at :839-841
  ("advances on the operator approval path"), before the records read, so
  the owned refusal line never fires there either.
- Both skills do run checkpoint phases (redirect-continuity extension:
  redirect-map-review checkpoint:true; emdash-cms: emdash-launch-preflight,
  emdash-convert, emdash-first-boot, emdash-acceptance, emdash-alert-test,
  emdash-go-live-ready checkpoint:true), so the case is real.
- Making the approve route refuse would require hook-state-checkpoint.ts
  or userprompt-controls.ts — outside owned surfaces (design lists only
  advance-phase.ts's refusal line and checkpoint-skip.test.ts). K5's claim
  that the checkpoint approve route surfaces the recheck command is wrong
  at HEAD.

## F2 — Criterion 4 blueprint half cannot fail visibly (blocks implementation)

Criterion 4: "a run whose declared-output window or direct record has
expired fails visibly: the log write is refused or the recheck names the
expiry."

- Window TTL: `DECLARED_OUTPUT_WINDOW_TTL_MS` (3_600_000); windows prune
  lazily at read in `anyLiveDeclaredOutputWindow` ->
  `pruneExpiredDeclaredOutputWindows` (hook-state-tracking.ts:2535-2553).
  Sole write-enforcement consumer: `validateWritePath`
  (validate-orchestrator-work.ts:371) requires a non-empty caller.agentId
  AND a window match. Inline runs have no agent, so the window guards
  nothing on the inline path (K9 already notes the skills dispatch no
  other skill).
- Log writes: `decideSkillOutputPath` lets a log-path write through on the
  skill's registered output contract — no window involved; and
  `validateLogRoute` resolves context via `logFactsContextForLogPath`
  (log-facts.ts:431-447), which falls back from windows to the live
  `skill_dispatches` record — still present, because blueprint
  current-slot records are TTL-exempt (`skillDispatchExpired`,
  hook-state-tracking.ts:496-508). The skills write logs through bun
  scripts anyway (Bash writes bypass the Write validator).
- Recheck after blueprint window expiry: the record is live, the selector
  resolves, completion proceeds normally. Nothing names expiry.
- Direct mode: after `pruneSkillDispatches` deletes the record (unclaimed
  `opened_at + TTL`, preserving an attempt_record), `--step <skill>`
  prints "unknown step '<skill>'" and the selector form prints "archived
  attempt <opened_at> lacks replay inputs (live record required)"
  (`resolveSelector`, recheck-completion.ts) — neither names expiry. A
  Write-tool log write there IS refused, but by 'log-facts-context-missing'
  (log not declared output of a dispatched handoff), not by expiry.
- The leaf owns recheck-completion.ts, so an expiry check could be added
  to the inline kind, but brief/design never name that mechanism; K7
  promises a visible failure and none exists today.

## F3 — Criterion 1 "prints nothing" overclaims; stamp wording inaccurate (minor wording / guess)

- `main` in posttool-skill.ts always calls `takeCompletionNotices` and
  prints queued lines for the session (:276-285). Design K4 says keep
  bookkeeping and suppress "every printed result"; it never says whether
  the session notice drain is kept. Criterion 1's "prints nothing" fails
  whenever an unrelated notice is queued; suppressing the drain would
  strand notices owned by other dispatches. Boundary needs stating.
- "every inline call leaves the forked:false stamp": `stampDispatchForked`
  runs only when `dispatch !== null` (posttool-skill.ts:198-201). The
  seven recordless positional calls stamp nothing — false as written,
  harmless in effect. Slot release is a no-op for all nine inline skills
  (`isSlotSkillName` = /^meta-batch-slot-\d+$/ only).

## F4 — "completion already passed" fires for more than passed records (minor wording)

Literal string is `'completion already passed'` in `eligibility`
(recheck-completion.ts), printed as
`recheck-completion: refused: completion already passed (step '<step>')`.
The same reason also refuses records whose handoff phase != current
workspace phase (one branch, both conditions). Criterion 2's "run a third
time it refuses" is passable; "passed records only" is imprecise.

## F5 — Inline kind must outrank 'killed'; ordering unstated (guess)

Design says "selected before the unclaimed fork branch and for a claimed
inline record finalized blocked". `replayKind` returns 'killed' for a
claimed, completed, `failure_evidence: killed run:*` record and `main`
branches killed -> `replayForkCompletion` (requires worker evidence an
inline record never has). For K2's re-judge-on-plain-completer the inline
kind must also win 'killed' before that branch. Buildable; precedence not
stated.

## Non-findings (confirmed at HEAD)

- Criterion 2 direct mode: parity holds — a forked direct-mode completion
  runs `commitVerifiedStepOutputs` and a no-op `processProgression`
  (blueprint-only path). "arms checkpoint, step commit and progression as
  a forked completion does" is exact: neither mode arms in direct.
- `claimDispatch` (hook-state-tracking.ts:843) re-exported via
  hook-state.ts:83; prunes then claims, returns boolean. Caller must
  mirror `dispatch.claimed_at` onto its snapshot — `completeDispatchResult`
  with `recheck:true` returns null when `claimed_at === undefined`
  (skill-completion.ts:~198).
- Gates before lock work for unclaimed records: `resolveAttempt`/
  `candidatesForStep` match without claim checks;
  `executeVerificationGates` stamps `expected_claim = claimed_at ?? null`
  and `assertGateAttempt` accepts that.
- Selector ambiguity: `candidatesForStep` refuses >1 matches with
  candidate selectors (no guess). `--step <skill>` matches
  `record.skill`; blueprint matches `handoff.phase`.
- All quoted test titles exist verbatim in posttool-skill.test.ts
  (:491 delete-me; keepers :353/:380/:804; killed-run :283/:784/:793).
  Owned test files exist: lost-receipt-replay.test.ts,
  phase-advance-decisions.test.ts, checkpoint-skip.test.ts. No other test
  asserts launch-time completion/NO_LOG for real inline skills;
  pretool-skill.test.ts:1480s drives only the pretool hook for
  dev-build-redirects.
- Consumers of the forked:false stamp: `isNeverForked`
  (hook-state-tracking.ts:1409) read at advance-phase.ts:432/509 and
  stop-excluded-worker.ts:486 — the stamp is still written for the two
  handoff skills. effort-evidence-reconcile consumes only
  pending_inline_completions (pinned forked path), untouched.
- Expiry simulation is established: tests backdate `opened_at`
  (close-attempt-records.test.ts:171, phase-advance-decisions.test.ts:906,
  stop-excluded-worker.test.ts:681) and `expires_at`
  (declared-output-window.test.ts:973, stop-excluded-worker.test.ts:273).
