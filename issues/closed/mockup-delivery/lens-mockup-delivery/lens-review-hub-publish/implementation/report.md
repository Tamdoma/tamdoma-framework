# Implementation report: lens-review-hub-publish

Base: `e077b26b850e1f83bc53cf3be1a7e827193283c1` (origin/main)
Head: `b10e329ee` (12 commits on `lens-review-hub-publish`; implementation + two check.repair/check.fix rounds)

## Changed files and reasons

| Commit | Files | Reason |
|---|---|---|
| `08ba787ba` | `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/hooks/tests/contracts-verify.test.ts` | D2 conformance check: `phase-mockup-route-missing-publish` finding for `lens-client-review`/`dev-lens-connector` phases whose declared route lacks `connectors/publish`; `RouteSkillInfo.routes` is now a `Map<name, entries>`; fixture cases T61–T66 pin declaration-level semantics (site-review/pull fail, default passes, non-mockup phases untouched) |
| `a2e2a7925` | `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/tests/handoff-resolver.test.ts` | D6: `resolveChosenVariant` reads the recorded selection unconditionally; a caller-supplied `chosen_variant_path` that differs yields AMBIGUOUS `chosen_variant_path_conflicts_with_selection` naming both paths instead of the override winning. Existing overlay-beats-selection test rewritten (source: brief done-criterion 6 + design Q2-2a) |
| `119618c5f` | `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` | D3: Step 3 states the interrupted-mirror contract (unresolved, prunes nothing); stale "all audited variants"/census wording aligned to the active set |
| `b5f49fdd4` | 4 blueprint files | D1/D5/D6-doc: `route: site-review` → `route: default` on mockup `lens-client-review` in local-business-website, national-brand-website, ecommerce-website, advertising-landing-page; checkpoint contracts updated to pick-resolution-against-published-set + recheck + refusal wording; selection-machine prose added to the three blueprints missing it |
| `669dcb117` | `.claude/hooks/checksums.json` | Canonical regeneration after hook-file changes |

## Commands run (results)

- `bun run hooks:parity` — 23 pass, 0 fail (final lane run).
- `bun run contracts:verify` — `contracts: ok` after the route revert; during U1 it correctly emitted the four `phase-mockup-route-missing-publish` findings against the stale `site-review` declarations (fail-before/pass-after evidence).
- `bun run hooks:selftest` — 2354 pass, 0 fail, ~106s wall time.
- `bun test ./.claude/hooks/tests/contracts-verify.test.ts` — 67 pass.
- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` — 94 pass (including the rewritten conflict-refusal case and the new equal-path case).
- `bun test ./.claude/skills/dev-lens-connector/` — 7 pass (selection-publish/rendered: selection-only staging, stray-HTML exclusion, one-card gallery).
- `bun test ./integrations/tests/lens.test.ts` — 82 pass (includes 'prune never runs after a failed upload' for criterion 4).

Post-repair round 1 (head `c276e40fd`): `bun run hooks:parity` — 23 pass; `bun run contracts:verify` — `contracts: ok` (pre-existing unrelated warnings); `bun test ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/contracts-verify.test.ts ./integrations/tests/lens.test.ts` — 250 pass, 0 fail, 932 assertions; `bun run hooks:selftest` — 2360 pass, 0 fail; `bun run hooks:typecheck` — clean.

Post-repair round 2 (head `b10e329ee`): B's re-check ran targeted tests (183 pass), parity/contracts-verify/typecheck, selftest 2364 pass — all green; A changed no code this round (F3 live re-run only).

## Live proof (criterion 3) — retained Lens Upload Verification project, grant per readiness.yaml

Full recorded transcript: `implementation/live-proof.md` (F3 repair round-2 run, 2026-10-08T02:13:58Z). Keys `LENS_PROJECT_API_KEY_PROD`/`LENS_PARTNER_API_KEY_PROD`/`LENS_PROJECT_ID_PROD` consumed inside the run process only; no values printed.

The run: preflight `GET /mockups` `/review-links` `/domains` all empty → `ensure-domain` created `b3732dbf-c7a8-497a-87e0-f7b68929a150` (mockups.tamdoma.ai, exact) → **publish 1** wrote `a.html`, `b.html`, `index.html` → **ensure-review-link #1** at the contract root `https://mockups.tamdoma.ai/lens-upload-verification/` returned `created:true` id `95d998d8-3df7-42cb-86f1-f8d24b8ad21e` → **publish 2** wrote `a.html` v2 + `index.html`, **deleted `b.html`** (prune proven, remoteAfter `[a.html,index.html]`) → **ensure-review-link #2** at the same root returned `created:false` with **identical id and URL** (link stable across publishes) → served: hub `index.html` 200 with exactly **1 `data-variant-card`**, `a.html` 200 v2 marker, `b.html` 404. Cleanup by exact identity: link `95d998d8-…` → 200, domain `b3732dbf-…` → 200, `a.html`/`index.html` → 200, `b.html` → 404 (already pruned). Absence read-backs: `/mockups`, `/review-links`, `/domains` all empty; all three recorded paths serve 404; zero recorded ids still listed.

## Criterion map

1. Route revert + conformance — proven: four `route: default` declarations, check emits findings only for publish-less routes; overrides unaffected (`resolveRouteEntries` semantics + fixture coverage).
2. Selection-only staging/gallery — proven by `dev-lens-connector` selection tests (landed by the dependency leaf, re-verified green): staged set/gallery = selected artifact + its assets; stray HTML excluded.
3. Live hub/prune/link reuse — proven above.
4. Interrupted mirror — proven by `lens.test.ts` 'prune never runs after a failed upload' + publish.md contract wording (D3).
5. Relayed pick resolved against published set / refused when unpublished — blueprint checkpoint contracts (all four) require `publish.json` path+hash resolution before `select-mockup.ts`, retain the relay-time tuple, and compare `selected_artifact_path` + `selected_artifact_hash` plus the same-round annotation snapshot before dispatch (B's F2 repair, `057ddc0ad`).
6. Recheck + derived `chosen_variant_path` + differing caller path refused — resolver conflict refusal (AMBIGUOUS `chosen_variant_path_conflicts_with_selection`) now fires on BOTH `resolveChosenVariant` (page-assembly) and a pipeline-level guard ahead of `resolveRequiredEntries` (`2a36c15ab`), covering `mockups-refine` and every other draft regardless of whether the manifest declares the key required, optional, or absent (the real `design-create-mockup` manifest declares it optional — first repair `c118f3226` covered required-only and was corrected in-round); `final.html` basenames exempt for round-N canon; blueprint recheck wording retained.

## check.repair / check.fix rounds

**Round 1**: B repaired F1 (two-batch interrupted-upload proof, `e339239d1`) and F2 (checkpoint contracts retain the relay-time published path+hash+round tuple and compare both selection fields plus the same-round annotation snapshot before dispatch, `057ddc0ad`). A repaired: Fix-1 conflict-refusal coverage widened past page-assembly scope (`c118f3226` required-keys only, then `2a36c15ab` pipeline-level guard covering optional/absent manifest keys — the real `design-create-mockup` manifest declares `chosen_variant_path` optional, so the first fix never saw the real refine surface; checksum regen `d85895878` + `c276e40fd`) and F3 live proof re-run with full recorded identities at `implementation/live-proof.md`.

**Round 2**: B's re-check found the round-1 guard used required-path precedence for all keys (F4 — fixed by B in `586810128` test + `b10e329ee` fix: optional/absent keys prefer overlay, required keys prefer existing handoff) and re-opened F3 for link reuse across publishes at the contract root URL. A re-ran the live proof in the required shape — link ensured after each publish at `/<client_slug>/`, identical id+URL returned — transcript replaced at `implementation/live-proof.md`.

## Known limitations

- The relay-pick resolution and refine-dispatch recheck are orchestrator behavior encoded in blueprint prose, not a hook gate. After `2a36c15ab` the resolver mechanically refuses ANY supplied `chosen_variant_path` (existing handoff, overlay, blueprint binding for required keys, or phase-merged input) that conflicts with the recorded selection — page-assembly and generic resolution alike. Residual prose-only surface: the pick-resolution step itself (choosing which pick exists); `final.html` basenames exempt by design (round-N canon).
- `resolveChosenVariant`/generic conflict equality is path-level (leading-slash normalized), not filesystem-canonical — two spellings of the same file still conflict.
- `checksums.json` regenerated canonically; diff shows only hash updates for the four touched hook files plus generator ordering.

## Unverified criteria

None. All six done-criteria have passing evidence; `merge_checks` (`bun run framework:verify`) intentionally not run — reserved for merge per protocol.

## Merge repair (M1, check.fix round 3)

Before: `ca2b2ea92` on base `4ecbcc8d9`. After: `ef54ed012` on base `8f3d204fa` (rebase only, 13 commits replayed clean, no leaf edit, no `runtimes.json` hand-edit per operator note). M1's `RenderNetworkHalt` (renderer 1.6.3 had no expectations on project-local Bun 1.4.3) is fixed on the new base, which records 1.4.3 in all twelve renderer `runtimes.json` files. Leaf diff unchanged: 12 files, +690/-106.

Proof after rebase: `bun run hooks:parity` 23 pass; `bun run contracts:verify` ok (pre-existing advisory warns); `bun run hooks:typecheck` clean; `bun test ./.claude/skills/dev-lens-connector/` 7 pass (C2); `bun test ./integrations/tests/lens.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/contracts-verify.test.ts` 259 pass (C1/C4/C6); relay-time tuple anchors present in all four blueprints (C5); C3 live proof reused from `implementation/live-proof.md` (rebase touches no publish path); `bun run hooks:selftest` 2455 pass / 2 todo / 0 fail, 158s; M1 scope `bun run test:render-satellite` 145 pass / 0 fail, 529s wall — the previously failing stage now passes. Full `framework:verify` left for merge per protocol.

## Merge repair (M2, check.fix round 4)

Before and after: `404850242` on base `b2a54c474` (no leaf edit; merge had already restacked cleanly with checksums-only conflicts). M2's `test:cf-workers-deploy` failure (`join prep refuses an emdash hub when a protected live-built route is dropped`, expected `UNCHANGED_OUTPUT_NOT_COMPARED`, got EPIPE fetching `http://127.0.0.1:<port>/about` after 53s) has no cause in the leaf diff: `git diff b2a54c474...HEAD` touches only the 12 reviewed leaf files, none in `dev-cf-workers-deploy`. The test shells out to git, builds fixture repos, serves dist on an ephemeral localhost port, and fetches via HeadlessChrome — a transient serve/fetch race under full-verify load.

Base-run comparison (same single-test scope both sides, exit status kept before any pipeline): leaf rerun exit 0, 1 pass, 62s, log `/tmp/akrogon-1000/lens-review-hub-publ-97c0cdfa8620/m2-leaf-rerun.log`; base `b2a54c474` detached-worktree run exit 0, 1 pass, 66s, log `/tmp/akrogon-1000/lens-review-hub-publ-97c0cdfa8620/m2-base-run.log` (worktree removed after). An earlier unlogged leaf rerun also passed (61s). Base is green, so no red-on-base stop; per protocol the existing repair path applies: no code change, refusal assertion left intact, full `framework:verify` left for merge to re-run.

Proof on `404850242`: parity 23 pass; contracts ok; connector 7 pass (C2); lens+resolver+contracts 259 pass (C1/C4/C6); relay-time anchors in all four blueprints (C5); C3 live proof reused; merge-attempt evidence on this head reused (selftest 2513 pass / 2 todo / 0 fail; render-satellite 145 pass, M1 still closed). Worktree clean.
