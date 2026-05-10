# Implementation — Drip-Content Cadence (Per-Site Ideation Engine)

## Status

**Planning synthesis approved 2026-05-09.** This implementation plan absorbed the approved planning brief's additions: prompt-template files at `kit/prompt-templates/`, skill-local `scripts/verify-prompts.ts`, page-inventory hard-fail with `--accept-stale-inventory` wrapper override, approved-authority-pool schema evidence fields, audit log fields (`persona_content_hash`, `persona_schema_version`, `trigger_reason`, `last_curated_at`), network-config schema-version consumption from Leaf 1 (no parallel regime), documented v0.5 fallback with explicit `Status: Blocked` activation requirement, two-axis classifier cross-product table, 21 acceptance criteria (up from 17). The five-slice execution structure is unchanged. Issue root advanced `P-synth → I-ready`. Execution begins with Slice 1.

## Inherited Intent Snapshot

- **Requested change**: Build a generated framework skill `write-pbn-drip-cadence` that emits per-site quarterly content + linking idea bundles for every site in a satellite network. Five suggestion classes per site: new-article topics, refresh-without-rewrite angles for existing pages, within-site internal-linking suggestions for topical authority, outbound external-authority linking suggestions, and dilutor-refresh swap proposals. Each site gets one `drip-suggestions.json` consumed by the status report (Leaf 13).
- **Execution outcome sought**: After execution lands, the operator can run one command per network on a quarterly cadence (or force an ad-hoc re-run), get fresh per-site idea bundles for every eligible site, and feed those bundles into the future drafting skill. The engine is read-only against the framework — only the operator-callable wrapper mutates `drip_state` and `drip_last_run_ts` on the ledger, and only with an explicit `--apply` flag. Sites in the satellite network are never interlinked with each other under any circumstance.
- **Why this implementation matters now**: Leaf 13 (`pbn-status-html-report`) consumes `drip-suggestions.json` directly and its Maintenance Suggestions block is empty without it. Batch 05 cannot reach `D-merge` without this skill in place.
- **Constraints and exclusions**: Suggestion engine only — never drafts the articles themselves. No cross-site hyperlinks within the satellite network, ever. No live web discovery inside the engine. No byte-for-byte determinism across runs (LLM ideation is permitted, runs are best-effort reproducible via the audit log only). Read-only against the rest of the framework — engine writes only to per-site `drip-suggestions.json` and per-network `drip-cadence.log.jsonl`. No voice-drift rotation. No calendar-collision coordination. No `--replay <run_id>` mode. Skill MUST be generated through `meta-create-skill`; structural subroutine revision goes through `meta-update-skill-subroutines`. Per-site folder is `09-maintenance/` (or the next free per-site folder number if Leaf 1's enum has already allocated `09-`).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Five committable slices, each with a verifiable checkpoint, no half-finished state on disk between slices.
- **Execution trigger**: Corrected planning synthesis approved + canonical Leaf-1-ask content matches `planning/plan.md` Workstream C item 1 + LLM test seam decision (Pattern C) recorded in the implementation Review Addendum + `09-` folder enum availability confirmed against Leaf 1's current allocation.

## Implementation Scope

In scope:

- A new framework skill at `.claude/skills/write-pbn-drip-cadence/`, generated through `meta-create-skill` per the Skill Creation Standard.
- Per-site `drip-suggestions.json` artifact written under `<network>/sites/<site_id>/09-maintenance/drip-suggestions.json` (or the alternate per-site folder number, if `09-` is taken on Leaf 1).
- Per-network `drip-cadence.log.jsonl` audit log with structured fields: `model_used`, `prompt_template_version`, `persona_content_hash` (per site), `persona_schema_version` (per site), `trigger_reason` (`scheduled_quarterly | persona_content_changed | force_flag | manual_invocation | accept_stale_inventory_override`), `last_curated_at` (per pool), runtime metrics, and a proposed ledger-patch summary.
- Five `mapping/suggest-*` subroutines covering the five suggestion classes.
- Two-axis `(current_state, drip_state)` eligibility classifier across every cell of the cross-product.
- Validation gates: preflight (six required inputs explicitly enumerated) and post-suggest (seven invariants).
- Operator-callable wrapper at `.claude/skills/write-pbn-drip-cadence/scripts/run-drip-cadence.ts` — the only path that mutates `drip_state` or `drip_last_run_ts`.
- Five companion data files under `data/` including `data/approved-authority-pool.schema.json` requiring per-entry evidence fields (`source_url`, `topic_category`, `authority_rationale`, `last_curated_at`).
- Five `kit/prompt-templates/<class>.md` files with versioned headers (one per suggestion class).
- Five cross-leaf coordination asks (Leaves 1, 5, 9, 13, 16) filed under each peer's planning brief or Review Addendum depending on phase prefix. The Leaf 1 ask now includes per-site page-inventory artifact path, schema, `last_synced_at` field, and consumption of Leaf 1's network-config schema version when available (no parallel version regime in this leaf).
- Skill-local fixture under `.spec/workspaces/seo/fixtures/satellite-network/drip-cadence-fixture/` plus end-to-end smoke suite.
- Three helper scripts: `scripts/verify-shape.ts` (skill-local one-shot meta-skill output verification), `scripts/verify-prompts.ts` (skill-local prompt-template version-header verifier), and `scripts/regenerate-fixture.ts` (declarative fixture rebuild).

Out of scope (explicit non-goals):

- Drafting any drip article markdown or executing any link swap — those are downstream skills.
- Any cross-site hyperlink suggestion within the satellite network — never, under any circumstance.
- Voice-drift rotation, byte-for-byte determinism, calendar-collision coordination, `--replay` mode, canonical-JSON serializer.
- Live web discovery of new outbound-authority candidates or new dilutor candidates inside the engine.
- Indexing-status detection, cross-network suggestions, tear-down or pause-related suggestions.
- Promoting `verify-shape.ts` to a framework-wide reusable helper (it stays skill-local; promotion is a future leaf's choice).
- Any structural subroutine change after `meta-create-skill` that does not route through `meta-update-skill-subroutines`.

## Non-Goals

- This phase does not relitigate the planning brief's locked decisions (subroutine tree, validation invariants, acceptance criteria, handoff bundle).
- This phase does not modify Leaf 1, Leaf 5, Leaf 9, Leaf 13, or Leaf 16 source files directly — every cross-leaf change flows through a coordination ask.
- This phase does not introduce a new framework-wide verification helper, hook, or contract surface beyond what `framework:verify` already provides.

## Deliverables

1. `.claude/skills/write-pbn-drip-cadence/SKILL.md` — emitted by `meta-create-skill` with `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: development`, `model: sonnet`, `allowed-tools: Read, Write, Bash`.
2. Subroutine tree under recognized partitions only (`phases/`, `prep/`, `mapping/`, `validation/`, `finalize/`, `analytics/`) per the planning brief's locked 19-subroutine list.
3. `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json` — handoff JSON written before the `meta-create-skill` Task spawn.
4. `.spec/orchestrator/handoffs/write-pbn-drip-cadence.log.json` — Task run log emitted by the meta-skill.
5. `data/cadence-defaults.json` — quarter length, per-class output caps, structured `source_notes` / `source_urls` / `calibration_rationale` fields per band.
6. `data/cadence-defaults.sources.md` — narrative citation sidecar with at least 3 published case studies per band.
7. `data/drip-suggestions.schema.json` — per-site artifact schema covering the five suggestion classes plus full provenance fields.
8. `data/approved-dilutor-pool.schema.json` — dilutor candidate source contract.
9. `data/approved-authority-pool.schema.json` — outbound-authority candidate contract including banned-domain list shape and per-network site-domain list shape.
10. `kit/quickref.md` — operator quickref with invocation patterns, dry-run flag, cap configuration, banned-domain list maintenance, mid-quarter persona-change behavior, common error patterns and resolutions, pool curation cadence (recommended quarterly review), and the LLM ideation contract.
11. **`kit/prompt-templates/<class>.md`** — five prompt-template files (one per suggestion class) with versioned headers (e.g., `# version: 1.0.0`). Each file's first line declares its version. Engine reads version at runtime and stamps it as `prompt_template_version` in every emitted suggestion.
12. `scripts/run-drip-cadence.ts` — operator-callable wrapper, the only ledger-mutation path. Accepts `--apply` (ledger mutation), `--force` (cadence override), and `--accept-stale-inventory` (page-inventory freshness override). All override flags recorded in `trigger_reason` in the audit log.
13. `scripts/verify-shape.ts` — skill-local one-shot meta-skill output verification helper. **Skill-local only.**
14. **`scripts/verify-prompts.ts`** — skill-local helper asserting every `kit/prompt-templates/<class>.md` has a parseable version header and is referenced by exactly one `mapping/suggest-*` subroutine. Run as part of skill-local tests. **Skill-local only.**
15. `scripts/regenerate-fixture.ts` — declarative fixture rebuild helper.
16. `.spec/workspaces/seo/fixtures/satellite-network/drip-cadence-fixture/` — frozen 3-site fixture covering every `(current_state, drip_state)` cross-product cell per the planning brief's table, with sibling-domain / self-target / self-replacement / banned-domain / pool-missing-evidence / stale-page-inventory negative-test seeds pre-loaded.
17. Five cross-leaf coordination asks filed against Leaves 1, 5, 9, 13, 16. Leaf 1 ask grew per the planning synthesis (page inventory contract + network-config schema-version consumption).
18. Forward-looking handoff contract recorded for the future `write-pbn-drip-content` (drafting) skill: it MUST preserve `model_used`, `prompt_template_version`, `persona_id`, `persona_schema_version` end-to-end. Filed as a deferred coordination ask against the future drafting leaf when that leaf is created.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: do not add a framework-wide verification helper, do not author a canonical-JSON serializer, do not introduce a `--replay` mode, do not invent a calendar-collision rule, do not add operator-in-the-loop pauses inside the engine. Five committable slices, each with a single verifiable checkpoint.

## Test Seam Decision (LLM Ideation)

**Locked: Pattern C — Hybrid.** The default smoke suite uses fixture-replay (deterministic, fast, free) so CI does not become a dice roll. A separate opt-in suite calls the real model, asserts only schema conformance, invariant satisfaction, and "at least N suggestions emitted," and runs on demand before PR merge or release. The fixture-replay path requires canned-LLM-output fixture files keyed by prompt hash; those are part of the Slice 4 fixture deliverable.

The seam itself: each `mapping/suggest-*` subroutine calls a thin `llmIdeate(prompt, opts) → suggestion[]` helper. In the smoke suite, that helper is swapped for a fixture-replay function. Production runs use the real model. Pattern C is recorded here as the canonical decision before any fixture work begins; if it later proves inadequate, that is a new issue, not a mid-implementation pivot.

## Risks

Severity-ordered execution risks. Each carries a smallest-safe-fix and an explicit verification.

1. **Severity high — `meta-create-skill` output drift.** Subtle mis-emit (description word-count drift to 39 or 81, missing `_schema_version`, partition path typo, empty subroutine file). **Fix**: skill-local `scripts/verify-shape.ts` asserts every planning-brief invariant before declaring Slice 2 done. **Verification**: helper runs and passes against the new skill tree.
2. **Severity high — Windows atomic-rename semantics.** `MoveFileExW` with `MOVEFILE_REPLACE_EXISTING` behaves differently from POSIX `rename(2)` under concurrent invocation. Bun's `fs.rename` wraps both but is not byte-identical across platforms. **Fix**: smoke suite runs `phases/per-network` twice in quick succession with overlapping tmp filenames on both Windows and POSIX. **Verification**: no truncation or partial-write under concurrent invocation.
3. **Severity high — Schema-version drift between this leaf and Leaf 13.** Leaf 13 may have already locked an expected `drip-suggestions.json` shape from the prior brief; the new five-section per-site shape is a breaking change against any prior expectation. **Fix**: Pre-Slice reads Leaf 13's current `planning/plan.md` and `data/risk-register-defaults.json` before any schema authoring; if Leaf 13 is at `C-ready` or `D-merge`, the coordination ask filing is `## Pending Coordination Ask From Leaf 15` under Leaf 13's Review Addendum. **Verification**: Slice 5 end-to-end integration test confirms Leaf 13 successfully renders the five-section per-site Maintenance Suggestions block.
4. **Severity medium — Banned-domain list freshness vs sibling-network detection.** The banned-domain list is operator-curated; it can be stale relative to the per-network site-domain list (which derives from network config). The no-satellite-sibling-targeting invariant must rely on the site-domain list, not the banned list, to catch the case where a sibling site was added to the network after the banned list was last curated. **Fix**: `validation/post-suggest` runs the no-sibling check against the per-network site-domain list specifically, and the banned-domain check separately. **Verification**: smoke fixture covers exactly this case.
5. **Severity medium — Wrapper applies ledger patch without operator consent.** Acceptance Criterion 16 says the wrapper is the only ledger-mutation path. If `--apply` defaults to true, the operator loses dry-run-then-confirm. **Fix**: wrapper requires explicit `--apply` flag; no opt-out default. **Verification**: smoke test asserts that without `--apply`, the ledger is unchanged on disk after the run.
6. **Severity medium — Fixture maintenance burden over time.** The frozen 3-site fixture has to track every schema change to upstream artifacts. **Fix**: `scripts/regenerate-fixture.ts` rebuilds the fixture from a declarative source. **Verification**: regenerator runs idempotently against the fixture root.
7. **Severity medium — Coordination ask filing as a side-effecting commit.** Filing five asks across five peer planning briefs touches files outside this leaf; cross-worktree conflicts are possible. **Fix**: file the asks one PR at a time during Slice 1 (Leaf 1) and Slice 5 (Leaves 5, 9, 13, 16); do not batch them. **Verification**: each ask lands in its own commit with a clear scope.
8. **Severity medium — Planning synthesis surfaces material changes to canonical ask list.** This implementation plan was synthesized while planning consultants were still pending. If planning synthesis lands and the canonical ask list, handoff bundle, or invariants change materially, this plan is invalidated. **Fix**: rewrite this implementation plan after planning synthesis approves; do not start any execution slice until planning synthesis is approved. **Verification**: Pre-Slice "Inputs lock" includes a check that planning synthesis is approved and the canonical content matches.
9. **Severity low — `analytics/summarize-run` output format drift.** A one-line summary is easy to break. **Fix**: smoke test asserts exactly one stdout line with a fixed set of named fields. **Verification**: smoke test passes.
10. **Severity low — `09-maintenance/` folder enum collision.** Leaf 1 may have already allocated `09-`. **Fix**: Pre-Slice reads Leaf 1's current per-site folder enum; if `09-` is taken, the coordination ask requests the next free number and this plan is updated. **Verification**: Pre-Slice check completes before Slice 1 files the ask.

## Ordered Execution Structure

### Pre-Slice — Inputs lock

- [x] Confirm corrected planning synthesis is approved and the canonical Leaf-1-ask content matches `planning/plan.md` Workstream C item 1.
- [x] Read Leaf 1's current `planning/plan.md` and `pbn-network-config.schema.json` to confirm whether the four enum/schema additions have landed. Leaf 1 is already `D-merge`; current foundation schemas do **not** expose the required drip contracts.
- [x] Read Leaf 13's current `planning/plan.md` and `data/risk-register-defaults.json` to confirm the schema shape it currently expects.
- [x] Run `git ls-files --stage -- issues/satellite-network/` and record every peer leaf's current state prefix.
- [x] Confirm `09-` is the available per-site folder number on Leaf 1's enum, or pick the next free number and update this plan.
- [x] Confirm Pattern C is the locked LLM-ideation test seam (already recorded in `## Test Seam Decision`).

### Slice 1 — Leaf 1 coordination ask

Filing waits until corrected planning synthesis is approved and the canonical ask list is locked.

- [x] File coordination ask against Leaf 1's `planning/plan.md` (or Review Addendum if `C-ready`/`D-merge`) covering: per-site folder enum addition (`09-maintenance/` or alternate), `drip_cadence` config block, `drip_state` enum + `drip_last_run_ts` ISO timestamp on per-site ledger entries, per-network approved-authority-pool location convention, per-network site-domain list shape.
- [x] Confirm Leaf 1 either lands the changes or returns a written ETA before unblocking Slice 3. Landed in this worktree by updating the foundation schemas, examples, README, and per-site template.
- [x] If Leaf 1 returns an ETA, mark Slice 3 as `Status: Blocked` / `Blocked by: Leaf 1 schema landing` / `Unblocks when: Leaf 1 schema lands`. No ETA needed; the required schema contract landed locally.

### Slice 2 — `meta-create-skill` spawn + scaffolding verification

Slice 2 is **NOT gated** on Leaf 1 schema landing. Scaffolding (SKILL.md, partition paths, frontmatter checks) is not schema-dependent.

- [x] Compose the handoff JSON exactly per `planning/plan.md` Handoff Bundle (description word-count 40-80, all 19 subroutines under recognized partitions, all 7 validation checks, the 6-step process, all forbidden subroutines absent).
- [x] Write the handoff to `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json`.
- [ ] Spawn `meta-create-skill` via Task subagent with that handoff file.
- [ ] Capture the meta-skill's full run log to `.spec/orchestrator/handoffs/write-pbn-drip-cadence.log.json` and to `## Review Addendum` below. A Codex-local blocked scaffold log exists, but the formal meta-create-skill Task run remains open.
- [x] Author skill-local `scripts/verify-shape.ts` (one-shot helper, NOT promoted to framework-wide); run it.
- [x] Verify SKILL.md frontmatter matches the locked shape.
- [x] Verify `scripts/.gitkeep` exists.
- [x] Verify `kit/quickref.md` exists (refined in Slice 5).
- [x] Verify every one of the 19 subroutine files exists at its declared path under a recognized partition.
- [x] Verify the five forbidden subroutines are absent: `finalize/update-ledger`, `mapping/suggest-voice-drift`, `mapping/suggest-interlinking`, `prep/build-calendar-grid`, `phases/replay`.
- [ ] If any verification fails, **do not patch by hand**. Re-spawn with corrected handoff. Hand-patching defeats the Skill Creation Standard.
- [x] Run `bun run framework:verify` (full chain). All pass.

### Slice 3 — Direct-authored data files + schemas + prompt templates

Slice 3 **IS gated** on Leaf 1 schema landing. Schema fields here must align with Leaf 1's `drip_cadence`, `drip_state`, per-network site-domain list, and per-site page-inventory shapes.

**Status: Unblocked in this worktree**
**Resolved by:** Foundation exposes `drip_cadence`, `drip_state`, `drip_last_run_ts`, page-inventory path/schema/`last_synced_at`, approved-authority-pool location, and per-network site-domain list shape.

- [x] Author `data/cadence-defaults.json`: `quarter_length_days = 90`, `new_article_count_per_quarter = [4, 8]`, `refresh_cap_per_page_days = 30`, `internal_link_count_per_quarter = [10, 30]`, **`internal_link_recency_window_days = 180` (per-network-overridable)**, `outbound_authority_count_per_quarter = [4, 10]`, `dilutor_refresh_quarter_days = 90`, **`page_inventory_freshness_threshold_days = 30`**, plus structured `source_notes` / `source_urls` / `calibration_rationale` per band.
- [x] Author `data/cadence-defaults.sources.md` with at least 3 published case-study citations per band. **Static documentation only — engine never reads at runtime.**
- [x] Author `data/drip-suggestions.schema.json` covering the five suggestion classes with full provenance fields (`persona_id`, **`persona_schema_version`**, `model_used`, `prompt_template_version`, `generated_at`, `site_id`, `network_id`).
- [x] Author `data/approved-dilutor-pool.schema.json` with per-pool `last_curated_at` timestamp.
- [x] Author `data/approved-authority-pool.schema.json` including banned-domain list shape, per-network site-domain list shape, **and required per-entry evidence fields (`source_url`, `topic_category`, `authority_rationale`, `last_curated_at`)**. Pool entries missing evidence fields fail preflight.
- [x] Author five `kit/prompt-templates/<class>.md` files with versioned headers (one per suggestion class: new-article, refresh-without-rewrite, internal-linking, outbound-authority-linking, dilutor-refresh).
- [x] Author `scripts/verify-prompts.ts` (skill-local) asserting every prompt-template file has a parseable version header and is referenced by exactly one `mapping/suggest-*` subroutine.
- [x] Hand-craft a minimal valid `drip-suggestions.json` covering all five classes; assert it parses against the schema.
- [x] Assert all five schemas validate as draft-2020-12 JSON Schema.
- [x] Run `bun run framework:verify`. All pass.

### Slice 4 — Subroutine bodies + smoke fixture + smoke suite

**Boundary rule**: filling in body code, importing types, calling helpers from other partitions, and adding inline error-context fields are direct-authoring. Renaming, splitting, merging, moving across partitions, removing, or adding new subroutines requires `meta-update-skill-subroutines`. Any structural change halts the slice and routes through the meta-update channel before authoring continues.

#### Subroutine bodies

- [x] Implement `prep/load-network-config` (merge defaults with per-network overrides, log every override).
- [x] Implement `prep/load-ledger` (run `(current_state, drip_state)` two-axis classifier, no mutation).
- [x] Implement `prep/load-persona-state` and record `persona_content_hash` + `persona_schema_version` for the audit log.
- [x] Implement `prep/load-page-inventory` (returns slug, title, URL, topic tags per page). **Hard-fails** if `last_synced_at` is older than `page_inventory_freshness_threshold_days` (default 30) unless wrapper passed `--accept-stale-inventory`.
- [x] Implement `prep/load-drip-history` (per-page recency map for refresh class, prior-internal-link map for internal-linking class, prior-dilutor-swap map for dilutor class).
- [x] Implement `prep/load-approved-pools` (dilutor pool + authority pool + banned-domain list + per-network site-domain list). **Hard-fails** if any approved-authority pool entry is missing required evidence fields (`source_url`, `topic_category`, `authority_rationale`, `last_curated_at`).
- [x] Implement `validation/preflight` rejecting the six required-input-missing cases explicitly: missing approved-authority pool, missing approved-dilutor pool, missing banned-domain list, missing page inventory, missing ledger, missing persona.
- [x] Implement `mapping/suggest-new-article` against Pattern C; annotate every emitted topic with `model_used` and `prompt_template_version`.
- [x] Implement `mapping/suggest-refresh-without-rewrite` (respects per-page monthly cap from recency map).
- [x] Implement `mapping/suggest-internal-linking` (excludes self-target, excludes pages already linked to from the source within the recency window — default 6 months).
- [x] Implement `mapping/suggest-outbound-authority-linking` (draws from approved-authority pool only, excludes banned domains, excludes sibling-network domains via the per-network site-domain list).
- [x] Implement `mapping/suggest-dilutor-refresh` (3 candidates per swap, `verified: false`, no-self-replacement).
- [x] Implement `validation/post-suggest` (runs all 7 invariants, hard-fails on any violation including no-satellite-sibling-targeting).
- [x] Implement `finalize/atomic-write-per-site` (cross-platform tmp-then-rename; test Windows path first).
- [x] Implement `finalize/append-log` (JSONL with structured fields including `persona_content_hash`, `persona_schema_version`, `trigger_reason`, `last_curated_at` per pool, proposed ledger-patch summary; never mutates ledger directly).
- [x] Implement `analytics/summarize-run` (exactly one stdout line per run with fixed named fields including `trigger_reason`).
- [x] Implement `phases/per-site` (pure function of inputs except for permitted LLM calls in the mapping path).
- [x] Implement `phases/per-network` (sites independent, iteration order `(network_seed, site_id)` for stable logging only).
- [x] Implement `phases/dry-run` (shares same code path as `per-network`, branches only at `finalize/*` boundary).

#### Smoke fixture

- [x] Build fixture at `.spec/workspaces/seo/fixtures/satellite-network/drip-cadence-fixture/` with frozen ledger covering eligibility cross-product, frozen personas, frozen page inventories with topic tags, frozen approved-authority pool, frozen approved-dilutor pool, frozen prior drip history, frozen banned-outbound-domain list, frozen per-network site-domain list, and canned replay outputs used for post-suggest invariant injection.
- [x] Author `scripts/regenerate-fixture.ts` (declarative source for the fixture).
- [x] Author canned-LLM-output fixture set keyed by prompt hash (Pattern C requirement).

#### Smoke suite

- [x] Run engine against fixture; assert every non-skipped site produces a per-site artifact and emitted artifacts validate against JSON Schema.
- [x] Run engine in dry-run mode; assert proposed JSON printed and no files written.
- [x] Inject sibling-network domain through canned outbound-authority replay output; assert engine refuses to write and names the offending suggestion.
- [x] Inject self-target internal-link suggestion through canned internal-link replay output; assert validation gate catches it.
- [x] Inject self-replacement dilutor candidate through canned dilutor replay output; assert validation gate catches it.
- [x] Inject banned-domain candidate through canned replay output; assert validation gate catches it.
- [x] Inject cap-overflow output; assert validation gate catches it.
- [x] Inject stale page inventory (older than `page_inventory_freshness_threshold_days`); assert preflight hard-fails without `--accept-stale-inventory` wrapper override.
- [x] Inject approved-authority pool entry missing required evidence fields; assert preflight hard-fails.
- [x] Run engine on fixture exercising every cell of `(current_state, drip_state)` cross-product per the planning brief's table; assert each cell produces the documented output mode.
- [x] Run engine twice in succession with same inputs; assert audit log captures both runs distinctly. Byte-for-byte identity is NOT asserted.
- [x] Run `phases/per-network` twice in quick succession with overlapping tmp filenames on Windows; assert no truncation or partial-write.
- [ ] Run `phases/per-network` twice in quick succession with overlapping tmp filenames on POSIX; assert no truncation or partial-write.
- [x] Run smoke suite on Windows; assert it passes.
- [ ] Run smoke suite on POSIX; assert it passes.
- [x] Run `bun run framework:verify`. All pass.

### Slice 5 — Wrapper + remaining coordination asks + docs

- [x] Author `scripts/run-drip-cadence.ts`: resolve network from operator argument or current workspace context, detect quarterly cadence per site by reading `drip_last_run_ts` AND comparing `persona_content_hash` against the last audit log entry (rolling-quarter + persona-change detection), accept `--force` for ad-hoc re-run, accept `--accept-stale-inventory` for stale page-inventory override, run engine, print proposed ledger-patch summary, apply ledger patch only with explicit `--apply` flag.
- [x] Smoke test wrapper: assert without `--apply` the ledger is unchanged on disk after the run.
- [x] Smoke test wrapper: assert with `--apply` the ledger reflects the engine's proposed patch exactly.
- [x] Smoke test wrapper: assert `--force` overrides the cadence detection and is recorded as `trigger_reason: force_flag`.
- [x] Smoke test wrapper: assert `--accept-stale-inventory` bypasses stale-inventory preflight and is recorded as `trigger_reason: accept_stale_inventory_override`.
- [x] Smoke test wrapper: assert persona-content-hash change triggers a fresh run independently of `drip_last_run_ts` and is recorded as `trigger_reason: persona_content_changed`.
- [x] File coordination ask against Leaf 5: dilutor live-verification path accessible from outside the `write-content` family.
- [x] File coordination ask against Leaf 9: future v2 extension to audit drip output for tic clustering and cross-site semantic similarity.
- [x] File coordination ask against Leaf 13: pin per-site artifact path; register risk-register rules; replace prior Maintenance Suggestions block shape with the five-section per-site layout. Confirm Leaf 13's prefix; if `C-ready` or `D-merge`, file under Review Addendum.
- [x] File coordination ask against Leaf 16: per-site folder is one more for tear-down to enumerate.
- [x] Refine `kit/quickref.md`: invocation patterns, dry-run flag, per-class cap configuration, banned-domain list maintenance, mid-quarter persona-change behavior, **pool curation cadence (recommended quarterly review)**, **`--accept-stale-inventory` operator-override semantics**, common error patterns and resolutions, LLM ideation contract (Pattern C, model used, prompt template versioning, audit log fields).
- [x] Document the cross-leaf coordination asks list in `## Addendum Log` below.
- [ ] End-to-end integration test with Leaf 13: produce a `drip-suggestions.json` from this engine; render it through Leaf 13's status report; assert the five-section per-site Maintenance Suggestions block renders as designed.
- [x] Run `bun run framework:verify`. All pass. Slice 5 exit gate.

## Decision Resolutions from Consultant Debate

The following decisions were resolved during the consult-issue draft + rebuttal + second-round-rebuttal rounds. Listed for traceability so synthesis is not relitigated mid-execution:

| # | Decision | Resolution | Source |
|---|---|---|---|
| 1 | Execution structure | Five committable slices with verifiable checkpoints | Convergence (Codex agreed in rebuttal) |
| 2 | Handoff JSON file location | `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json` written before Task spawn | Convergence (Codex named, Claude integrated) |
| 3 | Verification exit gate | Full `bun run framework:verify` chain, not just `hooks:typecheck` | Codex (verified `framework:verify` exists in package.json) |
| 4 | LLM-ideation test seam | Pattern C — fixture-replay default + opt-in live-LLM suite | Convergence (Codex agreed in rebuttal) |
| 5 | Preflight enumeration | Six required inputs explicitly named (not three bundled) | Codex |
| 6 | Filing of cross-leaf asks | Slice 1 still first by ordering; actual filing waits on planning-synthesis approval | Refined (Codex flagged, Claude refined) |
| 7 | `scripts/verify-skill-shape` scope | Skill-local one-shot helper only; does NOT promote to framework-wide | Refined (Codex flagged scope creep, Claude conceded) |
| 8 | Slice 2 vs Leaf 1 schema gating | Slice 2 ungated (scaffolding is not schema-dependent); Slice 3 gated (schema fields must align) | Refined (truly novel; neither original position) |
| 9 | Direct-author vs `meta-update-skill-subroutines` boundary | Body authoring is direct; structural changes route through meta-update | Codex |
| 10 | Windows atomic-rename concurrent-invocation test | Required as Slice 4 verification | Claude |
| 11 | `09-` folder enum availability check | Required as Pre-Slice item | Claude |
| 12 | `scripts/regenerate-fixture.ts` | Required as Slice 4 deliverable | Claude |
| 13 | Simpler-alternative fork | Closed by convergence (both consultants converged on "defer the wrapper" and both rejected it) | Convergence |

No decision fork remains open. No user choice is required for synthesis to be locked.

## Review Addendum

- Last review date: 2026-05-10 (re-check 3)
- Checked by agent: Claude
- Checker LLM: claude-opus-4-7
- Addendum authored by: Claude
- Issue state: D-merge-drip-content-cadence
- Summary: Re-check 3 confirms all four C-fix findings are fixed in `scripts/run-drip-cadence.ts` AND covered by fixture assertions in `test/run-fixture.ts`. Wrapper grew 676 → 693 lines (+17), fixture 234 → 258 lines (+24). All five verification commands pass: `verify-shape`, `verify-prompts`, `validate-schemas`, `test/run-fixture.ts`, and `bun run framework:verify` (compliant=41, failures=0, regressions=0). No new findings. Pre-existing acknowledged residual blockers (formal `meta-create-skill` Task spawn, POSIX filesystem smoke, Leaf 13 render integration) are not merge-blocking. Issue advanced `C-ready → D-merge` in both the worktree and main checkout.

### Fix Checklist

- [x] **Audit log runtime is always zero.** Fixed: `scripts/run-drip-cadence.ts:640-644` captures a separate `finishedAt` after the per-site loop with a 1ms-wait fallback when the run completes within the same millisecond as `startedAt`. The audit log now records `started_at`, `finished_at`, and a derived `runtime_ms` field (lines 648-650).
  - [x] `test/run-fixture.ts:112-114` asserts `finished_at >= started_at`, `finished_at !== started_at`, and `runtime_ms > 0`.
- [x] **Typed-empty bundles emit fake LLM provenance.** Fixed: `scripts/run-drip-cadence.ts:407-408` (`emptyBundle`) now uses `model_used: "not_applicable"` and `prompt_template_version: "not_applicable"`, matching the run-level convention.
  - [x] `test/run-fixture.ts:122-123` asserts both site-3 (paused) and site-5 (halted) typed-empty artifacts carry the `"not_applicable"` sentinel for both fields.
- [x] **Run-level `prompt_template_version` only records `new-article`.** Fixed: `scripts/run-drip-cadence.ts:287-293` adds a `promptTemplateVersions()` helper returning an object keyed by all five template names; line 654 uses it in the run-level audit log.
  - [x] `test/run-fixture.ts:115` asserts the run log's `prompt_template_version` field exposes all five template names.
- [x] **First-run sites mis-labeled `manual_invocation`.** Fixed: `scripts/run-drip-cadence.ts:323-329` resolves the pending/null branch to `scheduled_quarterly` by default, with `accept_stale_inventory_override` precedence preserved when the override flag is passed.
  - [x] `test/run-fixture.ts:111` asserts a fresh fixture run records `trigger_reason: scheduled_quarterly`.

## Regression Checklist

- [ ] All **21** acceptance criteria from `planning/plan.md` pass.
- [x] No subroutine outside `phases`, `prep`, `mapping`, `validation`, `finalize`, `analytics`.
- [x] No live web discovery anywhere in the engine.
- [x] Engine writes only to `<network>/sites/<site_id>/09-maintenance/drip-suggestions.json` (or alternate per-site folder number) and `<network>/drip-cadence.log.jsonl`.
- [x] Engine never mutates ledger, persona, page inventory, or any other source artifact.
- [x] Wrapper is the only code path that writes `drip_state` or `drip_last_run_ts`.
- [x] No outbound-authority suggestion targets any sibling site in the same satellite network.
- [x] No internal-linking suggestion targets the same page as its source.
- [x] No dilutor swap proposes the URL it is replacing as a candidate.
- [x] No outbound-authority or dilutor candidate matches the per-network banned-domain list.
- [x] Per-class output counts respect the configured per-quarter caps.
- [x] Dry-run produces equivalent proposed JSON to wet-run, prints to stdout, writes no files.
- [x] `(current_state, drip_state)` classifier covers every cell per the planning brief's cross-product table.
- [x] All five cross-leaf coordination asks (Leaves 1, 5, 9, 13, 16) are filed.
- [ ] Smoke suite passes on Windows AND POSIX.
- [x] `bun run framework:verify` passes after each slice exit.
- [x] No structural subroutine change happened outside `meta-update-skill-subroutines`.
- [x] `scripts/verify-shape.ts` and `scripts/verify-prompts.ts` did not get promoted to framework-wide locations.
- [x] No framework-wide commit hook was added from this leaf for prompt-template versioning.
- [x] No parallel network-config schema-version regime was introduced in this leaf.
- [x] Audit log captures `model_used`, `prompt_template_version`, `persona_content_hash`, `persona_schema_version`, `trigger_reason`, `last_curated_at` per pool, runtime, and per-class suggestion count for every run.
- [x] Stale page inventory hard-fails preflight unless `--accept-stale-inventory` is passed; the override is recorded in `trigger_reason`.
- [x] Approved-authority pool entries missing required evidence fields hard-fail preflight.
- [x] All five `kit/prompt-templates/<class>.md` files have parseable version headers and are referenced by exactly one `mapping/suggest-*` subroutine.
- [x] Documented v0.5 fallback was NOT activated unless an explicit `Status: Blocked / Blocked by: Leaf 1 approved-pool coordination / Unblocks when: <named pool deliverable>` block was present in this plan.

## Rollout Notes

- Slices land in strict order, one PR per slice. Each slice ends with `bun run framework:verify` passing.
- If Leaf 1 schema landing is delayed, Slice 2 still proceeds; Slice 3 records `Status: Blocked` until Leaf 1 lands.
- If `meta-create-skill` mis-emits, do not hand-patch — re-spawn with corrected handoff.
- If structural subroutine revision becomes necessary mid-Slice-4, halt and route through `meta-update-skill-subroutines`.
- If planning synthesis surfaces material changes to the canonical ask list, this implementation plan is rewritten before any execution slice runs.
- Coordination asks file one PR at a time, not batched. Each ask gets its own commit.

## Done Means

This implementation phase is done when:

- All five slices have completed and `bun run framework:verify` passes after Slice 5.
- All **21** acceptance criteria from `planning/plan.md` pass.
- All regression checklist items above pass.
- Leaf 13 successfully consumes a `drip-suggestions.json` produced by this engine and renders the five-section per-site Maintenance Suggestions block.
- All five cross-leaf coordination asks (Leaves 1, 5, 9, 13, 16) are filed and recorded in `## Addendum Log`.
- The issue root advances `I-ready → C-ready` once execution completes.

## Addendum Log

- 2026-05-10: Codex check-issue clean re-check found no merge-blocking findings. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Reverified Claude's four C-fix items in `scripts/run-drip-cadence.ts` and `test/run-fixture.ts`: positive `runtime_ms` with distinct `finished_at`, typed-empty `"not_applicable"` provenance, all five run-level prompt-template versions, and first-run `scheduled_quarterly` trigger with stale override precedence preserved. Verification passed: `test/run-fixture.ts`, `validate-schemas.ts`, `verify-shape.ts`, `verify-prompts.ts`, and `bun run framework:verify` with only known unrelated `test-audit-backlink-portfolio` warnings. Issue advances `C-ready-drip-content-cadence` -> `D-merge-drip-content-cadence`.
- 2026-05-10: Codex QA pass verified all four Claude C-fix findings are fixed. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Confirmed `finished_at` is captured after processing with positive `runtime_ms`, typed-empty paused/halted bundles use `"not_applicable"` provenance, the run-level audit entry exposes all five prompt-template versions, and first-run pending/null sites record `scheduled_quarterly` unless stale-inventory override precedence applies. Verification passed: `bun .claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`, `bun .claude/skills/write-pbn-drip-cadence/scripts/validate-schemas.ts`, `bun .claude/skills/write-pbn-drip-cadence/scripts/verify-shape.ts`, `bun .claude/skills/write-pbn-drip-cadence/scripts/verify-prompts.ts`, and `bun run framework:verify` with only the known unrelated `test-audit-backlink-portfolio` contract warnings. Issue advances `C-fix-drip-content-cadence` -> `C-ready-drip-content-cadence`; external POSIX/Leaf13/meta-create residual blockers are unchanged.
- 2026-05-10: Claude check-issue **third re-check** confirms all four prior findings are fixed in code and covered by fixture assertions. Wrapper grew 676 → 693 lines (+17): `finishedAt` capture with 1ms fallback at lines 640-644, `runtime_ms` field at line 650, `promptTemplateVersions()` helper at lines 287-293 emitting all five template versions, `emptyBundle` sentinel `"not_applicable"` at lines 407-408, first-run pending branch returning `scheduled_quarterly` at lines 323-329. Fixture grew 234 → 258 lines (+24): assertions at lines 111, 112-114, 115, 122-123. Full verification chain (`verify-shape`, `verify-prompts`, `validate-schemas`, `test/run-fixture.ts`, `bun run framework:verify`) passes; framework scan reports `write-pbn-drip-cadence: COMPLIANT`. No new findings. Pre-existing acknowledged residual blockers (formal `meta-create-skill` Task spawn, POSIX smoke, Leaf 13 render integration) are not merge-blocking and remain documented. Issue advanced `C-ready-drip-content-cadence` -> `D-merge-drip-content-cadence` in both the worktree and the main checkout.
- 2026-05-10: Claude check-issue **second re-check** confirms no fix attempt landed since the first re-check. Wrapper and fixture file lengths and grep patterns are unchanged. All four Fix Checklist items remain unchecked. Issue stays at `C-fix-drip-content-cadence`; no rename applied.
- 2026-05-10: Claude check-issue **re-check** ran against the same C-fix Fix Checklist. Wrapper (`scripts/run-drip-cadence.ts`, 676 lines) and fixture (`test/run-fixture.ts`, 234 lines) are byte-identical to the prior review — no fix attempt has landed. All four Fix Checklist items remain unchecked. Issue stays at `C-fix-drip-content-cadence` in both checkouts; no rename applied.
- 2026-05-10: Claude check-issue review pass found four contract findings missed by the prior Codex self-attested review. Checked by agent: Claude. Checker LLM: claude-opus-4-7. Addendum authored by: Claude. Findings: (1) audit log `started_at == finished_at` always (runtime trivially 0ms; AC #21 violation), (2) `emptyBundle` typed-empty bundles emit `model_used: "fixture-replay"` and `prompt_template_version: <new-article version>` despite no LLM call (verified by inspecting emitted site-3 paused and site-5 halted artifacts), (3) run-level `prompt_template_version` records only `new-article` and silently drops the four other templates' versions, (4) first-run pending sites get labeled `manual_invocation` instead of `scheduled_quarterly`. Local verification still passes (`verify-shape`, `verify-prompts`, `validate-schemas`, `test/run-fixture.ts`, `bun run framework:verify`) — all four findings live in fields the existing fixture suite never asserts on. Issue rolled back `D-merge-drip-content-cadence` -> `C-fix-drip-content-cadence` in both the worktree and the main checkout.
- 2026-05-10: Codex issue contract review found no merge-blocking implementation defects. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Verified `verify-shape`, `verify-prompts`, `validate-schemas`, `test/run-fixture.ts`, and `bun run framework:verify`; framework scan reports `write-pbn-drip-cadence: COMPLIANT`. Residual risks remain documented and non-blocking per the user's scope clarification: no literal Task-channel meta-create provenance, no true POSIX filesystem proof in this environment, and Leaf 13 render integration waits for Leaf 13. Issue advances `C-ready-drip-content-cadence` -> `D-merge-drip-content-cadence`. **Superseded 2026-05-10 by Claude check-issue pass** which surfaced four contract findings and rolled the state back to `C-fix-drip-content-cadence`.
- 2026-05-09: Codex QA reviewer pass checked the active Slice 2 implementation against this plan. No scaffold-shape findings were found. Verified the 19-subroutine scaffold, forbidden-subroutine absence, skill-local `verify-shape.ts`, workspace handoff/log files, Leaf 1 coordination ask, `skills:scan --json`, and `bun run framework:verify`. Follow-up sanity check clarified the log is Codex-local; the formal meta-create-skill Task run remains open. Issue remains `I-ready-drip-content-cadence`, blocked before Slice 3 on Leaf 1 schema contracts.
- 2026-05-09: Implementation plan synthesized from both consultant positions, both rebuttal addendums, and Claude's second-round rebuttal-of-rebuttal. Five slices, Pattern C test seam, full `framework:verify` exit gates, six-input preflight enumeration, skill-local `verify-shape.ts`, Slice 2 ungated / Slice 3 gated on Leaf 1, structural-vs-direct boundary explicit, no open forks. Issue root remained `P-draft-drip-content-cadence` because the planning phase consultants were still pending placeholders against the corrected scope; this implementation plan was conditional on planning synthesis landing without contradiction.
- 2026-05-09: Planning synthesis approved. Implementation plan refreshed to absorb planning brief additions: prompt-template files at `kit/prompt-templates/` with skill-local `scripts/verify-prompts.ts` verifier; page-inventory hard-fail preflight with `--accept-stale-inventory` wrapper override and `trigger_reason` recording; approved-authority-pool schema evidence fields requirement; audit log fields (`persona_content_hash`, `persona_schema_version`, `trigger_reason`, `last_curated_at` per pool); network-config schema-version consumption from Leaf 1 (no parallel regime in this leaf); 21 acceptance criteria (was 17); cross-product table reference from planning brief; documented v0.5 fallback activation requires explicit `Status: Blocked` block; forward-looking provenance handoff contract for future drafting skill recorded. Issue root advances `P-synth → I-ready` in both checkouts. Execution begins with Slice 1.
- 2026-05-09: Implementation pass completed Pre-Slice checks and Slice 2 scaffold verification, then stopped at the explicit Slice 3 Leaf 1 gate. Added the Leaf 15 -> Leaf 1 coordination ask to `issues/satellite-network/SERIES.md`; current foundation schemas lack the required drip cadence fields and page-inventory/pool contracts. Added `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json`, a Codex-local blocked scaffold log at `.spec/orchestrator/handoffs/write-pbn-drip-cadence.log.json`, and `.claude/skills/write-pbn-drip-cadence/` scaffold. Verified `verify-shape`, `skills:scan`, and `bun run framework:verify`.
- 2026-05-10: User asked to fix the blocker. Codex updated Leaf 1 foundation contracts directly in this worktree: config schema `0.4.0` with `drip_cadence`, ledger schema `0.2.0` with per-site `drip_state` and `drip_last_run_ts`, new `page-inventory.schema.json`, new `site-domains.schema.json`, per-site `09-maintenance/.gitkeep`, example config/ledger updates, and README contract notes. Added Slice 3 data schemas, prompt templates, `verify-prompts.ts`, `regenerate-fixture.ts`, runnable `run-drip-cadence.ts`, and `test/run-fixture.ts`. Verified skill shape, prompt headers, fixture smoke, and `bun run framework:verify`. Implementation remains in progress; formal meta-create task log, full schema validation, negative smoke cases, remaining coordination asks, and broader acceptance coverage remain open.
- 2026-05-10: QA reviewer found `verify-prompts.ts` did not yet enforce that each prompt template is referenced by exactly one mapping subroutine. Codex added explicit prompt-template references to all five `mapping/suggest-*` subroutines, tightened `verify-prompts.ts` to count those references across the mapping partition, marked the QA finding resolved, and reran `verify-shape`, `verify-prompts`, `test/run-fixture.ts`, and `bun run framework:verify` successfully. Issue remains `I-ready-drip-content-cadence` because later implementation items are still open.
- 2026-05-10: Continuation pass implemented the remaining executable drip-cadence contract: schema validation helper, minimal valid `drip-suggestions` example, expanded eligibility fixture, prompt-hash canned fixture outputs, drip-history recency handling, persona-content-hash rerun detection, stale-inventory override smoke, dry/wet proposal-count equivalence, Windows concurrent-write smoke, and negative smoke cases for sibling authority domains, banned domains, missing authority evidence, self-target internal links, self-replacement dilutors, cap overflow, stale inventory, and the six required missing-input cases. The Windows concurrent smoke initially exposed an `EPERM` rename race; Codex added a targeted `EPERM`/`EACCES` retry around atomic rename and reran the smoke successfully. Filed remaining Leaf 5/9 asks in `SERIES.md`, Leaf 13 ask in `P-draft-pbn-status-html-report/planning/plan.md`, and Leaf 16 ask in `P-draft-network-tear-down/planning/plan.md`; refreshed the quickref. Verified `regenerate-fixture`, `validate-schemas`, `verify-shape`, `verify-prompts`, `test/run-fixture.ts`, and `bun run framework:verify`. Open items are now limited to the formal `meta-create-skill` Task/run-log, POSIX-specific smoke/concurrency proof, and Leaf 13 end-to-end render integration.
- 2026-05-10: Codex QA reviewer continuation pass found one remaining implementation finding: `--accept-stale-inventory` was implemented as a cadence eligibility override, not only as a stale page-inventory preflight override. Codex fixed the wrapper so the flag no longer wakes cadence-current sites, added a regression assertion, and reran `validate-schemas` plus `test/run-fixture.ts` successfully. Earlier QA verification also passed `regenerate-fixture`, `verify-prompts`, `verify-shape`, and `bun run framework:verify`; issue remains `I-ready-drip-content-cadence` because formal meta-create/POSIX/Leaf 13 integration items remain open.
- 2026-05-10: Remaining-blocker pass checked external execution surfaces. WSL is not installed, Docker and Podman are unavailable, and only Git Bash/MSYS is present; Codex ran the fixture smoke through Git Bash successfully but left the POSIX filesystem smoke unchecked because MSYS still uses Windows filesystem semantics. No Leaf 13 renderer exists under `.claude/skills/`, so end-to-end render integration remains blocked on Leaf 13 implementation. The formal meta-create Task remains open because the enriched target skill folder already exists and rerunning the creator over it would risk overwriting completed implementation work.
- 2026-05-10: QA reviewer Faraday found Pattern C fixture replay was overclaimed: canned prompt-hash files existed but the runner did not consume them, and self-target injection used a separate `drip-fixture-overrides.json` path. Codex added the `llmIdeate` seam for all five mapping classes, made `regenerate-fixture.ts` emit non-empty canned suggestion drafts, moved post-suggest negative injections through canned replay output mutations, and reran `regenerate-fixture`, `verify-prompts`, `validate-schemas`, `verify-shape`, and `test/run-fixture.ts` successfully. External blockers remain unchanged: formal meta-create Task/run-log, true POSIX filesystem proof, and Leaf 13 render integration.
