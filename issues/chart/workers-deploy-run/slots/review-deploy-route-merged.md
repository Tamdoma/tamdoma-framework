# Review deploy route, merged notes (A, B, C)

Sources: A (seat A code read), [B](review-deploy-route-B.md), [C](review-deploy-route-C.md). Code at main 3bbc65b06, read 2026-10-15.

## Pick (A,B,C)
- Add `review-deploy: [phases/review-deploy]` to the routes block at `dev-cf-workers-deploy/SKILL.md:160-170`, same form as `prep`, `bring-up`, `go-live` (A,B,C). This is the consumer's own local fix in INTAKE #183 (B,C).
- `deployment-bringup` keeps phase route `bring-up` (blueprint `local-business-website.md:229-233`) (A,B,C).
- Both review dispatches in `site-client-review` (blueprint `:1203` first pass, `:1205` fix loop) state `route: review-deploy`, `inputs.deploy_action: review_deploy` and `affected_files` (`[]` on first pass, the repaired source paths in the fix loop) (A,B,C). Same override idiom as the `dev-lens-connector` `route: pull` and `route: resolve` dispatches beside it (C).
- Reason: the route selects the injected procedure docs and the merged input manifest (`validate-handoff-schema.ts:1379-1385,1544-1548`, `inject-context.ts:1-11`, no implicit default); `deploy_action` selects the runner script (`SKILL.md:246-257`) (A,B,C). With the route, the worker loads the review procedure and admission checks review-deploy's own inputs (C).
- Regression test at the real boundary in `validate-handoff-schema.test.ts`, beside `phase-route-unknown` (`:4141`): the exact site-client-review handoff validates with entries `[phases/review-deploy]` and `affected_files` required, using `affected_files: []`; removing the route or misspelling it fails `phase-route-unknown` (A,B,C). It reads the live SKILL.md routes, so no hand-copied list (C).
- Cost: one more route to keep in step with its doc, like the other three (C).

## Rejected by all (A,B,C)
- Reuse `bring-up` and vary only `deploy_action`: wrong procedure loaded, and the bring-up runner refuses the action (B); adding review-deploy to bring-up or default entries makes `affected_files` required on every bring-up, since review-deploy has no input variants (C).
- Empty `review-deploy: []` relying on the `SKILL.md:211` fallback: passes admission but checks no inputs and injects no doc (B,C).
- Append to `default`, a new blueprint phase, a wrapper skill or script mode (B,C).
- Derive the route from `deploy_action` in the validator or injector: reintroduces the implicit default the injector refuses (C).

## Evidence
- operator · INTAKE #183 (`:89-119`) · handoff with `route: review-deploy` blocked `phase-route-unknown` every time; local fix adds the route (B,C).
- better-than-training · `SKILL.md:160-170,203,211-215,246-257` · routes lack the key; table, doc and runner mapping already exist (A,B,C).
- better-than-training · `validate-handoff-schema.ts:1544-1548` · undeclared route fails closed naming declared keys (A,B,C).
- better-than-training · `subroutines/phases/review-deploy.md:1-29` vs `bring-up.md:1-36` · review-deploy requires `affected_files` and names `run-review-deploy.ts`; bring-up names `run-bring-up.ts` (B,C).
- better-than-training · `deploy-core.ts:159-163,194-209,2147,2604` · each runner's first step parses the handoff against `deploy-handoff.schema.json` (which requires `affected_files` for review_deploy, `:20-26`) and requires its own action, halting `INVALID_HANDOFF` before any mutation (A, B for `:194-209`).
- better-than-training · `contracts-verify.test.ts:796-828` · static coverage checks phase `route:` fields only, so the prose override escaped it (A,B,C).
- lock · systemic-structure Taken 2a, 4a · shared declarations, inputs checked before the consuming step (B,C).

## Pitfalls and what removes them
- P1. Callers still inherit `bring-up`. Removed by writing the route in both blueprint sentences and the regression test (A,B,C).
- P2. First pass omits `affected_files`. Removed by writing `affected_files: []` explicitly and using it in the test (B,C).
- P3. Review-off runs during review. Already removed: review-deploy is enable/refresh only, review-off belongs to go-live (`review-deploy.md:29`) (B).
- P4. Route and action disagree, e.g. `route: bring-up` with `deploy_action: review_deploy` (C). C: add a startup line in SKILL.md pairing each route with its action, halting `INVALID_HANDOFF`. A: already harmless. Whichever script the worker runs, its first step requires the matching action and the runner schema requires `affected_files` (`deploy-core.ts:159-163,194-209`), so a mismatch ends in a typed halt before any change or runs the right runner with the right inputs. A prose pairing line would repeat a check the code already makes.

## Open questions
- Q-a. Remove the entry-less route fallback at `SKILL.md:211`? (C). A: no change here, nothing in this fix needs it and no route in this skill engages it.
- Q-b. Should route/action agreement be a generic validator rule? (C). A: belongs to the shared step-checks fork if anywhere.
- Q-c. The shared step-checks checker must cover secondary dispatch overrides in blueprint prose, not only phase routes (B). C asks the same as an inventory of prose route names (C Q3). Belongs to the shared-contracts step-checks fork, recorded there as a carry; this chart's regression test covers #183 alone (A,B,C).

## Where slots differ
- P4 startup pairing line: add (C) vs skip because runners already pair action and script (A). B did not raise it.
