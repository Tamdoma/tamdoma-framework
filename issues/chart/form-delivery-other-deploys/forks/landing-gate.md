# Landing gate

## Question

Q1. What decides that the form check runs on a create-mode deploy: delete `workspaceIsWebsite` so every non-dry-run static deploy of this lane runs it, or widen the allowlist to website and landing-pages?

Q2. Does the landing blueprint get the producer phase (`development-build-verify` after `development-forms-declaration`, same three keys as the website blueprints) in the same leaf as the gate?

Q3. Which ordering does the landing gate promise: the merged leaf's "before any external mutation" (go-live reads DNS first), or "before any external call"?

### Carries

- Signposts Taken 1a, 3a, 4a, 6a, 7a (forks/signposts.md).
- website-proof Taken round 2 items 1, 2, 4, 6 (issues/chart/form-delivery/forks/website-proof.md).
- Operator 2026-11-12: "The goal is to always do more with less ... functionality shouldn't be sacrificed, only if it's redundant."
- Operator 2026-11-13: "Find the best solution for the future."

## Findings

Merged notes: ../slots/map-merged.md (sections Facts agreed, Fork landing-gate). Blind notes: ../slots/map-A.md, map-B.md, map-C.md, map-D.md.

- Real observation, A, 2026-11-13, framework cafcde718c: `bun .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts "<home>/Work/personal/Net Reach Consulting/Buffalo Exterminators/landing-pages/dist"` → exit 0, `policy_status: headers`, pages `/`, `/bed-bug`, `/disclaimer`, `/form-error`, `/privacy`, `/roach-control`, `/rodent-control`, `/thank-you`; 0 findings, 0 skipped forms, 0 CSP violations; aborted only the Google Fonts CSS request. 4 forms in static HTML (POST to `https://submit-form.com/<id>`, Botpoison). Identity: local, no credential. Cleanup: none needed (the check writes only to temp browser profiles it removes). Limits: the dist on disk, not a fresh build at the live commit; proves the check's verdict on a real landing shape, not provider acceptance.
- Setup smoke bring-up (`dev-cf-workers-setup/scripts/setup-core.ts` `runSmokeHandoff`) is `dry_run: true`, so a runtime-only scope does not reach it.
- Rebuttals (slots/map-rebuttal-{B,C,D}.md): D asked for policy status, Botpoison and CSP provenance of the Buffalo run: `policy_status: headers`; all 4 forms carry `data-botpoison-public-key`; the CSP is a committed `landing-pages/public/_headers` (commit 7e9a52f6b) built from `deliverables/development/csp/{botpoison-api-embed,formspark-redirect-embed,_font-delivery}.json`, no `src/emdash/csp-policy.json`. So the landing producer gap stays unobserved for a fresh walk; the producer phase is decided on signpost 4a, not on this pass. C R1: the landing blueprint has no review-deploy phase; that route is reached only by direct dispatch. C R6: landing Phase 5's consent-gated live delivery probe answers provider acceptance, a different question; unchanged.

## Taken

A's picks, 2026-11-13, under full autopilot (round printed in door t3k). Not operator words.

- Q1: 1a. Delete `workspaceIsWebsite`; the gate runs on every non-dry-run static deploy through `runBringUp`, `runReviewDeploy`, confirmed `runGoLive`. Reason: signpost 1a/3a (one part fewer; website and landing-pages are the only workspaces in this lane; future ones covered). Rejected 1b: keeps a part whose only job is the next edit. Dissent: none (B prefers one eligibility decision before branching; same effect on the create path).
- Q2: 2a. Add `development-build-verify` after `development-forms-declaration` in `advertising-landing-page`, same three keys (`forms_path`, `analytics_config_path`, `font_delivery_path`) as the website blueprints. Reason: signpost 4a and 7a (producer before check, a way forward in the lane). Rejected 2b: a halt with no in-lane remedy.
- Q3: 3a. Keep the merged contract: before any external mutation. Rejected 3b: reorders go-live reads for no gain.
- Binding avoidance: dry runs and unconfirmed go-live stay skipped; EmDash runtime stays skipped by the runtime test; the existing landing skip tests flip to runs.

Correction 1, 2026-11-13, A after final-shape check 1 (slots/final-shape-1-check-{B,C,D}.md):

- C1 not adopted: the setup smoke bring-up is `dry_run: true` (`setup-core.ts` `runSmokeHandoff`, D agrees), so the runtime-only scope never reaches it.
- D G1 adopted as a recorded limit with its remedy: on a project whose `_headers` carries grants only an embed note supplies (no framework writer, `build-verify` passes no `--embed`), `build-verify`'s restore keeps the previous header and drops the new form's grants; the deploy halt then names the blocked directive and URL, and the remedy is the hand grant in `public/_headers` that website-form-closure's design names for hand-written sites. No new mechanism.

Charting observations, 2026-11-13, A, framework 8fcfb0dfcf, local tests on this host, no credential, cleanup by the tests:

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form delivery gate|join|unchanged|FORM_RECEIPT"` → 96 pass, 0 fail. Limits: proves today's seam and halts on the website workspace; landing runs are the leaf's criteria.
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 298 pass, 0 fail (shipped-blueprint dispatch covers the website `development-build-verify` with its three inputs). Limits: the landing copy's admission is the leaf's criterion.
- Found while drafting: the open leaf `check-review/phase-contract-tables` (check.review) deletes blueprint Phase Contracts tables; the landing leaf adds its contract row only if the table exists at its base.
