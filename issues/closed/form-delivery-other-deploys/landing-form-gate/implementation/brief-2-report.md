# Brief 2 report: deploy skill text — drop website-workspace scope on form check (plan D1)

## Result

All four sentences restated without workspace scoping; each keeps its ordering claim and gains the non-dry-run static condition the sentence already implied.

- SKILL.md:290 — now "A static non-dry-run deploy halts when the build output is missing (FORM_DELIVERY_DIST_MISSING) and when the form-delivery check reports findings (FORM_DELIVERY_FAILED); dry runs and non-static runtimes skip the check."
- bring-up.md:35 — "a non-dry-run bring-up runs the form-delivery check", keeping "before the pinned-Wrangler assertion" and "before any Wrangler or remote call".
- review-deploy.md:34 — "a non-dry-run review deploy on a static runtime runs the form-delivery check", keeping the "Immediately after the project config is read ... any further writes" ordering prefix.
- go-live.md:44 — "A confirmed static-runtime cutover runs the form-delivery check", keeping "immediately after the unconfirmed/dry-run evidence return and before review-off and DNS mutation".

## Fill-in lines

Changed files and reasons: .claude/skills/dev-cf-workers-deploy/SKILL.md, .claude/skills/dev-cf-workers-deploy/subroutines/phases/bring-up.md, .claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md, .claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md — each held one sentence scoping the form-delivery check to the website workspace; replaced the workspace qualifier with the non-dry-run static condition per criteria 1-4.
Tests run: akrogon run-check --name c3-docs -- sh -c 'if grep -n "website workspace" <the four files>; then exit 1; fi' — check c3-docs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-delivery-other-deploys/landing-form-gate/implementation/check-c3-docs-1794604790180-710735.log (grep found no matches, exit 0). No unit tests run; none in scope per brief.
Known limitations: none known.
Unverified criteria: none — all five criteria verified by the diff and the clean grep.

## Evidence

- check c3-docs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-delivery-other-deploys/landing-form-gate/implementation/check-c3-docs-1794604790180-710735.log
- Commit: acdea190d5a67467919de432603855d209d39d13 ("deploy skill docs: scope form-delivery check to non-dry-run static deploys (plan D1)"), 4 files changed, 4 insertions(+), 4 deletions(-).
