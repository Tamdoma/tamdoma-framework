# Review A — website-form-closure

Base reviewed: `b0af6392815c5a48566cdb238d8aacf0ceddc851`
Head reviewed: `1cb1af3df860fe103b5e251e0eee99d9a4de0233`
Scope: full initial diff (21 files), judged against brief, design, plan.md + implementation notes, and implementation/report.md. Verify receipt green on the reviewed head (`verify leaf 1cb1af3df8: green`); checks not rerun beyond the two evidence runs below — no code changed since them.

## Findings

### F1 — `FORM_DELIVERY_DIST_MISSING` unreachable through the production entry points (Fix)

- Defect: `runFormDeliveryGate` (deploy-core.ts ~L449-458) returns silently when `!distPresent && verify === undefined`, and the three production entry points `scripts/run-bring-up.ts`, `run-review-deploy.ts`, `run-go-live.ts` pass no `verifyFormDelivery`. Design: "When build.path resolves to no path or the resolved path is missing, the deploy halts `FORM_DELIVERY_DIST_MISSING` instead of deploying a site whose forms cannot be checked."
- Realistic source: a real deploy whose build wrote to the wrong output root (build tool `outDir` moved, or `build.path`/`worker.output_dir` misconfigured) reaches go-live with `dist` missing. The gate returns silently, DNS is cut over (`turnReviewModeOff`/DNS mutations proceed), and the deploy fails later without the named code — exactly the post-mutation failure the design ordered the gate to prevent.
- Consequence today: the documented halt code cannot fire in production; a missing-build deploy mutates real DNS before failing.
- Criterion/gap hit: design's gate contract + C4's "halts before any mutation" outcome.
- Repair shape (compatible with the committed tests, which keep DIST_MISSING injected-only): inject the real `verifyFormDelivery` in the three `run-*.ts` entry points — for go-live via `defaultGoLiveDependencies` (go-live's default deps object drops `createCfRestClient` if overridden whole). No test change needed: legacy calls still pass `verify === undefined` and skip; injected production calls halt when dist is absent.

### F2 — `posts` buffer is shared across forms on one page (Fix)

- Defect: in `verify-form-delivery.ts`, `posts` is cleared only per route (`posts.length = 0` at the top of the route loop) and never inside the per-form loop, so form N's verdict counts every earlier form's POST on the same page.
- Realistic source: a real two-form page — `POST https://submit-form.com/lead-1` plus `POST https://submit-form.com/lead-2`, both correctly wired — reported on the real CLI: `{"page":"/","form_index":1,"form_action":"https://submit-form.com/lead-2","reason":"multiple_posts","detail":"submit produced 2 POSTs: https://submit-form.com/lead-1, https://submit-form.com/lead-2"}` (log `implementation/check-review-a-two-form-1794522117937-2047396.log`, exit 1). Contact + newsletter on one page is routine website content.
- Consequence today: a correctly wired multi-form page fails the deploy with a false `multiple_posts`/`wrong_action` finding, or could mask a real defect (form 2 truly broken is reported against form 1's POST).
- Criterion hit: C2 "each broken mechanism lands as a distinct named defect" — a non-defect produces a finding, and the named defect is wrong.
- Repair: `posts.length = 0` inside the per-form loop before `requestSubmit` (with `pageViolations` scoped per-form the same way for a clean verdict attribution). Same-defect search: `pageViolations` reset is per-route only (included above); `quietSince`/`submitStart` are already per-form locals.

### F3 — an HTML-free dist exits 0 (Fix)

- Defect: `verifyFormDelivery` returns the report early when `pageRoutes(root)` is empty, so the CLI exits 0 on a dist with no HTML at all. Design: "If a required helper cannot run, or the run cannot exercise the surface the check requires, the run reports `helper_error` instead of passing."
- Realistic source: a real misbuild emitting only assets. Proven on the real CLI over a dist containing only `assets/app.css`: report printed `pages: [], findings: []`, exit 0 (log `implementation/check-review-a-empty-dist-1794522113388-2047307.log`).
- Consequence today: a broken build whose pages never emitted passes the gate, and a site with no rendered pages deploys.
- Criterion hit: the `helper_error` contract — a run that cannot exercise the surface must not pass.
- Repair: zero routes → one `helper_error` finding (exit 1), not an early clean return.

## Nits

- N1: `pageViolations` also accumulate across forms on a route, so an earlier form's violations can be re-attached to a later form's finding. Folded into F2's repair; no separate defect once that fix lands.
- N2: `runReviewDeploy` gate sits after the `wranglerConfig` write, so a `FORM_DELIVERY_FAILED` halt leaves review mode configured on disk. Consistent with the committed test's asserted state and with halt semantics (any mid-deploy halt leaves partial state), so deferred. Promotes if a later incident shows the ordering mattered.
- N3: plan.md D7 still names `resolveDeployPathField` + `pathExists`; the landed code uses `assetsDirectoryFor` + `existsSync`/`readdir`. Report documented the deviation; the plan text is stale. Promotes if a later reader follows the plan over the code.
- N4: `policy_status` is `no_headers` whenever `_headers` is absent even when `_headers` exists but parses to zero matching policies — cosmetic report nuance only, findings still drive the verdict.

## AREA.md check

No `AREA.md` files in the diff. Doc surfaces changed (SKILL.md, quickref, three phase docs, build-verify, remediation-coverage, blueprints, template, extension, ownership-record) all name paths verified to exist: `verify-form-delivery.ts`, `phases/setup.md` contract, blueprint phases resolve under `contracts:verify` (exit 0).

## Count/grant audit

No grants, no paid launches; worker check logs present and cited (`check-u1-…`, `check-u2-…`, `check-u3-…`, A's `check-c1-…`/`check-c4-c5-…`/`check-c6-c7-…` and this review's two runs). `issues/timings.jsonl` not consulted for paid counts — no covered operations ran. Known-red: none needed (the one red encountered during implement was caused in the leaf's own diff and fixed).

## Verdict

`fix` — F1, F2, F3 are concrete defects with real sources and today-visible consequences; each is small and confined.
