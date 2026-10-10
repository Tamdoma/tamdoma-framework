# Design: gate-route-binding

## Binding decisions, verbatim

### Gate phase binding (split-phase-gates chart fork gate-binding)

Carries:
- Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L03.

Taken:

Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 26 Q2: 2a.

Reason (operator, recommended option): gates follow the skill's own steps, so they run in every blueprint and in direct mode with nothing hardcoded.

- verification-gates.json binds each gate to dev-build-astro route names instead of phases ["development"] (skill-completion.ts:556-557). The route is resolved through existing handoff and phase resolution (context-build.ts:138-149).
- Every build-producing route is covered: default, build-verify, page-assembly-finalize and resume. Source-only routes (apply-change and repairs) do not match post-build gates, and their following build runs them.
- Each gate's input contract is validated before launch, with no empty arguments (skill-completion.ts:505,719). Composition coverage stays ordered before architecture (verify-astro-architecture.js:708-732).
- One gate list feeds the hook and post-build-gate.md:159-196.
- Architecture, sitemap, consent and schema gates turn on together with their verifier-boundaries Round 23 fixes. Other gates need only their own inputs. mockup-prefix is a self-test, not a consumer check.
- Internal fidelity and pre-page form HALTs (fidelity-gate.md:55,60, pre-page-gate.md:69) become functional checks plus review findings.
- Done criteria: real split build, direct mode, targeted repair, resumed build, two populated builds, renamed route.

Foreclosed: exact blueprint phase names (2b); artifact or stage readiness (2c); development-* family match.

L03 is the route split lock (closed issue fork-context-size/route-required brief (lines 16)). A phase that dispatches a skill with routes must name its route, and this leaf resolves gates from that route.

Split of this Taken across leaves:
- Owned here: route binding, coverage of every build-producing route, source-only exclusion, input validation before launch, the composition-before-architecture order, one gate list, turning on gates that need only their own inputs, `mockup-prefix` leaving the consumer list, and the done criteria for real split build, direct mode, targeted repair, resumed build and renamed route.
- Excluded, owned by deferred-gates-enable: turning on architecture, sitemap, consent and schema, and the "two populated builds" done criterion, which needs dist-root-binding's `dist_root`.
- Excluded, owned by internal-gate-function: the fidelity and pre-page form HALTs.

Off route (chart): stale text at local-business-website.md:1642 about #168 is not edited by this leaf.

### Offer reservation on non-offer builds (workflow-point-repairs chart fork offer-route)

Taken:

Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 24 Q2: 2a.

Reason (operator, recommended option): each route asks only for what it runs.

- New dev-build-astro route offer-data-extraction-prep = data-extraction-prep plus prep/offer-reservation in its current order. data-extraction-prep drops offer-reservation (SKILL.md:255-265).
- advertising-landing-page.md:99-103 and every direct offer caller select it. A bound offer_slug dispatch must use the offer route, and validation rejects a bound offer on the plain route.
- Plain repairs: offer-reservation frontmatter and body agree on workspace (offer-reservation.md:10-14,55). offer_slug and slug reconcile (:49,56,63). Bound reservation receives resolved workspace, project, form and variant facts (reserve-offer.ts:104-109).
- Union validator unchanged (validate-handoff-schema.ts:1197-1215).
- Designed from HEAD, not ported from Stopsol's local route.
- Done criteria: non-offer build with no offer facts, offer build with valid facts, bound offer missing a fact (refused), real route collision, no offers entry written on a non-offer run.

Foreclosed: conditional no-op reservation in one route (2b).

### Compositions targeted route inputs (workflow-point-repairs chart fork targeted-route)

Taken:

Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 24 Q3: 3a.

Reason (operator, recommended option): a focused edit has its own route and the mixed bundle that caused the excess inputs goes away.

- Every focused edit uses an explicit apply-change route: exists in dev-build-astro (SKILL.md:291-292), added to design-create-compositions and write-content.
- The mixed targeted bundles retire in compositions (SKILL.md:88-90), dev-build-astro (:293-296) and write-content (:203). Each repair subroutine is reached through its own explicit route or its typed batch repair kind (design-compose-batch SKILL.md:19-24, dev-extract-batch:20, dev-assemble-batch:27, write-batch:36-37), with full context injected by the parent.
- Callers migrate, including delegation.md:31,40. Union validator unchanged.
- Missing-slots canonical ordering is a form judgment, not a new gate.
- Done criteria: a one-file prop edit with only its own inputs, every repair kind still resolves and runs, a repair with a required read absent fails.

Foreclosed: keeping the targeted bundles (3b); runtime-selected subroutine inputs.

Consumed, not owned: offer-prep-route and apply-change-routes own these two decisions. This leaf binds gates to the route set they leave: `offer-data-extraction-prep` exists, the mixed `targeted` route is gone, and `apply-change` is source-only.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- "No gate runs anywhere" is a bug fix. A fail-first case shows a `page-assembly-finalize` completion running zero gates before the change and the enabled set after.
- The real boundary is the skill-completion hook run on real handoffs:
  - a split blueprint handoff;
  - a direct-mode handoff;
  - an `apply-change` handoff;
  - a `build-verify` handoff;
  - a resumed-build handoff.
  The hook's gate selection and pre-launch input validation run real. Gate scripts can be fixture stand-ins only where the criterion is selection, not the script's verdict.
- The renamed-route and unbound-input negatives prove criteria 4 and 5.
- Writer and checker share one rule. The gate list is one file read by both the hook and `post-build-gate.md`. The route-name check reads the skill's own `routes:` frontmatter, not a copied list.
- The hook runs real on a fixture project for criteria 8-10. The project is built for real, the record is published by the real build integration, and the hook resolves it. There is no preloaded `dist_root` input, no earlier build's pointer, and no conventional folder. (B)
- Model stage (A,B): `post-build-gate.md` is a model-read dev-build-astro subroutine, and this leaf replaces its hand-kept command list with a read of the one gate list. Per the standing design, the changed prompt gets one real recorded dev-build-astro `build-verify` run on the fixture project with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. Property: the post-build gate step runs exactly the enabled gates of the one list, in list order with composition coverage before architecture, and runs no command missing from the list. Replay: the recorded commands are replayed in the blocking selftest against the list. A later change to `post-build-gate.md` triggers re-recording. Recordings are never hand-patched.
- No outside call, auth or secret is involved. No chain stage is owned here.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-build-astro/verification-gates.json`: route binding, the enabled flag per gate, and removal of `mockup-prefix` from the consumer list. dist-root-binding owns the built-folder argument inside each entry.
- `.claude/hooks/posttool/skill-completion.ts`:
  - gate selection (:545-560);
  - route resolution input (:159), using `.claude/skills/_shared/scripts/context-build.ts:138-149` resolution;
  - pre-launch input validation (:505, 719).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:159-196`, which reads the one gate list instead of a hand-kept command list.
- The contract check that refuses a gate list naming an undeclared route (in `contracts:verify` or at hook load).
- Built-output argument resolution in the completion hook (B). `resolveTemplateValue` (skill-completion.ts:493-505) today reads only handoff inputs and outputs. For `${dist_root}` it reads the completed-build record through dist-root-binding's shared reader, and binds it to this dispatch. The record must have finished inside the dispatch window (after the dispatch's start, before this completion) for the handoff's `project_path`. A record outside that window is the named foreign-build error. The plan picks the binding mechanism (dispatch window, or a dispatch identity carried into the build). The observable property is fixed: an earlier dispatch's record never passes. (B)
- Their tests under `.claude/hooks/tests/`.

Literal interfaces:
- Gate entry: `routes: [<dev-build-astro route name>, ...]`, the existing `blocking`, `type`, `script` and args, and an explicit marker for gates bound but not yet enabled. The plan fixes the field names.
- Build-producing routes at HEAD 09f8b8047: `default`, `build-verify`, `page-assembly-finalize`. There is no route key named `resume` at HEAD. The plan locates how a resumed build resolves its route and binds that route, without inventing a new route name.
- Named errors: an unbound gate input, and an undeclared route in the gate list.
- Consumed output (B): dist-root-binding's completed-build record and its shared reader (built root, completed-build identity, completion time, route inventory). The hook calls the reader, never joins a folder name, and never takes `dist_root` from the dispatched handoff for a build that dispatch produced. (B)

Exclusions:
- Phase-bound gate files of other skills.
- Enabling the four Round 23 gates.
- The fidelity and pre-page gates.
- The `dist_root` argument inside each gate entry (dist-root-binding owns it). This leaf owns only how the hook resolves it at completion time. (B)
- The motion-coverage checker itself. Its binding changes here, and its checker belongs to motion-coverage-probes.

Dependencies:
- offer-prep-route: the final route set includes `offer-data-extraction-prep`.
- apply-change-routes: the mixed `targeted` route is retired.
The gate list and the route-name check bind to the route set those leaves leave.
- dist-root-binding (B): built-output gates consume its completed-build record and shared reader at completion time. Without it, the gates this leaf enables would read a guessed folder. (B)
