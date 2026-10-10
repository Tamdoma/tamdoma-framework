# Brief-5: outcome spine stage 7 (U5)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/excluded-worker-stop-u5`

## 1. Goal

Add the retirement and termination stage to the outcome spine in
`bun run hooks:selftest`, replaying the recorded harness termination
and deleting the stage-7 stand-in. Binding: D8 (replay the recorded
criterion-2 run, run retirement plus the termination record real, delete
only the stage-7 `test.todo`). Proves criterion 8.

## 2. Numbered acceptance criteria

1. The spine test gains a real stage 7: harness termination replays from
   the committed recording, and the retirement plus termination-record
   logic runs for real against the replayed material.
2. Only the stage-7 `test.todo` is deleted; the stages 5, 6, 8 stand-ins
   stay untouched.
3. The recording carries source, revision, date, and capture command and
   is never hand-patched (A supplies the captured directory; this unit
   places it verbatim).
4. No existing stage-1-4 expectation changes.
5. The full spine file passes under `bun run hooks:selftest`.

New tests need no cited source. Do not change any existing assertion,
fixture, or recorded output; on conflict return a mismatch.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (stages 1-4 real,
  5-8 stand-ins; materialization pattern)
- `.claude/workflow/scripts/lib/session-trace.ts` (recording shape)
- `.claude/skills/_shared/scripts/active-set.ts` plus the U1 retired-set
  reader (landed; read, do not edit)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (U2 termination
  helpers; landed; read, do not edit)
- Pattern to copy: the stage 1-4 materialization block (seeded snapshot
  into a temp root, `CLAUDE_PROJECT_DIR` pinned at it).

## 4. Change list and needed interfaces

- `.claude/hooks/tests/unit-outcome-spine.test.ts`: add the stage-7
  describe block, delete only the stage-7 `test.todo` line.
- New `.claude/hooks/tests/fixtures/outcome-spine/stage-7/` holding the
  recording A captured from the U2 live proof (A pastes the source path
  into this brief before the wave starts; place it verbatim).
- Recording source path (filled by A before spawn): <TBD>.
- Chunks landing first: U1, U2, U3, U4. Owned paths: the spine test
  file plus the new fixture dir. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any source file; this unit touches the spine test and its
  fixture dir only. Exception: none.
- Do not hand-patch the recording or invent its bytes; a mismatch in
  the capture is returned, not fixed up. Exception: none.
- Do not touch the stages 5, 6, 8 stand-ins; sibling leaves own them.
  Exception: none.
- Do not change scope or an interface on conflict; return a mismatch
  with evidence. Exception: a revised brief from A.
- Restated: test plus fixtures only, verbatim recording, other
  stand-ins stay, mismatch on conflict unless A revises the brief.

## 6. Ordered steps

1. Read the spine test and the U1/U2 readers; confirm the replay seam
   (criteria 1-2).
2. Place the recording verbatim; verify its metadata lines (criterion 3).
3. Write the stage-7 block; watch it fail before wiring the real logic
   (criteria 1, 4).
4. Run the spine file, then the section 7 commands (criterion 5).
5. Commit owned paths with a `Test-Change:` trailer naming the added
   stage-7 block and that no existing expectation changed.

Advisory size: about 2 files, under 10 turns.

## 7. Commands

Gate before returning (run from the worktree):

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Iterate with:

```sh
bun test --isolate ./.claude/hooks/tests/unit-outcome-spine.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, the gate passes, and only owned paths are
committed. Paste command results. Link criterion 8 to the spine run.
End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
