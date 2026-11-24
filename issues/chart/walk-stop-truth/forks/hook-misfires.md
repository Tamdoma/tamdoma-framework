# Hook misfires

## Question

Q1 (#801). `user-phase-gate.ts` blocks every Skill when the phase actor is `user` and never reads the phase's `approval_skill`. At `network-human-gate` the hook messages say to run `admin-satellite-approve`, the gate refuses it, and the agent ran `resolve-gate.ts` from Bash instead. How does the declared approval skill run in its own user phase without reopening agent self-approval?

Q2 (#836). `path-security.ts` `validatePathSecurity` refuses any path containing the substring `..`, so Astro rest-route files like `[...home].astro` are refused as traversal. It is called from `handoff-resolver.ts` and three places in `validate-handoff-schema.ts`. What replaces the substring test, keeping a real traversal refused, under the #836 decision?

### Carries

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-stop-truth/INTAKE.md (seeds #801, #836).
- Lock, seed decision #836 (forks/seed-836.md): fix in the framework, not only on this site; the fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.
- Signposts: forks/signposts.md (4a hooks keep hard safety and spend guards only; a misfiring workflow hook is narrowed or deleted).
- Operator instruction (2026-11-23, every chart): remove code and redundancies rather than add; systems view; no flaky or redundant tests.
- Related fork: forks/step-outcome.md.

## Findings

Blind notes slots/hook-misfires-A.md, -B.md, -C.md; merged slots/hook-misfires-merged.md; rebuttals slots/hook-misfires-rebuttal-B.md, -C.md; final shape slots/hook-misfires-final-shape.md with checks -final-check-B.md, -final-check-C.md (2026-11-23). Research tier: better-than-training (HEAD code, `bun -e` runs of `validatePathSecurity`).

- Nothing stops an unprompted satellite approval by direct script today: `admin-satellite-approve/scripts/resolve-gate.ts` passes no `stampedGate`, and `resolveGateTransition` checks the stamp only when passed. The gate that approves spend has the weakest rule (A,B,C).
- `validatePathSecurity` lets `website/.env` and `website/.env.production` pass (`^\.env` anchors to the string start) and refuses `website/src/pages/credentials.astro` (B; A re-ran it, 2026-11-23).

## Taken

A's pick under full autopilot, 2026-11-23, after blind notes, merge, rebuttals and one final-shape check. Signposts that decided: 3a (one approval rule in one transition), 4a (the stamp is a spend guard; the path check is a safety guard), and the operator's "remove before add".

Q1 approval in a user phase (#801). B's script-only form, with C's shared-transition placement.
1. `resolveGateTransition` admits an `approve` of an `awaiting_user` gate only with a proof, a discriminated parameter required in the type with no default: `{ kind: 'stamp', stampedGate }` checked against the gate's `prompt_stamp` as today, or `{ kind: 'recorded_intent', recordedAt }` persisted with the outcome in place of a stamp. `approveSatelliteGate` takes the proof as a required parameter: its CLI entry passes the stamp, `approveSatelliteGateFromIntent` passes the recorded intent after its existing hash and site checks. `admin-satellite-reject/scripts/resolve-gate.ts` (partial-reject approve) passes the stamp. The legacy clear of an unstamped approve when the phase state is unavailable is deleted: every approve needs a computable next phase (B P2).
2. `user-phase-gate.ts` is not touched. The three messages that name a refused path come from one helper printing the runnable command for the open gate: for an owned gate `bun .claude/skills/<approval_skill>/scripts/resolve-gate.ts <network_id>` with `network_id` from the blueprint bindings and the caps flags named as placeholders, otherwise `approve-checkpoint.ts --phase <x>`. The main session runs it after the operator's prompt.
3. The gate skills (`admin-satellite-approve`, `-reject`, `-discard`) are not changed. Removing `context: fork`, a fork-refusal entry for `resolve-gate.ts`, or deleting the skills is recorded only (standing dissent C on fork parity).
Rejected: admit `approval_skill` in `user-phase-gate` (A's and C's blind form: adds a hook exception for one of three gate skills, and a paid fork to run one script; B R1, C rebuttal). Stamp per caller (A's blind form: the placement that left this script out of the closed leaf; B R3). Fork-refusal regex alone (breaks the skill's own fork, main session still unprompted).

Q2 traversal test (#836). `validatePathSecurity` splits the path once on `/` and `\`, lowercases the segments, and refuses: a segment `..`; a segment `.git`; a segment starting `.env` (keeps `.envrc` refused, B P7); a non-final segment `secret` or `secrets` (C). The `credentials` pattern is deleted: it names no protected file and refuses a client page. `blueprint-resolution.ts` name check: recorded only (B,C).
Rejected: resolved-path containment (a second rule beside the prefix allowlist, filesystem in a string check); a `[...` exemption (guards a broken check, against the #836 lock); passing the folder (site-only, against the lock).

- Correction 2026-11-23 after the leaf review (A's pick, one batch):
  - Q2 `.env` rule now: refuse a segment equal to `.env`, `.envrc` or `.env.local`, or matching `.env.<x>.local`, the set `.gitignore` names, plus `.envrc` kept from today's root refusal (B K4). Reason: `dev-build-astro/kit/README.md` commits `.env.production`, `.env.development` and `.env.example` (URL-only, no secrets), so "a segment starting `.env`" would refuse every Astro build handoff that names them, #836 with new names (B leaf review X1, correcting B's own P7). Replaces "a segment starting `.env`".
  - Q1 part 2: the helper prints the runnable command alone on one line, with the blueprint's binding values in declared order, and names the caps flags in a separate sentence; a placeholder inside the command is not runnable (B G1, G2; C).

Leaves: gate-approval-one-rule (Q1), path-segment-check (Q2). Independent.
