# Blind Fork Notes: review-loop (Slot C)

## Q1. Where a page rewritten by a `content-verify` repair gets its due review before the build

### Pick
**In-phase scoped re-review inside `content-verify`:** admit `write-review-copy` inside `content-verify` alongside `repairs_with: write-satellite-batch`, keep the walk inside `content-verify` for the entire verify -> repair -> scoped re-review -> verify cycle, and refuse to emit `repairs: []` in `verify-network.ts` while any affected page is review-due (`VERIFY_COPY_REVIEW_DUE`).

1. **Phase admission (`phase-actor.ts`, `handoff-route.ts`, `satellite-network-v2.md`):**
   - Add one optional phase key `reviews_with?: string` on `ParsedPhase` in `.claude/hooks/infrastructure/phase-actor.ts` (keeping `repairs_with` as a single string so `posttool-core.ts`, `test-satellite-network-blueprint.ts`, and every existing blueprint stay unchanged) and declare `reviews_with: write-review-copy` on `content-verify` in `.claude/workspaces/seo/blueprints/satellite-network-v2.md`.
   - `phaseAdmitsSkill(phase, skill)` returns `true` for `phase.skill`, `phase.repairs_with`, or `phase.reviews_with`. Every admission caller (`validate-phase-sequence.ts`, `validate-handoff-schema.ts`, `handoff-route.ts` `resolveHandoffPhaseDetailed`, `handoff-resolver.ts`, `checkpoint-gate.ts`, `phase-sequence.ts`) already delegates to `phaseAdmitsSkill`.
   - `phaseRouteForSkill(phase, skill)` keeps returning `phase.route` only when `phase.skill === normalized`, so a `write-review-copy` handoff dispatched under `phase: content-verify` carries `route: 'satellite'` explicitly and never inherits `route: 'verify'`.
   - `.claude/hooks/posttool/posttool-core.ts` (`processProgression`) already returns `{ status: 'repairs', write: null }` whenever `matchedPhase.repairs_with` is set, so completing `write-review-copy` inside `content-verify` never auto-advances `content-verify` — only `advance-phase.ts --from content-verify --gate-handoff <verify-handoff>` closes it.
   - `handoff-route.ts` (`resolveWalkRepairsPhaseMatch`) matches `phase.skill === carrier.skill && phase.route === carrier.route`, so `write-review-copy` never mis-matches as a repairs-gate trigger.

2. **Dispatched under `content-verify`, and what a blocked re-review does to `content-verify` close (`advance-phase.ts`):**
   - Because the scoped `write-review-copy` handoff carries `phase: 'content-verify'`, it satisfies `review-binding.md` `## Taken` R2's open requirement directly: the re-review runs under the exact phase whose close consumes its seal.
   - If a re-review blocks (`FAILED`, `LOG_RESIDUE`, `HALT`, `CONTEXT_DELIVERY_FAILED`, `EFFORT_MISMATCH`, `EFFORT_UNVERIFIED`):
     - Its dispatch record sits in `records` for `phase: 'content-verify'` with `failure_evidence` set (and any `effort_failures` / `deferred_progressions` also carry `phase: 'content-verify'`, so `pendingRefusals` catches them directly).
     - `isRepairRecord(view)` is `false` for `write-review-copy` (no `<gateId>.repairs.json` manifest), so `repairAcceptedByGateRerun` returns `false`: a clean `verify-network.ts` rerun **cannot** supersede a blocked re-review. Only a later clean `write-review-copy` completion (`otherView.skill === view.skill`) supersedes it via `recordSuperseded`, or an explicit accepted triage disposition excuses it (`checkGateRule`).
   - **Required `advance-phase.ts` repair-record fix (`repairAcceptedByGateRerun`):** Today `repairAcceptedByGateRerun` filters `postClose = records.filter(other => other.opened_at > closedAt && !isRepairRecord(viewOf(other)))` and requires `postClose.every(other => matchesOrigin(other))` (`other.skill === originSkill`). A `write-review-copy` run placed between a failed `write-satellite-batch` repair batch and the passing `verify-network.ts` rerun would enter `postClose` and make `matchesOrigin` return `false`! `postClose` must exclude `reviews_with` records (matching gate-skill records only) so a clean `write-review-copy` does not break superseding an earlier failed repair batch, while failed `write-review-copy` records still block via `checkGateRule` / `recordSuperseded`.
   - Also extend `checkGateRule` to refuse if any non-latest `reviews_with` record in `content-verify` is still unfinished (`completed_at === undefined` without confirmed termination).

3. **When the re-review runs and how `copy-judgment-state.json` survives:**
   - Inside `verify-network.ts` (`main`), repair rounds run first while `buckets.size > 0` (avoiding paying Opus copy reviews on drafts that still have mechanical/cross-site failures). Once `buckets.size === 0` (and after the overlap/withdrawn halts or before emitting `repairs: []`), `verify-network.ts` calls `review-binding.md` R4's exported reader over `affected`. If any pages are due, `verify-network.ts` writes **no `repairs.json`** and halts `VERIFY_COPY_REVIEW_DUE: <site/slug>, ...`.
   - The orchestrator dispatches `write-review-copy` (`phase: content-verify`, `route: satellite`, `inputs.unit_ids: [<due ids>]`), which reviews and seals only those pages, then reruns `verify-network.ts` (superseding the halted verify record via `recordSuperseded`). If the review edited pages and introduced new repeats (like #868's 3 pages), verify routes repairs for only those 3; once clean and 0 due, verify writes `repairs: []` and `advance-phase.ts --from content-verify --gate-handoff ...` closes the phase.
   - **Why `copy-judgment-state.json` survives:** `verify-network.ts` (`copyCycleEntry`) keys `00-network/copy-judgment-state.json` on `{ blueprint, phase: 'content-verify', current_phase_index, phase_entered_at, network_id }`. Staying inside `content-verify` keeps `phase_entered_at` unchanged, so `cycle.rounds` (`COPY_CYCLE_ROUNDS_BOUND = 2`) and every recorded judge/operator acceptance in `consumed[]` survive intact across re-reviews (and any review edit to a bound page's judged entry still voids its acceptance as designed).

4. **How the re-review receives each page's repair `direction` so it does not restore removed wording:**
   - Today `verify-network.ts` (`addCopyRepairs`) puts `direction` and colliding passages into `bucket.items`, which go into `repairs.json`, while `briefs/repairs/<slug>.json` receives only generic per-code `remediesFor(bucket.items)` from `finding-records.ts`! And `copy-judgment-state.json`'s `verdict_snapshot.findings` gets overwritten with `[]` on a passing recheck and never holds mechanical repeats (`cross_site_sentence_repeat`, `cross_site_heading_repeat`).
   - **Fix:** `verify-network.ts` writes the page's concrete cross-site/repair constraints (e.g., `repair_items: string[]` from `bucket.items` — carrying each finding's colliding passages and judge `direction`) into `briefs/repairs/<slug>.json` (adding optional `repair_items` to `page-brief.schema.json`). Because `review-binding.md` R7 already points `write-review-copy` to the page's recorded repair brief (`briefs/repairs/<slug>.json`), every repaired page carries its own repair `direction` right in the brief the reviewer already reads. `lanes/satellite.md` adds one explicit rule: when the page's active brief carries `repair_items`, obey every `direction` and never restore a colliding passage or shape that the repair removed.

### Cost
- Adds `reviews_with` to `ParsedPhase` / `phaseAdmitsSkill` / `formatPhaseSkillRefusal`, adjusts `postClose` in `advance-phase.ts` (`repairAcceptedByGateRerun`), adds `repair_items` to `page-brief.schema.json` + `verify-network.ts`, and adds one halt branch (`VERIFY_COPY_REVIEW_DUE`) in `verify-network.ts`.
- `write-review-copy` handoffs under `content-verify` must carry `writer_brief_path` and `writer_brief_section` (either from `content-review` or copied by `handoff-resolver.ts` / `verify.md` instructions).

### Rejected Options
- **Rewind to `content-review` via `enter-blueprint.ts --at content-review`:**
  1. Re-entering `content-verify` creates a new `phase_entered_at`, so `verify-network.ts` (`copyCycleEntry` / `sameCopyEntry`) **wipes `00-network/copy-judgment-state.json`**, silently resetting `COPY_CYCLE_ROUNDS_BOUND` to 0 (violating lock 2a) and discarding every recorded judge/operator residual acceptance.
  2. `enterBlueprintChecked` deletes `skill_dispatches`, losing the blocked-review guard; and a re-review dispatched under `content-review` fails `review-binding.md` R2's open requirement because `advance-phase.ts` (`pendingRefusals`) ignores failures under another phase.
  3. Turns every normal network with verify repairs into repeated blueprint rewinds.
- **Add a new linear phase after `content-verify` (`content-post-verify-review`):**
  - #868's own data proved reviewing 118 repaired pages edited 46 and introduced 3 new cross-site repeats. A post-verify review phase with no verify recheck lets those 3 repeats ship straight into `network-photo-gate` and `network-homepage-design`; adding a second verify phase after it duplicates the whole verify gate and still leaves a second repair wave unreviewed.
- **Move `content-review` after `content-verify` (6b) or self-review in `write-satellite-batch` (6c):** Foreclosed by lock 6a.

### Evidence
- **better-than-training · `.claude/hooks/infrastructure/phase-actor.ts` (`ParsedPhase`, `phaseAdmitsSkill`, `phaseRouteForSkill`, `formatPhaseSkillRefusal`) and `.claude/hooks/infrastructure/handoff-route.ts` (`resolveHandoffPhaseDetailed`, `resolveWalkRepairsPhaseMatch`) · 2026-11-24:** Every phase-admission rule calls `phaseAdmitsSkill`; `phaseRouteForSkill` already scopes `phase.route` to `phase.skill` alone.
- **better-than-training · `.claude/hooks/posttool/posttool-core.ts` (`processProgression`) · 2026-11-24:** Returns `{ status: 'repairs', write: null }` whenever `matchedPhase.repairs_with` is present, preventing auto-advance on secondary skills inside a gate phase.
- **better-than-training · `.claude/workflow/scripts/advance-phase.ts` (`checkGateRule`, `recordSuperseded`, `repairAcceptedByGateRerun`, `pendingRefusals`) · 2026-11-24:** `checkGateRule` blocks close on un-superseded `failure_evidence` in the same phase; `pendingRefusals` filters `effort_failures`/`deferred_progressions` by `phase === from`; `repairAcceptedByGateRerun`'s `postClose.every(matchesOrigin)` would fail if a non-repair `write-review-copy` record sits between a failed repair and a passing verify unless excluded.
- **better-than-training · `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`copyCycleEntry`, `sameCopyEntry`, `addCopyRepairs`, `main`), `.claude/skills/write-satellite-content/scripts/finding-records.ts` (`remediesFor`), and `.claude/skills/write-satellite-content/data/page-brief.schema.json` · 2026-11-24:** `copyCycleEntry` keys `copy-judgment-state.json` to `content-verify`'s `phase_entered_at`; `remediesFor` emits generic per-code strings only, not `addCopyRepairs`'s per-page `direction` or colliding passages; `page-brief.schema.json` has `additionalProperties: false`.

### Pitfalls and Removals
1. **`repairAcceptedByGateRerun` breaking when `write-review-copy` runs between a failed repair and a clean verify:** *Removal:* Exclude `reviews_with` skill records from `postClose` in `repairAcceptedByGateRerun` (matching gate-skill records only) and prove it in a unit test.
2. **Unfinished `write-review-copy` left open in `content-verify` when verify later runs and becomes `latest`:** *Removal:* In `checkGateRule`, refuse if any earlier `reviews_with` record in `records` has `completed_at === undefined` (unless terminated/excused), not only `latest`.
3. **Missing `writer_brief_path` / `writer_brief_section` when `write-review-copy` runs under `content-verify`:** *Removal:* Either declare `writer_brief_path` / `writer_brief_section` on `content-verify` or document/resolve them in `handoff-resolver.ts` / `verify.md` (and note `write-satellite-content` ignores unknown phase inputs or `handoff-resolver` scopes `review_inputs`).
4. **Verify-repair brief overwritten on a later verify wave losing an earlier finding's direction:** *Removal:* Each verify wave emits repairs only for currently colliding pages and writes fresh `repair_items` for that wave; pages not re-flagged keep their prior `briefs/repairs/<slug>.json` untouched until reviewed.

### Questions Not Asked
- Should `blueprint.schema.json` (if validated by `contracts-verify.ts` or `test-satellite-network-blueprint.ts`) also declare optional `reviews_with` on a phase object? (Check and update alongside `phase-actor.ts`.)

---

## Q2. What bounds the verify, repair, and review loop

### Pick
**Keep both existing 2-round bounds unchanged — zero limit raises (lock 2a) — and add a matching 2-round bound on `VERIFY_COPY_REVIEW_DUE` waves inside one `content-verify` entry:**
1. **`verify-network.ts` `COPY_CYCLE_ROUNDS_BOUND = 2` (unchanged):** Bounds cross-site copy-judgment repair waves across the whole network in `00-network/copy-judgment-state.json` (3rd wave halts `VERIFY_COPY_BOUND` for operator decisions). Preserved because Q1 never resets `phase_entered_at`.
2. **`gate-repairs.ts` `consecutiveStagings >= 2` (unchanged):** Bounds consecutive repair stagings per `(unit_id, kind)` across sibling run dirs (3rd consecutive staging halts `HALT: INCOMPLETE`).
3. **Review-due wave cap = 2 in `00-network/copy-judgment-state.json` (`review_rounds`, matching the shared HALT Protocol 2-round bound):**
   - `VERIFY_COPY_REVIEW_DUE` fires only once `buckets.size === 0` (so multi-round repair convergence r1..r5 before the first re-review charges **0** review rounds!).
   - Each distinct re-review wave inside this `content-verify` entry (measured when `verify-network.ts` sees a new `VERIFY_COPY_REVIEW_DUE` after a prior `VERIFY_COPY_REVIEW_DUE` wave was sealed and produced new repairs) charges 1 `review_rounds` entry (recording the sealed review handoff id(s) so repeating `verify-network.ts` before the review runs is idempotent and does NOT burn a round!).
   - At `review_rounds >= 2`, a 3rd `VERIFY_COPY_REVIEW_DUE` halts `VERIFY_COPY_REVIEW_BOUND` naming the oscillating `site/slug` pages and their repair/review history for the operator (`accept` or `stop`, never spinning forever).

### Reason
- Satisfies lock 2a (*"a limit, timeout or wait raise is never a fix"*): neither `COPY_CYCLE_ROUNDS_BOUND` (= 2) nor `gate-repairs.ts`'s `consecutiveStagings` (= 2) is raised.
- Covers the real #868 convergence path cleanly: initial `content-review` (249, before `content-verify`) -> repair waves until clean -> Re-review round 1 (118 pages, edits 46) -> repair wave (3 pages) -> Re-review round 2 (3 pages, edits 0) -> final verify passes cleanly (`review_rounds === 2`, within bound!).
- Closes the one gap neither existing bound catches: a stubborn page where `write-review-copy` and `content-verify` alternate across *different* mechanical kinds (e.g., `paragraphs` -> `links` -> `paragraphs`, which resets `gate-repairs.ts`'s per-`(unit_id, kind)` `consecutiveStagings` and never triggers `COPY_CYCLE_ROUNDS_BOUND`!).

### Cost
- Adds `review_rounds` (and last seen seal handoff ids, for idempotence) to `00-network/copy-judgment-state.json`'s schema in `verify-network.ts`.
- If a network genuinely needs a 3rd post-repair review wave (after 2 review waves already introduced new findings), it halts `VERIFY_COPY_REVIEW_BOUND` for the operator instead of looping silently — which is the intended HALT Protocol behavior.

### Rejected Options
- **Rely solely on `COPY_CYCLE_ROUNDS_BOUND` + `gate-repairs.ts` `consecutiveStagings`:** Leaves alternating non-copy-verdict kinds (`paragraphs` <-> `links`) or review-induced finding shifts across pages unbounded.
- **Raise `COPY_CYCLE_ROUNDS_BOUND` from 2 to 3 or 4:** Explicitly forbidden by lock 2a (*"a limit, timeout or wait raise is never a fix"*).
- **Review after every single repair round instead of after `buckets.size === 0`:** Wastes expensive `claude-opus-5-5` review passes on intermediate repair waves (in #868, verify ran 5 repair rounds before reaching 0 findings) and hits any 2-round bound prematurely before repairs even converge.

### Evidence
- **better-than-training · `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`COPY_CYCLE_ROUNDS_BOUND = 2`, `copy-judgment-state.json`, `main`) · 2026-11-24:** Existing 2-round bound lives in `00-network/copy-judgment-state.json`, keyed to `content-verify`'s `phase_entered_at`.
- **better-than-training · `.claude/skills/_shared/scripts/gate-repairs.ts` (`consecutiveStagings`, `emitRepairs`) · 2026-11-24:** Existing 2-round bound counts consecutive sibling runs staging the same `(unit_id, kind)` only; alternating kinds reset it.
- **better-than-training · `INTAKE.md` (#868) · 2026-11-24:** Real run took 5 repair rounds to clear verify, then 1 re-review of 118 pages (editing 46, causing 3 repeats), then 1 small repair + 2nd re-review of 3 pages.

### Pitfalls and Removals
1. **Re-running `verify-network.ts` before the re-review completes accidentally burning `review_rounds`:** *Removal:* Track the set of review handoff ids (from `copy-review.json`) already observed when `review_rounds` incremented, or increment `review_rounds` only when a *new* post-repair review wave actually occurred (not on repeated `VERIFY_COPY_REVIEW_DUE` halts over the same unchanged due set).
2. **`verify-network.ts` writing `copy-judgment-state.json` on `VERIFY_COPY_REVIEW_DUE`:** *Removal:* Persist `review_rounds` before throwing `VERIFY_COPY_REVIEW_DUE` (matching how `COPY_BOUND` and `COPY_RESIDUAL` call `persist(...)` before throwing in `verify-network.ts` `main`).

### Questions Not Asked
- Should `VERIFY_COPY_REVIEW_BOUND` accept the same `decisions.json` mechanism (`accept` / `stop`) as `VERIFY_COPY_BOUND`, or halt directly for operator intervention? (Halting directly with the offending `site/slug` list and their review/verify logs is simpler and avoids inventing a new operator-accept path for unreviewed copy.)

---

## Q3. Whether `network-build`, approve, and reject also refuse review-due pages (and how replays/fixtures behave)

### Pick
**Yes — `network-build` (`render-sites.ts`), `admin-satellite-approve` (`resolve-gate.ts` `assertReviewedBuilds`), and `admin-satellite-reject` (via `assertReviewedBuilds` for kept sites) all call `review-binding.md` R4's one exported reader right beside `assertBodyBindings` and refuse `SATELLITE_COPY_REVIEW_DUE` (naming `site=<id> page=<slug> rebind=content-review`) whenever any target page is due.**

### Reason
- Lock 4a says *"add a check only where the producer cannot prevent it."* `content-verify` (Q1) stops unreviewed repair pages in the normal flow, but `content-verify` **cannot** prevent:
  1. Direct blueprint re-entry at `--at network-photo-gate` or `--at network-build` (both declared in `satellite-network-v2.md` `entry_phases`) after editing/assembling bodies;
  2. Out-of-band `assemble-page.ts` edits after `content-verify` (which read `complete` under `page-status` 1a Derive and pass `assertBodyBindings`).
- Placing the check beside `assertBodyBindings` in `render-sites.ts` (before any build/ledger write, scoped to `targets`) and inside `resolve-gate.ts` `assertReviewedBuilds` (scoped to `checkedSites`, automatically covering both approve and reject's kept-set check) closes both gaps using `review-binding.md` R4's one exported function (lock 2a).
- Using a distinct halt code (`SATELLITE_COPY_REVIEW_DUE` vs `SATELLITE_BODY_BINDING_STALE`) keeps diagnostics clear between *"body not assembled"* and *"assembled body not copy-reviewed"*.
- **Behavior of replays and fixtures that advance past `content-review`:**
  - **Fixtures that never run `prepare-briefs.ts` (`body-binding.test.ts`, `satellite-review-spine.test.ts`, `run-fixture-network.ts`):** No `00-network/copy-review.json` exists -> R4 reader returns `"no record"` (prints one line, refuses nothing) -> zero breakage.
  - **Replays that run `prepare-briefs.ts` (creating empty `copy-review.json` per `review-binding.md` R3) and then advance past `content-review` without a session:**
    - `run-satellite-update-replay.ts` (both legs) and `run-satellite-cadence-capture.ts` (update leg): already assigned in `review-binding.md` R3 to run the seal for the review they skip.
    - `record-fixture-weave.ts` and `record-satellite-write-stage.ts`: both also call `advanceOrdinary(..., 'content-review', 'content-verify')` — if either runs `prepare-briefs.ts` before advancing past `content-review` into `content-verify` / `network-build`, it must run the same seal for the skipped review (or confirm it runs on a pre-seeded tree without `copy-review.json`).
  - **Live replays (`run-satellite-live-replay.ts`, `run-satellite-cadence-capture.ts` initial leg):** Run a real `write-review-copy` session whose Exit seals `copy-review.json`, so verify, build, and approve pass cleanly.

### Cost
- Two small call sites (`render-sites.ts` and `resolve-gate.ts` `assertReviewedBuilds`), plus verifying `record-fixture-weave.ts` and `record-satellite-write-stage.ts` seal if they run `prepare-briefs.ts` before skipping `content-review`.

### Rejected Options
- **Enforce only in `content-verify` (omit build/approve/reject floor):** Leaves direct `--at network-photo-gate` / `--at network-build` re-entry and post-verify `assemble-page.ts` edits unguarded, re-opening `rework-route.md` Q3's too-late entry hole.
- **Merge into `SATELLITE_BODY_BINDING_STALE` without distinguishing the code:** Conflates un-assembled `bodies/` drift with unreviewed assembled copy, obscuring the fix.

### Evidence
- **better-than-training · `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`renderSites`) and `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (`assertReviewedBuilds`) · 2026-11-24:** Both already call `assertBodyBindings` before writes/approval, and `admin-satellite-reject` reuses `assertReviewedBuilds` for kept sites.
- **better-than-training · `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (`entry_phases`) · 2026-11-24:** `network-photo-gate`, `network-homepage-design`, and `network-build` are declared entry phases past `content-verify`.
- **better-than-training · `.claude/workflow/scripts/run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-fixture-weave.ts`, `record-satellite-write-stage.ts`, and `run-satellite-live-replay.ts` · 2026-11-24:** Shows which replays skip `content-review` via `advanceOrdinary` vs running a real `write-review-copy` session.

### Pitfalls and Removals
1. **`renderSites` halting `SATELLITE_COPY_REVIEW_DUE` after mutating ledger/favicons:** *Removal:* Place the `assertCopyReviewsCurrent` call right beside `assertBodyBindings` (before `gateNetworkText`, `resolveTargetVersions`, `planFavicons`, and any write).
2. **`admin-satellite-reject` error parsing (`haltReject(message.split(':')[0])`):** *Removal:* Lead the thrown error message with `SATELLITE_COPY_REVIEW_DUE: ` (matching `BodyBindingHalt`'s `SATELLITE_BODY_BINDING_STALE: ` convention in `body-binding.ts`).
3. **Skipped-review recorder scripts (`record-fixture-weave.ts`, `record-satellite-write-stage.ts`) failing once `prepare-briefs.ts` writes empty `copy-review.json`:** *Removal:* Check both scripts in the leaf and have any script that runs `prepare-briefs.ts` then skips `content-review` invoke the seal (same rule `review-binding.md` R3 applied to `run-satellite-update-replay.ts` and `run-satellite-cadence-capture.ts`).

### Questions Not Asked
- Should `network-photo-gate` (`photo-gate.ts`) also refuse `SATELLITE_COPY_REVIEW_DUE` (optional), or are `content-verify` + `network-build` + `approve/reject` sufficient? (Sufficient: `content-verify` already precedes `network-photo-gate`, and `network-build` catches direct `--at network-photo-gate` / `--at network-build` jumps before rendering.)

---

## Cheapest Proofs of Each Done-Criterion (and Paid-Run Assessment)

### Deterministic proofs (zero model calls, zero paid run, `bun test` in temp project roots)
1. **Phase admission & `content-verify` close (Q1):**
   - `phaseAdmitsSkill` admits `write-review-copy` on `content-verify`; `phaseRouteForSkill` returns `undefined` (requiring explicit `route: 'satellite'`); `posttool-core` does not auto-advance `content-verify` on `write-review-copy` completion.
   - `advance-phase.ts --from content-verify --gate-handoff ...` **refuses** while a `write-review-copy` dispatch in `content-verify` is unfinished or carries `failure_evidence` / `effort_failures` (even after a clean `verify-network.ts` rerun), **accepts** after a later clean `write-review-copy` supersedes it, and **still supersedes** an earlier failed `write-satellite-batch` repair batch via `repairAcceptedByGateRerun` when a clean `write-review-copy` ran between the failed repair and the passing verify gate (red first on main).
2. **`verify-network.ts` `VERIFY_COPY_REVIEW_DUE`, `copy-judgment-state.json` survival, `repair_items`, and 2-round bound (Q1 + Q2):**
   - Synthetic 2-site network with `copy-review.json` present and 1 page reassembled after review: `verify-network.ts` halts `VERIFY_COPY_REVIEW_DUE` naming that page and writes no `repairs.json` (red first on main); after sealing, `verify-network.ts` passes with `repairs: []` and `copy-judgment-state.json` keeps its `rounds` count and recorded `consumed[]` accepts unchanged.
   - On a `cross_site_copy_review` finding, `briefs/repairs/<slug>.json` carries the finding's `direction` and colliding passage in `repair_items` and passes `page-brief.schema.json`.
   - Repeating `verify-network.ts` before the review seals does not increment `review_rounds`; a 3rd `VERIFY_COPY_REVIEW_DUE` wave after 2 sealed review waves halts `VERIFY_COPY_REVIEW_BOUND` with `COPY_CYCLE_ROUNDS_BOUND` still 2 and `gate-repairs.ts` `consecutiveStagings` still 2.
3. **Build, approve, and reject floor + no-record compatibility (Q3):**
   - Synthetic built network with `copy-review.json` where 1 page is edited and reassembled via `assemble-page.ts` (so `assertBodyBindings` passes): `renderSites`, `assertReviewedBuilds` (approve), and `assertReviewedBuilds(..., onlySiteIds)` (reject kept-set) all refuse `SATELLITE_COPY_REVIEW_DUE` naming `site` and `page` (red first on main); sealing that page makes all three pass; deleting `copy-review.json` returns `"no record"` and passes all three.

### Paid-run assessment (under standing 3b / `akrogon run-check`)
- **No paid run is needed** to prove admission, close blocking, `VERIFY_COPY_REVIEW_DUE`, `copy-judgment-state.json` survival, `repair_items` emission, the 2-round bound, or the build/approve/reject floor — all are 100% deterministic TypeScript contracts.
- **One narrow paid run (optional / only if the chart requires behavioral proof of the updated `lanes/satellite.md` prompt):** a single scoped `write-review-copy` session (`claude-opus-5-5` / `medium`, via `akrogon run-check`) on 2 synthetic repaired pages where one page carries a `repair_items` cross-site `direction` plus a planted unsupported claim, proving the model reads `repair_items`, removes the unsupported claim without restoring the colliding wording, leaves an unscoped page untouched, and finishes with a valid Exit seal. No deterministic test can prove an LLM follows the new `lanes/satellite.md` prose; every other criterion is proven deterministically without spend.
