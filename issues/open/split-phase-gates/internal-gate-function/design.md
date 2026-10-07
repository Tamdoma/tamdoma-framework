# Design: internal-gate-function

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

Split of this Taken across leaves:
- Owned here: "Internal fidelity and pre-page form HALTs (fidelity-gate.md:55,60, pre-page-gate.md:69) become functional checks plus review findings".
- Excluded:
  - gate-route-binding owns route binding and the rest.
  - deferred-gates-enable owns the four Round 23 gates.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- The standing lens applies directly. Removing a form HALT keeps the function it protected, so each gate keeps a blocking functional negative (criteria 2 and 4).
- Halting a correct build on form is a bug fix. A fail-first case shows a form-only difference halting before the change and passing with a finding after.
- The cheapest real boundary is `verify-mockup-fidelity.js` and the pre-page check run on fixture components and data files.
- Old expectations that pinned the form HALTs are deleted with their reason.
- Writer and checker share one rule. The fidelity check's notion of a section, its content and its binding comes from the same mockup parsing the component build uses. Check 8 reads the composition's declared sections through the existing composition reader.
- `fidelity-gate.md` and `pre-page-gate.md` are changed prompts, so each runs once for real (criterion 5). They sit on different routes, so one invocation cannot cover both (B):
  - Invocations: dev-build-astro on the component-build route with a fixture component that differs from the mockup only in class and attribute order, and on the page-assembly-prep route with a composition-driven page that carries every declared section but no structured-entry markers. Same launcher settings as schema-machine-plan: `launchSkillSession` with `skipPermissions: false`, cwd the trusted consumer `.temp/proof-34b/consumer`, and an effort-writing child model such as Sonnet 5.5 at a pinned effort. Source, framework revision, date, model and capture command are saved with each recording (B).
  - Property: the agent follows the changed gate text. It keeps the form-only output unchanged, records the difference as a review finding and proceeds without HALT (B).
  - Replay: the recorded components, data files and gate reports are replayed in the blocking `selftest` check (`bun run hooks:selftest`) through the real `verify-mockup-fidelity.js` and pre-page check code, which must give the same non-blocking verdict. A later change to either gate text triggers re-recording (B).
- No outside call, auth or secret is involved. No chain stage is owned here. (B)

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` (:50-65) and `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (`--strict` semantics), with its fixtures.
- `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` check 8 (:69) and the code that runs it, with its fixtures.

Literal interfaces: blocking failures name the component or page and the missing section, content or binding. Form differences are written as review findings in the gate's report, with a non-blocking exit.

Exclusions:
- `verification-gates.json` and hook gates.
- Other pre-page checks (1-7).
- The architecture verifier's Check 5 (verifier-function-repairs).

Dependencies: none.
