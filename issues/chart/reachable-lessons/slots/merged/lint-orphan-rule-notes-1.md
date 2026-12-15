# Merged notes: lint-orphan-rule, batch 1

Skipped relabelling (one consultant return). Seat B, address t66w, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T07-41-57-777Z_cfa9ea20-143a-49ab-9c34-501b9fb48488.jsonl, collected 2026-12-13T08:00Z. Points tagged by seat letter, A's own note included.

## Points

- K1 [A, B] L1: `suspicious/noUnusedExpressions` at `"error"`. Cost: `cond && fn();` needs an `if`.
- K2 [B] Probe: the rule flags all 16 historical orphans in `7be24fe431^` (typed callback at `wrangler-replay.test.ts:103` included), a lone arrow, a title plus function reference and short-circuit shorthand. Intact `test.each` and `if (cond) fn();` pass.
- K3 [A, B] Reject L2: breaks `validate-video-intake.test.ts:178`, misses a lone callback.
- K4 [A, B] Reject L3: new code, misses a lone callback.
- K5 [A, B] Pitfall: warnings stay non-fatal (`lint-error-level.test.ts:35-44,64-76`). Removed by raising one rule.
- K6 [A, B] S1: whole lint scope, one line. Zero hits in 1968 files.
- K7 [A, B] Reject S2: a second glob set would have to separate walk specs from production `.spec.ts` scripts (`blueprint-walk/ecommerce-website.spec.ts:3,28` against `dev-build-emdash/scripts/freeze-check.spec.ts:3-14`). No current failure avoided.
- K8 [A, B] C1: add `.claude/**/*.test.mjs`. Four files, all pass. B's probe: an orphan appended to the copied Astro test fails at line 36, exit 1.
- K9 [A, B] Reject C2: leaves the Astro `test.each` lane (`site-url-env.test.mjs:19-24`, `package.json:55`) unchecked.
- K10 [A, B] Pitfall: only the test suffix, not every `.mjs` or `.test.js`.
- K11 [A, B] No census change and no new verification step. Lint already feeds `framework:verify:cheap`.
- K12 [A] Leaf proof: `bun run lint` plus one temporary planted orphan, discarded.
- K13 [B] Leaf proof: replay one historical broken file and its repaired version in scratch with the real lint flags, requiring the rule's diagnostic on the broken statement, not only a non-zero exit.
- K14 [B] Keep the trim lesson: a fully deleted row leaves no expression (`LESSONS.md:4`).

## A's leaning

L1, S1, C1. Proof per K13, which subsumes K12 and checks the diagnostic, not just the exit code.

## Not carried

- K12 [A]: ground, duplicate of the carried K13, which is stronger.

## Open questions

None.

## Positions differ

None.

## Rebuttal: lint-orphan-rule-rebuttal-1, 2026-12-13

Skipped relabelling (one consultant return). Seat B, address t66w, same session, collected 2026-12-13T08:01Z. Return: `slots/lint-orphan-rule-rebuttal-1-B.md`.

- B on A's leaning (K13 alone): the historical replay is TypeScript and passes even with C1 missing. It also does not prove the whole checkout is clean. Outcome: accepted. Proof is K13 plus a clean `bun run lint` on the checkout plus an `.mjs` planted orphan in scratch failing with the rule's diagnostic.
- B defends K12 in part: keep the clean whole-checkout lint result. Only the planted TS orphan is redundant. Outcome: accepted, folded into the proof above.
