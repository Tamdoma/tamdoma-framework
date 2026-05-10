# Position

This is Claude's independent implementation position for `write-pbn-drip-cadence` (Leaf 15), drafted against the scope-corrected `planning/plan.md` as inherited decision context. The sibling `implementation/plan.md` is still a placeholder; the planning brief carries the full decision surface (handoff bundle, 7-step contract, validation invariants, coordination asks, acceptance criteria), so this position works against that surface directly.

The planning brief is unusually concrete for a P-draft state — it has already locked the subroutine tree, the 7 validation invariants, the per-site artifact path, and the 17 acceptance criteria. The implementation phase's job is therefore not to relitigate any of that. It is to (a) decide the order of operations, (b) decide what is committable in slices, (c) name the execution risks the planning brief leaves implicit, and (d) propose the smallest set of execution-time guardrails that would make the planning contract verifiable without inflating scope.

My core stance: **execute the 7-step contract as written, but commit it as five reviewable slices instead of one big PR, lock the LLM-ideation testability story before any fixture work begins, and front-load the Leaf 1 coordination ask because every other ask depends on its enums landing first**.

The single highest-priority unresolved execution question is how the smoke suite (Workstream E) reconciles "LLM ideation is permitted, no determinism guarantee" with "the fixture-based smoke suite passes end-to-end." Without an answer locked before fixtures are built, the smoke suite either becomes flaky CI or silently degrades into a schema lint. That decision drives the shape of `mapping/suggest-*` test seams and cannot be deferred to mid-implementation.

# Recommended Direction

## Execution sequence — five committable slices

The planning brief enumerates 7 contract steps and 6 workstreams (A-F). I recommend mapping those to **five PR-sized slices** committed in strict order. Each slice ends at a verifiable checkpoint and produces no half-finished state on disk.

### Slice 1 — Coordination ask against Leaf 1 (blocking prerequisite)

Before any skill code is written, file the Leaf 1 coordination ask from Workstream C. The skill cannot validate against `pbn-network-config.schema.json` until that schema knows about:

- the `09-maintenance/` per-site folder enum addition
- the `drip_cadence` config block shape
- the `drip_state` enum (`pending | active | paused | archived`) and `drip_last_run_ts` ISO timestamp on per-site ledger entries
- the per-network approved-authority-pool location convention
- the per-network site-domain list (which powers the no-satellite-sibling-targeting invariant)

**Why first**: every other slice depends on these contract surfaces existing. Spawning `meta-create-skill` against a schema that doesn't recognize `09-maintenance/` as a known per-site folder will either silently let the artifact land in an unregistered location or trip the foundation skill's lint. Either failure mode is harder to unwind after the meta-skill has scaffolded a tree referencing the unknown path.

**Verifiable checkpoint**: Leaf 1's `planning/plan.md` carries a substantive `## Pending Coordination Ask From Leaf 15` block, and Leaf 1's `pbn-network-config.schema.json` either (a) already accepts the new enums or (b) has a written ETA for accepting them. If (b), gate Slice 2 on Leaf 1 landing the schema change; do not dual-author the schema from this leaf.

### Slice 2 — `meta-create-skill` spawn + scaffolding verification

Lock the handoff JSON exactly as the planning brief specifies (description word-count 40-80, every subroutine under a recognized partition, all 7 validation checks, the 6-step process). Spawn `meta-create-skill` once via Task subagent. Capture the full run log into the implementation plan's Review Addendum.

Verification immediately after the meta-skill returns:

- `SKILL.md` frontmatter: `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: development`, `model: sonnet`, `allowed-tools: Read, Write, Bash`
- `scripts/.gitkeep` exists
- `kit/quickref.md` exists (will be refined in Slice 5)
- Every one of the 19 subroutine files exists at its declared path under a recognized partition
- Five forbidden subroutines are confirmed absent: `finalize/update-ledger`, `mapping/suggest-voice-drift`, `mapping/suggest-interlinking`, `prep/build-calendar-grid`, `phases/replay`

If any of these verifications fails, do not patch the meta-skill output by hand. Re-spawn with a corrected handoff. Hand-patching defeats the Skill Creation Standard.

**Verifiable checkpoint**: a clean `bun run hooks:typecheck` against the new skill tree, plus the absence-checks above pass.

### Slice 3 — Direct-authored data files + schemas

In this order:

1. `data/cadence-defaults.json` — bands and structured citation fields
2. `data/cadence-defaults.sources.md` — the citation sidecar (JSON cannot carry comments, so the published-case-study citations live here)
3. `data/drip-suggestions.schema.json` — the per-site artifact schema, with array entries for all five suggestion classes
4. `data/approved-dilutor-pool.schema.json`
5. `data/approved-authority-pool.schema.json` — including the banned-domain list shape and the per-network site-domain list shape

Why this order: `drip-suggestions.schema.json` is the contract Leaf 13 consumes. Authoring it before the two pool schemas forces the pool schemas to align with the artifact's reference shape rather than the other way around. Authoring `cadence-defaults.json` first locks the per-class output cap fields that the artifact schema then references.

**Verifiable checkpoint**: every schema validates as draft-2020-12 JSON Schema. A hand-crafted minimal valid `drip-suggestions.json` covering all five classes parses against the schema. The two pool schemas accept the fixture pools that will be built in Slice 4.

### Slice 4 — Subroutine bodies + smoke fixture + smoke suite

This is the largest slice. Subroutines fill in the meta-skill scaffolding. The smoke fixture is built in parallel because the validation gates cannot be tested without it. The smoke suite is built last, because it depends on both.

Subroutine implementation order:

1. `prep/load-network-config`, `prep/load-ledger`, `prep/load-persona-state`, `prep/load-page-inventory`, `prep/load-drip-history`, `prep/load-approved-pools` — all `prep/` first because every `mapping/` and `validation/` step reads from them
2. `validation/preflight` — fails fast on any missing input; everything downstream assumes preflight passed
3. `mapping/suggest-new-article`, `mapping/suggest-refresh-without-rewrite`, `mapping/suggest-internal-linking`, `mapping/suggest-outbound-authority-linking`, `mapping/suggest-dilutor-refresh` — independent of each other; can be authored in any order, but commit them grouped by class
4. `validation/post-suggest` — runs the 7 invariants; cannot be written until at least one mapping subroutine emits real shapes
5. `finalize/atomic-write-per-site`, `finalize/append-log` — atomic-rename is platform-sensitive; write Windows path first, POSIX is the easier check
6. `analytics/summarize-run` — last, trivial
7. `phases/per-site`, `phases/per-network`, `phases/dry-run` — orchestration last, after all leaves are stable

Smoke fixture at `.spec/workspaces/seo/fixtures/satellite-network/drip-cadence-fixture/`:

- 3 sites with frozen ledger entries covering the eligibility cross-product cells the planning brief enumerates
- Frozen personas, frozen page inventories (with topic tags), frozen approved-authority pool (with at least one banned-domain entry and at least one sibling-network domain pre-loaded for the negative test)
- Frozen approved-dilutor pool with at least one entry that is also the URL being replaced (for the no-self-replacement negative test)
- Frozen prior `drip-suggestions.json` history covering the per-page recency map
- A frozen banned-outbound-domain list

Smoke suite from Workstream E checklist; runs on Windows and POSIX.

**Verifiable checkpoint**: the smoke suite passes. Every negative test (sibling-network domain injection, self-target injection, self-replacement injection, banned-domain injection, cap overflow injection) hard-fails with a named violation before any artifact is written.

### Slice 5 — Operator-callable wrapper + remaining coordination asks + docs

1. Author `scripts/run-drip-cadence.ts` per the planning brief: resolve network, detect quarterly cadence per site (rolling-quarter from `drip_last_run_ts`), accept `--force` for ad-hoc re-run, run the engine, print proposed ledger-patch summary, apply only with explicit `--apply` flag
2. File coordination asks against Leaves 5, 9, 13, 16 (Leaf 1 already done in Slice 1)
3. Refine `kit/quickref.md` to operator-grade quality: invocation patterns, dry-run flag, cap configuration, banned-domain list maintenance, mid-quarter persona-change behavior, common error patterns and resolutions, LLM ideation contract
4. Document the cross-leaf coordination asks list in this plan's Addendum Log

**Verifiable checkpoint**: end-to-end smoke through the wrapper passes. Leaf 13 successfully consumes a `drip-suggestions.json` produced by this engine and renders the five-section per-site Maintenance Suggestions block.

## LLM-ideation testability — the question that has to be answered before Slice 4

The planning brief locks "LLM ideation is permitted in the mapping path" as a decision. That decision interacts with Acceptance Criterion 14 ("the fixture-based smoke suite passes end-to-end on both Windows and POSIX") in a way the planning brief does not resolve.

There are three workable execution patterns. **Pick one before Slice 4 begins**:

- **Pattern A — Test seam at the LLM call boundary.** Each `mapping/suggest-*` subroutine calls a thin `llmIdeate(prompt, opts) → suggestion[]` helper. In the smoke suite, that helper is swapped for a fixture-replay function that reads canned suggestion arrays keyed by prompt hash. CI runs against the fixture-replay; production runs against the real model. Schema conformance and invariant violations are testable; the model's actual ideation quality is not.
- **Pattern B — Live LLM with relaxed assertions.** Smoke suite calls the real model. Assertions are limited to schema conformance, invariant satisfaction, and "at least N suggestions emitted." No assertion compares specific suggestion text. Test cost rises, flake risk rises, but the engine is exercised end-to-end including the LLM path.
- **Pattern C — Hybrid.** Default smoke suite uses Pattern A (deterministic, fast, free). A separate opt-in suite uses Pattern B (run on demand, e.g., before PR merge or release).

I recommend **Pattern C**. Pattern A alone is too divergent from production behavior to catch prompt-template regressions; Pattern B alone makes CI flaky and expensive. Pattern C gives both signals at the cost of a small amount of extra plumbing — one helper, two fixture sets, a test-suite tag.

This decision must land before fixture authoring begins, because Pattern A and Pattern C require the fixture to carry canned-LLM-output files keyed by prompt hash, while Pattern B does not.

## Coordination ask routing — verify peer phase prefixes at synthesis time

The planning brief notes the "pre-emptive-filing exception when a peer leaf is at C-ready or D-merge at synthesis time." The implementation phase has to operationalize this. At the start of Slice 1 (and again at the start of Slice 5):

- `git ls-files --stage -- issues/satellite-network/` to enumerate every peer leaf's current state prefix
- For each of Leaves 1, 5, 9, 13, 16: if the prefix is `C-ready` or `D-merge`, file the ask under that peer's Review Addendum with a `## Pending Coordination Ask From Leaf 15` heading citing this `plan.md` as the source of authority
- For all other prefixes, file the ask normally under each peer's `planning/plan.md` Decision Framing

# Risks

These are execution-time risks the planning brief leaves implicit. Severity-ordered.

1. **Severity high — LLM ideation testability is unresolved.** Detailed above. Without a locked answer, the smoke suite either becomes flaky or silently degrades. **Verification**: explicit decision recorded in `implementation/plan.md` before Slice 4 begins.

2. **Severity high — meta-create-skill output drift.** The Skill Creation Standard requires the meta-skill to author the skill, but `meta-create-skill` itself can subtly mis-emit (wrong `model`, missing `_schema_version`, partition path typo). The planning brief's Step 3 verification catches obvious cases. The risk is the subtle case: a subroutine file that exists at the right path but is empty, or a description that drifts to 39 or 81 words. **Mitigation**: a short verification script `scripts/verify-skill-shape.ts` that asserts every planning-brief invariant before declaring Slice 2 done. Author it once; reuse for any future `meta-create-skill` spawn in the workspace.

3. **Severity high — Windows atomic-rename semantics.** `tmp-then-rename` on POSIX is a single syscall (`renameat2` or `rename(2)`); on Windows, `MoveFileExW` with `MOVEFILE_REPLACE_EXISTING` is the closest equivalent and behaves differently when the target is open in another process. Bun's `fs.rename` wraps these but the behavior under concurrent invocation is not identical. **Verification**: smoke suite runs `phases/per-network` twice in quick succession with overlapping `tmp` filenames on both platforms; assert no truncation or partial-write.

4. **Severity medium — banned-domain list freshness.** The engine reads the banned list at preflight time. If the list is stale (a sibling site domain was added to the network after the list was last curated), the no-satellite-sibling-targeting invariant relies on the per-network site-domain list (which is derived from the network config, not the banned list) to catch the violation. **Verification**: the smoke fixture covers exactly this case — sibling site added to network config, banned list not updated, engine still refuses to write because the site-domain list catches it.

5. **Severity medium — schema-version drift between this leaf and Leaf 13.** Leaf 13 consumes `drip-suggestions.schema.json`. If Leaf 13 has already locked an expected schema shape (e.g., the original mixed-cross-site shape from the prior brief), the new five-section per-site shape is a breaking change. **Mitigation**: read Leaf 13's current `planning/plan.md` and `data/risk-register-defaults.json` at the start of Slice 1; file the coordination ask explicitly stating that the prior schema shape is being replaced. If Leaf 13 is at `C-ready` or `D-merge`, this is a `## Pending Coordination Ask From Leaf 15` filing under Leaf 13's Review Addendum.

6. **Severity medium — fixture maintenance burden over time.** A frozen 3-site fixture with frozen ledgers, personas, page inventories, and pools is a 7-file fixture that has to track every schema change to those upstream artifacts. **Mitigation**: write a `scripts/regenerate-fixture.ts` that rebuilds the fixture from a small declarative source. Even if v1 doesn't use it, document the path so future maintainers don't hand-edit the JSON.

7. **Severity medium — wrapper applies ledger patch when it shouldn't.** Acceptance Criterion 16 says the wrapper is the only path that mutates `drip_state` and `drip_last_run_ts`. If the wrapper applies the patch on every invocation by default, the operator loses the dry-run-then-confirm workflow. The planning brief's Decision Framing fork 10 defaults to "print summary, require explicit `--apply` flag." This default must be honored in the wrapper code, not just documented. **Verification**: wrapper smoke test asserts that without `--apply`, the ledger is unchanged on disk after the run.

8. **Severity low — `analytics/summarize-run` output format drift.** A one-line stdout summary is easy to break by adding fields. **Verification**: smoke test asserts the summary is exactly one line and contains a fixed set of named fields.

9. **Severity low — coordination ask filing as a side-effecting commit.** Filing five coordination asks across five peer planning briefs touches five files outside this leaf. If any of those briefs has uncommitted changes from another worktree, the asks could conflict. **Mitigation**: file the asks one PR at a time during Slice 1 and Slice 5; do not batch them.

10. **Severity low — the `09-maintenance/` folder enum may collide with future numbering.** Leaf 1's per-site folder enum is numbered (`01-...`, `02-...`, etc.). `09-...` is a specific number reservation. If Leaf 1 has already allocated `09` for something else, this needs renegotiation. **Verification**: read Leaf 1's enum at the start of Slice 1; if `09-` is taken, ask Leaf 1 for the next free number and update this leaf's plan to match before continuing.

# Simpler Alternative

Two simpler alternatives are worth naming and rejecting explicitly so synthesis can record the choice:

**Alternative A — Defer the operator-callable wrapper to a later leaf.** Drop Slice 5's wrapper authoring; ship the engine alone. Operators invoke it directly. Saves one TypeScript file plus the `--apply` plumbing.

Why I reject this: without the wrapper, no caller mutates `drip_state` or `drip_last_run_ts`, which means the engine produces output that nothing acts on. Acceptance Criterion 16 cannot be satisfied. The status report would consume `drip-suggestions.json` files but the ledger would never reflect that runs occurred, so the next quarterly cadence detection would always think "first run." The wrapper is the smallest ledger-write surface in the system; punting it doesn't reduce complexity, it just relocates the same code to a future leaf where it will arrive with less context.

**Alternative B — Ship without LLM ideation in v1; use deterministic templates.** Replace LLM-based topic and link-target generation with deterministic templates seeded from persona fields. Determinism returns; smoke suite simplifies; Pattern C plumbing disappears.

Why I reject this: the user explicitly approved "LLM ideation is permitted, no determinism guarantee" and the planning brief locks that decision (Findings #2). Reverting it would re-litigate a settled scope decision in the implementation phase, which violates the consult-issue protocol. If the user later decides LLM ideation isn't worth the testability cost, that's a new planning issue, not an implementation shortcut.

# Checklist

Execution-grade checklist mapped to the five slices. Items are intentionally over-complete; mark each one done when the verifiable checkpoint passes.

## Pre-Slice — Inputs lock

- [ ] Read Leaf 1's current `planning/plan.md` and `pbn-network-config.schema.json` to confirm whether the four enum/schema additions from Workstream C item 1 have landed yet.
- [ ] Read Leaf 13's current `planning/plan.md` and `data/risk-register-defaults.json` to confirm the schema shape it currently expects from `drip-suggestions.json`.
- [ ] Run `git ls-files --stage -- issues/satellite-network/` and record every peer leaf's current state prefix.
- [ ] Decide LLM-ideation test pattern (A, B, or C). Record the decision in `implementation/plan.md` under a new `## Test Seam Decision` heading. Recommended: Pattern C.
- [ ] Decide whether `09-` is the available per-site folder number on Leaf 1's enum, or whether to take the next free number.

## Slice 1 — Leaf 1 coordination ask

- [ ] File coordination ask against Leaf 1's `planning/plan.md` (or Review Addendum if `C-ready`/`D-merge`) covering: `09-maintenance/` per-site folder enum (or alternate number per pre-slice decision), `drip_cadence` config block, `drip_state` enum + `drip_last_run_ts` ISO timestamp, per-network approved-authority-pool location convention, per-network site-domain list.
- [ ] Confirm Leaf 1 either lands the changes or returns a written ETA before unblocking Slice 2.
- [ ] If Leaf 1 returns an ETA, mark Slice 2 as `Status: Blocked` / `Blocked by: Leaf 1 schema changes` / `Unblocks when: Leaf 1 lands the four schema additions` in `implementation/plan.md`.

## Slice 2 — meta-create-skill spawn

- [ ] Lock the final handoff JSON from `planning/plan.md` (description word-count 40-80, all 19 subroutines under recognized partitions, all 7 validation checks, the 6-step process).
- [ ] Verify `finalize/update-ledger` is absent.
- [ ] Verify `mapping/suggest-voice-drift`, `mapping/suggest-interlinking`, `prep/build-calendar-grid`, `prep/load-interlink-history`, `phases/replay` are all absent.
- [ ] Spawn `meta-create-skill` via Task subagent with the locked handoff JSON.
- [ ] Capture the meta-skill's full run log into `implementation/plan.md` under `## Review Addendum`.
- [ ] Author `scripts/verify-skill-shape.ts` (one-time verification script, not a permanent runtime dependency); run it against the new skill tree.
- [ ] Verify SKILL.md frontmatter: `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: development`, `model: sonnet`, `allowed-tools: Read, Write, Bash`.
- [ ] Verify `scripts/.gitkeep` and `kit/quickref.md` exist.
- [ ] Verify every one of the 19 subroutine files exists at its declared path.
- [ ] Verify the five forbidden subroutines are absent.
- [ ] Run `bun run hooks:typecheck` against the new skill tree.

## Slice 3 — Direct-authored data files + schemas

- [ ] Author `data/cadence-defaults.json` with `quarter_length_days = 90`, `new_article_count_per_quarter = [4, 8]`, `refresh_cap_per_page_days = 30`, `internal_link_count_per_quarter = [10, 30]`, `outbound_authority_count_per_quarter = [4, 10]`, `dilutor_refresh_quarter_days = 90`, plus structured `source_notes`, `source_urls`, `calibration_rationale` per band.
- [ ] Author `data/cadence-defaults.sources.md` with at least 3 published case-study citations per band.
- [ ] Author `data/drip-suggestions.schema.json` covering the five suggestion classes with full provenance fields (`persona_id`, `model_used`, `prompt_template_version`, `generated_at`, `site_id`, `network_id`).
- [ ] Author `data/approved-dilutor-pool.schema.json`.
- [ ] Author `data/approved-authority-pool.schema.json` including the banned-domain list shape and the per-network site-domain list shape.
- [ ] Hand-craft a minimal valid `drip-suggestions.json` covering all five classes; assert it parses against the schema.
- [ ] Assert all five schemas validate as draft-2020-12 JSON Schema.

## Slice 4 — Subroutine bodies + smoke fixture + smoke suite

### Subroutine bodies

- [ ] Implement `prep/load-network-config` (merge defaults with per-network overrides, log every override).
- [ ] Implement `prep/load-ledger` (run `(current_state, drip_state)` two-axis classifier, no mutation).
- [ ] Implement `prep/load-persona-state`.
- [ ] Implement `prep/load-page-inventory` (returns slug, title, URL, topic tags per page).
- [ ] Implement `prep/load-drip-history` (per-page recency map for refresh class, prior-internal-link map for internal-linking class, prior-dilutor-swap map for dilutor class).
- [ ] Implement `prep/load-approved-pools` (dilutor pool + authority pool + banned-domain list + per-network site-domain list).
- [ ] Implement `validation/preflight` (rejects missing-pool, missing-page-inventory, missing-banned-domain-list configurations).
- [ ] Implement `mapping/suggest-new-article` against the chosen test pattern (A/B/C); annotate every emitted topic with `model_used` and `prompt_template_version`.
- [ ] Implement `mapping/suggest-refresh-without-rewrite` (respects per-page monthly cap from recency map).
- [ ] Implement `mapping/suggest-internal-linking` (excludes self-target, excludes pages already linked to from the source within the recency window — default 6 months per planning Fork 4).
- [ ] Implement `mapping/suggest-outbound-authority-linking` (draws from approved-authority pool only, excludes banned domains, excludes sibling-network domains).
- [ ] Implement `mapping/suggest-dilutor-refresh` (3 candidates per swap, `verified: false`, no-self-replacement).
- [ ] Implement `validation/post-suggest` (runs all 7 invariants, hard-fails on any violation including no-satellite-sibling-targeting).
- [ ] Implement `finalize/atomic-write-per-site` (cross-platform tmp-then-rename; test Windows path first).
- [ ] Implement `finalize/append-log` (JSONL with structured fields, includes proposed ledger-patch summary, never mutates ledger directly).
- [ ] Implement `analytics/summarize-run` (exactly one stdout line per run with fixed named fields).
- [ ] Implement `phases/per-site` (pure function of inputs except for permitted LLM calls in the mapping path).
- [ ] Implement `phases/per-network` (sites independent, iteration order `(network_seed, site_id)` for stable logging only).
- [ ] Implement `phases/dry-run` (shares same code path as `per-network`, branches only at `finalize/*` boundary).

### Smoke fixture

- [ ] Build fixture at `.spec/workspaces/seo/fixtures/satellite-network/drip-cadence-fixture/` with 3 sites, frozen ledger covering eligibility cross-product, frozen personas, frozen page inventories with topic tags, frozen approved-authority pool with one banned-domain entry pre-loaded, frozen approved-dilutor pool, frozen prior `drip-suggestions.json` history, frozen banned-outbound-domain list, frozen per-network site-domain list.
- [ ] Author `scripts/regenerate-fixture.ts` (declarative source for the fixture; even if not run in CI, ensures future maintainers don't hand-edit JSON).
- [ ] If test pattern C: author the canned-LLM-output fixture set keyed by prompt hash.

### Smoke suite

- [ ] Run engine against fixture; assert every site produces a per-site artifact validating against `data/drip-suggestions.schema.json`.
- [ ] Run engine in dry-run mode; assert proposed JSON printed and no files written.
- [ ] Inject sibling-network domain into approved-authority pool; assert engine refuses to write and names the offending suggestion.
- [ ] Inject self-target internal-link suggestion via prompt manipulation (or fixture override under Pattern A); assert validation gate catches it.
- [ ] Inject self-replacement dilutor candidate; assert validation gate catches it.
- [ ] Inject banned-domain candidate; assert validation gate catches it.
- [ ] Inject cap-overflow output; assert validation gate catches it.
- [ ] Run engine on fixture exercising every cell of `(current_state, drip_state)` cross-product; assert each cell produces the documented output mode.
- [ ] Run engine twice in succession with same inputs; assert audit log captures both runs distinctly. Byte-for-byte identity is NOT asserted.
- [ ] Run smoke suite on Windows; assert it passes.
- [ ] Run smoke suite on POSIX; assert it passes.

## Slice 5 — Wrapper + remaining coordination asks + docs

- [ ] Author `scripts/run-drip-cadence.ts`: resolve network from operator argument or current workspace context, detect quarterly cadence per site by reading `drip_last_run_ts` and comparing against `quarter_length_days`, accept `--force` for ad-hoc re-run, run engine, print proposed ledger-patch summary, apply ledger patch only with explicit `--apply` flag.
- [ ] Smoke test wrapper: assert without `--apply` the ledger is unchanged on disk after the run.
- [ ] Smoke test wrapper: assert with `--apply` the ledger reflects the engine's proposed patch exactly.
- [ ] Smoke test wrapper: assert `--force` overrides the cadence detection.
- [ ] File coordination ask against Leaf 5: dilutor live-verification path accessible from outside the `write-content` family.
- [ ] File coordination ask against Leaf 9: future v2 extension to audit drip output for tic clustering and cross-site semantic similarity.
- [ ] File coordination ask against Leaf 13: pin per-site artifact path as `09-maintenance/drip-suggestions.json`; register risk-register rules; replace prior Maintenance Suggestions block shape with the five-section per-site layout. Confirm Leaf 13's prefix; if `C-ready` or `D-merge`, file under Review Addendum.
- [ ] File coordination ask against Leaf 16: `09-maintenance/` is one more per-site folder for tear-down to enumerate.
- [ ] Refine `kit/quickref.md`: invocation patterns, dry-run flag, per-class cap configuration, banned-domain list maintenance, mid-quarter persona-change behavior, common error patterns and resolutions, LLM ideation contract (model used, prompt template versioning, audit log fields).
- [ ] Document the cross-leaf coordination asks list in `implementation/plan.md`'s `## Addendum Log`.
- [ ] End-to-end integration test with Leaf 13: produce a `drip-suggestions.json` from this engine; render it through Leaf 13's status report; assert the five-section per-site Maintenance Suggestions block renders as designed.

## Cross-cutting verification

- [ ] All 17 acceptance criteria from `planning/plan.md` pass.
- [ ] No subroutine outside `phases`, `prep`, `mapping`, `validation`, `finalize`, `analytics`.
- [ ] No live web discovery anywhere in the engine.
- [ ] Engine writes only to `<network>/sites/<site_id>/09-maintenance/drip-suggestions.json` and `<network>/drip-cadence.log.jsonl`.
- [ ] Engine never mutates ledger, persona, page inventory, or any other source artifact.
- [ ] Wrapper is the only code path that writes `drip_state` or `drip_last_run_ts`.

## Rebuttal Addendum

This addendum responds only to Codex's independent implementation position in `implementation/codex.md`. Codex's rebuttal addendum is still pending and was not read.

The two positions converge on the substantive execution shape — the same skill, the same five suggestion classes, the same coordination asks, the same wrapper-only ledger rule, the same forbidden-subroutines list. Where Codex's position adds value, I integrate it explicitly. Where my position adds value, I defend it. The remaining disagreements are small but worth resolving before synthesis.

### Where Codex is right and my position should integrate

**1. The handoff JSON file path is a real series convention I missed.** Codex calls for writing `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json` before spawning `meta-create-skill`. I checked the repo: that path already contains `arch-define-entity-creation.json` and `test-audit-pbn-network.json` — this is an established pattern, not an invention. My position glossed over the handoff-file step and treated the JSON as in-memory input to the Task subagent. **Adopting**: Slice 2 must explicitly add a step to compose the handoff JSON, write it to `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json`, then invoke `meta-create-skill` referencing that file. The companion log file (e.g., `write-pbn-drip-cadence.log.json`) follows the same pattern.

**2. The verification stack should chain through `framework:verify`, not stop at `hooks:typecheck`.** I called for `bun run hooks:typecheck` after Slice 2. Codex calls for `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`. I verified the package.json: `framework:verify` exists and chains `hooks:verify` (which itself includes `hooks:typecheck` plus the full self-test battery), `test-workspace-paths`, `contracts:verify`, `skills:scan`, and `integrations:verify`. **Adopting**: the post-Slice-2 verification gate should be `bun run framework:verify`, not the narrower `bun run hooks:typecheck`. The narrower command is fine for quick iteration during Slice 4 subroutine authoring, but the slice exit gate must be the full chain. The same chain should run as the Slice 5 exit gate before declaring the implementation done.

**3. The preflight invariant list should explicitly enumerate every input artifact.** Codex's checklist names six preflight rejections: missing approved-authority pool, approved-dilutor pool, banned-domain list, page inventory, ledger, persona. My position bundled these into "rejects missing-pool, missing-page-inventory, missing-banned-domain-list configurations." Codex's enumeration is more execution-grade. **Adopting**: the Slice 4 `validation/preflight` checklist item expands to name every required input explicitly so a future maintainer cannot accidentally drop one when refactoring.

### Where I disagree with Codex

**1. "Do not execute implementation from the current placeholder `implementation/plan.md`" is overcautious framing.** Codex frames the entire position as conditional on planning synthesis, treating this draft as "input only" and warning against any implementation work until the planning phase advances. I disagree on framing, not on the underlying caution. The user explicitly invoked `/consult-issue ... now do the independent implementation position`. The planning brief is unusually concrete (locked subroutine tree, locked validation invariants, locked acceptance criteria, locked handoff bundle); it is not a vague aspirational document. Refusing to draft an implementation position against it because the planning consultants haven't yet rebutted on the corrected scope confuses *workflow ordering* with *information availability*. The correct framing: **execution should not start until planning synthesis lands, but the implementation position can and should be drafted now from the locked planning brief**, because doing so surfaces execution risks (LLM-ideation testability, Windows atomic-rename, schema-version drift with Leaf 13) that planning synthesis can then take into account. Codex's framing risks delaying useful execution-level signal.

**2. Codex's "Simpler Alternative" is the same as my Alternative A and Codex also doesn't recommend it.** Codex's alternative is "ship only the generated skill skeleton, schemas, cadence defaults, and dry-run mode first, without the wrapper applying ledger patches." That is functionally identical to my Alternative A ("defer the operator-callable wrapper to a later leaf"), and Codex also rejects it as default. The result is two consultant positions that both surface the same simpler path and both reject it for the same reason. That convergence is fine — but it means the simpler-alternative slot is not actually exploring two distinct simplification options. **Verification at synthesis**: confirm both positions land on this same alternative and reject it, then close that fork.

**3. Codex's checklist mixes precondition gating with execution work without separation.** Items like "Do not execute implementation from the current placeholder" and "Finish corrected planning synthesis before implementation synthesis" sit alongside execution items like "Build fixture coverage for sibling-domain rejection." The former are workflow gates; the latter are work. My checklist separates a Pre-Slice block from Slices 1-5. **Defending**: synthesis should adopt the slice-separated structure so a future implementer reading the checklist can skip the workflow-gate items once those gates have been cleared, without losing the execution items.

### Where my position adds value Codex did not

**1. The five-slice commit structure.** Codex provides a 7-step ordered execution but does not break it into PR-sized commits with checkpoints. Without that breakdown, the implementation lands as one monolithic change that is hard to review and hard to roll back if any slice fails verification. The five slices (Leaf 1 ask → meta-create-skill spawn → schemas → subroutines + smoke → wrapper + remaining asks + docs) each end at a verifiable checkpoint and produce no half-finished state on disk. **Defending**: synthesis should adopt the slice structure as the canonical execution sequence.

**2. The LLM-ideation testability decision (Pattern A / B / C).** Codex says "use fixture providers or prompt-manipulation hooks for validation cases, while accepting that production output is best-effort reproducible through audit fields." That is correct in spirit but does not name the actual tradeoff: fixture-replay (deterministic but divergent from production behavior) vs live LLM (flaky but exercises the real path) vs hybrid. My Pattern C recommendation (fixture-replay as default CI, live LLM as opt-in pre-merge suite) is concrete enough to author against. **Defending**: synthesis should adopt Pattern C explicitly and record it in `implementation/plan.md` under a `## Test Seam Decision` heading before fixture authoring begins.

**3. Slice 1 as a blocking prerequisite gated on Leaf 1's schema landing.** Codex notes the Leaf 1 coordination ask but does not gate the rest of implementation on Leaf 1 either landing the changes or returning a written ETA. My position explicitly blocks Slice 2 on Leaf 1 readiness (with a `Status: Blocked / Blocked by / Unblocks when` block in `implementation/plan.md` if Leaf 1 returns an ETA). Without that gate, Slice 2 could proceed against a schema that doesn't yet recognize `09-maintenance/`, leaving the meta-create-skill output in an unvalidatable state. **Defending**: synthesis should adopt the explicit blocking gate.

**4. Windows atomic-rename behavior risk.** I called out `MoveFileExW` vs `renameat2` semantic differences and required a smoke test that runs `phases/per-network` twice in quick succession on both platforms. Codex's risks list does not address platform-specific atomic-write behavior. Acceptance Criterion 14 explicitly requires the smoke suite to pass on both Windows and POSIX — without a concurrent-invocation test, that criterion can pass while the atomic-write contract is silently broken. **Defending**: synthesis should keep the platform-specific concurrent-invocation test as a Slice 4 verification item.

**5. The `09-` folder enum collision risk.** Codex assumes `09-maintenance/` is available on Leaf 1's per-site folder enum. My position calls out that this is a number reservation that may collide with existing allocations and requires renegotiation if `09-` is taken. Without the pre-slice check, the coordination ask filed against Leaf 1 could be rejected at the schema review with no fallback in this leaf's plan. **Defending**: synthesis should keep the pre-slice "is `09-` available?" check.

**6. The one-time `scripts/verify-skill-shape.ts` and the declarative `scripts/regenerate-fixture.ts`.** Codex relies on manual verification of the meta-skill output and on hand-maintained fixtures. The verification script catches subtle mis-emits (description word-count drift, empty subroutine files, missing partition prefixes) that manual eyeballing misses. The fixture regenerator prevents future drift when upstream schemas change. **Defending**: synthesis should keep both as Slice 2 and Slice 4 deliverables respectively.

### Net effect on the synthesized implementation plan

Synthesis should produce an implementation plan that:

- adopts the **five-slice commit structure** as the canonical execution sequence
- inserts a **handoff-file-write step** at Slice 2 writing `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json` before spawning `meta-create-skill`
- replaces the slice exit gate with **`bun run framework:verify`** (full chain) instead of just `hooks:typecheck`
- expands the **preflight enumeration** to name every required input artifact explicitly (six items, not three)
- locks the **LLM-ideation test pattern (Pattern C)** explicitly under a `## Test Seam Decision` heading before any fixture work
- gates **Slice 2 on Leaf 1 schema readiness** with an explicit `Blocked` block when needed
- keeps the **Windows-vs-POSIX concurrent-invocation atomic-write smoke test**
- keeps the **pre-slice `09-` folder enum availability check**
- keeps **`scripts/verify-skill-shape.ts`** and **`scripts/regenerate-fixture.ts`** as deliverables
- closes the **simpler-alternative fork** by recording that both positions converged on the same alternative and both rejected it for the same reason (no quarterly cadence detection without the wrapper, ledger never reflects engine runs)

No fork in this rebuttal requires user choice. Synthesis can proceed once the planning phase synthesizes on the corrected brief and the implementation `plan.md` is rewritten as a proper execution contract.

### Second-round rebuttal — response to Codex's rebuttal addendum

The user explicitly opted in for a deeper debate. This second round responds only to Codex's five "Where I would modify Claude's implementation stance" points; it does not relitigate the points where Codex's rebuttal already concedes the substance (five-slice structure, Pattern C, Leaf 1 as a real blocker, wrapper `--apply` guardrail, "implementation must not proceed from placeholder brief"). Those convergences are locked for synthesis.

**Modify #1 — "Do not file cross-leaf asks before planning is re-synthesized."** Partial concede on timing, defend on ordering. Codex is right that filing the asks against an unsynthesized planning brief risks asks that don't match the locked canonical list. The fix is to **separate filing from sequencing**: Slice 1 stays as the first implementation slice (Leaf 1 ask still goes first among implementation work), but the actual filing waits until corrected planning synthesis is approved and the canonical ask list is locked. In practice, this means the Pre-Slice "Inputs lock" block gains one item — *"Confirm corrected planning synthesis is approved and the canonical Leaf-1-ask content matches `planning/plan.md` Workstream C item 1"* — and Slice 1 only files the ask once that confirmation passes. The execution ordering (Leaf 1 first, then meta-create, then schemas, then subroutines, then wrapper) does not change.

**Modify #2 — "The handoff JSON write step must be explicit."** Full concede; already integrated. My rebuttal above adopted this under "Where Codex is right and my position should integrate." Codex is reinforcing the same point. Synthesis records this as locked: a Slice 2 step writes `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json` before the `meta-create-skill` Task spawn, and the companion log file lands at `.spec/orchestrator/handoffs/write-pbn-drip-cadence.log.json` after the spawn. No further debate.

**Modify #3 — "Do not hand-author or structurally rewrite subroutines after meta-create without routing through the standard."** Full concede; this is a real distinction my position glossed. The Skill Creation Standard names two channels: `meta-create-skill` for initial generation, `meta-update-skill-subroutines` for structural subroutine edits. My Slice 4 said "subroutine bodies fill in the meta-skill scaffolding" without drawing the boundary. The boundary that synthesis should foreground:
- *Permitted as direct authoring inside Slice 4*: filling in body code in scaffolded subroutine files, importing types, calling `prep/*` and `validation/*` helpers from `mapping/*`, adding inline error context fields. None of these change the subroutine tree shape declared in the handoff.
- *Requires `meta-update-skill-subroutines`*: renaming a subroutine, splitting one subroutine into two, merging two into one, moving a subroutine across partitions, removing a subroutine, adding a new subroutine that wasn't in the handoff bundle.
If structural revision is needed mid-Slice-4, the slice halts and the meta-update channel runs before authoring continues. Synthesis adds a checklist item to Slice 4: *"Treat any structural subroutine change as a halt — do not patch by hand; route through `meta-update-skill-subroutines` per the Standard."*

**Modify #4 — "`scripts/verify-skill-shape.ts` should be optional unless tightly scoped."** Partial concede on scope; defend on existence. Codex correctly flags that my framing ("Author it once; reuse for any future `meta-create-skill` spawn in the workspace") was scope creep — that turns a one-shot verification helper into a framework-wide contract surface that this leaf has no mandate to introduce. The fix is to **right-size the scope, not drop the helper**. The meta-skill output drift risk is real (subtle word-count drift, empty subroutine files, partition path typos), and the planning brief's Step 3 verification names enough invariants that asserting them by hand inside the implementation Review Addendum is fragile. Synthesis records: the verification helper lives **inside this leaf only** — either as a one-shot inline check captured in the implementation Review Addendum, or as a skill-local script under `.claude/skills/write-pbn-drip-cadence/scripts/verify-shape.ts` that asserts only this handoff's invariants. It does not graduate to `.claude/hooks/scripts/` or any other framework-wide location unless a separate issue specifically scopes that promotion. If a future leaf wants the same helper, that's a future leaf's choice; this leaf does not preempt it.

**Modify #5 — "Leaf 1 lands before Slice 2 may be too rigid."** Partial concede on Slice 2; defend on Slice 3. Codex's argument is that scaffolding alone (`meta-create-skill` emitting the SKILL.md and subroutine files) is not schema-dependent and shouldn't be gated on Leaf 1. On rereading the planning brief's Step 3 verification, that's correct: SKILL.md frontmatter, scripts/.gitkeep, kit/quickref.md, partition path checks — none of these touch `pbn-network-config.schema.json`. Slice 2 can run while Leaf 1 is in flight. **But Slice 3 cannot.** Slice 3 authors `data/cadence-defaults.json` (whose `drip_cadence` block must align with Leaf 1's network-config schema for `drip_cadence`), `data/approved-authority-pool.schema.json` (which references the per-network site-domain list shape Leaf 1 owns), and `data/drip-suggestions.schema.json` (whose `drip_state` field must match Leaf 1's enum). If Slice 3 commits before Leaf 1's enum and config-block shapes are final, the schemas land with assumptions that may not hold and have to be re-edited downstream — the exact "implementation builds against unsynchronized contracts" failure mode the planning brief names. The refined gate:
- *Slice 1 (file Leaf 1 ask)*: requires planning synthesis approved
- *Slice 2 (meta-create-skill spawn + scaffolding verification)*: does NOT require Leaf 1 schema landed; can proceed once planning synthesis is approved
- *Slice 3 (data files + schemas)*: REQUIRES Leaf 1 schema landed (or written ETA explicit enough that the schema shapes are locked even if not yet committed)
- *Slices 4-5*: require Slice 3 complete
This is a real refinement on my original position, and synthesis should adopt it.

### Net effect on synthesis after this second round

Two full concessions (handoff JSON, meta-update channel) and three partial concessions (filing waits on planning synthesis, verify-shape stays skill-local, Slice 2 ungated / Slice 3 gated). Together they tighten the implementation plan without changing its shape. The five-slice structure, Pattern C, the platform-specific atomic-write test, the `09-` collision check, the explicit blocking gate when Leaf 1 has an ETA, the `framework:verify` exit gate, and the expanded preflight enumeration all remain intact.

No fork in this second round requires user choice. Synthesis can proceed without escalation once corrected planning synthesis lands.

## Addendum Log

- 2026-05-09: Independent Claude implementation position written against the scope-corrected `planning/plan.md` as inherited decision context. The sibling `implementation/plan.md` is still a placeholder (planning synthesis on the corrected brief has not yet happened); this position will be the basis for that synthesis once Codex's position and both rebuttal addendums are in place.
- 2026-05-09: Claude rebuttal addendum written against Codex's independent implementation position. Three integrations adopted (handoff JSON file path, full `framework:verify` exit gate, expanded preflight enumeration). Five defenses kept (five-slice commit structure, LLM-ideation Pattern C, Slice 2 blocking gate on Leaf 1, Windows atomic-rename concurrent-invocation test, `09-` folder collision check). Codex's "Simpler Alternative" recognized as functionally identical to my Alternative A and similarly rejected — fork closes by convergence. No user choice required.
- 2026-05-09: Second-round rebuttal-of-rebuttal written at user's explicit deeper-debate opt-in. Two full concessions to Codex (handoff JSON already integrated; meta-update-skill-subroutines channel for structural changes is real distinction worth foregrounding). Three partial concessions (filing of cross-leaf asks waits for planning-synthesis approval but Slice 1 ordering unchanged; `verify-skill-shape` stays skill-local-only and does not graduate to framework-wide helper; Slice 2 ungates from Leaf 1 schema while Slice 3 stays gated). No new forks; no user choice required.
