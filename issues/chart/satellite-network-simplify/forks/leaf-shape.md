# Leaf shape

## Question

### Q32 · Is C1 rebuilt on Fable's smaller split plus B's eight fixes?
### Q33 · Is the site domain fixed at planning time (amends Q1's domain step)?
### Q34 · Is emitted hover, focus and mobile colour made safe by construction?

### Carries
- B's implementer review found 26 gaps, mostly cross-leaf interfaces (slots/leaf-review-B.md).
- Operator 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- Operator 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that."

## Findings
- (F) The split cuts the build hub (build-record, satellite-renderer, design-tokens audit branch) and the review loop (rendered-review, blueprint-route, satellite-renderer) in half. Merged: 10 leaves and six single-producer interfaces (PoolPaths, tokens.yaml, page manifest, build record, C3 repairs envelope, ledger header). Parts that guard instead of remove: the ledger lock, per-site deploy forks with site-phase-handoffs.ts, the plan-script step cache, golden dist per renderer version, slot_variant repair kind, per-paragraph hashes, and rollout-acceptance re-proving C2 and C3. slots/leaf-review-fable.md.
- (F) The build embeds `site_url` from the ledger (satellite-network/scripts/orchestrator-wrapper.ts:125-138), while the domain route suggests candidates after the human gate, so a different purchased name leaves a stale build.
- (B) Eight places the smaller shape reopens a bug class: other ledger writers (approve, republish, force-reset, legacy phases), per-site review evidence in the gate file, class-name contrast not proving emitted state colours, legacy scoped-style computed check, Q16 pinned renderer resolutions, one integration fault path in the live run, persona_id fix owned by fixture-network, final-byte HTTP server without probe injection. slots/leaf-review-rebuttal-B.md.

## Taken
Operator 2026-09-26: "Answer is all recommended. Lets go".
- Q32 A: Fable's proposed shape (review-fable D, 10 leaves: fixture-network, research-pools, plan-script, design-tokens, content-batch, satellite-build, satellite-review, blueprint-route, legacy-scoped-style, live-replay) plus B1-B8 from slots/leaf-review-rebuttal-B.md. All ledger writers use one existing atomic ledger-update primitive. The gate-owned C3 envelope carries a per-site review-results section with reviewed build, dist and capture hashes. Renderer version mismatch halts with two resolutions: run the pinned release, or approve and record an upgrade.
- Q33 A: amends Q1's domain step. The plan fixes each site's domain name, the operator approves it with the plan, purchase buys exactly that name or halts for that site, and nothing is rebuilt after the human gate.
- Q34 A: the renderer emits colour only through the checked token variables, including hover, focus and responsive rules and template-supplied CSS. A static test fails on any other colour value. The token script proves every pair, including hover and focus values.
Reason: the smaller split removes the cross-leaf interfaces that caused most gaps, and each B fix closes a failure shown in code.
