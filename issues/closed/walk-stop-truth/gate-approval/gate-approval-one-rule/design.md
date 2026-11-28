# Design: gate-approval-one-rule

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### hook-misfires (forks/hook-misfires.md), heading `## Taken`, A's pick under full autopilot, 2026-11-23

A's pick under full autopilot, 2026-11-23, after blind notes, merge, rebuttals and one final-shape check. Signposts that decided: 3a (one approval rule in one transition), 4a (the stamp is a spend guard; the path check is a safety guard), and the operator's "remove before add".

Q1 approval in a user phase (#801). B's script-only form, with C's shared-transition placement.
1. `resolveGateTransition` admits an `approve` of an `awaiting_user` gate only with a proof, a discriminated parameter required in the type with no default: `{ kind: 'stamp', stampedGate }` checked against the gate's `prompt_stamp` as today, or `{ kind: 'recorded_intent', recordedAt }` persisted with the outcome in place of a stamp. `approveSatelliteGate` takes the proof as a required parameter: its CLI entry passes the stamp, `approveSatelliteGateFromIntent` passes the recorded intent after its existing hash and site checks. `admin-satellite-reject/scripts/resolve-gate.ts` (partial-reject approve) passes the stamp. The legacy clear of an unstamped approve when the phase state is unavailable is deleted: every approve needs a computable next phase (B P2).
2. `user-phase-gate.ts` is not touched. The three messages that name a refused path come from one helper printing the runnable command for the open gate: for an owned gate `bun .claude/skills/<approval_skill>/scripts/resolve-gate.ts <network_id>` with `network_id` from the blueprint bindings and the caps flags named as placeholders, otherwise `approve-checkpoint.ts --phase <x>`. The main session runs it after the operator's prompt.
3. The gate skills (`admin-satellite-approve`, `-reject`, `-discard`) are not changed. Removing `context: fork`, a fork-refusal entry for `resolve-gate.ts`, or deleting the skills is recorded only (standing dissent C on fork parity).
Rejected: admit `approval_skill` in `user-phase-gate` (A's and C's blind form: adds a hook exception for one of three gate skills, and a paid fork to run one script; B R1, C rebuttal). Stamp per caller (A's blind form: the placement that left this script out of the closed leaf; B R3). Fork-refusal regex alone (breaks the skill's own fork, main session still unprompted).

- Correction 2026-11-23 after the leaf review (A's pick, one batch):
  - Q2 `.env` rule now: refuse a segment equal to `.env`, `.envrc` or `.env.local`, or matching `.env.<x>.local`, the set `.gitignore` names, plus `.envrc` kept from today's root refusal (B K4). Reason: `dev-build-astro/kit/README.md` commits `.env.production`, `.env.development` and `.env.example` (URL-only, no secrets), so "a segment starting `.env`" would refuse every Astro build handoff that names them, #836 with new names (B leaf review X1, correcting B's own P7). Replaces "a segment starting `.env`".
  - Q1 part 2: the helper prints the runnable command alone on one line, with the blueprint's binding values in declared order, and names the caps flags in a separate sentence; a placeholder inside the command is not runnable (B G1, G2; C).

Exclusions: Q2 belongs to path-segment-check. The gate skills' frontmatter, a fork-refusal entry for `resolve-gate.ts` and skill deletion are recorded only. A reject at `network-human-gate` gets no printed command (Off route).

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a proven bug: criterion 1 fails before for the approve script. Fixtures that approve without a prompt are false expectations of an unprompted approve and gain a stamp the way production gets one, by running the UserPromptSubmit hook, never a hand-written state field. The forked-caller case is dropped as a duplicate of the script case (the transition never reads the caller). No machinery.

## Held disagreements

- not a decision, the decision stands: against Q1 part 3. C holds that the approve skill should drop `context: fork` and `resolve-gate.ts` should join the fork refusal, for parity with `approve-checkpoint.ts`. Raised by C in its rebuttal and final check; unanswered by the operator.

## Leaf architecture

- Owned surfaces: `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`resolveCheckpointGate`, the private `resolveGateTransition`, the legacy clear, the resolve refusal message), `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`, `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`, `.claude/workflow/scripts/approve-checkpoint.ts`, the `checkpoint-gate.ts` rule message, one new message helper, and the tests and fixtures that approve.
- The stamp is written only by the private `stampCheckpointPrompt` in `userprompt-controls.ts` from a real operator prompt while the gate awaits; task notifications are excluded. Fixtures obtain it by running the UserPromptSubmit hook (B).
- `approveSatelliteGateFromIntent` calls `approveSatelliteGate`, so the proof is that function's parameter, not a read inside it (B).
- The gate holds only `approval_skill`; the script path follows the rule `skills/<approval_skill>/scripts/resolve-gate.ts`, true for the one owner today. The blueprint declares `bindings: [network_id]`, so the printed values come from the bindings in declared order (B).
- `hooks:typecheck` covers `.claude/hooks/` including its tests; `skills:typecheck` covers skill scripts but excludes tests, so the `@ts-expect-error` call lives in a hooks test, and criterion 5 also carries a run-time refusal (B, C).
- Fixtures to update: `run-satellite-update-replay.ts`, `test-satellite-network-blueprint.ts`, `resolve-gate.test.ts`, `manual-gate-entry.test.ts`, `admin-satellite-discard/test/body-binding-gate.test.ts`, `admin-satellite-discard/test/reject-branch.test.ts` (B,C).
- Consumers that relied on the legacy clear: fixtures run with no phase state. Open for the plan: list them and give each a computable next phase.
