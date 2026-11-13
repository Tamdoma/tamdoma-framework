# Leaf review 5, website-form-closure, slot D (read as the implementer)

Evidence codes H1 and H2 refer to /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/slots/website-proof-final-check-5-D.md. Checked at HEAD 90c634004c. Drafts not edited.

Resolved from review 4: M1 to M7, M9 to M18. I can implement criteria 1 to 5 and 7 as written.

## Criteria I cannot fulfil within the owned surfaces

- N1. Criterion 6, "with the contribution inputs in that phase's handoff". `phases/build-verify.md` declares `analytics_config_path` and no key for the forms declaration, font delivery or embed notes (H2). I would have to invent three input keys and a location for embed notes. `phases/setup.md` "Pre-build CSP policy" names a location for `forms.yaml` only.
- N2. Criterion 6, the compile "immediately before `astro build`" in `phases/build-verify`. That subroutine also runs for `extensions/redirect-continuity/extension.yaml` phase `redirect-rebuild`, whose handoff carries no contribution inputs (H1). Written as the criterion says, the step overwrites a live site's `public/_headers` with a baseline-only policy on a post-go-live redirect rebuild, and no check fails. `extension.yaml` is not an owned surface, so I cannot give that handoff the inputs.

## Criteria that name a test file, assertion or count

none.

## Binding decisions the design lacks or contradicts

- N3. Contradiction with signpost 6a, carried in the design. The compile in `phases/build-verify` has no guard for a hand-written `_headers`. `write-policy.ts` writes the whole file. Shape 4 bound "only when `csp-policy.json` exists". The design dropped it without a reason.
- N4. Missing: the condition under which `phases/build-verify` compiles. Fewest parts: compile only when the handoff carries the contribution inputs. That settles N2 and N3 together, because `redirect-rebuild` carries none.
- N5. Missing: whether the existing compile in `phases/setup.md` stays. After this leaf a first build compiles three times: setup, `page-assembly-finalize` and the new phase. The first two run before `forms.yaml` exists.
- N6. Missing: what the remedy is on a hand-written `_headers` site when `remediation-coverage` fails. "Declare the form, rebuild through route `build-verify`" replaces that file (N3).

## "Open for the plan" items that hide a charter decision

none. Server attachment and timeout values are plan work.

## Consumers of changed state the architecture misses

- N7. `extensions/redirect-continuity/extension.yaml` phase `redirect-rebuild`, a caller of route `build-verify` (H1).
- N8. `.claude/skills/dev-build-astro/kit/ownership-record.md`: the `phases/build-verify` row lists `development-page-assembly-finalize` as its only phase.
- N9. `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` uses the phase name `development-forms-declaration` three times. To check whether it asserts the phase that follows.

## Pre-existing key parts with no proof

- N10. K10 proves the compiler on fixtures. No proof covers the compile inside `phases/build-verify` with a real handoff, and the design says so. With N1 open, the inputs that proof would use are not defined.
- N11. K9 is one consumer and one form, under the old verdict. The new verdict (S5-1) has not been run against a real dist. Low risk, since it is a subset of what K9 observed.
