# Slot A: Direct-mode route (Q20)

2026-10-04, HEAD 89714d0ae. Scan: 812 handoff JSON files under `~/Work/**/orchestrator/handoffs/` dated from 2026-05-01, 291 with no `blueprint`.

## Evidence

- E1 Before the slim contract (`09995d16e`, 2026-09-12) Direct handoffs named their work in a `subroutines` field. Yale Pest wire-contact-form log: `chosen_plan: ["targeted/apply-change"]`, rationale "explicit handoff.subroutines dispatch". The field is now removed and blocked (`handoff-schema.md:160-162`). Its replacement is `route`, which is optional.
- E2 Since 2026-09-12, Direct handoffs on skills that declare `routes:`:
  - Set a route: dev-build-astro `apply-change`, design-create-components `targeted`, test-audit-deliverable `default` (explicit), dev-cf-workers-deploy `go-live` (AACC and D&R, 2026-09-18 to 09-22).
  - No route: arch-create-analytics-config three times (D&R 2026-09-18). One objective reads "Targeted change to the dr-maintenance analytics deliverable". The skill has `targeted: [targeted/apply-change]` (48.5K). With no route it got `default` = the full plan (analyze requirements, container decision, fetch docs, generate desired state, write deliverables, 87K). test-audit-design-impeccable once, no route.
- E3 So the class from routeless 5a exists in Direct mode too: saying nothing selects the largest route, and that route's entries are executed in order with no substitution (`dev-build-astro/SKILL.md` local planning, same rule in other skills). The worker either does the whole job or ignores its own contract.
- E4 Direct handoffs are written by the orchestrator by hand (`handoff-schema.md:106-111` sets only `mode`, `blueprint: null`, `phase: null`). Nothing tells it to pick a route.
- E5 Non-orchestrator callers: framework `library-regression-*.json` fixtures, `replay-injection.sh`, live-replay scripts. The injector also takes a route on argv (`inject-context.ts:104-110`), so tests can pass one there.

## Options

- 20a Require `route` on every Direct handoff whose skill declares `routes:`. `route: default` stays allowed when written. Handoff validation refuses a missing route before the fork starts, with a reason that lists the skill's route names. Skills with no `routes:` map are unaffected. Fixtures and replay callers add the field or pass argv. Recommended: it removes "say nothing, get everything" in both modes, and the fix is one field the orchestrator already writes on half its recent Direct handoffs.
- 20b Keep the `default` fallback in Direct mode (routeless 5a exemption stays). Zero work. E2 shows narrow repairs keep getting full plans.
- 20c Keep the fallback, add a warning. A warning in a hook nobody reads changes nothing for the worker.

## Pitfalls

- R1 `default` must stay a real full route for skills where a full Direct run is a real request (dev-build-astro build from scratch). 20a keeps it, only makes it explicit.
- R2 The orchestrator docs (`handoff-schema.md:106-111,162`) and the Direct-mode section of the orchestrator need one line each, or the orchestrator meets the refusal by trial.
- R3 Batch skills select by unit mappings, not routes (`inject-context.ts:127-148`). They stay exempt, as in 5a.
- R4 Resume handoffs written before the change lack `route`. They fail loudly on resume, which is the intended direction, but the operator should know.

## Missing forks

None. This closes the 5a Direct exemption.
