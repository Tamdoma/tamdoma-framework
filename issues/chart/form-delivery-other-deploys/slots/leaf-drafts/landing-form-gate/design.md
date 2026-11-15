# Design: landing-form-gate

## Binding decisions, verbatim

From issues/chart/form-delivery-other-deploys/forks/landing-gate.md, Taken (A's picks under full autopilot, 2026-11-13, not operator words):

- Q1: 1a. Delete `workspaceIsWebsite`; the gate runs on every non-dry-run static deploy through `runBringUp`, `runReviewDeploy`, confirmed `runGoLive`. Reason: signpost 1a/3a (one part fewer; website and landing-pages are the only workspaces in this lane; future ones covered). Rejected 1b: keeps a part whose only job is the next edit. Dissent: none (B prefers one eligibility decision before branching; same effect on the create path).
- Q2: 2a. Add `development-build-verify` after `development-forms-declaration` in `advertising-landing-page`, same three keys (`forms_path`, `analytics_config_path`, `font_delivery_path`) as the website blueprints. Reason: signpost 4a and 7a (producer before check, a way forward in the lane). Rejected 2b: a halt with no in-lane remedy.
- Q3: 3a. Keep the merged contract: before any external mutation. Rejected 3b: reorders go-live reads for no gain.
- Binding avoidance: dry runs and unconfirmed go-live stay skipped; EmDash runtime stays skipped by the runtime test; the existing landing skip tests flip to runs.

Correction 1, 2026-11-13:

- C1 not adopted: the setup smoke bring-up is `dry_run: true` (`setup-core.ts` `runSmokeHandoff`, D agrees), so the runtime-only scope never reaches it.
- D G1 adopted as a recorded limit with its remedy: on a project whose `_headers` carries grants only an embed note supplies (no framework writer, `build-verify` passes no `--embed`), `build-verify`'s restore keeps the previous header and drops the new form's grants; the deploy halt then names the blocked directive and URL, and the remedy is the hand grant in `public/_headers` that website-form-closure's design names for hand-written sites. No new mechanism.

Carried from the session signposts (issues/chart/form-delivery/forks/signposts.md, operator 2026-11-12): 1a remove the class, 3a no new part, 4a a change to what blocks needs a producer before the check, 6a a live consumer's next deploy must not be blocked by surprise, 7a first cheap point with a way forward.

Excluded here, owned elsewhere: the join-prep check (join-form-gate) and the Formspark allowance notes (formspark-allowance-floor). EmDash-rendered offers stay out of scope (CHART.md Off route).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: no outside call and no model stage. Criteria 1 to 3 are proven through the existing `runBringUp` / `runReviewDeploy` / `runGoLive` seam (`verifyFormDelivery` dependency) in the deploy skill's own tests. The two tests that assert landing-pages never runs the check are false after this change; they flip to assert it runs and halts, which is the deliberate-break proof. Criterion 4 is proven by the existing blueprint handoff-schema dispatch over shipped blueprints, with `contracts:verify` as the consistency check run during implementation, not as a criterion (A,B,D). Criterion 1's go-live ordering is the existing one: the gate stays after the DNS preview read and the unconfirmed/dry-run return, and nothing is reordered (Taken Q3) (A,B,C,D). No machinery is built and no browser run is added: the real-check path is already covered by the existing "runs the real check over the local dist through the seam" cases.

## Leaf architecture

Owned surfaces:

- `deploy-core.ts`: delete `workspaceIsWebsite`. The three call sites keep their other conditions. `runBringUp`: `!dryRun`, reached only after the join and EmDash branches return. `runReviewDeploy`: `!dryRun` and static runtime. `runGoLive`: after the unconfirmed or dry-run evidence return, static runtime. `runFormDeliveryGate` and its halt codes do not change.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `describe("form delivery gate")`: the two tests "review_deploy outside the website workspace never invokes the form-delivery check" and "go_live outside the website workspace never invokes the form-delivery check" now assert the check runs and a failing report halts `FORM_DELIVERY_FAILED`. Add the same landing case for `bring_up`. Each case's landing config is built with the fixture steps those two tests already use.
- `SKILL.md` (the `FORM_DELIVERY_*` bullet), `subroutines/phases/bring-up.md`, `review-deploy.md`, `go-live.md`: replace "of the website workspace" with the static and non-dry-run condition that actually applies. Each sentence keeps its ordering claim.
- `advertising-landing-page.md`: in the front matter `phases:` list, the `development-build-verify` entry goes between `development-forms-declaration` and `development-render-verify`, copied from `local-business-website.md` (skill `dev-build-astro`, `checkpoint: false`, `scope: build-verify`, the three inputs, `route: build-verify`). Add a Phase Index row `| \`development-build-verify\` | dev-build-astro | build-verify | No | No |`. The section "Phase 6-prep: Deployment Prep", "Actions (join mode)" is join-form-gate's, not this leaf's (A,D).

State the change alters, and its consumers:

- Landing deploys now reach `runFormDeliveryGate`, which needs a non-empty build output at `assetsDirectoryFor(worker)`, or it halts `FORM_DELIVERY_DIST_MISSING`. The consumers are landing walks. Phase 6-bringup follows Phase 5 (pre-deploy validation), which runs `validation/build-check` over the built package, and build-verify builds it again. Buffalo Exterminators' landing dist on disk passed the real check (proof below). Open for the plan: confirm from the landing blueprint's Phase 6-prep and 6-bringup text that the deployed output folder is the one build-verify and render-verify write. Record any difference in the implementation report; it does not change the gate.
- The landing render handoff source changes from `development-forms-declaration` to `development-build-verify`. The phase order in `phases:` is what the orchestrator dispatches.
- Phase Contracts table: the open leaf `check-review/phase-contract-tables` deletes the blueprint Phase Contracts tables. If the landing blueprint still has its table at this leaf's base, add `landing-forms-build-verify-handoff` (`development-forms-declaration` → `development-build-verify`, handoff-schema, hook, validate-handoff-schema, next free `PCC-LAND-` id) and re-point `landing-page-render-handoff` to source `development-build-verify`, as `c2f542bcb8` did for `local-business-website.md`. If the table is gone at the base, add nothing.
- `build-verify` compiles only when `csp-policy.json` exists and `forms_path` is bound, and it never passes `--embed`. The D G1 limit above stays a recorded limit with the hand-grant remedy. This leaf adds no code for it.

Not changed: `verify-form-delivery.ts`, the `dev-build-astro` build-verify route, join prep, `setup-core.ts` (its smoke bring-up is a dry run), the satellites and pitch lanes (`dev-cf-pages-deploy`).
