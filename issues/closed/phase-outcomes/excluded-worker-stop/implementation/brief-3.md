# Brief-3: signal origin and in-mutation retirement checks (U3)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/excluded-worker-stop-u3`

## 1. Goal

New HALT and verification signals carry dispatch and unit origin, only
excluded-only signals retire, unknown-origin signals keep blocking, and
every signal writer plus effort reconciliation checks retirement inside
its state mutation. Binding: D5 (optional `{dispatch_id, unit_id}`
origin, missing origin blocks, check inside the same mutation callback),
D7. Proves criteria 5, 6, 7.

## 2. Numbered acceptance criteria

1. HALT and verification-gate records carry origin `{dispatch_id,
   unit_id}` taken from the completing dispatch and its handoff manifest
   units; records written without origin keep blocking.
2. A pending HALT whose origin is only an excluded design retires; HALTs
   from the selected design, from shared work, or with no recorded
   origin keep blocking `advance-phase`.
3. A signal written concurrently with the selection ends retired or
   blocking, never lost, proven through the real state mutation
   functions (interleave a writer with a selection write in one test).
4. `effort-evidence-reconcile.ts` checks retirement inside its state
   mutation: excluded-only effort failures retire instead of blocking.
5. Retired signals read as retired, never as accepted or passed.
6. One deliberate break (e.g. drop the in-mutation check) turns the
   criterion-6 test red.

New tests need no cited source. Do not change any existing assertion,
fixture, or recorded output; on conflict return a mismatch.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/infrastructure/hook-state-gates.ts` (`setPendingHalt`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts`
  (`setPendingVerificationGate`, dispatch resolution)
- `.claude/hooks/infrastructure/hook-state-core.ts` (signal state shapes)
- `.claude/hooks/posttool/skill-completion.ts` (`recordSkillHalt`,
  dispatch context available at completion)
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` (failure writes)
- `.claude/workflow/scripts/advance-phase.ts` (`pendingRefusals`)
- `.claude/skills/_shared/scripts/active-set.ts` plus the U1 retired-set
  reader (landed before this wave; read, do not edit)
- Pattern to copy: the U2 `pendingRefusals` entry for unconfirmed
  termination (named refusal strings, helper in tracking).

## 4. Change list and needed interfaces

- `hook-state-core.ts`: optional `origin?: {dispatch_id, unit_id}` on
  `PendingHaltState` and `PendingVerificationGateState`; a `retired`
  marker on retired signals (e.g. `status: 'retired'` or a
  `retired_signals` list; smallest shape that D7 can assert).
- `hook-state-gates.ts`: `setPendingHalt` accepts origin and checks
  retirement inside the same `mutateHookStateStrict` callback.
- `hook-state-tracking.ts`: same for `setPendingVerificationGate`.
- `skill-completion.ts`: `recordSkillHalt` and the verification-gate
  path pass the completing dispatch id and handoff unit ids as origin.
- `effort-evidence-reconcile.ts`: failure and deferred writes check
  retirement inside their mutations.
- `advance-phase.ts`: `pendingRefusals` skips retired-only signals and
  keeps blocking on selected, shared, and unknown-origin ones.
- New `.claude/hooks/tests/retirement-signals.test.ts`.
- `.claude/workflow/orchestrator/halt.md`: one sentence on the
  pending-halt gate retirement case.
- Grep `.claude/skills/design-variant-batch/`,
  `.claude/workflow/orchestrator/`, `.claude/docs/validation.md` for
  dispatch, HALT, and verification-gate claims; report any further stale
  claim as a finding in the return, do not expand scope to fix it.
- Chunks landing first: U1 (retired-set reader), U2 (core, tracking,
  advance-phase). Owned paths: the files above plus the new test.
  Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch selection, admission, stop/termination, retry, or spine
  paths. Exception: the three follow-up files named above (core,
  tracking, advance-phase), which U2 landed first.
- Do not retire unknown-origin signals; D5 keeps them blocking because
  silent retirement of an unrelated failure is the named consequence.
  Exception: none.
- Do not check retirement outside the mutation; criterion 6 needs the
  check inside it. Exception: none.
- Do not change scope or an interface on conflict; return a mismatch
  with evidence. Exception: a revised brief from A.
- Restated: sibling paths closed except the three named follow-ups,
  unknown origin blocks, check inside the mutation, mismatch on
  conflict unless A revises the brief.

## 6. Ordered steps

1. Read the read-first files plus the landed U1 reader and U2 helpers;
   confirm origin availability at completion time (criteria 1-2).
2. Write the new test first, including the interleave case; watch it
   fail (all criteria).
3. Add origin fields plus the retired marker (criteria 1, 5).
4. Thread origin through completion and add in-mutation checks in all
   three writers plus reconciliation (criteria 1-4).
5. Honor retirement in `pendingRefusals`; add the halt.md sentence; run
   the doc grep (criteria 2, 5).
6. Deliberate-break check, section 7 commands, surgical `checksums.json`
   update for touched pinned files only, then commit owned paths.

Advisory size: about 8 files, under 32 turns.

## 7. Commands

Gate before returning (run from the worktree):

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Iterate with:

```sh
bun test --isolate ./.claude/hooks/tests/retirement-signals.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, the gate passes, checksums cover touched
pinned files, and only owned paths are committed. Paste command results.
Link criteria 5-7 to the test. End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
