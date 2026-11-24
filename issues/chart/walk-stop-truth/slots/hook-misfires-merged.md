# hook-misfires merged notes (A, B, C), 2026-11-23, HEAD cd021adb3d

Sources: slots/hook-misfires-A.md, -B.md, -C.md, written blind. Tags name the slots whose own notes hold the line.

## Q1 (#801) approval in a user phase

What stops self-approval today:
- Skill path: only `user-phase-gate.ts`'s block of every Skill in an `actor: user` phase, which stops the legitimate call too (A,B,C).
- Direct script: nothing. `admin-satellite-approve/scripts/resolve-gate.ts` passes no `stampedGate`; `resolveGateTransition` checks the stamp only when one is passed (`hook-state-checkpoint.ts:433-434`); the fork refusal in `pretool-bash-lease.ts:27` names only `select-mockup|approve-checkpoint` (A,B,C). The spend caps are what the caller types, and `purchase-domains.ts:443` enforces them (B).
- The stamp is written only by UserPromptSubmit (`userprompt-controls.ts:269-292`), task notifications excluded (A,B,C).
- The gate that approves money has the weakest rule (B; A and C say the same in other words).

Loop: the gate refuses the named path, the agent finds the script, the bypass becomes the practice. Three messages name the refused path at HEAD (`checkpoint-gate.ts:176`, `hook-state-checkpoint.ts:486`, `approve-checkpoint.ts:46`) (B; C cites the first two).

Common part (A,B,C): approval needs the operator prompt stamp. Where:
- (B,C) in the shared transition: an `approve` of an `awaiting_user` gate needs a stamp for every owner; `resolve-gate.ts` reads and passes `stampedGate`.
- (A) in `resolve-gate.ts` and the reject script's resolve, found by grep of `owner:` callers.

Skill path, where slots differ:
- (A,C) `user-phase-gate.ts` admits a Skill equal to the current phase's `approval_skill`. C adds: `getCurrentPhaseActor()` carries `approval_skill`, the name compares through the skill registry (alias `satellite-approve`), and admission needs the gate `awaiting_user` with a stamp.
- (B) `user-phase-gate.ts` is not touched. The three messages come from one helper that prints the runnable command for the open gate (the owner's script, or `approve-checkpoint.ts --phase <x>`), and the main session runs it as for every other gate. Reason: every Process step of the skill is "the script does X", nothing reads its log, replays already call the script (`run-satellite-update-replay.ts:1508`), and the skill is a paid `context: fork` run that resolves a gate from a fork, which the selection-writer rule forbids for the generic gate. CHART.md `## Destination` would say "the declared approval runs in its user phase".

Rejected by all: add `resolve-gate` to the fork-refusal regex (breaks the skill's own fork; main session still approves unstamped) (B,C). Admit with no stamp (A,B,C). Delete `user-phase-gate` (still guards operator-supplied files in other user phases) (A,C).

Pitfalls:
- `--from-recorded-intent` approves with no prompt by design: an approve carries one of two proofs, a stamp or the recorded intent, as a discriminated field (B); probe whether it runs unattended, else an explicit intent proof (C).
- `admin-satellite-reject/scripts/resolve-gate.ts` calls `action: 'approve', owner: 'admin-satellite-approve'` on a partial reject: same stamp rule (A,C).
- Any prompt stamps the gate, so the stamp proves an operator turn, not consent; the closed leaf accepted this (B,C).
- Fixtures that approve with no prompt need a stamp: five `runScript` sites, `test-satellite-network-blueprint.ts:378` (B); `resolve-gate.test.ts` (C).
- A typed `/admin-satellite-approve` may still reach the skill under B's form; safe either way because the stamp is in the transition (B).

Unasked: should the caps come from the operator's words; record the stamp text beside `purchase_approval` (B). Should `admin-satellite-reject` also be admitted in `network-human-gate` (C). Why is the approve skill `context: fork` (C, and B's reason).

## Q2 (#836) traversal test

- Replace `inputPath.includes('..')` at `path-security.ts:55` with `inputPath.split(/[/\\]/).includes('..')`; all five callers inherit it (A,B,C). The repo already uses the idiom (`validate-spec-path.ts:566`) (B,C). Fits the lock: no step added (A,B,C).
- Rejected by all: resolved-path containment (filesystem in a pure string check, a second rule beside the prefix allowlist); a pattern exemption for `[...`; passing the folder.
- Same class, same function (B): sensitive patterns at lines 67-73 are substrings too. Run today: `website/src/pages/credentials.astro` is refused, while `website/.env` and `website/.env.production` pass because `^\.env` is anchored to the string start. B makes each a segment test (`.git`, `.env`, `.env.*`) and deletes or segment-matches `credentials` and `secrets`.
- Same class, other function: `blueprint-resolution.ts:356` `trimmed.includes('..')` on blueprint names. Fix in the same leaf (C); record only (B).
- Proof needs an active website workspace fixture, or `/website/...` is refused by the prefix rule and the `..` change shows nothing (A).
- Catch earlier: the resolver already runs this helper at compose time (`handoff-resolver.ts:822`), yet #836 was refused at pretool; probe which lane built that handoff (B).
- Done-criterion (A,B,C): `[...home].astro` and `a..b` pass; `../secret.md`, `a/../b`, `a\..\b`, trailing `/..` refused. B adds `website/.env` refused and `credentials.astro` passing.
- Unasked: is `credentials` meant to block a file type or a word (B). Grep for other `includes('..')` (C).

## Leaves proposed

- Q1: one leaf (A,B,C). Q2: one leaf (A,B,C). Independent.
