# hook-misfires proposed final shape (A's pick under full autopilot), 2026-11-23

Corrections against A's blind notes are marked [changed] or [added].

## Q1 approval in a user phase (#801)
1. [changed: B,C; A's per-caller form dropped, B R3] The shared transition holds the rule. `resolveGateTransition` admits an `approve` of an `awaiting_user` gate only with a proof, a discriminated field required in the type: `{ kind: 'stamp', stampedGate }` (the operator prompt stamp, as `approve-checkpoint.ts` passes today) or `{ kind: 'recorded_intent' }` (the existing `approveSatelliteGateFromIntent` path, whose hash and site checks already bind it to the operator's earlier reject). No caller can omit it. `admin-satellite-approve/scripts/resolve-gate.ts` and `admin-satellite-reject/scripts/resolve-gate.ts` (partial-reject approve) read the gate's stamp and pass it.
2. [changed: B, C after rebuttal] `user-phase-gate.ts` is not touched: a user phase runs no Skill. The three messages that name a refused path (`checkpoint-gate.ts`, `hook-state-checkpoint.ts` resolve refusal, `approve-checkpoint.ts`) come from one helper that prints the runnable command for the open gate: the owner's script for an owned gate, `approve-checkpoint.ts --phase <x>` otherwise. The main session runs it after the operator's prompt, as at every other gate.
3. [added, kept out] The three gate skills (`admin-satellite-approve`, `-reject`, `-discard`) keep their files and frontmatter. Removing `context: fork`, adding `resolve-gate.ts` to the fork refusal, or deleting the skills is recorded only: the stamp in the transition already refuses an unprompted approval from any caller (standing dissent C on fork parity).
Done-criterion shape: the printed command resolves a stamped fixture gate; an unstamped approve is refused from the approve script, the reject script's partial approve and a forked caller; the recorded-intent approve still passes its existing tests. Fixtures that approve with no prompt gain a stamp.

## Q2 traversal test (#836)
1. `validatePathSecurity` splits the path once on `/` and `\` and refuses when a segment equals `..`.
2. [added: B,C] The same segment list replaces the substring sensitive patterns: refuse a segment equal to `.git`, a segment `.env` or starting `.env.`, and a directory segment `secret` or `secrets`. [added: C, and B's delete option] The `credentials` pattern is deleted: no protected file is named, and it refuses a client page `credentials.astro`. Recorded in the leaf.
3. [kept out: B,C] `blueprint-resolution.ts` name check: record only.
Done-criterion shape: relative and leading-slash forms (the leading-slash case under an active website workspace fixture, A, B R5): `[...home].astro`, `a..b` and `credentials.astro` pass; `../secret.md`, `a/../b`, `a\..\b`, trailing `/..`, `website/.env`, `website/.env.production`, `.git/config` and `x/secrets/y` are refused.
