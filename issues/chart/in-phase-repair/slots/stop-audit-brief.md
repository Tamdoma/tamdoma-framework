# Audit: in-phase stops that hand fixable work to the operator

Repo: /home/ivan/Work/infra/tamdoma/framework. Read-only. Change no file except your return file. Launch no paid model, deploy or network call.

## Question from the operator

Over the last two weeks we shipped many bug-fix leaves. For each one, does the resulting skill or script make the working agent fix its own mistake inside the phase or subphase, or does it stop and hand the problem to the operator, who then has to continue by hand?

Out of scope: lifecycle gates and phase-boundary checks (akrogon phases, merge checks, readiness grants, approval gates, credential or payment steps, real operator decisions). In scope: work during a phase or subphase. Example: a script finds something wrong in written copy, a composition, an extraction, a link plan or a render, and the run halts with a halt code or "operator action" instead of looping the agent back to repair it.

## Your share

The leaf briefs listed in `<LIST>` (paths relative to the repo). Each brief names what the leaf changed. Use it to find the changed skill files, subroutines and scripts, then read the CURRENT code on main (not the brief alone) to decide behaviour. `git log --since='2 weeks ago'` may help connect a leaf to its commits.

## Classify every in-phase detection you find

- AUTO: the agent is told to repair and re-run, with a bound, and only escalates after the bound.
- STOP-FIXABLE (a hole): the defect is in agent-produced work the agent could repair with what it has, but the code or skill text halts, throws, exits non-zero or routes to the operator on first detection with no repair loop.
- STOP-JUSTIFIED: the agent cannot fix it (missing operator input, missing source fact, external outage, credential, real business decision).
- UNCLEAR: you cannot tell from the code. Say what is missing.

## Return format

Write to `<RETURN>`:

1. Holes: one entry per STOP-FIXABLE, each with: leaf path, current code `path:line` of the halt, what is detected, why the agent could fix it, and the repair loop that is missing (name an existing repair subroutine if one already exists nearby).
2. UNCLEAR entries in the same shape.
3. Counts: leaves read, leaves with no in-phase detection, AUTO count, STOP-JUSTIFIED count.
4. Leaves skipped and why.
5. Anything surprising or contradictory, flagged.

Mark low-confidence claims. Do not list AUTO or STOP-JUSTIFIED items individually. Every hole claim must cite a current `path:line` I can open.
