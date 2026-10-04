# Round request: routeless phases (fork-context-size)

Independent view. Do not read slots/routeless-A.md or the other peer's answer. Write your answer to slots/routeless-<your slot letter>.md.

## Question
Fork file: forks/routeless-phases.md (question, operator quotes, mechanism, A's scan with limits). Taken fork: forks/delivery.md (paged injection, 10 x 28,000 = 280K, fail loud beyond, no snapshot).

Answer, with evidence (file:line, measured size, doc URL):
1. Fix shape. How should a phase reach the right subset: `route:` per blueprint phase plus new skill routes, scope used as the route key, or something else? Say which removes the problem class.
2. Prevention. What commit-time check stops a new routeless phase from falling to a whole-skill default? Name where it lives (existing validator or test).
3. Per WHOLE row in the scan: the route that phase should get (subroutines and libraries), its injected size, and whether the whole-skill default holds rules for that phase that the phase subroutine lacks (information-loss risk). Verify the scan rows and find any it missed (including `_template.md` and extension-inserted phases).
4. Direct mode: what still uses `default`, and should whole-skill defaults stay?
5. Pitfalls, missing forks, locks this touches.

## Carries
- Operator 2026-10-04: "I definitely want to keep conditionals."
- Operator 2026-10-04, D1: "d1 yes of course. This needs to be fixed."
- Operator 2026-10-04: "You also need to make sure that everything loads in order if it gets split into pages. Did you think about that?"
- Content trimming and rewriting belong to issues/chart/skill-model-rewrite. Adding or correcting routes is in this chart.

## Locks
- hooks-reports-import library-load-residual: loading is skill-owned through inject-context routes.
- skill-lane-argument-kind argument-kind-contract, superseded for page lines only (delivery Q2 2a).
