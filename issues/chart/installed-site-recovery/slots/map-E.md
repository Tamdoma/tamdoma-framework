# Map E: installed-site-recovery

Head `def6a2465a`, read 2026-11-18. `git log cdaafb3c..HEAD` over every live surface in the brief shows two unrelated commits. No seed was fixed between the consumer release and head.

## 1. Reproduction at head

- #661 still reproduces. `validate-orchestrator-work.ts:371` requires a non-empty `caller.agentId` before honoring an open declared-output window (the header at line 29 states the rule). `dev-build-redirects` and `dev-build-emdash` still declare `output-type: artifact`, `argument-kind: handoff`, no `context: fork`. `technical-seo-fix.md:17,94` still orders the manual `review-and-plan` phase to write under `deliverables/`; `consumption-finalize` (line 119) appends to a pack `promotion.yaml` with the same exposure. The log lane (lines 256-270) has no caller condition.
- #675 still reproduces, proven by a scratch run: a two-line foreign `_redirects` (one splat, one legacy 301) in a temp dir came back from `emit-map.ts` at head holding only the 2 emitted lines. `emit-map.ts:60-67` is a whole-file `writeFileSync`; `build-redirect-inventory.ts:332` excludes non-200 rows; and `verify-redirect-continuity.ts` (`validateEmittedSources`) rejects every rule the approved map did not emit, so a hand-preserved foreign line fails verify today.
- #676 still reproduces. `extension.yaml` `redirect-rebuild` still dispatches `dev-build-astro` scope `build-verify`; `build-verify.md:9-31` still requires the four design-chain inputs; `validate-handoff-schema.ts:888` turns a missing one into a dispatch refusal. The route carries 18 gates in `verification-gates.json`, all blocking, 7 reading those inputs.
- #677 still reproduces. `verification-gates.ts:297-313` refuses `dist_root` with `GATE_DIST_ROOT_FOREIGN_BUILD` when `.build-published.json` is absent and names no recovery. `setup.md:78` installs the kit writers only at new-project setup; `run-factory-update.ts` (1099 lines) has no build-origin or astro.config step. Read-only consumer check: Glow's `website/` has neither `build-origin.cjs` nor `.build-published.json`. Refinement on the seed: the page-map half is not retrofittable the same way, because `pattern-page-map-writer.cjs:59-64` throws when `.page-bindings.json` is unreadable and bindings come only from page assembly.
- #678 still reproduces. `interaction-checkpoints.md:184` points to a "Full Phase Reset Protocol" section that `state-and-modes.md` does not contain. `phase_reset` has readers (`invoke-contract.md` Step 0a, `validate-phase-sequence.ts:469-533`) and no writer anywhere. `technical-seo-fix.md` declares no `entry_phases`; `advance-phase.ts` moves forward only; `reconcile-phase.ts` only realigns a stale index.
- #680 still reproduces. `record-residue-acceptance.ts` records answers and clears matching `pending_verification_gates` entries, never the phase tuple. `advance-phase.ts:3-7` covers only parallelizable and `repairs_with` phases. The docs still disagree: `residue-triage.md:25,35` promises acceptance plus the allowed transition in one checked operation; `invoke-contract.md:170` says a residue log does not advance the phase and names no command that does.
- #684 still reproduces. `shared-promotion.ts:390-402` hard-errors when the shared root exists and `readPromotionRecord` returns null, and that function (lines 223-244) folds missing, unparsable and non-mapping records into one null. `posttool-core.ts:258-274` answers with only the recheck command, which replays the same failure. `run-factory-update.ts` has no record migration.

## 2. Root mechanisms

The intake grouping is half right. "Assume a fresh install" covers #675, #676, #677, #684. It does not cover #661 or #678/#680, which are about who holds authority over a write and a transition at any install age.

- M1 write authority keyed on caller identity, not on the open window (#661). The window already proves the path is declared for this dispatch; the `agentId` test proves nothing more and breaks every inline skill and manual phase.
- M2 whole-file ownership of a mixed-ownership file, enforced from both sides (#675). The emitter writes the whole file, the verifier rejects any line the map did not emit, and the 200-only inventory means the map can never own the whole file on a live site.
- M3 route reuse bundling a rebuild with the full design-chain gate set (#676, gate-count half of #677). `redirect-rebuild` needs a built `dist`; it inherits 18 blocking gates.
- M4 build instrumentation installed only at project creation, later turned into a gate input (#677).
- M5 progression states with readers and no writer, and terminal outcomes with no transition owner (#678, #680).
- M6 a record introduced after the data it records, with absence treated as corruption (#684).

## 3. Systems pass

Stocks: consumer sites frozen at setup-time shape (config integrations, `_redirects`, shared packs); 18 blocking gate bindings on one route; state blocks that exist in readers only. Flows: framework files flow forward through `framework:update`; consumer state never flows. New artifact requirements flow in at creation points (setup, promotion) and never out. Residue acceptances flow into hook state; for non-parallel phases no transition flows out.

Reinforcing loops. R1: each release adds an artifact at its creation point only, so the gap between gate assumptions and installed sites grows per release. R2: a dead end pushes work outside the framework (hand build, hand deploy, shell write), leaving consumer state less framework-shaped, so the next run fails earlier. R3: emitter and verifier justify each other; the verifier's whole-file demand forces whole-file emission and back. R4: reusing `build-verify` for a new purpose widens what every caller must supply.

Balancing loops that under-correct: residue acceptance (broken for the common non-parallel case), `recheck-completion` (replays the identical #684 refusal), blueprint re-entry from index 0 (clears extension selections). Each corrects the run at best, never the state.

What decides which state a phase may assume is three uncoordinated declarations: subroutine `required:` lists at dispatch, `verification-gates.json` placeholders at gate time, the write guard at write time. None states what happens when the site cannot have the evidence. Ownership of consumer project files across `framework:update` is nobody, and per lock 5a it stays nobody: the build skill owns build instrumentation at build time, the emitter owns a marked region, the promotion step owns its record. Walk recovery has no owner; that is M5.

Remove: the `agentId` condition; the whole-file claim in `validateEmittedSources`; `phase_reset` readers and docs if no writer is built; `build-verify` reuse inside `redirect-continuity`; the missing-equals-corrupt fold.

## 4. Forks, next first

### F1: who may write a declared output (#661)

- Pick: the open window is the authority. Drop the `agentId` condition, and open a window for a `skill: manual` phase from the current walk phase and its declared deliverable path. Cost: window matching stays exact per dispatch and per phase; the manual window binds to live walk state, not to any `deliverables/` path.
- Rejected: `context: fork` on the two skills (changes execution and cost, leaves manual phases blocked). Rejected: move manual outputs under `user/` (breaks documented paths other phases read, leaves the class).
- Evidence: practitioner, `validate-orchestrator-work.ts:256-270,360-405`, both SKILL.md frontmatters, 2026-11-18. Operator lock 5a in `forks/signposts.md` `## Taken`.
- Pitfalls: the main session writing through a stale or foreign window. Removed by a done-criterion that a closed or foreign window still refuses, in the existing hooks tests. A manual window outliving its phase: removed by binding it to the phase tuple.
- Unasked: does the manual window reach `.spec/shared/.../promotion.yaml` for `consumption-finalize`, or does the shared tree need its own lane? The fork should name which tree each window type may touch.

### F2: how `public/_redirects` is shared (#675)

- Pick: marked region (lock 5a). The emitter replaces only lines between markers and keeps foreign lines byte-exact; with no markers, all existing lines are foreign and the region is appended. The verifier scopes its unexpected-source rule to the region and keeps duplicate, chain and loop checks over the whole file, since a chain can cross the boundary. Cost: emitter and verifier change together, plus first-run marker insertion.
- Rejected: feed the existing file into the inventory so the map owns all of it. The map schema and slash expansion cannot carry splats, 200s or force flags, and the inventory excludes redirecting URLs by design. Rejected: emit to a second file; Cloudflare serves one `_redirects`.
- Evidence: practitioner, scratch run of `emit-map.ts` at head deleting two foreign lines; `validateEmittedSources` in `verify-redirect-continuity.ts`; both 2026-11-18. Operator lock 5a.
- Pitfalls: a foreign line and a map rule sharing a source serve in file order. Removed by a done-criterion: emitter refuses naming both lines. Marker loss by hand edit freezes emitted rules as foreign: removed by the verifier failing when a map source sits outside the markers. The 2000-rule budget must count the whole file.
- Unasked: who fixes the order of foreign lines against region lines under Cloudflare first-match? The fork should fix one order, not leave it per run.

### F3: what a redirect-only rebuild runs (#676)

- Pick: a build-only route in `dev-build-astro` (build, publish `dist`, no post-build gates), with `redirect-rebuild` pointed at it. `redirect-continuity-verify` already owns the property this extension cares about. Cost: one route entry and an extension edit; full build-verify stays the site-building default.
- Rejected: conditionally-required design inputs with recorded gate skips. It keeps 18 gates on every redirect fix, still dies on #677's `dist_root`, and can false-fail a redirect change on an unrelated pre-existing defect (#677's motion parse error). Rejected: require the artifacts (lock 5b, already rejected).
- Evidence: practitioner, `extension.yaml`, `build-verify.md:9-31`, gate count over `verification-gates.json`, 2026-11-18. Lock 2a: drop a gate run that cannot prove its claim here, naming the verifier phase as what still catches the failure.
- Pitfalls: the lean route becoming a quiet gate-skip for real builds. Removed by a done-criterion or recorded design choice naming its allowed callers. A broken build must still block; that is the route's one job.
- Unasked: `apply-approved-fixes` in the same blueprint also rebuilds. Does the same rule apply there, or is this scoped to one extension phase?

### F4: build-origin on sites created before it existed (#677)

- Pick: the build skill installs its own instrumentation at build time. If `build-origin.cjs` or its integration is absent, the build route copies the kit file byte-equal and inserts the integration into `astro.config.mjs`, logging the install; an unrecognized config shape refuses with the exact manual edit named. Build-origin only: no page-map writer without `.page-bindings.json`; the page-map gate on such a site takes a recorded skip naming page assembly as recovery. Cost: the config patch is the one risky write; it must be idempotent and limited to the known insertions.
- Rejected: migrate in `framework:update` (lock 5c, rejected). Rejected: recorded-skip all dist gates when the record is missing; that makes 16 gates permanent skips on the sites that most need checking, and other gates now read the record as their URL-policy source.
- Evidence: practitioner, `verification-gates.ts:297-313`, `setup.md:78`, `pattern-astro-config-template.mjs:31-33`, `pattern-page-map-writer.cjs:59-64`, 2026-11-18. Lock 5a: a byte-equal kit copy plus fixed insertion is derivable from the project; page bindings are not.
- Pitfalls: a bad patch breaks the consumer build. Removed by fixture done-criteria: template-shaped, hand-shaped and already-installed configs, the last run changing nothing.
- Unasked: `site-url.cjs` and the sitemap finalizer share the setup-only pattern. Does the fork cover build-origin alone or state one rule for kit-file drift? Build-origin alone leaves the next instance one release away.

### F5: one owner for walk recovery (#678, #680)

- Pick: extend the existing checked writers, no new state. `record-residue-acceptance.ts` does what `residue-triage.md:35` promises: when no blocking problem remains for the current non-parallel phase, it closes the phase through the same checked advance `advance-phase.ts` uses. One checked rewind moves the tuple back to a named earlier phase, preserving `selected_extension_ids` and bindings, with a fresh `phase_entered_at` so stale acceptances stop admitting. Delete `phase_reset` readers and the dangling doc pointers. Cost: one stated rule for checkpoint outcomes after the target (kept as history; checkpoints re-ask on the way forward).
- Rejected: build the `phase_reset` writer. It keeps a second progression machine with invariants nothing has ever exercised. Rejected: excuse an accepted phase inside the phase-sequence rule; that makes two advance owners and leaves state stale between acceptance and dispatch.
- Evidence: practitioner, writer search over `.claude/hooks/` and `.claude/workflow/scripts/` (readers only), `state-and-modes.md` headings, `record-residue-acceptance.ts` `main()`, 2026-11-18. Lock 5a.
- Pitfalls: rewind skipping a checkpoint on the way forward: removed by a done-criterion that re-entering a checkpoint phase re-arms its gate. Rewind past an extension attach point stranding extension phases: removed by refusing a target that changes the effective phase list, naming re-entry as recovery. Deleting `phase_reset` breaking a consumer state: removed by a charting probe recording that no writer exists, so no consumer can hold a live one.
- Unasked: `residue-triage.md:25` says skipped required checks re-run against the accepted revision before close. Which lane runs them when acceptance closes the phase?

### F6: a shared pack written before promotion records (#684)

- Pick: the promotion step adopts it. When the shared root exists and `promotion.yaml` is absent, promotion writes the record with the origin derived from this handoff's local root (`deriveSharedDeliverableRoots` already holds the derivation) and proceeds. A present but unparsable record stays a refusal naming the exact file and the supported step. Cost: callers distinguish absent from corrupt, at one site.
- Rejected: migrate in `framework:update` (lock 5c). Rejected: error text naming a manual move; the seed shows the agent cannot make that move in auto mode, so the dead end stays for unattended runs.
- Evidence: practitioner, `shared-promotion.ts:223-244,390-402`, `posttool-core.ts:258-274`, 2026-11-18. Lock 5a: the record value is derivable from path symmetry, the one migration class 5a allows.
- Pitfalls: mislabeling a foreign pack. Removed by construction: the shared root is derived from the current deliverable path, so the written origin is the only one mapping to that root; state it on a fixture. Silently overwriting a legacy pack: removed by an adoption line in the promotion log the operator reads.
- Unasked: a record naming a different origin (separate hard error, lines 403-415) is a moved workspace, a different failure. The fork should say it stays a refusal.

## 5. Leaf split

- L1 declared-window writes (M1, #661). Owns `validate-orchestrator-work.ts`, window-opening hook code, `technical-seo-fix.md` manual output declarations. Deletes the `agentId` condition. Proof: inline window and manual-phase writes pass; closed or foreign window refuses.
- L2 `_redirects` marked region (M2, #675). Owns `emit-map.ts`, `phases/emit-map.md`, `verify-redirect-continuity.ts` and its fixtures script. Deletes the whole-file write and whole-file source rule. Proof: foreign splat survives byte-exact; re-emit updates only the region; source collision refuses.
- L3 rebuild-only route (M3, #676). Owns `extension.yaml`, `dev-build-astro/SKILL.md` routes, the new subroutine, `verification-gates.json` route lists. Deletes `build-verify` reuse in the extension. Proof: fixture project with no design deliverables builds and reaches continuity verify.
- L4 build-time build-origin install (M4, #677). Owns dev-build-astro build/setup phases and the `GATE_DIST_ROOT_FOREIGN_BUILD` detail. Deletes the setup-only assumption. Proof: pre-build-origin fixture config builds, writes `.build-published.json`, dist gates bind; rerun changes nothing. No blocked-by: L3 covers the extension only, L4 covers every other build-verify caller.
- L5 walk recovery transitions (M5, #678, #680). Owns `record-residue-acceptance.ts`, the rewind writer, `validate-phase-sequence.ts`, four orchestrator docs. Deletes `phase_reset` and the doc contradiction. Proof: accepted residue closes a non-parallel phase in one command; rewind preserves extension selection and re-arms checkpoints.
- L6 legacy pack adoption (M6, #684). Owns `shared-promotion.ts`, the `posttool-core.ts` failure line. Deletes the absent-record hard error. Proof: unrecorded fixture pack promotes with a correct record; corrupt record refuses naming the file.

No real blocked-by anywhere; L3 and L4 both touch dev-build-astro phase docs, which is overlap, not dependency. Open leaves (`brief.md` only): `page-map-data-pairing` and `schema-route-identity` consume `.page-map.json` and `dist/.build-origin.json`, so L4 must not change record shapes, but neither owns the install path. The other four open leaves do not overlap. Later charts (Scope and Provenance only): test-proof-integrity, single-source-contracts and site-output-signal hold no seed used here.

## 6. Outside operations and proof assets

Outside operations: none. #680's PageSpeed key stays an absent-input fixture condition (signposts N3).

Done-criteria would rest on: `verify-redirect-continuity-fixtures.ts` (temp-fixture harness importing the real `renderRedirects`); `emit-map.ts` CLI in a temp dir, as in the scratch reproduction; hooks tests `manual-phase-close.test.ts`, `phase-advance-decisions.test.ts`, `phase-aware-residue.test.ts`, `residue-triage.test.ts`, `promotion-recheck.test.ts`; `bun run hooks:typecheck` and `bun run hooks:verify`. Probe at leaf start that the fixtures script and named tests pass at head before resting a criterion on them.
