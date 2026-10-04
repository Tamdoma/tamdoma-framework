# Leftover owners rebuttal: slot C

2026-10-04, HEAD 89714d0ae. Disagreements only. Read left-merged.md, left-A.md, left-B.md.

## Corrections to my own answer

- I missed the July run. `website/.spec/workspaces/strategy/logs/test/test-verify/2026-07-07-r0-substrate-verify.md` is a real forked run. My F6 ("one run, done by hand in Codex") is wrong. A and B are right.
- My F5 and R2 are wrong. The 16 slots are listed in `_shared/libraries/r0-intel-method/input-distillation.md:13` ("## The 16 inputs"). The July log names them (`:18`).

## X1 Content of verify/substrate-coverage

I change position. The base is A's five checks from the July run, not the producer list alone.

- The July run is the only tested version. Its five checks (slots, provenance, measured data, labeling, fork seeds) cover everything in the producer list (`synthesize-substrate.md:46-51`) except two items: the `source-choice.json` provenance and `## Capabilities` carry (`:47`), and the six diffusion fields (`:50`). Add those two. B's list already has them.
- With B against A on one point: check every quoted claim and every figure, not a sample. The July run sampled 14 claims (`:47`). A sampled check can pass a substrate with an invented quote in a row it did not pick.
- With B: no exact-word checks, and no requirement on the later diffusion-curve output.
- Libraries to map: `audience-concept-substrate.md` and `input-distillation.md`, the two the July run read (`:17-18`). My 5,000 size estimate is too low once these are mapped. Measure it when the file exists.

## X2 Fixture review route

I hold `invariant-adherence`.

- Under A and B, all three test-verify phases in the fixture name `fixture-final`: capture (`extension.yaml:11`), review, and the base phase `fixture-final-check` (`fixture-extension-proof.md:15`). A resolver that reads the wrong phase's route passes every test.
- The cost is the same as theirs: one line in the manifest. The route already exists (`test-verify/SKILL.md:80-81`). My extra test is one injector call, the same shape as `inject-context.test.ts:146-158`.
- B is right that the fixture is structural and its docs must not claim evidence review. That holds for either route. I add it to my position.

Low stakes. If the operator takes `fixture-final`, nothing breaks.

## X3 Route shape

May a route entry that does not apply be skipped? No, not by the worker.

- `common-boilerplate.md:87`: "read each `subroutines/<partition>/<name>.md` target in route order and execute inline. Do not substitute, reorder, skip, or fall back."
- `dev-build-astro/SKILL.md:420`: "executes them in array order with no substitution ... Do not reorder, skip, replace".
- `gtm.md` and `ga4-direct.md` have no guard. Each starts at "Create `src/components/Analytics.astro`". Listed as written, both would run and the second would overwrite the first.

So B's objection to my O12 is correct as the files stand. I change position on the mechanism, not on the shape.

I hold four entries, with one added condition: each provider file opens with a guard that reads `container.type` and ends the step as "not applicable" when it is the other provider. Executing an entry whose own text says to stop is not the worker skipping it.

Why not B's fold (4a):
- Conditional entries already exist in taken routes. 9a's data-extraction-prep lists `setup`, which runs only when `environment-check` finds no project (`environment-check.md:116-121`), and `prep/offer-reservation`, which applies only to offer runs. D&R's second build round ran environment-check and font-setup as no-ops. The fold removes this case for analytics only and leaves it everywhere else.
- The fold moves 37,000 chars of procedure into one 50,000-char file and rewrites the catalog (`SKILL.md:385-387`) and the library map (`:183-195`). The guard is two sentences.
- The general rule is missing either way: the boilerplate should say an entry may end itself through its own written guard and must log that. That is one sentence in `common-boilerplate.md:87`, and it covers 9a too. Without it, `setup` in 9a has the same problem B raises here.

Against B's 4b (provider routes): the orchestrator would read `analytics-config.yaml` to pick a route, and page-assembly-prep would need two variants.

If the operator rejects guards as a class, B's 4a is the right fallback, not 4b.

## X4 Sequencing

Order in every blueprint with page-assembly-prep:

| Blueprint | analytics-config | page-assembly-prep | deployment-bringup | analytics-apply-execute | go-live |
|---|---|---|---|---|---|
| local-business-website | 26 | 33 | 40 | 42 | 44 |
| national-brand-website | 26 | 32 | 39 | 41 | 42 |
| ecommerce-website | 26 | 32 | 39 | 41 | 42 |
| advertising-landing-page | 19 | 25 | 32 | 34 | 36 |

Where a real public ID first exists:
- New container: `outputs.json`, written by `analytics-apply-execute` (`local-business-website.md:1150,1158`). That is after bring-up in all four, because it needs the deployed URL (`:1089`). It is 9 phases after prep.
- Existing container: the operator's integrations file, `gtm.container_public_id` (`arch-create-analytics-config/subroutines/api/check-credentials.md:118`). It can exist before the build. apply-config does not read it. Its ladder is `outputs.json`, then the committed sink, then ask the user, then halt (`apply-config.md:130-148`).
- So on a first run, prep has no ID in every blueprint unless the operator types one. B is right. My answer did not cover this.

What the real run did: D&R installed the component at prep with no real ID. `src/utils/analytics.ts` returns null for a missing or denylisted ID and `Analytics.astro` renders nothing (`...page-assembly-prep.md:199-205`). The real ID `GTM-NLHL3J49` was written to `src/data/analytics.public.json` eight days later (commit `03d7e5746`, 2026-09-18), after a Direct arch-create-analytics-config handoff. No dev-build-astro log records that write. It was done by hand.

Recommend the third X4 option: prep installs the component with no ID, a later step writes it.

- The job is two jobs. The code (component, consent, mount in BaseLayout) edits shared files and belongs in prep under 9a. The ID is one JSON value and can only exist after execute.
- A separate phase after execute that installs everything (B's 3b) puts the BaseLayout edit after render-verify and seo-validation. Both would have checked a site without the component. `seo-validation` takes `analytics_config_path` (`local-business-website.md:192`).
- "Operator supplies the ID or prep halts" stops every new-container build at phase 33 for a value that cannot exist until phase 42.

What this needs:
- apply-config's ladder gets a fourth outcome at prep: no ID yet, write no sink, install the null-gated component. The halt stays for malformed and denylisted values. D&R's placeholder write stays refused.
- The ladder should read the operator's integrations file before asking. That closes the existing-container case with no question.
- The ID write after execute needs an owner. Nothing between `analytics-apply-execute` and go-live rebuilds the site today (local-business phases 43 and 44 are `site-client-review` and `deployment-go-live`). `verify-analytics-id.js` exists and is referenced only from apply-config, so no gate fails a go-live with an empty sink.

The owner of that write is a new fork. It is the same gap as my M2 and the open consumer issue `analytics-id-provisioning.md`. Candidates: a small dev-build-astro route (write sink from `outputs.json`, rebuild) run after execute, or the go-live route. It needs its own evidence round. The size question of this chart does not depend on it: the ID write is one value.

## Position changes

- Q24 evidence: withdrawn F5, F6, R2. July run accepted.
- X1: changed to A's five checks plus the two producer items, checked in full as B asks.
- X2: hold `invariant-adherence`. Added B's doc limit.
- X3: hold four entries, now with a guard in each provider file and one boilerplate sentence. B's 4a is the fallback.
- X4: new position. Prep installs the null-gated component, the ID is written after execute, and the owner of that write is a new fork.
