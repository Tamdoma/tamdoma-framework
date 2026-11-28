# Implementation report: composition-contract-by-prop

## Base and head

- Base at implement start: `b401e29b9cf2047d08a72f58592f724d86ac102c` (origin/main after refresh).
- Refreshes: pass opened at base `ff008d3118`/main `519043f186`; opening rebase moved main to `519043f186` (no conflict — the ia-plan fix touched no leaf path); mid-pass rebase after W1 moved base to `b401e29b9c` (no conflict).

## Budget and grant

- Grant: `readiness.yaml` standing entry 2026-11-23 answer 3b — capture drivers' `claude -p` sessions through `akrogon run-check` on the logged-in claude account, fixture businesses only. No capture driver accepts a budget parameter (verified: zero `maxBudgetUsd` in any driver; `AKROGON_SESSIONS`/`AKROGON_SESSION_MINUTES` do not apply to non-akrogon-e2e launches), so the grant line itself is the bound, counted in sessions. Precedent: `page-data-spine-rerecord` D13 same reading.
- Session estimate: record-composition-spine 4 + stage-2 1 + finalize 1 + landing 3 + composer 1 + isa-repair 1 + apply-change 1 + client-voice chains ~40 = ~52 sessions, one launch per recording, no relaunch after red without a free reproduction of the cause.

## Wave W1 (text edits)

Units 1-3 ran as workers in parallel at lane HEAD `2218d41d02`:

- U1 commit `67453494a7` (worker `af670eecb`): contract rewrite, checkBinding projection kind + dual-key refusal, validateGeoSurface binding.props disjunct, coherence-verifier framing deletion, text removals across the composition skill, canonical-data-sources.md, service-area-grid.md. Green: `check u1-final-binding: 0`, `check u1-final-geo: 0`, `check u1-final-comprules: 0`, `check u1-final-coherence: 0` (logs in this folder).
- U2 commit `8463f24742` (worker `40501b1b9`): page-plan flags in seven subroutines, blueprint bindings, unit_specs_path removal from blueprint finalize steps. Green: `check u2-planflag: 0` (24/24).
- U3 commit `a66836fa18` (worker `e3ba00ba4`): templates.md section deletion, extract-unit-specs Step 2.6c re-homed to sections form, homepage.json fixture strip. Green: `check u3-apply-change-routes: 0`.
- A repair commit `a10ec9fe35`: worker-flagged limitations fixed — geo-surface restatements in the two build subroutines aligned with Rule 18, composition-validator binding-invalid enumeration gained the dual-key case, dead blueprint prose line deleted, subroutine invocation blocks normalized to the one-bracket-per-flag shell idiom, with the test filter corrected to accept that idiom (`Test-Change:` trailer on the commit).

## Wave proofs after W1 (lane, commit `a10ec9fe35`)

- `check w1-removal: 0` — framing-route-removal 3 pass 0 fail: criterion 4 fully green, zero hits for all three keys on every live surface.
- `check w1-planflag: 0` — criterion 3 green.
- `check w1-binding: 0` — projection-binding + geo-surface-projection 5 pass 0 fail: criteria 1, 2 green.
- `check w1-comprules: 0`, `check w1-coherence: 0` — verifier suites green.
- `check w1-acr: 0` — apply-change-routes replay green on the stripped fixture.

## Fresh-run record

Recorded in plan.md `## Recording fresh-run record` (2026-11-25, against the landed W1 diff).

## Cross-leaf note

`specs-hold-no-copies` (open, implement phase) is re-recording overlapping client-voice-spine cases in its own worktree at this time (its launch 2 in progress at scan). Both leaves edit `extract-unit-specs.md` and re-record the same cases; the design correction (specs-hold-no-copies lands-second rule) means whichever leaf lands second re-records the overlap. This leaf proceeds as planned — no cross-leaf waiting mechanism exists.

## Capture waves

(in progress)

## Resumed pass

- Rebasing base b401e29b9c to c9ba63d77c moved the branch from bcfa9aaaf3 (plus the two pending replay corrections committed at ca8334178) to 0a38833889. No conflicts.
- Recovered abandoned run e0e3e450-41c3-4123-b7a0-aff708b4124c: see cleared-e0e3e450-41c3-4123-b7a0-aff708b4124c.md. The prior retry did not wait for this record.

- U5 composer exited 1 (check-u5-capture-composer-1795640516057-705304.log). Child halted on MISSING_INPUT because fixture paths are excluded from the consumer archive. Saved the failed transcript under implementation/, restored only that attempted composer recording in the worker, and reassigned unpaid driver repair in brief-8. U6 had not started a paid command, and U7 returned valid finalize output on disk. Retired the interrupted worker sessions before resuming work.

- D9/U6 fresh-run correction in plan.md: all client-voice cases examined from the capture seeders, business info and retained prep notes. None can take the changed grid branch. No paid U6 command received a launch ID. Removed its clean detached worktree. The overlapping sibling may need fresh calls for its different spec changes, not for this leaf.
- Rebased branch head 0a38833889 received repaired fixture map 237741e9e8 and fresh finalize capture 60f496ca7a. Finalize notes contain no HALT, show candidate bindings pass, and include a vocabulary manifest. The CLI had refused the old map at Gate 4.7; the repaired fixture passed before relaunch. Composition-spine, receiving draft, family membership and landing suites: 403 pass at 6af255f8ec, run 94aeaaad-71d3-4084-b9ff-1173f8be2921, check-ccp-spine-replay-2-1795641779891-1600629.log.
- Criterion 5 baseline against fresh landing output: 325 pass / 1 fail at 6af255f8ec, check-ccp-replay-other-baseline-1795641997318-1811360.log. The client-voice landing chain still pinned the prep example’s uncontracted content_sources row. aa8ede47b9 checks identical source coverage through the finalized composition, preserves Gate 0/12 replays and checks the actual documented plan fields. This commit also aligns the two build doc restatements with projection-backed shown props and keeps Rule 18’s section and prop projection names separate in the fixture check.

### Captured composition spine

All launches below used readiness.yaml's standing 2026-11-23 answer 3b, logged-in Claude, fixture data and local disposable consumers. Revision is the original capture source, before replay commits or rebase. Commands below were prefixed by `akrogon run-check --name <label> --`.

| Recording | Label, source run, wall | Source revision | Command | Evidence |
|---|---|---|---|---|
| write-content (incl. dispatch-1), page-planner, design-compose-batch | u4-record-spine-2, 86c368a8-3e6a-4488-872c-57f60b5537dd, 411.4 s | a10ec9fe359a29cdc855b4b0370e3fc1d5271531 | bun .claude/workflow/scripts/record-composition-spine.ts | exit 0, check-u4-record-spine-2-1795631124880-2905348.log |
| stage-2 | u4-capture-stage2, 835ebb79-74d3-45ab-a293-f6117bfd3429, 99.8 s | a7d5ac4cb328ca63a1da17ae66320e62e3c010af | bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 2 | exit 0, check-u4-capture-stage2-1795631242285-2971108.log |
| stage-10 | u4-capture-stage10, 7b20b9da-07a3-4b56-8329-1e1c37d23569, 40.9 s | 50189e1193c2640a4d6aa1bb7f895ec9ae8ed7e0 | bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 10 | exit 0, check-u4-capture-stage10-1795631476694-3015841.log |
| landing prep, compose, finalize | u4-capture-landing, c6631ed5-fcc1-447b-a1e9-dc06608b9f79, 217.4 s active plus 270.4 s waiting | 1385e220acde30c0da2b652a1e8d7d87df97d53a | bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts | exit 0, check-u4-capture-landing-1795632649309-6208.log |
| finalize (supersedes halted U4 output) | u7-capture-finalize, 6dd3a6ea-7c24-4f67-9124-c0c31edee974, 137.9 s | 1deda6ce1ba1604b39034cd2a786dd73cbb2068b | bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts | exit 0, check-u7-capture-finalize-1795633650252-2145029.log |

U4 finalize's first two failures were pre-session: unresolved business_data_path then dirty tree from the failed draft. U4/landing capture drivers now seed fixture-local shared business data. U4 finalize's first paid session exited but its own notes reported a Gate 4.7 HALT. Its evidence does not count as green and was replaced by U7. Stage 2/10 driver metadata carries source revision as revision_hint; exact commands and run ids are recorded above. Stage 10 preserved the real stage-2 → migration → re-derivation → assembly chain. No capture output was hand-edited.

U5 initial MISSING_INPUT was reproduced free at 60f496ca7a (check-ccp-composer-preflight-before-1795641852148-1689244.log). d4a58e9e5e on the detached worker stages the fixture family, stamps its single homepage plan, and adds writer-manifest identity. On that head the real consumer found every path, admitted the handoff, matched its plan and writer census and emptied itself on disposal (check-ccp-composer-preflight-after-1795642089454-1927061.log). The same preflight exposed missing shape declarations and Astro Props for four composer fixture components. Brief 9 is the free repair before reattempting the capture.

Apply-change compositions capture: readiness.yaml standing 2026-11-23 answer 3b checked for fixture-only compositions, logged-in Claude and local scratch. Source HEAD aa8ede47b9ecc39466083be3df493f93b0aa0881. Scratch: /tmp/ccp-apply-change-RtIgHr. Known composer MISSING_INPUT has a passing free reproduction at d4a58e9e5e and the next composer attempt remains gated on its separate fixture proof.

Criterion 5 replay at aa8ede47b9: `akrogon run-check --name ccp-replay-ordered -- bun test ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/family-membership-spine.test.ts ./.claude/hooks/tests/receiving-contract-draft.test.ts ./.claude/hooks/tests/landing-composition.test.ts ./.claude/hooks/tests/apply-change-proof.test.ts ./.claude/hooks/tests/apply-change-recordings.test.ts ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/context-delivery-recordings.test.ts ./.claude/hooks/tests/declared-surfaces.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/image-slot-assignment.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts` → 729 pass / 0 fail, 22.73s, run 775826d5-c144-4c9e-8bb0-43c2436485ea, check-ccp-replay-ordered-1795642202252-1986110.log. Run in plan order; the diagnostic ccp-replay-after-landing did not use that order and initialized repo-path state on the client-voice temp root first, so the later spine coverage tests could not find the source archetype kit. No product or replay expectation change was made for this order dependency.

Apply-change checker expects evidence for all three cases. Staged the two unchanged writing cases from their committed recordings in the scratch proof folder, using the same file copy and metadata mapping as apply-change-proof.test.ts stageEvidence. Neither writing case requires a live call or a recording change.

Apply-change live capture run c685221b-36ab-4d56-a76e-1d9ef10b6010 on aa8ede47b9: exit 0, 27.9s active (+384.9s wait), session 08b7f9b7-849d-49ba-bef4-9f2fab6f2ab4, check-ccp-capture-apply-change-1795642668058-2057625.log. Replay/record ran akrogon run-check --name ccp-record-apply-change -- bun .claude/workflow/scripts/check-apply-change-proof.ts --evidence-dir /tmp/ccp-apply-change-RtIgHr --record: all three PASS, eb90de41-480f-40c1-a54d-e6db63712c6d, check-ccp-record-apply-change-1795643137595-3192303.log. Only compositions recording bytes changed, committed 4741f2e57. Scratch dir removed and trusted consumer empty.

Image-slot repair capture: readiness.yaml standing 2026-11-23 answer 3b checked for fixture-only repair against the committed audit, logged-in Claude and local scratch; no audit launch. Source HEAD 4741f2e578b83fd8880fd5faa99b6b7a2f486ce5.

- Integrated declared-surfaces staging and fixture fixes (worker d4a58e9e5e + 2414c1221f). Free proof at 2414c1221f: `akrogon run-check --name ccp-composer-preflight-gates -- bun .temp/ccp-composer-preflight-gates.ts` passed handoff admission, family membership, Gate 4.7 and Gate 12 (including the coverage pass), exercised all three surface states, and disposed its scratch consumer in 3.852 s (check-ccp-composer-preflight-gates-1795643140929-3879690.log). Declared-surfaces replay: 23 pass, 0 fail. Removed the worker worktree after validating its result.
- Rebased lane onto 8b090776f7 (thin-states-declared). Resolved the one candidate-binding conflict by keeping both separate blank-shown exemptions (upstream declared thin states and this leaf's projections).
- Image repair run 0169d519-c559-49b5-a2df-41dfe9aeac54 on 4741f2e57 exited 1, check-ccp-capture-image-repair-1795643177879-231283.log. Session 3ef1a398-d5aa-4d86-a59f-2868b148bd3a had no child dispatch. The captured hook output (u5-failed-image-repair-hook.txt) rejects required photo_map_path missing. Restored only this failed attempt's recording paths. Consumer verified empty.
- Free actual driver-stage preflight at c1bd47109b reproduced the same handoff schema refusal (check-ccp-image-repair-preflight-before-1795643275876-388154.log). Adding only the pool uncovered the missing photo_notes_path. 3c47a8fb9 binds the staged pool and declared read scope, explicitly declares no photo notes, binds staged fixture business, and makes the user log directory. Free repeated preflight at 3c47a8fb9 reports valid, no errors or warnings, pool exists, consumer empty (check-ccp-image-repair-preflight-after-1795643340807-437031.log).
- That commit also hardens the candidate raw-key check: ccp-raw-projection-before (check-ccp-raw-projection-before-1795643290876-406411.log) replaced the town projection name with null while preserving its ref and showed the gate accepted it, contrary to the raw-key rule. The code now counts key presence. Finalize replay now recognizes both recorded Result and Verdict HALT formats without pinning surrounding prose.

Image-slot retry at 3c47a8fb92475482a52ed96692037fd5fd8d9ce1: same standing grant, same fixture target and account as first attempt. Free repaired admission passed before the launch.

Image-slot retry 2 at 6b6d745e9826d65ef77359319d8a1b67eed280db: standing grant on logged-in Claude for the same fixture only. Prior session was PARTIAL (u5-image-repair-partial-log.md). The actual free staging now verifies the assigned source and pool derivative exist and the named member is not already filled.

- ccp-raw-projection-after at 3c47a8fb9: real binding CLI exited 1 with `locations/alden area binding-invalid items design-create-compositions` for the null projection + ref input (harness exit 0, check-ccp-raw-projection-after-1795643397095-486461.log).
- Image repair retry run 57b19b93-7631-44d9-81eb-00bf8ed5a1cb on 3c47a8fb9: driver exit 0, 36.9s, but worker reported PARTIAL because the reviewed plumbing-team.jpg assignment was absent from the live pool. The old replay still passed (48 tests, check-ccp-image-replay-1795643417504-498523.log) because the input section was already filled in the leaf's newer pack. Do not count this recording. Restored the attempted paths after saving its output log. The free reproduction failed for the same missing pool source (check-ccp-image-pool-preflight-before-1795643507116-858637.log). e5024c9fa stages the assigned fixture photo and its input snapshot, runs the real assignment, then removes only the seeded hero images from the disposable repair input. Free proof against the final staging validated the matching staged pool path, bytes present and genuinely missing member before any paid retry (check-ccp-image-pool-preflight-after-1795644019337-1671438.log).
- 6b6d745e9 resolves related-links guidance against the existing build-entry projection fixture: only the writer branch builds this prop; related-links can consume the town projection as well as the canonical dataSource, never literal composition props. None of the already accepted spine or landing recordings contains that role or the town projection; the apply-change target was the service-area-grid variant, not link ownership. No accepted fresh proof is invalidated by that correction.

Image repair accepted: run 4d23ec42-8e8a-427d-a381-6858a783ab59, source 6b6d745e98, check-ccp-capture-image-repair-3-1795644060529-1671423.log, exit 0 after 40.919s. The worker emitted DONE and filled exactly the plumbing by_page slot with the mapped fixture derivative (no shared media path). Committed b209db30c0. Consumer empty.

Declared-surfaces composer retry: readiness.yaml standing 2026-11-23 answer 3b checked, fixture family only, logged-in Claude, local trusted consumer; stage setup and downstream gates passed free. Source revision b209db30c0b95e5b3727a78d3d040c1822be5270.

| Criterion 5 capture | Exact executed command | Archived source | Run / Claude session | Result |
|---|---|---|---|---|
| Image-slot repair | `akrogon run-check --name ccp-capture-image-repair-3 -- timeout 1200 bun .claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts repair` | 6b6d745e9826d65ef77359319d8a1b67eed280db | 4d23ec42-8e8a-427d-a381-6858a783ab59 / bc82e0e0-7ffc-4c4f-b74c-9f78813e8037 | Exit 0, 40.919s, child a8bd82d4a91603d45 DONE; repair only, audit reused. |
| Declared-surfaces composer | `akrogon run-check --name ccp-capture-composer -- timeout 1200 bun .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts --stage composer` | b209db30c0b95e5b3727a78d3d040c1822be5270 | 6d9c7827-a152-44d5-8f38-07124f038232 / 55320859-c22c-46d6-993d-7336b8fb2438 | Exit 0, 80.120s, child aed57816e2a5e017c DONE. Driver checked the sole child dispatch and tier. Wrote homepage with four writer sections; finalize reports bindings pass and emitted the vocabulary manifest. Check log: check-ccp-capture-composer-1795644168923-1703189.log. Consumer empty. |

Final refresh: origin/main stayed at 8b090776f7ebe12aaaf469a63f3f8a5b80143250. b209db30c and 71b136448 contain the two remaining validated capture sets; 23444ac662f7eb4480686406fa5dd1b13b2b46c0 adds exact-path trailer citations for 160 lane test files recorded previously with directory-level citations. No capture bytes were edited by hand.

After first final replay (55/55 and 881/881, check-ccp-final-criteria-1-4-1795644766129-1907066.log and check-ccp-final-criterion-5-1795644804291-1907002.log), per-batch-scratch landed. Rebasing 23444ac662f7eb4480686406fa5dd1b13b2b46c0 on 8b090776f7ebe12aaaf469a63f3f8a5b80143250 to head b956136464f358a22de1c4b2af804c8cd1238851 on 044c006479ff482638660a8b9fe87cd0c6edb4ff completed without conflicts. The upstream changes are scratch admission, cleanup and rendered-review scope, not model-facing instructions or selected paths used by the refreshed capture outputs. Rerun replay and verify to check their real consumers with the new hook/runtime files.

## Final proof and handoff

Base `044c006479ff482638660a8b9fe87cd0c6edb4ff`, head `b956136464f358a22de1c4b2af804c8cd1238851`. Final fetch confirmed the base is current. Worktree clean, no worker worktrees, git diff check green, and trusted consumers empty after disposal. No merge checks were run by this seat.

```bash
akrogon run-check --name ccp-final-setup -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"'
akrogon run-check --name ccp-final-rebased-criteria-1-4 -- bun test ./.claude/hooks/tests/{projection-binding,geo-surface-projection,page-plan-flag-docs,framing-route-removal,page-data-build-entry}.test.ts
akrogon run-check --name ccp-final-rebased-criterion-5 -- bun test ./.claude/hooks/tests/{composition-spine,family-membership-spine,receiving-contract-draft,landing-composition,apply-change-proof,apply-change-recordings,apply-change-routes,context-delivery-recordings,declared-surfaces,image-slot-assignment,media-intake-spine,client-voice-spine,capture-ecommerce,capture-local-staging,capture-review,landing-writer-voice,local-area-facts,website-writer-voice,website-rewrite,check-writing-pages,unit-path-authority,map-unit-types}.test.ts
akrogon verify
```

- Setup: 88e5b2dd-06bb-4ac4-951f-6373841d6ed6, exit 0, 0.050s. `check-ccp-final-setup-1795644865926-2976583.log`.
- Criteria 1–4: 82214973-0bca-4476-999b-13fa7220c2df, 55 pass, 0 fail, 33.044s. `check-ccp-final-rebased-criteria-1-4-1795644899036-2976657.log`. Includes the real build-entry page-plan projection and kept canonical-coherence negative checks.
- Criterion 5: bfbcf6ca-ff6d-41a4-9551-770da056ca1b, 881 pass, 0 fail, 34.218s. `check-ccp-final-rebased-criterion-5-1795644933366-2994941.log`. Declared-surfaces exercises page inheritance, paper, and component-owned band. Image slot/media spine replays the accepted repair with the committed audit. Composition-spine precedes client-voice.
- Configured verification: 1ea1504c-29fd-409f-a98c-ab542603f722, setup and cheap exit 0, 23.814s combined check runtime. `check-setup-1795644935223-3022121.log`, `check-cheap-1795644958224-3022121.log`. Receipt: `verify leaf b956136464f358a22de1c4b2af804c8cd1238851: green`.

No unverified acceptance criteria. The recordings and replays test structural behavior and downstream contracts, not model prose quality.

Phase call: `akrogon phase composition-contract-by-prop check.review --slot A` returned `moved check.review`.

## Check.fix A, round 1

Prior reviewed base `044c006479ff482638660a8b9fe87cd0c6edb4ff`, head `b956136464f358a22de1c4b2af804c8cd1238851`. Slot B handed off at `190fec90661ca556a8c2bcc34de4d40b90a67e00`. Opening refresh rebased without conflict onto `8fed0b6574dc03212695607dd3f3e40684cf6455`, head `8ef35595924ff04bb59664e32f8ff34e9f730ddf`. Only B F1/F2 are open for A.

- Red-first commit `d24303cfd68f113927f47f1e055e70f477df023a`: the existing annotations dispatch and blueprint assertions fail because the gate and emitted unit lack the plan (2 red), and the direct derive request with the blueprint marker halts `INVALID_INPUT` while the relative build-entry case passes (1 red, 1 green). Commands: `bun test ./.claude/hooks/tests/page-data-annotations-dispatch.test.ts` and `bun test ./.claude/hooks/tests/page-data-build-entry.test.ts --test-name-pattern 'forwarded page plan'`, each inside `akrogon run-check` after the configured locked install. Logs: `check-ccp-fix-red-annotation-1795647489939-1611928.log`, `check-ccp-fix-red-marker-1795647491624-1612096.log`, `check-ccp-fix-setup-1795647489581-1611826.log`. Exact-path trailers record both reproductions.
- U10 worker `2c8f9cef0e6a9923ec227816520d10bf2f5ddf69`: binds the same stamped IA plan on `site-client-review` as build-verify and permits the existing batch-lane copy to carry it to `site_annotations` repairs without overriding an envelope value. Target suite above exited 0 (2 pass, 39 assertions) in 1.42 s. It exercises real dispatch, derive/build with native scratch paths, rendered links and annotation closure. `check-ccp-fix-f1-worker-1795647761124-1694632.log`. Worker tree was clean. No live operation.
- U10 lane pick `bda19c3ff9`: same dispatch/rebuild suite passed 2/2 in 1.54 s. The run waited for `render-evidence-contract` to finish landing before it started. `check-ccp-fix-pick-10-1795648470287-2128934.log`.
- U11 worker `8dd377a6f7fb8b2793bba8f4f01f5e0e02892760`: resolves exactly the stamped `/.spec/` path via `resolveRepoPathField` at the read. Does not change native or relative paths, flag parsing, or either forwarding chain. One input declaration in each of seven caller subroutines names the boundary. Predecessor `572de51fea` was too broad. Its amendment run waited behind the land lock and timed out before a check started (no run ID/capture pair). The Devin worker at `t3yf` hit a provider rate limit during amendment; the one retry at `t3yp` inspected the retained edits, finished the amended commit, and proved it. Worker proofs: `bun test ./.claude/hooks/tests/page-data-build-entry.test.ts --test-name-pattern 'forwarded page plan'` 2/2, 3.30 s; `bun test ./.claude/hooks/tests/page-plan-flag-docs.test.ts` 24/24, 0.011 s. Logs: `check-ccp-fix-f2-worker-1795648472227-2565023.log`, `check-ccp-fix-f2-docs-worker-1795648472349-2582864.log`, `check-ccp-fix-f2-setup-worker-1795648468786-2513559.log`. Lane pick `32acf62da2` repeated both at 2/2 and 24/24. `check-ccp-fix-pick-11-marker-1795648517138-2751044.log`, `check-ccp-fix-pick-11-docs-1795648513619-2751054.log`. Both workers' trees were clean and removed.
- A's final refresh: prior base `8fed0b6574dc03212695607dd3f3e40684cf6455`, prior head `32acf62da2d6b773626d68e8d46d456fa792b03f`. New base `51a050b08f334ed85a8b1b507239b0d5284f4aad`, new head `d0ef3c2d71cb6291489f875cb6931fd22b430b32`, no conflicts. Upstream context-build changes affect only write-satellite-batch, not the recorded website/composition lanes. Slot B's structured Stage 2/10/finalize repairs and capture provenance remain in review-B.md, section check.repair. No new capture or merge check for A's repair.
- First integrated proof on `d0ef3c2d71cb6291489f875cb6931fd22b430b32`: criteria 1–4 58/58. Criterion 5 was 878/882. All four failed handoff draft cases point to the colon in the unquoted build-verify input description, introduced by U11. No base retry: the parser error identifies this diff. `check-ccp-fix-final-criterion-5-1795648597669-2892458.log`. A quoted the two plain YAML descriptions in `build-verify.md` and `whole-skill-default.md` in `8cd2b37ba89dc9c9b945f3250f820f99f1b5a504`. The next fetch/rebase left base `51a050b08f334ed85a8b1b507239b0d5284f4aad` unchanged. The real registry loaded all seven optional plan-path manifests on that head (`readSubroutineInputs`, exit 0; `check-ccp-fix-plan-input-manifests-1795648660528-2959867.log`). No model replay expectation changed.

### Repair handoff proof

All commands below ran at base `51a050b08f334ed85a8b1b507239b0d5284f4aad`, head `8cd2b37ba89dc9c9b945f3250f820f99f1b5a504`:

```bash
akrogon run-check --name ccp-fix-handoff-setup -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"'
akrogon run-check --name ccp-fix-handoff-criteria-1-4 -- bun test ./.claude/hooks/tests/{projection-binding,geo-surface-projection,page-plan-flag-docs,framing-route-removal,page-data-build-entry,page-data-annotations-dispatch}.test.ts
akrogon run-check --name ccp-fix-handoff-composition-rules -- bun run test:composition-rules
akrogon run-check --name ccp-fix-handoff-coherence -- bun run test:canonical-section-coherence
akrogon run-check --name ccp-fix-handoff-criterion-5 -- bun test ./.claude/hooks/tests/{composition-spine,family-membership-spine,receiving-contract-draft,landing-composition,apply-change-proof,apply-change-recordings,apply-change-routes,context-delivery-recordings,declared-surfaces,image-slot-assignment,media-intake-spine,client-voice-spine,capture-ecommerce,capture-local-staging,capture-review,landing-writer-voice,local-area-facts,website-writer-voice,website-rewrite,check-writing-pages,unit-path-authority,map-unit-types}.test.ts
akrogon verify
```

- Setup exited 0 (`check-ccp-fix-handoff-setup-1795648631662-2947138.log`).
- Criteria 1–4: 58 passed, 0 failed in 25.89 s, including F1's dispatch/rebuild/closure and F2's two CLI chains (`check-ccp-fix-handoff-criteria-1-4-1795648657664-2947212.log`). Composition rules and canonical coherence both exited 0 (`check-ccp-fix-handoff-composition-rules-1795648657861-2958993.log`, `check-ccp-fix-handoff-coherence-1795648658097-2959114.log`).
- Criterion 5: 882 passed, 0 failed in 27.49 s, including all four handoff drafts that were red before the YAML correction. Retained ordered replay and B's accepted recordings (`check-ccp-fix-handoff-criterion-5-1795648685710-2959239.log`).
- Configured verification receipt `74038d54-5787-47aa-a63a-76c55d31cf3b` green on handed-off HEAD: setup exit 0, cheap exit 0 (`check-setup-1795648687540-2969849.log`, `check-cheap-1795648711746-2969849.log`).

Worktree is clean, `git diff --check` passed, no tracked issue artifacts in the branch, and no detached worker worktrees remain. No unresolved done-criteria. Tests replay real contract behavior and build a fixture Astro site, not a live Lens deployment or a subjective quality assessment. No live capture or merge checks run in A's repair.
