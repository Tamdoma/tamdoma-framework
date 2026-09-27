# Design: session-lease

## Binding decisions, verbatim

### Chart decision (phase-completion, fork session-scope)
Taken: Operator 2026-09-26: "26a". One live orchestrating session per checkout. The lease is taken at a session's first workflow Skill dispatch, not at session start, refreshed by every hook event from that session, and taken over when idle for 30 minutes or at once by an explicit takeover command. Forks and slots share their parent's session and are unaffected. Worktrees are separate checkouts with their own lease.
Reason: a checkout already has one active workspace (hooks/infrastructure/paths.ts:159-167), so a second orchestrating session already conflicts. The lease removes the class instead of guarding every record (F). The Q24 phase-entry check still applies (B D1).
Extended 2026-09-26 by Q27 and Q29 "All a" (leaf-shape.md): the lease is a root file with its own lock, takeover is a release command, and admin-activate-workspace is lease-scoped.

### Chart decision (phase-completion, fork leaf-shape)
Operator 2026-09-26: "All a, lets go".
- Q27 A: Fable's smaller design plus B1-B5, phase_entered_at kept. advance-phase checks signals hook state holds plus the passed manifest or gate handoff bound to the current phase. No CLI session identity, takeover is a release command. No lease_scoped field. No SubagentStart hook.
- Q29 A: admin-activate-workspace is lease-scoped. An unowned lease is taken, so first setup works.
- Q30 A: no live verification scripts. Proof is hook replays of recorded current-host payloads through the real entry points.
Reason: the smaller shape removes the causes of the gaps instead of guarding each one. The session lease already excludes a second workflow session, so same-session scratch isolation is the remaining case.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

### Excluded here
- Phase advance, the completion check and the CLI evidence rules: phase-advance.
- Per-fork scratch: dispatch-scratch.
- No session scoping of dispatch records, the checkpoint gate or state.md. Ownership is enforced at the mutation boundaries.
- (F) No stored eligibility field, no CLI session identity, no environment variable dependency, no takeover command that names a session.
- No lease at session start, and no lease for non-workflow sessions.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No auth, secrets or user-visible flow beyond the refusal message. (F) Proof is replays of recorded host payloads through the real pretool, posttool and subagentstop entry points on temp repos with an injected clock (Q30). The negative cases are the refused second session with no state change, the refused workspace switch, the former owner's late events, the delayed refresh and the idle boundary.

## Recorded payloads (Q30)
- Uses `.claude/hooks/tests/fixtures/subagent-stop-completion/` (Skill PreToolUse and PostToolUse, SubagentStop) for session A. Session B's events are the same payloads with `session_id` replaced, and the test says so.
- The capture run in phase-advance design.md "Recorded payloads" confirms these fixtures against the installed Claude Code. This leaf adds one captured `admin-activate-workspace` Skill PreToolUse payload from that run as `subagent-stop-completion/activate-pretool.json`.

## Lock order (both, copied byte-identical into phase-advance design)
```
lease lock (rootSpecPath('orchestrator', 'session-lease.json') + '.lock')
  -> hook-state lock (acquireLock, hook-state-core.ts:240)
No code path takes the lease lock while holding the hook-state lock.
```

## Leaf architecture
- Owned:
  - (both) The lease file `rootSpecPath('orchestrator', 'session-lease.json')` (`paths.ts:74-76`) holding `session_id` and `last_seen`, with its own `.lock` using the O_EXCL pattern of `acquireLock` (`hook-state-core.ts:240`). A root file keeps it out of workspace hook state and out of the legacy writer's preservation list (`preserveStrictOwnedState`, hook-state-core.ts:408-447).
  - (F) `isLeaseScoped(skillName: string, hasHandoff: boolean): boolean`, pure, as brief criterion 2 defines it.
  - (B) The lease-owned section:
    - Admission: `.claude/hooks/pretool/pretool-skill.ts` enters `withLeaseAdmission` before :228 and stays in it through dispatch record creation (`openDeclaredOutputWindow`, hook-state-tracking.ts:39-69).
    - Binding: `.claude/hooks/posttool/posttool-skill.ts:109-119` calls `bindDispatchAgent` inside `withLeaseOwner` when the receipt is lease-scoped, and directly otherwise.
    - Hook progression: phase-advance's `withProgression` runs inside `withLeaseOwner(dispatch.session_id, now, held, ...)` for a lease-scoped dispatch, with `held` from the caller when inside admission and null otherwise.
    - CLI and approval: `advance-phase.ts`, `enter-blueprint.ts` and checkpoint approval run `withProgression` inside `withLeaseLock`.
  - (both) `refreshLease(sessionId: string, now: number): void`, called once from each hook entry after stdin is parsed, with the unlocked skip and the locked re-read in brief criterion 5.
  - `.claude/workflow/scripts/release-session-lease.ts` and replay R5.
- Interface (both):
  - (B) `type HeldLease = { lease_path: string; active: boolean }`. Only an outermost wrapper creates one, after acquiring the lease lock, and passes it to its callback. It sets `active` to false and releases the lock in its `finally`, on allow, block and exception. A nested wrapper given a `HeldLease` checks that it is active and names the same root lease path, then runs without locking, and never deactivates it or releases the lock. There is no process-wide marker.
  - (B) `withLeaseAdmission(sessionId: string, now: number, fn: (held: HeldLease) => Promise<AdmissionOutcome>): Promise<LeaseResult<AdmissionOutcome>>` takes the lease lock, takes the lease when free or already owned, awaits `fn`, then deactivates the context and releases the lock in `finally`. Otherwise it returns the refusal without running `fn`. It never exits the process.
  - (B) `type AdmissionOutcome = { decision: 'allow' } | { decision: 'block'; message: string }`. The admission body in `.claude/hooks/pretool/pretool-skill.ts`, including the awaited `runEnforcement` (:359) and record creation (:369-380), returns an outcome instead of calling `exitBlock` (:366) or `exitAllow` (:382). Pretool calls `exitAllow` or `exitBlock` only after `withLeaseAdmission` returns and the lock is released.
  - (B) `withLeaseOwner<Result>(sessionId: string, now: number, held: HeldLease | null, fn: (held: HeldLease) => Result): LeaseResult<Result>` runs `fn` only when `sessionId` owns the lease at `now`. With `held` null it is outermost: it takes the lease lock and creates the context. With `held` given it validates under that held lock. It never takes or renews the lease.
  - (B) `withLeaseLock<Result>(held: HeldLease | null, fn: (held: HeldLease) => Result): Result` takes the lease lock, or reuses `held`, and runs `fn` with no owner check.
  - (B) `type LeaseResult<Result> = { status: 'owner'; value: Result } | { status: 'refused'; reason: 'owned-by-other'; owner: string; last_seen: number } | { status: 'refused'; reason: 'unowned' }`. `withLeaseOwner` on an absent lease, or a present lease whose `now - last_seen` exceeds the idle limit, returns `unowned`, runs `fn` zero times, and never takes or renews it. `now` is injected so the expired case is testable.
  - (B) Nesting. The held-lease context travels as an explicit argument down the reconciliation and completion chain: `reconcilePendingInline` (pretool-skill.ts:83-98, called at :232) receives it from the admission body and passes it through `completeDispatch` to `withLeaseOwner` around `withProgression`. Admission is suspended at `await runEnforcement` (:359), and a call that does not receive the context acquires the lock normally, so an unrelated call during that await is not treated as nested. Today's hook entries are separate processes (the replay harness launches each with `spawnSync`, `.claude/hooks/tests/subagent-stop-completion.test.ts:155-172`). The context rule covers the same-process async boundary.
  - Ownership is read from the file while holding the lease lock. No ownership check takes a lock of its own.
  - The pretool refusal names the owner, last-seen time and `release-session-lease.ts`.
- Exclusions: the dispatch record gains no field. Records are not session-scoped.
- Dependencies (both): phase-advance, which owns `withProgression`, `advance-phase.ts` and `enter-blueprint.ts` that this leaf wraps.
