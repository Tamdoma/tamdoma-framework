# Worker brief 2 — Runtime field plumbing + prompt refusals (plan W1U2)

## 1. Goal

Implement plan decisions D1, D2, D3, D4, D5, D9, D10 of the gate-approval-skill
leaf: `ParsedPhase` and `CheckpointGateState` gain `approval_skill?: string`;
every gate-record production copies it from the parsed phase; a generic
approve/`A`/`approved.` or `CHECKPOINT OVERRIDE: SKIP` on a gate carrying the
field is refused inside the UserPromptSubmit hook with a reply naming that
skill, leaving the gate armed and the phase unchanged. Scope: five hook files
only. The schema, validator, blueprint frontmatter and docs belong to a sibling
unit — do not touch them.

## 2. Numbered acceptance criteria

1. `bun test --timeout=60000 ./.claude/hooks/tests/checkpoint-approval-skill.test.ts`
   is green: generic approve prompts (`Approve`, `A`, `approved.`) and
   `CHECKPOINT OVERRIDE: SKIP` on the armed `network-human-gate` gate leave it
   armed with stdout naming `admin-satellite-approve`; the unrun-phase
   transient skip is refused the same way. These cases are red before this
   unit (the armed record lacks `approval_skill`; the transient skip resolves).
2. `bun test --timeout=120000 ./.claude/hooks/tests/checkpoint-skip.test.ts`
   and `bun test --timeout=120000 ./.claude/hooks/tests/resolve-gate.test.ts`
   stay green, including the new resolve-gate case proving
   `approveSatelliteGate` resolves an `approval_skill` gate, records caps and
   advances.
3. `bun run hooks:typecheck` is clean (or reports no new errors on touched
   files versus `git stash` baseline if the tree has pre-existing errors).
4. A gate record produced before this change (no `approval_skill` key) behaves
   exactly as before — covered by criterion 2's existing cases.

## 3. Read-first list

- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase` (:47-61),
  `normalizePhase` (:305-326), `optionalString` (:283).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `CheckpointGateState` (:51-62).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `setCheckpointGate`
  (:162), `armManualCheckpointGateForPhase` (:225-260), `transientSkipTarget`
  (:266-288), `resolveGateTransition` (~:340).
- `.claude/hooks/posttool/posttool-core.ts` — checkpoint gate record built at
  ~:410-428 inside the `progression.matchedPhase.checkpoint` branch.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpoint` (~:141),
  `handleCheckpointOverride` (~:213-237).
- `.claude/hooks/tests/checkpoint-approval-skill.test.ts` — committed planned
  cases; run, do not edit.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `phase-actor.ts`: `ParsedPhase` gains
  `approval_skill?: string; // optional skill that owns this checkpoint's approval`
  and `normalizePhase` gains
  `approval_skill: optionalString(phase.approval_skill),`.
- `hook-state-core.ts`: `CheckpointGateState` gains
  `approval_skill?: string;` (optional; gates armed before the field existed
  lack it and behave as today).
- `hook-state-checkpoint.ts`:
  - `setCheckpointGate` gains `approvalSkill?: string` in its destructured arg
    type and puts `approval_skill: approvalSkill` on the built record
    (undefined = field absent, matching arming).
  - `armManualCheckpointGateForPhase` puts `approval_skill: entered.approval_skill`
    on the built record.
  - `transientSkipTarget` puts `approval_skill: current.approval_skill` on the
    built record.
- `posttool-core.ts`: the inline gate record in the `matchedPhase.checkpoint`
  branch puts `approval_skill: progression.matchedPhase.approval_skill`.
- `userprompt-controls.ts`:
  - In `handleCheckpoint`, inside the `decision.action === 'approve'` branch
    and before `deliverableRefusal`: when `gate.approval_skill` is set, emit
    BLOCK `checkpoint-approval-skill-blocked`, write `additionalContext`
    naming the skill, return true. Suggested text:
    `Phase "<phase>" is approved only through <approval_skill>; run that skill
    to resolve this checkpoint — this response resolved nothing.`
    (Field name interpolations, not a locked string.)
  - In `handleCheckpointOverride`, after `target` is computed
    (`gate ?? controls.unrunCheckpointSkipTarget()`) and before
    `deliverableRefusal`: when `target.approval_skill` is set, the same
    refusal shape naming `action: 'skip'` in the emit fields.
  - `resolveGateTransition`, `resolveCheckpointGate`, `checkpoint-gate.ts`
    stay untouched: `admin-satellite-approve` resolves the gate through the
    existing unconditional transition (plan D10).
- Shared test resource: none. Chunks that must land first: none (wave 1).
- Owned paths: only the five files above. Tests live in the lane commit —
  do not create or edit test files.

## 5. Do-not, reasons and exceptions

- Do not touch `.claude/schemas/`, `validate-yaml-frontmatter.ts`,
  `satellite-network-v2.md` or docs — sibling unit owns them; editing collides
  on cherry-pick.
- Do not refuse `review`/`changes`/`stop` actions or `RESUME` — the design
  locks "other replies and phases are unchanged".
- Do not put the refusal inside `resolveGateTransition` or `resolve-gate.ts` —
  plan D10 keeps the transition path unconditional so the owning skill still
  resolves; the prompt layer is the locked refusal site.
- Do not edit any test file — tests are locked; a red planned test on correct
  code returns a mismatch.
- A conflicting requirement (e.g. an interface that cannot carry the optional
  field) returns a mismatch with evidence to A; the exception is a revised
  brief from A authorizing that change.

Reasons restated: file collisions, locked refusal site and action set, locked
tests; deviations only via revised brief.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install
   --frozen-lockfile --backend=copyfile'` in the worker worktree.
2. Edit `phase-actor.ts`, `hook-state-core.ts`, `hook-state-checkpoint.ts`,
   `posttool-core.ts` (field + three record copies + helper param).
   Criteria 2, 4.
3. Edit `userprompt-controls.ts` (two refusals). Criterion 1.
4. Run section 7 commands; the new-file suite must be fully green and the two
   existing suites must stay green.

Advisory size: about 5 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name approval-skill-tests -- bun test --timeout=60000
  ./.claude/hooks/tests/checkpoint-approval-skill.test.ts`
- `akrogon run-check --name checkpoint-skip-tests -- bun test --timeout=120000
  ./.claude/hooks/tests/checkpoint-skip.test.ts`
- `akrogon run-check --name resolve-gate-tests -- bun test --timeout=120000
  ./.claude/hooks/tests/resolve-gate.test.ts`
- `akrogon run-check --name hooks-typecheck -- bun run hooks:typecheck`

No other test command is run; `akrogon verify` and criterion proofs are A's.

## 8. Done-when, evidence and report

All four acceptance criteria green with pasted `check <label>: <exit> <path>`
lines; one commit on the detached worktree HEAD containing only the five owned
files; report the commit id. Commit message: `feat(gate-approval-skill):
approval_skill gate field and prompt refusals`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
