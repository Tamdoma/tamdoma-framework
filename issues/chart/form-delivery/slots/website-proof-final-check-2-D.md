# Focused final-shape check 2, fork website-proof, slot D

Checked against HEAD 90c634004c by reading the named files. No command was run against a consumer site. No `.env` file or token was read.

## [C1] Attachment

Four disagreements. D1 and D2 are blocking defects in the shape as written.

### D1. The fix loop never runs deploy prep, so 2.c misses the route it was added for

- `dev-cf-workers-deploy/SKILL.md` `routes:` maps `prep` to `prep/emit-deploy-config` and `review-deploy` to `phases/review-deploy` only.
- The `_headers` check lives only in `runPrep` (`scripts/deploy-core.ts`, the `handoff.inputs.dist_root !== undefined && !emdash` branch). `runReviewDeploy` and `runGoLive` are separate exports. `phases/review-deploy.md` and `phases/go-live.md` name no `_headers` check and no prep step.
- `local-business-website.md`, section for `site-client-review`, "Fix loop": repair through `dev-assemble-batch`, then `deployment-bringup` with `route: review-deploy`. Prep is not in the loop.
- Phase order in the three build blueprints: `deployment-prep`, `deployment-bringup`, analytics apply, `site-client-review`, `deployment-go-live`. Prep runs once, before every client-review repair. Go-live follows the repairs with no prep.
- Also: no website blueprint phase declares `dist_root` (`grep -rn dist_root .claude/workspaces/website/blueprints/` returns nothing), and `emit-deploy-config.md` step 2 says "no `dist_root` means no check". A browser run keyed on `dist_root` inherits that skip.

Simpler option: drop 2.c. Put the browser run inside `targeted/apply-site-annotations` itself, next to its existing build step. Its text already says "Any build or regression failure halts without appending proof", and review-deploy needs that proof. The subroutine runs the same way under `dev-build-astro` route `site-annotations` and under the `dev-assemble-batch` repair, so one attachment covers both and the deploy skill stays untouched.

### D2. On a first full build the `form-delivery` gate runs before `forms.yaml` exists

- `forms.yaml` has one writer, `finalize/forms-declaration` (`finalize/page-assembly-finalize.md`: "Never write `forms.yaml` here"). Its phase `development-forms-declaration` comes after `development-page-assembly-finalize` in all three build blueprints.
- Route `page-assembly-finalize` is `finalize/page-assembly-finalize`, `phases/build-verify`, `phases/post-build-gate`. The build and the gates run before the forms phase.
- `write-policy.ts` `BASELINE` is `default-src 'self'`. `formsContributions` is the only source of the unpkg `script-src` and `api.botpoison.com` `connect-src` entries, and it needs `--forms`.
- Result: on the first build of any site with a Botpoison form, the dist CSP blocks the SDK, the new gate fails on `securitypolicyviolation`, and the phase that writes `forms.yaml` is never reached. After `forms-declaration` nothing reruns `write-policy.ts` and the build (`finalize/forms-declaration.md` names neither), so the shipped dist stays stale. This is the same failure class as #587.

The shape drops the old Taken steps 2.2 and 2.3 (compile, then build) for the full route and keeps them only for the two targeted subroutines (2.b). Needed: `forms.yaml` written before the canonical build on the full route, with `write-policy.ts --forms` run after it. Fewest parts: run `finalize/forms-declaration` inside route `page-assembly-finalize` before `phases/build-verify`, with the pre-build `write-policy.ts` call after it.

### D3. `csp-freshness` as a registry gate cannot carry its inputs, and fails on targeted routes

- `verify-csp-freshness.ts` `parseArgs` takes optional `--analytics`, `--forms`, `--font-delivery` and a repeating `--embed`. `post-build-gate.md` "CSP evidence pre-check" says to pass the same flags the pre-build step used and omit absent ones.
- Registry args are a fixed list. `verification-gates.ts` `bindDeclaredKey` returns `GATE_INPUT_UNBOUND` for any `${key}` with no bound value, and `resolveGateArg` fails the gate before launch. A fixed list cannot omit an absent input or repeat `--embed` per note.
- `technical-seo-fix.md` phase `apply-approved-fixes` declares no inputs, and `targeted/apply-change.md` requires only `output_path` and `project_name`. On that route `${project_path}`, `${analytics_config_path}` and the forms path are unbound. If the gate ran without `--analytics` on a site built with it, `collectContributions` returns a different fingerprint and the gate reports a false `CSP_STALE`.

Simpler option: leave `csp-freshness` where it is for the full route, and run it as a step of the two targeted subroutines right after their `write-policy.ts` and build steps, with the same flags. That needs no registry change. If it must be a registry gate, the script first has to find its own inputs from the project (for example from `csp-policy.json`), which is a new part.

### D4. `csp-freshness` on targeted routes fails a site whose `_headers` was hand-written, against 2.b

- `verify-csp-freshness.ts` `run`: with no inputs and no recorded `csp` block it skips the record compare, but still renders `_headers` and exits 1 `HEADERS_STALE reason=drift` when `dist/_headers` differs byte for byte.
- 2.b runs `write-policy.ts` "only where the site has CSP inputs or a recorded `csp` block", so a hand-written `_headers` is kept. 2.a then runs `csp-freshness` on the same route, which rejects it.
- This blocks the next `apply-change` on any older consumer site with a hand-kept `_headers`. That is the outcome C2 avoids by citing signpost 6a.

Pick one: run `write-policy.ts` on every targeted run (as `phases/setup.md` "Pre-build CSP policy" already does "on every static build"), or skip `csp-freshness` where 2.b skips the compile.

### Routes missed

None beyond D1 and D2. `technical-seo-fix` reaches the site only through `apply-change`. The `redirect-continuity` extension changes redirects, not forms or CSP. `form-integration.md` is called by no website blueprint.

## [C2] Provenance removed

none. `write-policy.ts` `formsContributions` does not require `form_key`, so the K3 consumers also pass the compile step. `validation/form-integration.md` is referenced only by the landing-pages blueprint, so no website consumer loses a check it has today.

## [C3] Binding before first navigation

none.

## [C4] Block changes

One disagreement, following from the above. The list of new blocks is wrong as written: the deploy-prep block (2.c) does not reach the fix loop (D1), and the targeted-route `csp-freshness` adds an unlisted block on hand-written `_headers` sites (D4). Restate the list after D1 to D4 are settled.
