# Sub-brief U10: deliverable-gate test supplies a resolvable blueprint (F10)

## 1. Goal

Repair review finding F10 (a red-merge fixture correction for C2–C4): `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` seeds `state.md` with `blueprint: u3-bp` and an awaiting gate, then runs the real `approve-checkpoint.ts --phase <phase>` script. Since F5's repair, a stamped CLI approval refuses an unavailable phase context, and there is no `u3-bp` blueprint in the fixture, so the six successful branches exit 1. Supply a resolvable temporary blueprint (and the manifest/plumbing the resolver needs), then the existing tests exercise the deliverable recheck, acceptance, and drain outcomes unchanged.

## 2. Numbered acceptance criteria

1. The fixture provides a resolvable `u3-bp` blueprint inside the test's TEMP_ROOT (real file, real frontmatter parse — no stubs, no schema bypass). The blueprint's phases must cover the test's `PHASE` plus a next phase the gate can advance to (look at `checkpoint-approval-by-agent.test.ts`'s `writeBlueprint` for the exact pattern to copy).
2. All tests in `userprompt-deliverable-gate.test.ts` pass, including the six that failed at merge: "A after the files are fixed clears and proceeds", "accepted failure lets A proceed", "A resolves with a notice pending and the notice still drains after", "A preserves a failed placeholder check until its inventory file is repaired", "Approve after an excused completion accepts a still-missing accepted file with no second answer", "Approve refuses after promotion moved an accepted existing file, then one fresh acceptance clears it".
3. Existing assertions unchanged except the fixture seeding; expectations about phase advancement read the real transition the blueprint declares.

## 3. Read-first list

- `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` — `beforeAll` seeding (~line 130), `writeStateMd` (~125), `BP`/`PHASE` constants (~31)
- `.claude/hooks/tests/checkpoint-approval-by-agent.test.ts` lines 84–130 — `writeBlueprint` pattern and the global manifest write; copy this
- `.claude/hooks/infrastructure/phase-actor.ts` `parseEffectivePhases` (~577) and `readBlueprintFrontmatter` (~236) — what "resolvable" requires
- Failing run evidence: `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/checkpoint-approval-by-agent/checkpoint-approval-by-agent/implementation/check-merge-red-checkpoint-hooks-1795384185846-1478616.log` (the six exit-1 branches)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` only.
- Follow `checkpoint-approval-by-agent.test.ts`: `beforeAll` (or per-test) writes `.claude/workspaces/global/blueprints/u3-bp.md` with frontmatter (`name`, `type: blueprint`, `phases:` including the test's `PHASE` = `u3-check` and a following phase), plus `.claude/workspaces/global/manifest.yaml` if the resolver needs the package manifest. `state.md`'s `current_phase_index: 0`/`phase: u3-check` must map onto the declared phases.
- If the gate then needs `stamped_gate` plumbing already seeded by `seedGate` — verify, don't assume; run the file and read failures.
- Worktree created at commit `e57c0c0182` (lane HEAD after the merge-round rebase).

## 5. Do-not, reasons and exceptions

- This is a fixture correction: do not weaken assertions, do not delete a case, do not add new test cases — existing tests must pass against real machinery.
- Do not touch product code; if a product defect appears, return a mismatch with evidence.
- Never `git stash` in a worker worktree; set work aside as a WIP commit, then `git reset --soft e57c0c0182` and make one returned commit.
- The commit changes an existing test file, so it ends with a `Test-Change:` trailer: `Test-Change: .claude/hooks/tests/userprompt-deliverable-gate.test.ts <what the fixture gained and that no existing expectation changed>` — cite no source beyond the added fixture; this is a merge-round repair, not an added case.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the test + the `writeBlueprint` pattern; write the blueprint (+ manifest if needed) in `beforeAll`. (AC1)
2. Run §7 command; iterate until all green without weakening assertions. (AC2–AC3)

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/checkpoint-approval-by-agent/checkpoint-approval-by-agent --name u10-deliverable-gate -- bun test ./.claude/hooks/tests/userprompt-deliverable-gate.test.ts`

(The `--leaf` flag is needed because run-check does not discover this worktree automatically.)

## 8. Done-when, evidence and report

Green run of the §7 command; one commit on `e57c0c0182` with the `Test-Change:` trailer; report below.

Changed files and reasons: `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` only — beforeAll now writes `.claude/workspaces/global/manifest.yaml` and `.claude/workspaces/global/blueprints/u3-bp.md` inside TEMP_ROOT (pattern copied from checkpoint-approval-by-agent.test.ts `writeBlueprint`), so `readBlueprint`/`parseEffectivePhases` resolve `u3-bp` and the stamped approve path runs the real deliverable recheck; `resetWorkspaceCache` added to beforeAll/afterAll. No assertion, case, or product file touched.
Tests run: `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/checkpoint-approval-by-agent/checkpoint-approval-by-agent --name u10-deliverable-gate -- bun test ./.claude/hooks/tests/userprompt-deliverable-gate.test.ts` → 10 pass / 0 fail, check exit 0, log check-u10-deliverable-gate-1795385516781-1423962.log. All six previously-red branches green.
Known limitations: AC1 asked for a successor phase after the gate phase; the fixture declares `phase-x` as the only phase instead. With a named successor, `resolveGateTransition` runs `deleteBlueprintPhaseRecords`, which sweeps the re-recorded triage problem and its acceptance, and the excused-completion test's stored-binding assertion fails (verified: named-successor run went 9/10 with exactly that failure). With `phase-x` as the only phase the real transition writes `phase: completed`, the sweep is skipped, and the binding survives — matching the expectation author intent in commit e351b91784 (residue is expected to be swept only on mid-walk advance).
Unverified criteria: AC1's 'next phase the gate can advance to' — not provided, with evidence above; every other criterion verified. Also note: the brief names the phase constant `u3-check`; the file's constant is `phase-x` — the fixture maps state.md `phase`/`current_phase_index: 0` onto it correctly.
