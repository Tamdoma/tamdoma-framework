# Rebuttal: checks-and-proofs, slot B

Evidence tier for paths: better-than-training, main read 2026-11-19. Paths are under `.claude/`.

## Q1 Differ, 1b

C's fact holds: the library has callers beyond mockups (`skills/dev-build-astro/scripts/verify-motion-coverage.js`, `skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js`). I still disagree with 1b's forms. A grep of `skills/` for `window.document` and `globalThis.document` outside fixtures finds no authored kit, template or library using either (one hit, `dev-build-astro/scripts/verify-mockup-prefix.js`, is a checker script). No report shows them. 1a already serves the Astro and pitch callers, because the change sits in the shared `unwrapQuery`. Chains and a second AST pass widen the matcher for forms nobody has written.

## Q2, C's capacity assert

Disagree with adding it to this done-test. The lock's done-test is the pin-mismatch verdict. Slot capacity and second-claim refusal are already covered by name in `hooks/tests/slot-dispatch.test.ts` ("spawn second dispatch same slot session blocked naming slot", "occupied slot stays refused inside the claim mutation while the session is under cap"). A capacity-1 group goes through the same code.

## Q3 Open, `_?` on category and shared patterns

Disagree with widening. The lock names one pattern. No underscore file under `shared/` was found on main, and `validate-spec-path.ts:228,332` have no reported refusal. Record only.

## Q4, tag and 4d

- Tag: "4b alone would cut a locked done-test" misreads my note. My 4b rested on the consumer rerun named in the lock as the live evidence. That is the same basis as 4d.
- 4d: I agree with using the consumer run as the model-stage proof. I disagree with one reading of "recorded consumer run (preserved path)". The log is a client project's audit of a client design system. It should be cited by path in the leaf, not committed into framework fixtures. Signposts Taken limits fixtures on client material, and a consumer log is not a framework recording made by a recorder script.
- "The leaf lands the consumer's exact diff": for `SKILL.md` this must mean the default-route hunk only, since the merged fact says the file differs on main in other route rows.

## Q5

No disagreement. `modelFamily` stays record only for the reason A gives.
