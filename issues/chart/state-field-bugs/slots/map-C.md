# Territory Map (Slot C): state-field-bugs

HEAD: `84fd038548` (`main`). Scratch harness ran under `/tmp/claude-1000/map-C-state-field-bugs/` and was deleted.

## 1. Reproduction at HEAD

All five seeds reproduce at `84fd038548` (`bun /tmp/claude-1000/map-C-state-field-bugs/repro.ts`):

- **#631 — Reproduces.** `assignSiteAnchors` in `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (called by `planSites` / `runPlan`) with 15 placements (1 affected `rank` site `site-8`; 14 peers: 3 `rank`, 3 `footer`, 8 `home`), mix `{branded: 0.6316, partial_match: 0.2632, naked: 0.1052, exact_match: 0}`, and `usedSoFar = {branded: 8, partial_match: 4, naked: 2, exact_match: 0}` throws `HALT: ANCHOR_MIX_UNPLACEABLE: {"needed":{"branded":1},"available":{"rank":1,"footer":0,"home":0},"reason":"rank sites need branded"}`.
- **#634 — Reproduces.** `evaluateAttempt` in `.claude/skills/_shared/scripts/unit-outcomes.ts` marks a `write-satellite-batch` unit `disposition: "complete"` (`unitStatus` `"complete"`) even when `evidence/<slug>.json` lacks `generation`. Rewriting `evidence/<slug>.json` (as `main` in `.claude/skills/write-satellite-content/scripts/finalize-network.ts` does via `assembleMain`) then running `main(['sync', manifestAbs])` in `.claude/skills/_shared/scripts/batch-lane.ts` prints `1 pending`, flips `_content-manifest.yaml` to `status: pending`, and exits `0`.
- **#649 — Reproduces.** `main(['fit', manifest, assignments, 'dev-assemble-batch'])` in `.claude/skills/_shared/scripts/batch-lane.ts` with two member units sharing `path: src/pages/[...product].astro` exits `1`: `batch-lane: output_path collision: /website/src/pages/[...product].astro: prod-1 prod-2` (`validatePartition`). Merging a large family into one unit while `Step 2.2: Attach Route Schema Facts` in `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` inlines member graphs into `unit.schema_facts` fails `fitSlot` (`unit-over-limit`) in `.claude/skills/_shared/scripts/batch-size-fit.ts`.
- **#652 — Reproduces.** `evaluateAttempt` (invoked by `completeDispatchResult` in `.claude/hooks/posttool/skill-completion.ts` whenever `typeof handoff?.inputs?.manifest_path === 'string'`) on a `test-audit-technical-seo` handoff carrying `inputs.manifest_path: "seo/client/crawls/run-1/manifest.json"` (`## Input` in `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`) writes `unit-outcomes.json` (`units: {}`) and `unit-outcomes.json.lock` into the crawl folder.
- **#673 — Reproduces.** `resolveRepoPath` in `.claude/hooks/infrastructure/handoff.ts` joins an existing POSIX absolute handoff path `<repo>/.spec/orchestrator/handoffs/h1.json` onto `repoRoot()` twice; `parseHandoffFile` returns `null`, dropping records in `blueprintPhaseRecords`, `recordSuperseded`, and `recordSupersededByRerun` (`.claude/workflow/scripts/advance-phase.ts`).

## 2. Mechanism, Class Fix, and Regression Risks

- **#631**
  - *Mechanism*: `assignSiteAnchors` (`network-plan.ts`) subtracts `usedSoFar` (`usedByPeers` from `peerState` `drawnAnchors`) in `deficit(type)`, then subtracts `peerCapacity.rank`, `peerCapacity.footer`, and `peerCapacity.home` again in `poolLeft`, `partialLeft`, and `brandedLeft`.
  - *Smallest class fix*: Drop `peerCapacity` deductions from `poolLeft`, `partialLeft`, and `brandedLeft` so `deficit` allocates directly to `siteIds` (`affected`), retaining `peerCapacity.home === 0` only on the network-wide zero-home check.
  - *Could break*: `anchor fallback beyond the deficit cycles placeable types, never exact_match` in `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` relied on double-charging to empty its 8-site deficit; update its `used` input to genuinely exhaust `desired`.
- **#634**
  - *Mechanism*: `kindFor`/`domainCheck` in `unit-outcomes.ts` treat `write-satellite-batch` page units as `'ordinary'` (non-empty file check only), letting unstamped or post-assembly hand-edited evidence close `content-writing`. `finalize-network.ts` (`main`) then runs `assembleMain`—mutating page/evidence hashes behind `unit-outcomes.json`—before `batchLaneMain(['sync', manifestPath])` flips stale-hash rows to `pending` and exits `0`.
  - *Smallest class fix*: Require a matching `generation.body_sha256` stamp on `write-satellite-batch` page units in `kindFor`/`domainCheck` (`unit-outcomes.ts`); remove `assembleMain` mutation from `finalize-network.ts` (`main` fails `EVIDENCE_UNCOMMITTED` on unstamped keep-set pages and fails non-zero if `unfinishedUnits`/`sync` leaves any keep-set unit `pending`).
  - *Could break*: Replaces commit `479ff0b54c`'s draft-recovery test in `.claude/skills/write-satellite-content/test/finalize-network.test.ts`; already-unstamped in-flight consumer runs must execute `assemble-page.ts` + outcome recheck before finalize.
- **#649**
  - *Mechanism*: `### Page File Strategy Gate (BLOCKING)` and `#### Named Template Types` in `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` mandate one `src/pages/[...<param>].astro` per family; `validatePartition` (`batch-lane.ts`) enforces one unit per output file; `Step 2.2` and `Step 4.5` (`compute-batch-assignments.md`) emit per-page units and inline `schema_facts` into `work.items[]` (exceeding `fitSlot` limits when grouped by family).
  - *Smallest class fix*: Emit one unit per output `.astro` file (`custom`, `secondary`, and one family unit at `src/pages/[...<param>].astro` per template family); write `inject-schema-facts.ts` output to `[output_path]/src/data/shared/schema-facts.json` (`src/offers/<slug>/data/schema-facts.json` when `offer_slug` is bound) referenced via `schema_facts_path` on units (updating `loadDeclaredBatches`/`repair` in `batch-lane.ts`, `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`, and `## Work` in `.claude/skills/dev-assemble-batch/SKILL.md`); map member routes to their family unit in `# Render Coverage` (`.claude/skills/test-verify/subroutines/verify/render-coverage.md`).
  - *Could break*: `.claude/hooks/tests/schema-spine.test.ts` (asserts inline `unit.schema_facts`); `check-batch-reads.ts` / worker read rules if `schema_facts_path` or `spec_path` is absent from `work.items[]`; offer-run `src/data/shared/` immutability if `offer_slug` branching is missed.
- **#652**
  - *Mechanism*: `completeDispatchResult` (`skill-completion.ts`) and `unitArtifactPaths`/`problemRecordContext` (`.claude/hooks/infrastructure/verification-gates.ts`) treat any string `inputs.manifest_path` as a batch manifest, even on zero-unit handoffs (`spider-findings-ingest`, `test-audit-backlink-portfolio` #230, `admin-satellite-network-decommission`, whole-phase `audit-merge`/`check-merge`/`write-review-copy`), and `evaluateAttempt` (`unit-outcomes.ts`) locks and writes `unit-outcomes.json` unconditionally.
  - *Smallest class fix*: Gate `evaluateAttempt` (`skill-completion.ts`, `unit-outcomes.ts` before `withOutcomeLock`) and outcome-store reads (`verification-gates.ts`) on unit-carrying handoffs (`handoffUnitIdsLocal(handoff).length > 0` / non-empty `work.items` or `unit_id`).
  - *Could break*: Nothing when gated on dispatched unit items (gating on `SKILL.md` `batch:` frontmatter would break `test-uo-worker` in `.claude/hooks/tests/unit-outcome-consumers.test.ts`).
- **#673**
  - *Mechanism*: In `resolveRepoPath` (`handoff.ts`), `p.startsWith('/')` precedes `path.isAbsolute(p0)`, making POSIX containment dead code and doubling `repoRoot()` on OS-absolute `handoff_path` values (including `emitHandoffs` stdout in `batch-lane.ts` and test-seeded records).
  - *Smallest class fix*: Check OS-absolute containment against `repoRoot()` and `rootSpecDir()` *before* leading-slash repo joins, returning `null` for foreign existing absolute paths; normalize `handoff_path` via `normalizeRepoRelative` in `claimSlotDispatch` (`.claude/hooks/infrastructure/hook-state-tracking.ts`).
  - *Could break*: `TAMDOMA_TEST_SPEC_ROOT` (`/tmp/...`) tests if `rootSpecDir()` is omitted from containment. Do not alter `resolveRulePath` in `.claude/hooks/infrastructure/enforcement/rule-path.ts`—`.claude/hooks/tests/rule-path.test.ts` pins its POSIX `/tmp` join for `manifest-path-outside-spec`.

## 3. Material Forks

- **F1 (#634 — Unstamped evidence owner)**
  - *F1a (Pick)*: Enforce `generation.body_sha256` in `unit-outcomes.ts` (`domainCheck`), remove `assembleMain` recovery from `finalize-network.ts`, and fail finalize on `pending` keep-set units. *Reason*: Single assembly owner, catches hand-edits during `content-writing` repair, matches signposts `2a`/`3a`. *Cost*: Drops `479ff0b54c` silent recovery.
  - *F1b*: Keep `assembleMain` in `finalize-network.ts` and refresh `unit-outcomes.json` hashes. *Cost*: Two assembly owners; broken drafts close `content-writing` and crash `content-finalize` on `ASSEMBLY_FINDINGS`.
- **F2 (#649 — Family unit & `schema_facts` transport)**
  - *F2a (Pick)*: One unit per `.astro` file + on-disk `schema-facts.json` under `src/data/shared/` (`src/offers/<slug>/data/` for offers) via `schema_facts_path`. *Reason*: Preserves single-writer `validatePartition`, bounds prompt/output size for any catalog, matches Astro build-time `getStaticPaths`.
  - *F2b*: Allow duplicate `path` in `validatePartition`. *Cost*: Concurrent batch workers overwrite `[...<param>].astro`.
  - *F2c*: Inline family `schema_facts` and raise fit limits. *Cost*: Blows prompt and output token limits on large catalogs.
- **F3 (#652 — Unit-attempt discriminator)**
  - *F3a (Pick)*: Require dispatched units (`work.items` / `unit_id`) on the handoff. *Reason*: Fixes crawl, backlink, decommission, and whole-phase review/finalize collisions at once while keeping `unit-outcome-consumers.test.ts` green.
  - *F3b*: Rename `manifest_path` in `spider-findings-ingest.md` only. *Cost*: Leaves #230-class collisions and `parallel.md`'s `write-review-copy` trap intact.

## 4. Practitioner Questions and Pitfalls

- **#631 skewed-peer trap**: Keep `&& peerCapacity.home === 0` in `if (partials > 0 && homes.length === 0 && peerCapacity.home === 0)` (`assignSiteAnchors`); dropping it halts rank/footer-only update cycles whenever read-only peers historically under-spent `partial_match`.
- **#634 non-page units**: Exclude `dilutor_choice` units and `chrome`/`display` repairs from `domainCheck`'s `generation` requirement—they emit no `evidence/<slug>.json`.
- **#649 `form_keys` & mirror exclusions**: `Step 4.4: Join Form Keys onto Manifest Units` (`compute-batch-assignments.md`) needs route-keyed `form_keys` on form-bearing family units. `src/data/shared/schema-facts.json` is already skipped by `walk` in `.claude/skills/dev-build-astro/scripts/approved-page-data.js` and `verifyGranularity` in `verify-astro-data-granularity.js`.
- **#673 missing-file realpath**: When `realpathSync(p0)` throws `ENOENT` in `resolveRepoPath`, canonicalize the nearest existing ancestor before checking containment against `realpathSync(repoRoot())` and `realpathSync(rootSpecDir())`.

## 5. External Operations and Pre-Existing Key Parts

External operations / paid calls / client writes: **none**. Pre-existing key parts and free proofs:

- `unit-outcomes.ts` + `advance-phase.ts` (#634, #652, #673): `bun test .claude/hooks/tests/unit-outcomes.test.ts .claude/hooks/tests/unit-outcome-consumers.test.ts`
- `batch-lane.ts` + `inject-schema-facts.ts` (#649): `bun test .claude/hooks/tests/batch-scripts.test.ts .claude/hooks/tests/schema-spine.test.ts`
- `network-plan.ts` anchors (#631): `bun test .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t "anchor"`
- `handoff.ts` + spec sandbox (#673): `bun test .claude/hooks/tests/handoff.test.ts .claude/hooks/tests/spec-sandbox-paths.test.ts`

## 6. Overlaps by Path

- **Internal (`state-field-bugs`)**: `.claude/skills/_shared/scripts/unit-outcomes.ts` (#634, #652); `.claude/skills/_shared/scripts/batch-lane.ts` (#649, read by #634).
- **Open leaves (`akrogon status`)**:
  - `satellite-proxies/satellite-spread-copy` (`plan.synthesis`): owns `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `.claude/skills/write-satellite-content/SKILL.md`, `kit/quickref.md`, and `.claude/skills/_shared/scripts/context-build.ts` (keep #634/#649 off these paths).
  - `satellite-proxies/satellite-research-counts` (`check.fix`): owns `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (untouched here).
- **Other charts**: `issues/chart/installed-site-recovery` cites `.claude/hooks/infrastructure/verification-gates.ts` (`resolveGateDistRootUncached`), sharing the file with #652. Leaves from `framework-model-judgment` (`parallel.md`) and `framework-proxy-gates` (`page-assembly.md`, `page-assembly-finalize.md`) are already merged at `84fd038548`.

## 7. Proposed Leaf Split

1. **`anchor-deficit-single-charge`** (proves **#631**) — `assignSiteAnchors` allocates `desired - usedSoFar` across affected sites without subtracting `peerCapacity`, updating the skewed-peer fallback test. `blocked-by`: none.
2. **`handoff-repo-path-containment`** (proves **#673**) — `resolveRepoPath` resolves OS-absolute paths inside `repoRoot()` or `rootSpecDir()` before leading-slash joins, rejects foreign absolute paths, normalizes `claimSlotDispatch` `handoff_path`, and proves `advance-phase` attribution retention. `blocked-by`: none.
3. **`unit-attempt-manifest-scope`** (proves **#652**) — `skill-completion.ts`, `verification-gates.ts`, and `evaluateAttempt` (`unit-outcomes.ts`) run outcome bookkeeping only when a handoff dispatches units (`work.items` / `unit_id`). `blocked-by`: none.
4. **`satellite-assembly-outcome-sync`** (proves **#634**) — `unit-outcomes.ts` (`domainCheck`) requires matching `generation.body_sha256` stamps on satellite page units; `finalize-network.ts` refuses unstamped keep-set drafts and fails non-zero if `sync` leaves keep-set units `pending`. `blocked-by`: `unit-attempt-manifest-scope` (shared `unit-outcomes.ts` surface).
5. **`template-family-batch-units`** (proves **#649**) — `compute-batch-assignments` emits one family unit per `src/pages/[...<param>].astro`, writes `schema-facts.json` to shared/offer data (`schema_facts_path`), updates `batch-lane.ts` (`loadDeclaredBatches`/`repair`), `dev-assemble-batch`, and `schema-graph-rendering.md`, and maps member findings to their family unit in `render-coverage.md`. `blocked-by`: none.
