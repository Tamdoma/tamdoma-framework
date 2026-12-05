# Approval proof and the caller check

## Question

1. What proves an operator approval, and how is a fork with otherwise valid decision evidence denied while an authorized caller is allowed?
2. How does the `approval_skill` path (satellite-network-v2, `admin-satellite-approve` and `-reject`, both `context: fork`) pass through the single writer?

### Carries

lean-check-classes Off route (wrong-stops 3b carry): "a fork with otherwise valid decision evidence is denied and an authorized caller allowed before the `selection-writer` branch retires". N3 P6 (`checkpoint-gate`, `user-phase-gate`, prompt checkpoint refusals, `selection-fields`, `progression-tuple`, `selection-writer` after its fix) and P10.

## Findings

map-merged.md W10; map-rebuttal-B.md B4; -C.md 8, 17; -D.md W10/G10; picks-final-check-B.md N1; -C.md 5, 6; -D.md P6. Charting proof: `updatedInput` reaches the Bash command (forks/binding.md).

## Taken

A's pick under semi-autopilot, 2026-12-05.

1. Privileged scripts (`approve-checkpoint.ts`, `select-mockup.ts`, `admin-satellite-approve` and `admin-satellite-reject` `resolve-gate.ts`) refuse a caller with a Claude ancestor unless it presents a single-use, short-lived ticket minted by the Bash hook. The hook mints for a main-session call (`agent_id` null) naming that script, and for a bound worker whose binding names this visit's `approval_skill`, for that skill's own script only (B N1, D). The ticket travels by `updatedInput` (proven) and is recorded consumed. A fork, a wrapper or `bun -e` from a fork gets no ticket and the script refuses. A caller with no Claude ancestor (operator shell) needs no ticket (C5). The `selection-writer` regex retires after the carried pair passes at the real entry: a fork with a valid stamp and valid `--words` is denied, directly and via a wrapper; the main session is allowed; a fork's read-only `grep` of the script is allowed. Rejected: command-text match (misses wrappers, refuses reads; 16 of 17 sampled wrong); prompt-hook-only typed approval (cannot carry a free-text choice, B).
2. The UserPromptSubmit hook stays small: while the current phase is a checkpoint it stamps `{at, phase, entered_at}` for this visit, no decide inside it (C6). At approve, decide requires a stamp of this visit newer than the visit's last binding close (skill-backed checkpoints) or newer than entry (`skill: manual` and `actor: user`); an earlier gate's stamp never counts. Whether the operator's words are consent is the model's reading, as today; the stamp proves the operator spoke after the work was done. Standing dissent (D): a question while awaiting is not an approval; binding to the actual decision is wanted. Not adopted: deciding consent from prompt text would be a text match standing in for a model's choice (standing-design model-choice line).
3. `approval_skill`: the skill's script calls decide's approve action with its proof (prompt stamp, or `recorded_intent` for crash re-approval as today); its P10 checks (spend caps, `assertReviewedBuilds`) stay in the script before the effect (C17, D). The info-gathering approve runs the photo and video intake checks (forks/advance.md 3).
