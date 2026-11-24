# hook-misfires notes, slot B

Checked at HEAD on 2026-11-23. Paths are under `.claude/`. Evidence tier is `practitioner` (read or run by me today) unless marked.

## Q1 approval in a user phase (#801)

### What stops self-approval today

- G1, generic gates. `approve-checkpoint.ts` needs an operator prompt stamp on the gate (`workflow/scripts/approve-checkpoint.ts:42`). The stamp is written only by the UserPromptSubmit hook (`hooks/userprompt/userprompt-controls.ts:269-291`). A forked caller is refused (`hooks/pretool/pretool-bash-lease.ts:27-28`).
- G2, spend gate, Skill path. `user-phase-gate.ts:53-58` blocks every Skill. It stops the agent and the legitimate call alike.
- G3, spend gate, direct script. Nothing that needs an operator.
  - `resolve-gate.ts:190-193` checks only that the gate exists and names the phase. It passes no `stampedGate` (`:209-214`).
  - `resolveGateTransition` checks the stamp only when one is passed (`hooks/infrastructure/hook-state-checkpoint.ts:433-434`).
  - The fork refusal names `select-mockup|approve-checkpoint` only, so a forked worker may run `resolve-gate.ts`.
  - The caps are whatever numbers the caller types. `purchase-domains.ts:443` then enforces those numbers.
  - What remains is evidence checks: readiness pass, freshness, tree hashes.

The gate that approves money has the weakest rule.

### Loop

The gate refuses the named path, the agent finds the script, and the bypass becomes the practice. The stock is instructions that name a refused path: three at HEAD (`enforcement/rules/checkpoint-gate.ts:176`, `hook-state-checkpoint.ts:486`, `approve-checkpoint.ts:46`). The closed leaf's balancing loop (operator prompt, stamp, one script) does not include this gate.

### Pick: one approval rule, and the script is the door

1. The stamp check moves into the shared transition. `approve` needs an `awaiting_user` gate with a prompt stamp, for every owner. `stampedGate` becomes required in the type for an approve, and `resolve-gate.ts` passes it.
2. The three messages come from one helper that prints the runnable command for the open gate: the owner's script for an owned gate, `approve-checkpoint.ts --phase <x>` otherwise. The main session runs it, as for every other gate.
3. `user-phase-gate.ts` is not touched. A user phase runs no Skill, with no exception.

Reason: this removes the refused instruction instead of adding an exemption, and closes G3. The skill adds nothing to the script: every Process step in `skills/admin-satellite-approve/SKILL.md` is "the script does X", nothing in `hooks/` or `workflow/` reads its log, and the replays already call the script directly (`workflow/scripts/run-satellite-update-replay.ts:1508`). Signpost 4a: the stamp is a spend guard, and the workflow hook gains no branch.

Cost: the replay and blueprint fixtures that approve with no prompt need a stamp (five `runScript` sites, `test-satellite-network-blueprint.ts:378`). CHART.md `## Destination` says "admits its declared approval skill" and would read "the declared approval runs in its user phase".

### Rejected

- O1, `user-phase-gate` admits `approval_skill`. It adds a hook branch and a paid Opus fork (`context: fork`) to run one script. A forked agent then resolves a gate, which the selection-writer rule forbids for the generic gate. Alone it leaves G3 open.
- O2, O1 plus the stamp. It closes G3 but keeps the fork and the exemption. My fallback if the Skill must stay.
- O3, add `resolve-gate` to the fork-refusal regex. It breaks the skill's own fork and the main session still approves with no operator turn.
- O4, message text only. G3 stays.

### Evidence

- Closed leaf rule: "a checkpoint clears only when the orchestrator, having recognized the operator approved, runs one script naming the open gate" (`issues/closed/checkpoint-approval-by-agent/ISSUE.md`, commit `1c28106cfc`, 2026-11-22). Tier `operator`.
- #801 was filed at release `cddfcc1156` (2026-11-21), before that leaf. Its UserPromptSubmit message is gone at HEAD. The other three remain.
- Only one phase declares `approval_skill` (`workspaces/seo/blueprints/satellite-network-v2.md:79`).
- Past mistake 3 in `map-merged.md`: "one message of four before #801".

### Pitfalls

- P1, `--from-recorded-intent` approves with no operator prompt by design. Removed by a part of the option: the approve call carries one of two proofs, a stamp or the recorded intent, as a discriminated field.
- P2, any prompt stamps the gate, so the stamp proves an operator turn, not consent. The closed leaf accepted this.
- P3, the helper must know the owner's script. With one owner, the gate can carry the command string from the blueprint in place of the skill name. Removed by a done-criterion: the printed command resolves a stamped fixture gate, and is refused unstamped from the main session and from a fork.
- P4, an operator who types `/admin-satellite-approve` may still reach the fork. Charting probe: does a typed slash skill pass the Skill pretool hook. Either answer is safe, because the stamp is in the transition.

### Unasked

- Q-a: should the caps come from the operator's words? Today the agent types them. The smallest step is to record the stamp text beside `purchase_approval` in the ledger. That is a record, not a check.

Leaf: `gate-approval-one-rule`. No dependency on Q2 or step-outcome. It shares `hook-state-checkpoint.ts` with step-outcome Q5 as file overlap only.

## Q2 path traversal test (#836)

### Loop

One helper holds substring tests that stand in for structure tests. Each false refusal costs a composed handoff and a redispatch. The workaround passes the folder instead of the files, so the guard makes the audit less exact.

### Pick: a segment test in the same line

`inputPath.split(/[/\\]/).includes('..')` replaces `inputPath.includes('..')` at `hooks/infrastructure/path-security.ts:55`. All five call sites inherit it (`handoff-resolver.ts:192,197`, `validation/validate-handoff-schema.ts:772,1021,1395`). No step, call or check is added, which fits the lock. The repo already uses this idiom (`validation/validate-spec-path.ts:566`, `validation/business-write-gate.ts:144`).

The same leaf fixes the same class in the same function, lines 67-73. Run today:

- `website/src/pages/credentials.astro` is refused as sensitive.
- `website/src/content/secrets/x.md` and `.environment/x` are refused.
- `website/.env` and `website/.env.production` pass, because `^\.env` is anchored to the string start.

Each sensitive pattern becomes a segment test: a segment equal to `.git`, or one that is `.env` or starts with `.env.`. The `credentials` and `secrets` substring patterns are deleted or made segment-exact (past mistake 3).

Cost: one file, a few lines, cases in the existing `hooks/tests/path-security.test.ts`.

### Rejected

- O1, resolved-path containment (the issue's suggestion). It needs the repo root and the file system in a pure string helper. The segment test plus the prefix rule at lines 80-93 already keep a path inside the repo. It is a second check, against the lock.
- O2, delete the `..` test. `website/../../x` passes the prefix rule, so a real traversal is admitted.
- O3, allow `[...` by pattern. One instance. `licenses..astro` stays refused.
- O4, pass the folder. Site-only, against the lock.

### Evidence

- I ran `validatePathSecurity` on these paths (bun, 2026-11-23). `[...home].astro`, `licenses..astro`, `a/../b`, `website/..` and `website\..\x` are all refused as traversal.
- `hooks/tests/path-security.test.ts:25` holds one traversal case, `../secret.md`.
- `learnings/LESSONS.md:102` (2026-09-23) records the same substring-for-structure mistake in another check.
- Lock: INTAKE `#836` `## Operator decision`. Tier `operator`.

### Pitfalls

- P5, backslash segments. Removed by splitting on both separators.
- P6, "catch earlier". The resolver already runs this helper at compose time (`handoff-resolver.ts:822`), yet #836 was refused at pretool. Charting probe: which lane built that handoff.
- P7, `hooks/infrastructure/blueprint-resolution.ts:356` has the same substring test for blueprint names. Record only.
- Done-criterion: `[...home].astro` and `a..b` pass. `a/../b`, `..`, `a\..\b` and `website/.env` are refused. `credentials.astro` passes.

### Unasked

- Q-b: is the `credentials` pattern meant to block a file type or a word? If nobody can name the file it protects, delete it.

Leaf: `path-segment-check`. No dependency on Q1.
