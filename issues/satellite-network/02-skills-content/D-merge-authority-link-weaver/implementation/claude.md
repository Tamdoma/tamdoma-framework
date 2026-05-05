# Position

The planning brief locked 16 substantive decisions and one open implementation-contract item (`planned_network_client_link_total` source). The execution brief inherits all 16 and reads as a faithful translation of the planning decisions into a Phase-0-through-Phase-9 sequence. Direction is not in dispute. What the implementation phase actually decides is *execution mechanics*, and on that axis the brief leaves seven items underspecified that — left ambiguous — would let the skill ship with one or more of the locked invariants quietly weakened. None of this is a re-litigation of the planning decisions; it is the work of turning a contract into shippable code.

The seven underspecified items, ordered by risk to the locked invariants:

1. **Phase 0 has no concrete "handoff field map" gate.** Risk #1 in the brief names `meta-create-skill` template drift but the mitigation is reactive ("raise an addendum if drift is detected"). Without a deterministic Phase-0 step that READS the current `meta-create-skill` SKILL.md and `skill-shape-contract.md` and produces a side-by-side mapping of `expected handoff fields ↔ actual template fields`, the implementation enters Phase 1 blind to whether the partitioned-skill handoff schema still emits `disable-model-invocation`, `workspace: writing`, `context: fork`, the recognized partition list, etc. Drift then surfaces as a generated `SKILL.md` that disagrees with the locked contract, at which point the implementation has either to post-edit the generated file (defeating "scaffolding owned by meta-create-skill") or open an addendum mid-execution. The fix is a mechanical Phase-0 deliverable: a small `kit/handoff-fieldmap.md` artifact authored before Phase 1 and updated as part of Phase 0.

2. **The open question (`planned_network_client_link_total` source) needs a default, not a deferral.** The brief's K-section says "implementation phase MUST commit to one of: orchestrator passes the integer (exact deficit) OR greedy fallback." This is correct framing but the choice affects the inputs schema (whether `planned_network_client_link_total` lives in `inputs.optional`), the deficit allocator's branching logic, and the harness coverage matrix (one mode or two). It cannot ship as "implementation phase will decide later." It must be locked here. My recommendation: adopt **both** — exact path as the primary contract, greedy fallback when the input is absent. Both paths get harness coverage. This keeps the skill correct against a not-yet-shipped Leaf 17 (orchestrator) without giving up the strictly-stronger guarantee when Leaf 17 starts passing the value. The optional input goes in `inputs.optional` and defaults to `null`; the deficit allocator branches on `null` to greedy.

3. **`excluded_slugs` re-invocation semantics are not locked.** When `content-weaver` (Leaf 10) refuses a body-position slug and the orchestrator re-invokes this skill with `excluded_slugs: [<refused>]` appended, two distinct semantics could satisfy "the refused slug becomes footer-position; another eligible page absorbs the body slot": (a) **full re-derivation** — re-run the entire deterministic body-vs-footer pick with the smaller eligible set, accepting that body-link assignments may shuffle for some unrefused pages too; (b) **stable swap** — keep all unrefused pages' positions fixed and only swap the refused page's position with the next-deterministic-pick that wasn't previously selected. (a) is one line of code (re-run the seeded pick with the new eligible set); (b) requires tracking the original pick's selection-order tail. The brief's Section H wording leans toward (a) implicitly ("on re-invocation, the refused slug is removed from the body-eligible set") but does not lock it. (a) is also simpler and matches "deterministic seeded pick from eligible set" verbatim. Lock to (a).

4. **The acceptance harness's "live" path has no offline fallback strategy.** Section I uses `httpbin.org/status/200` as the verifiable live URL. Real harness runs that exercise `browser-core navigate` against `httpbin.org` are subject to httpbin's uptime and the operator's connectivity. A failing harness on a flaky network ≠ a failing skill, but the brief gives no separation between fixture-mode (no live network) and live-mode (real network). My recommendation: ship two harness entry points — `test/fixture.ts` (default; uses pre-recorded WebSearch result lists and a local Bun HTTP server fixture for browser-core verification) and `test/live.ts` (opt-in; real WebSearch + httpbin). The fixture mode is what runs as part of `bun run hooks:verify` or equivalent default verification. The live mode is what an operator runs before declaring the skill production-ready and before any real network build.

5. **Cross-leaf coordination has no stable single-source-of-truth location.** Phase 8 says "record agreement in implementation log and Leaf 10's implementation log." Putting the editorial-justification protocol shape in *both* skills' implementation logs creates two sources of truth that can drift (and Leaf 10 has not even been implemented yet, so its log does not exist). Worse, the regression checklist demands `content-weaver` and `pbn-quality-audit` be byte-identical to their pre-implementation state outside addendum logs — but writing the protocol's authoritative shape into Leaf 10's implementation log mutates Leaf 10. The fix: create one cross-skill protocol document at a stable framework location (e.g., `.claude/workflow/protocols/editorial-justification.md`) that names the refusal-error shape, the `excluded_slugs` re-invocation contract, the re-invocation budget, the `BODY_LINK_TARGET_UNSATISFIED` error shape, and the audit halt-vs-warn knob. Both this skill's `process.md` and Leaf 10's eventual `process.md` reference it. The skill's implementation log records *that we authored the protocol document at this path*, not the protocol shape itself. This avoids the byte-identical regression problem AND keeps cross-leaf contracts auditable.

6. **The skill's input/output schema includes no stub for `cross_links` array entries.** The brief says `cross_links: []` is initialized empty per page and the orchestrator post-populates. But `link-plan.schema.json` will declare `cross_links: { type: "array", items: ??? }`. If `items` is left as `{}` (any-shape), Leaf 17's eventual cross_links entries can't be schema-validated. If `items` is omitted, draft 2020-12 with `additionalProperties: false` will reject populated entries during a re-validation pass. The implementation should declare a stub items schema even though the array ships empty: `{ target_site_id, target_slug, anchor_type, anchor_text, position }`. This locks the contract for Leaf 17 without requiring schema migration when cross-linking turns on.

7. **v0.1.0 geo coverage is not committed.** The brief says "implement the skill against any complete geo pool; document the pool-coverage gap and flag uncovered geos for a post-implementation curation pass." Without a concrete geo set committed at this phase, the skill ships with an indeterminate operational scope. My recommendation: commit to a v0.1.0 ship-list of five geos that span urban/suburban, mid-size, and small-town authority-availability profiles — `phoenix-az-us`, `austin-tx-us`, `madison-wi-us`, `toronto-on-ca`, `manchester-gb-uk`. These are all geos where WebSearch + browser-core verification can plausibly produce ≥20 curated entries each. The harness includes a coverage gate: every committed geo pool file exists at `authority-pools/<geo>.json` and has ≥20 entries that all pass niche-filter + browser-core verification at curation time.

Net: take the planning brief's 16 locked decisions as the contract. Lock these seven execution-mechanics items here so the implementation phase produces a code drop that satisfies all four planning invariants without reactive mid-execution coordination.

# Recommended Direction

## 1. Lock the open question with both paths

**Decision: exact deficit path is primary; greedy is documented fallback when input absent.**

`inputs.optional` adds `planned_network_client_link_total: integer` (alongside the existing `excluded_slugs` and `authority_pool_override`). Default `null`. The `prep/anchor-allocator` subroutine branches:

```text
if planned_network_client_link_total is not null:
    planned_total = planned_network_client_link_total
else:
    planned_total = sum(network_anchor_used_so_far values) + total_pages
```

(Under footer-XOR-body, the current site contributes exactly `total_pages` to the network total; the running prefix is `sum(network_anchor_used_so_far)`.)

`anchor-distribution.md` documents both paths and the decision rule. The harness has two test cases — `harness/anchor-allocator.exact.test.ts` (with the input present) and `harness/anchor-allocator.greedy.test.ts` (with it absent) — both of which assert the resulting per-site quotas land within the largest-remainder-rounding error of `target_share × planned_total − used_so_far`. The audit (Leaf 9) verifies the network total within 5pp regardless of which path was taken.

Rationale: the orchestrator (Leaf 17) has not shipped. Refusing to ship this skill until Leaf 17 passes a network total would block the entire content batch. Defaulting to greedy when absent unblocks shipping; honoring the input when present unlocks the strictly-stronger guarantee the moment Leaf 17 turns on. Cost: one optional input + one branch in the allocator.

## 2. Phase 0 deliverable: `kit/handoff-fieldmap.md`

A small mechanical artifact authored at the END of Phase 0 (before Phase 1 begins). It is a side-by-side table:

| Expected handoff field | Actual `meta-create-skill` field | Status |
|---|---|---|
| `frontmatter.disable_model_invocation` | `disable_model_invocation` | ✓ |
| `frontmatter.workspace` | `workspace` | ✓ |
| `frontmatter.context` | `context` | ✓ |
| `frontmatter.argument_hint` | `argument_hint` | ✓ |
| `partitions[].kind ∈ {discovery, connectors, prep, validation}` | `partitions[].kind` | ✓ |
| `inputs.required[]` | `inputs.required` | ✓ |
| `inputs.optional[]` | `inputs.optional` | ✓ |
| `outputs[]` | `outputs` | ✓ |
| ... | ... | ... |

If any row is `MISMATCH`, Phase 0 raises a coordination addendum on `meta-create-skill` and `.claude/workflow/skill-shape-contract.md` BEFORE Phase 1. The fieldmap also includes the actual command surface read from `~/.claude/skills/browser-core/SKILL.md` (`navigate`, `eval`, `network`, and the actual self-check command name — verify whether it is `--self-check`, `self-check`, or another label) and substitutes the verified label into `validation/preflight` and `connectors/browser-core-verify`.

This artifact is also where the `pbn-network-config.schema.json` foundation-schema verification lands: a row per expected field (`dilutor_count_range`, `body_link_excluded_kinds`, `niche_stopwords_override`, `exact_match_anchor_pool`, removed `footer_link_rate_per_site`, removed legacy `authority_dilutor_count_per_page: integer`). Mismatches generate the foundation-coordination addendum.

The fieldmap stays in `kit/` as a permanent operational artifact (not a one-time scratchpad) so future skill maintenance can re-verify against template drift.

## 3. Concrete `meta-create-skill` handoff JSON

The handoff JSON composed at the start of Phase 1, pinned here so the implementation does not freelance:

```jsonc
{
  "name": "write-network-link-plan",
  "description": "Per-site link-payload planner for satellite-network blueprints. Sources verified non-niche local-authority dilutors, plans one client link per page in footer-xor-body position, allocates anchor types via deterministic deficit/quota with seeded shuffle, and emits 04-content/dilutors.json + 04-content/link-plan.json.",
  "model": "opus",
  "tools": ["Read", "Write", "Bash", "WebSearch"],
  "frontmatter": {
    "version": "0.1.0",
    "_schema_version": "0.1.0",
    "output_type": "artifact",
    "workspace": "writing",
    "context": "fork",
    "allowed_tools": ["Read", "Write", "Bash", "WebSearch"],
    "disable_model_invocation": true,
    "argument_hint": "[handoff-json-path]"
  },
  "inputs": {
    "required": [
      "sitemap_path", "persona_path", "geography", "niche", "client_url",
      "link_payload_config", "anchor_distribution",
      "network_anchor_used_so_far", "exact_match_anchor_pool",
      "dilutor_count_range", "seed"
    ],
    "optional": [
      "excluded_slugs", "authority_pool_override",
      "planned_network_client_link_total"
    ]
  },
  "outputs": [
    {"name": "dilutors_path", "must_end_with": "04-content/dilutors.json"},
    {"name": "link_plan_path", "must_end_with": "04-content/link-plan.json"}
  ],
  "partitions": [
    {"kind": "validation", "name": "preflight",
     "purpose": "Run browser-core self-check before any WebSearch quota burn; emit BROWSER_CORE_UNAVAILABLE on failure."},
    {"kind": "discovery", "name": "source-dilutor-candidates",
     "purpose": "Issue site-level over-sourced WebSearch using seed-rotated query templates; apply niche-keyword filter on URL/title/H1."},
    {"kind": "connectors", "name": "browser-core-verify",
     "purpose": "Bash-invoke ~/.claude/skills/browser-core/scripts/browser-core.mjs for navigate + eval document.title + network 2xx; honor 1-retry-on-transient-socket-error budget."},
    {"kind": "prep", "name": "select-eligible-pages",
     "purpose": "Compute eligible-for-body set per body_link_excluded_kinds + excluded_slugs; deterministic seeded pick of body_count slugs; remaining receive footer-position client links."},
    {"kind": "prep", "name": "anchor-allocator",
     "purpose": "Deficit/quota allocator with largest-remainder rounding against (target_share × planned_total − used_so_far); deterministic seeded shuffle of types onto per-page client-link slots."}
  ],
  "process_steps_summary": [
    "preflight (browser-core --self-check)",
    "compute per-page dilutor counts via sha256(slug|seed) mod (max-min+1)+min",
    "site-level over-source candidates ((max + headroom) × page_count target)",
    "niche-filter on URL/title/H1",
    "live-verify survivors via browser-core",
    "assemble verified site authority pool",
    "fall back to authority-pools/<geo>.json with same niche+verify pipeline if undersized",
    "halt with INSUFFICIENT_AUTHORITIES if combined pool below per-site demand",
    "select-eligible-pages and body-vs-footer split",
    "anchor-allocator deficit/quota over planned_site_total = total_pages",
    "write 04-content/dilutors.json and 04-content/link-plan.json with anchor_summary",
    "validate both artifacts against schemas"
  ],
  "validation_checks_summary": [
    "every page has dilutor_count[slug] verified non-niche outbound URLs in [min, max]",
    "every page has exactly one client_link with position in {footer, body}",
    "count(position == body) == round(body_link_rate_per_site × total_pages)",
    "anchor_summary sums to total_pages",
    "no emitted dilutor URL/title/H1 contains any niche stop-word",
    "schema validation against dilutors.schema.json and link-plan.schema.json"
  ]
}
```

This is the literal handoff JSON the Phase-1 Task subagent receives, modulo any field-name adjustments the Phase-0 fieldmap discovers (e.g., if `meta-create-skill` actually expects `process_steps` instead of `process_steps_summary`).

## 4. Lock `excluded_slugs` re-invocation semantics to "full re-derivation"

`prep/select-eligible-pages` re-runs the entire deterministic body-vs-footer pick on every invocation with the current `excluded_slugs`. There is no stable-swap path. Body-link assignments may shuffle for unrefused pages between re-invocations; this is acceptable because (a) the seed and `excluded_slugs` together still uniquely determine the assignment, (b) `content-weaver` runs against the post-re-invocation `link-plan.json` so pre-shuffle assignments are not yet committed to disk, (c) the alternative (stable swap) requires tracking selection-order tails and produces complex state that is only "more stable" if `content-weaver` cares about prior assignments — which it does not (it consumes the current `link-plan.json` only).

`process.md` documents this explicitly: "the deterministic seeded pick is keyed on `(seed, eligible_set)`. Adding to `excluded_slugs` shrinks `eligible_set` and re-derives the pick. Body-link assignments for unrefused pages may differ between re-invocations within the budget; the final post-re-invocation `link-plan.json` is the canonical assignment for `content-weaver` to consume."

## 5. Acceptance harness with two modes

```text
write-network-link-plan/test/
├── fixture.ts              ← default; runs in CI; no live network
├── fixture/
│   ├── websearch-results.json   ← pre-recorded result lists
│   ├── http-server.ts           ← local Bun server serving canned authority responses
│   └── normalize-artifact.ts    ← strips verified_at + sorts dilutor URLs for diff
├── live.ts                 ← opt-in; runs against httpbin.org + real WebSearch
└── README.md
```

**`fixture.ts`** runs by default and exercises:
- per-page count distribution check (100-page synthetic sitemap, bucket counts within `1/(max−min+1) ± 5pp`)
- body-vs-footer split exact match (`count == round(rate × total_pages)` across multiple site sizes including the rounding-edge case `total_pages = 3`)
- deficit allocator distribution (network sample of 100 client links lands within largest-remainder rounding error of 60/25/10/5)
- determinism (two runs with identical inputs produce byte-identical artifacts after `normalize-artifact.ts`)
- niche-filter rejection on `https://example-hvac-repair.com/` URL alone
- schema validation against the three reference examples
- exact vs greedy deficit allocator parity check
- input `network_anchor_used_so_far` is unchanged across an invocation (state-ownership invariant)
- `cross_links: []` exists on every page record
- `anchor_summary` sums to `total_pages`

**`live.ts`** opt-in, exercises:
- `browser-core navigate https://httpbin.org/status/200` returns 200 with no niche keyword
- real WebSearch against a fixture geography returns at least one candidate that passes the full pipeline
- preflight failure (Chrome not running) emits `BROWSER_CORE_UNAVAILABLE` before any WebSearch call

The default `bun run hooks:verify` (or skill-local equivalent) invokes `fixture.ts` only. `live.ts` runs nightly or on demand.

## 6. Cross-skill protocol document

Write `.claude/workflow/protocols/editorial-justification.md` (or, if `.claude/workflow/protocols/` does not exist, propose creating it as part of this skill's Phase 8 — the workflow folder itself is stable, and a `protocols/` subfolder for cross-skill contracts is a small additive surface). The document defines:

- The `body_link_planning` record shape (`target_slug`, `suggested_anchor`, `suggested_anchor_type`, `context_hint`).
- The `content-weaver` refusal-error shape: `{kind: "BODY_LINK_REFUSED", site_id, refused_slug, reason}`.
- The orchestrator re-invocation contract: append the refused slug to `excluded_slugs`, re-invoke this skill, consume the new `link-plan.json`.
- The re-invocation budget (default 3 per site, configurable via `pbn-network-config.json`).
- The `BODY_LINK_TARGET_UNSATISFIED` error shape this skill emits on budget exhaustion: `{site_id, configured_target, achieved_count, refused_slugs, re_invocation_count}`.
- The audit's halt-vs-warn knob: `pbn-quality-audit` (Leaf 9) consults a network-level `body_link_target_unsatisfied_policy: "halt" | "warn" | "operator_override"` field in `pbn-network-config.json`.

Both this skill's `process.md` and Leaf 10's eventual `process.md` reference the protocol document by relative path. This skill's implementation log records the protocol document's path and revision; it does NOT duplicate the protocol shape inline.

This satisfies the regression checklist (Leaf 10 and Leaf 9 stay byte-identical because we are not editing them) AND keeps a single auditable source of truth for the cross-skill contract. The cost is one new file at `.claude/workflow/protocols/editorial-justification.md` which is a clean additive surface, not an edit to existing skills.

## 7. v0.1.0 geo commitment

Ship `authority-pools/<geo>.json` for these five geos:

- `phoenix-az-us` (large US metro, strong authority density)
- `austin-tx-us` (mid-large US metro, strong authority density)
- `madison-wi-us` (mid-size US city, moderate authority density)
- `toronto-on-ca` (large Canadian metro, strong authority density)
- `manchester-gb-uk` (mid-large UK city, moderate authority density)

Each pool has ≥20 entries verified at curation time via `browser-core navigate` + `network 2xx` + niche-filter pass against a representative niche stop-list (e.g., HVAC). Each entry is tagged `last_verified: <ISO date>`. The skill IGNORES `last_verified` at runtime — every emitted dilutor (fresh or pool) re-verifies live during the current invocation. `last_verified` exists for operator audit hygiene only.

The Phase 0 verification step asserts every committed geo pool file exists, parses, and has ≥20 entries. The harness validates each pool against `authority-pool.schema.json` (also a deliverable; trivial — array of `{url, title, last_verified, source_category}`).

Geographies outside this v0.1.0 set are valid skill inputs but produce a documented `INSUFFICIENT_AUTHORITIES` halt unless WebSearch alone produces enough candidates. Operators add geos by curating a new `authority-pools/<new-geo>.json` file with ≥20 entries; no skill change required.

## 8. Schema stub for `cross_links` items

`link-plan.schema.json` declares the items shape even though the array ships empty:

```jsonc
"cross_links": {
  "type": "array",
  "default": [],
  "items": {
    "type": "object",
    "additionalProperties": false,
    "required": ["target_site_id", "target_slug", "anchor_type", "anchor_text", "position"],
    "properties": {
      "target_site_id": {"type": "string"},
      "target_slug": {"type": "string"},
      "anchor_type": {"enum": ["branded", "partial_match", "naked", "exact_match"]},
      "anchor_text": {"type": "string"},
      "position": {"enum": ["body", "inline"]}
    }
  }
}
```

This locks the shape Leaf 17 must produce when it post-populates. The skill itself never writes anything to `cross_links` — the array is initialized empty and stays empty unless the orchestrator post-processes.

## 9. Subroutine implementation order

The five subroutines in Phase 4 implement in this order, each with its own unit fixtures:

1. **`validation/preflight`** — smallest, highest leverage. Bash-call `~/.claude/skills/browser-core/scripts/browser-core.mjs <self-check-command>`. Returns success or emits `BROWSER_CORE_UNAVAILABLE`. Unit-tested standalone against a missing-Chrome fixture.

2. **`connectors/browser-core-verify`** — Bash adapter for the actual verification calls. Honors retry budget (1 retry on `WebSocketDroppedError` / `ConnectionRefusedError`; 0 on `ActionFailedError`). Returns `{verified: true, title}` or typed error. Unit-tested against the local Bun HTTP server fixture.

3. **`discovery/source-dilutor-candidates`** — WebSearch + niche-filter. No dependency on `connectors/browser-core-verify` because filtering happens BEFORE verification. Unit-tested with pre-recorded WebSearch result fixtures and a contrived niche stop-list.

4. **`prep/select-eligible-pages`** — body-vs-footer split using deterministic seeded pick. Pure function over (sitemap, body_link_excluded_kinds, excluded_slugs, body_link_rate_per_site, seed) → list of `{slug, position}`. Unit-tested with synthetic sitemaps including the `total_pages = 3` rounding-edge case.

5. **`prep/anchor-allocator`** — deficit/quota allocator with both exact and greedy paths. Pure function over (anchor_distribution, network_anchor_used_so_far, planned_site_total, planned_network_client_link_total | null, seed) → list of `{link_id, anchor_type}`. Unit-tested with both modes against a 100-link synthetic network.

The skill entrypoint (in the generated `SKILL.md`'s main flow) orchestrates these in the locked pipeline order. The entrypoint itself is not a partition — partitions are reusable subroutines, the entrypoint is the per-invocation conductor.

## 10. Determinism boundaries documented exactly

In `process.md`:

- **Excluded from determinism contract:** `verified_at` ISO timestamps; ordering of WebSearch results.
- **Inside determinism contract (must be byte-identical between two runs with identical inputs):** which dilutor URLs are emitted (modulo WebSearch ordering — if WebSearch returns the same set of URLs in any order, the seeded picks deterministically choose the same subset; if WebSearch returns a different set entirely, the contract does not constrain emitted URLs); body-vs-footer position assignment per page; per-page dilutor count `dilutor_count[slug]`; anchor type and anchor text per client link; `anchor_summary` counts; `cross_links: []` shape (empty).

The `normalize-artifact.ts` helper used by the harness:
- Replaces every `verified_at` value with `"<NORMALIZED>"`.
- Sorts each page's `dilutors` array by `url` ASC (since per-page dilutor allocation order is not contractually deterministic — only the *set* is).
- Leaves all other fields as-is.

Two runs are "byte-identical" iff the post-normalize JSON serializations are equal under standard deterministic JSON serialization (sorted keys, no insignificant whitespace).

## 11. Regression checklist clarification

The regression checklist's byte-identical items for `write-content`, `content-weaver`, `pbn-quality-audit`, `browser-core` are EXACT byte-identical (no addendum log mutation, no implementation log mutation). Cross-leaf coordination notes go into `.claude/workflow/protocols/editorial-justification.md` and into THIS skill's implementation log, not into the other skills' files.

Add to the regression checklist:
- [ ] `.claude/workflow/skill-shape-contract.md` is byte-identical (we don't extend the recognized partition list).
- [ ] `.claude/skills/meta-create-skill/` is byte-identical.
- [ ] `~/.claude/skills/browser-core/` is byte-identical (the SKILL.md was read in Phase 0 but not modified).
- [ ] The protocol document at `.claude/workflow/protocols/editorial-justification.md` is the only new file outside `.claude/skills/write-network-link-plan/`.

# Risks

1. **Phase 0's foundation-schema verification can stall if foundation-Leaf-1 hasn't shipped the post-synthesis schema.** Mitigation: Phase 0 produces a foundation-coordination addendum on detection. The skill ships with its own input validation (against the planning brief's locked input contract) regardless. If `pbn-network-config.schema.json` still has the legacy fields, real network builds fail at config-load time, but the skill itself remains internally correct.

2. **`meta-create-skill` Task subagent partial failure.** If the subagent generates `SKILL.md` but errors before writing `kit/quickref.md`, the skill folder is in inconsistent state. Mitigation: Phase 1 verifies all three generated files exist (`SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md`) IMMEDIATELY after subagent return; if any are missing, delete the entire skill folder and re-spawn the subagent with the same handoff JSON. The subagent is idempotent against a clean folder.

3. **`browser-core` self-check command name drift.** The brief assumes `--self-check`. The actual command may be `self-check`, `selfCheck`, `--health`, or something else. Mitigation: Phase 0 fieldmap reads `browser-core/SKILL.md` and substitutes the verified command name into `validation/preflight` and into `process.md`. If the unified adapter has no self-check command at all, fall back to a minimal probe (`navigate about:blank` followed by `network` and verify both succeed).

4. **WebSearch quota burn during repeated harness runs.** `live.ts` exercises real WebSearch + browser-core. A team running it once per day on a shared key plus operators running real network builds can exhaust quota. Mitigation: `live.ts` is opt-in only (default harness is `fixture.ts`, no live calls). Per-call cost in `live.ts` is documented (one WebSearch query, one browser-core navigate). Harness output includes a quota-impact line so operators see the cost before invoking.

5. **Concurrent browser-core invocations against a single Chrome instance.** ~50 candidate verifications per site is potentially serializable but slow (~5-10s per site at 100ms per call). Concurrent calls may race against the CDP protocol. Mitigation: the `connectors/browser-core-verify` subroutine serializes verification calls per site. The unified adapter at `~/.claude/skills/browser-core/scripts/browser-core.mjs` is single-threaded per Chrome instance; this matches reality. Document the latency (~5-10s per site for ~50 candidates).

6. **JSON Schema validator dependency.** Bun has no built-in JSON Schema validator. The harness needs `ajv` or equivalent. Mitigation: declare `ajv` (or the project's standard validator) as a dev dependency in the project's `package.json`; the skill itself does not need to import it (validation is harness-only at this stage). If `ajv` isn't already a project dependency, this is the smallest project-level addition required by this skill.

7. **`exact_match_anchor_pool` curation is operator-side.** This skill consumes it but does not source it. The brief's locked decision treats it as a 3-5 phrase pool the operator declares per network. Mitigation: `process.md` documents the operator's curation responsibility; the foundation schema declares `exact_match_anchor_pool: {type: "array", items: {type: "string"}, minItems: 1}` so config-load fails fast if missing. The skill halts with a structured input-validation error (`MISSING_INPUT: exact_match_anchor_pool`) rather than silently skipping exact-match anchors.

8. **Per-page dilutor count distribution skew on small sites is unbounded.** A 3-page site with `dilutor_count_range = [2, 4]` may by chance draw three identical counts. The brief acknowledges this as acceptable (audit checks distribution at network scale). Implementation risk: the harness's per-page count distribution check must apply at scale (100-page synthetic sitemap), not per-site, or it will flake on small samples. Mitigation: harness explicitly uses a 100-page sitemap for the distribution check; per-site count distribution is not asserted in the harness.

9. **Reference example coverage of `[2, 3, 4]`.** The brief's Section G says "the per-page dilutor counts span at least 3 of the 4 possible values in `[2, 3, 4]`" — but `[2, 3, 4]` contains 3 values. Implementation risk: the implementer reads "3 of 4" literally and ships a coverage gap. Mitigation: locking here — the three reference examples must collectively cover all 3 values in `[2, 3, 4]`. Pick site-type seeds that produce different per-page count distributions across the three examples.

10. **Schema-strict `additionalProperties: false` interactions with future fields.** Adding any future field to `link-plan.json` requires a `_schema_version` bump and migration. This is not a defect of this skill — it is the cost of strict schemas — but the implementation should ensure `_schema_version: "0.1.0"` is set as a const so a future change is forced through schema evolution.

11. **Authority pool curation drift.** Pools curated in 2026-05 will have stale entries by 2027. Mitigation: out of scope for this skill (the audit, Leaf 9, can flag stale `last_verified` dates). The skill explicitly ignores `last_verified` at runtime to avoid silently degrading.

# Simpler Alternative

Drop items 2 (handoff-fieldmap deliverable), 5 (cross-skill protocol document), 6 (`cross_links` items schema stub), and 7 (v0.1.0 geo commitment) from this implementation phase. Hand-author whatever `meta-create-skill` produces post-generation if drift is detected. Embed the editorial-justification protocol directly in this skill's `process.md` and let Leaf 10 inherit it via a comment. Leave `cross_links` items unspecified (`{}`). Ship the skill against one geo (whichever is easiest to curate) and document "geo coverage is operator responsibility."

**Pros:** Smaller deliverables list. Phase 0 simplifies. No edits outside `.claude/skills/write-network-link-plan/`.

**Cons:** Template drift discovered at Phase 1 instead of Phase 0 produces a worse mid-execution coordination cost. Cross-skill protocol embedded in this skill's `process.md` makes Leaf 10's eventual implementation harder (it has to extract the protocol from a peer skill's documentation). `cross_links` items unspecified locks Leaf 17 into a schema migration the moment cross-linking turns on. One-geo coverage means the skill ships supporting essentially zero operational scope; operators have to curate every geo themselves before any network can build.

I do not recommend the simpler alternative. The four items are small concrete additions that prevent reactive coordination cost downstream. The fieldmap is one file. The protocol document is one file. The schema stub is one block in `link-plan.schema.json`. The five-geo curation is the only meaningful labor cost, and it's curation-time work that defines whether the skill is useful at all on first invocation.

# Checklist

## Phase 0 — Preflight against framework state

- [ ] Read `.claude/workflow/skill-shape-contract.md` end-to-end.
- [ ] Read `.claude/skills/meta-create-skill/SKILL.md` end-to-end.
- [ ] Read `~/.claude/skills/browser-core/SKILL.md` end-to-end; record actual `navigate`/`eval`/`network` argument shapes and the actual self-check command label.
- [ ] Read `pbn-network-config.schema.json` (foundation Leaf 1); verify presence of `dilutor_count_range`, `body_link_excluded_kinds`, `niche_stopwords_override`, `exact_match_anchor_pool`; verify absence of `footer_link_rate_per_site` and legacy `authority_dilutor_count_per_page: integer`. If drift, raise foundation-coordination addendum.
- [ ] Confirm `.claude/skills/write-network-link-plan/` does not exist in the worktree or main checkout.
- [ ] Confirm `.claude/workflow/protocols/` either exists or is a clean additive location (decide whether to create the folder in this phase).
- [ ] Author `kit/handoff-fieldmap.md` (will live inside the generated skill folder post-Phase-1; for Phase 0, draft it as a scratch note that Phase 1 places).

## Phase 1 — `meta-create-skill` handoff and generation

- [ ] Compose the handoff JSON pinned in Recommended Direction §3, applying any field-name substitutions from the Phase-0 fieldmap.
- [ ] Spawn Task subagent invoking `meta-create-skill` with the partitioned-skill template and the composed handoff.
- [ ] On subagent return, verify all three generated files exist: `SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md`.
- [ ] If any of the three is missing, delete the entire `.claude/skills/write-network-link-plan/` folder and re-spawn the subagent.
- [ ] Verify the generated `SKILL.md` frontmatter matches the handoff (every field listed in Recommended Direction §3).
- [ ] Verify the generated `SKILL.md` declares the five partitions in the locked order with the locked names and partition-kinds.
- [ ] Verify the declared `inputs.required`, `inputs.optional`, and `outputs` exactly match the handoff.
- [ ] Place the Phase-0 fieldmap at `kit/handoff-fieldmap.md`.

## Phase 2 — Direct-author data and schemas

- [ ] `dilutor-queries.json` with the seven categories named in the brief.
- [ ] `authority-pools/phoenix-az-us.json`, `authority-pools/austin-tx-us.json`, `authority-pools/madison-wi-us.json`, `authority-pools/toronto-on-ca.json`, `authority-pools/manchester-gb-uk.json`. Each ≥20 entries, each entry curation-time-verified against `browser-core` and the niche stop-list.
- [ ] `authority-pool.schema.json` (draft 2020-12, `additionalProperties: false`); each pool file validates.
- [ ] `dilutors.schema.json` (draft 2020-12, `additionalProperties: false`); per-page `dilutors` array bounded by `dilutor_count_range.min` / `dilutor_count_range.max`.
- [ ] `link-plan.schema.json` (draft 2020-12, `additionalProperties: false`); per-page `client_link` is a single object with `position: enum<"footer", "body">`; `cross_links` items schema stub per Recommended Direction §8; top-level `anchor_summary` with branded/partial_match/naked/exact_match counts summing to `total_pages`.

## Phase 3 — Direct-author algorithm and process docs

- [ ] `niche-filter.md` with per-niche stop-lists (HVAC, plumbing, dental, legal, roofing, landscaping at minimum) and the operator-override mechanism.
- [ ] `anchor-distribution.md` with the deficit/quota allocator including BOTH the exact path (orchestrator-supplied `planned_network_client_link_total`) and the greedy fallback (running prefix only). Document the input absence-as-fallback semantics.
- [ ] `process.md` with the full pipeline narrative. Include: preflight ordering, structured-error catalog (all five error codes), determinism contract boundaries, downstream-consumer documentation, reference to `.claude/workflow/protocols/editorial-justification.md`.

## Phase 4 — Implement subroutines (in the order given in §9)

- [ ] `validation/preflight` (smallest; runs `browser-core <self-check>` and emits `BROWSER_CORE_UNAVAILABLE` on failure).
- [ ] `connectors/browser-core-verify` (Bash adapter with retry budget).
- [ ] `discovery/source-dilutor-candidates` (WebSearch + niche-filter).
- [ ] `prep/select-eligible-pages` (body-vs-footer split with deterministic seeded pick; full re-derivation semantics on `excluded_slugs`).
- [ ] `prep/anchor-allocator` (deficit/quota with exact + greedy modes, largest-remainder rounding, seeded shuffle).
- [ ] Skill entrypoint orchestrates the five subroutines in the locked pipeline order.

## Phase 5 — Reference examples

- [ ] One example per site type. Across the three examples, per-page dilutor counts cover all three values in `[2, 3, 4]`.
- [ ] One example exercises the `total_pages = 3` body-vs-footer rounding edge.
- [ ] Each example validates against its schema.
- [ ] Each example's `anchor_summary` sums to its `total_pages`.

## Phase 6 — Acceptance harness

- [ ] `test/fixture.ts` (default; no live network) with the ten checks named in Recommended Direction §5.
- [ ] `test/fixture/websearch-results.json` (pre-recorded result lists).
- [ ] `test/fixture/http-server.ts` (local Bun HTTP server fixture).
- [ ] `test/fixture/normalize-artifact.ts` (strips `verified_at`, sorts dilutor URLs).
- [ ] `test/live.ts` (opt-in) with the three live checks named in Recommended Direction §5.
- [ ] `test/README.md` documenting fixture-mode vs live-mode.
- [ ] Both modes pass against a fresh checkout.

## Phase 7 — Quickref fill-in

- [ ] Fill `kit/quickref.md` template-stub with: per-site invocation command (`Task: write-network-link-plan handoff=...`), browser-core preflight setup (Chrome + `--remote-debugging-port`), pool curation expectations, deficit-allocator coordination with `network_anchor_used_so_far`, two-leaf editorial-justification protocol (reference to the protocol doc), structured-error catalog.

## Phase 8 — Cross-leaf coordination

- [ ] Author `.claude/workflow/protocols/editorial-justification.md` per Recommended Direction §6 (or, if `.claude/workflow/protocols/` does not exist, create it as part of this step). Confirm it does not collide with any existing protocol document.
- [ ] Verify Leaf 10 (`content-weaver`), Leaf 9 (`pbn-quality-audit`), Leaf 17 (orchestrator) source folders are unmodified at this point.
- [ ] Implementation log entry recording: protocol document path, the chosen `planned_network_client_link_total` decision (exact + greedy fallback), the `excluded_slugs` re-invocation semantics (full re-derivation), the v0.1.0 geo set, and the `cross_links` items schema stub.

## Phase 9 — Verification and sign-off

- [ ] `bun run hooks:typecheck` (if applicable to this skill's TypeScript).
- [ ] Schema validation against the three reference examples.
- [ ] `bun test/fixture.ts` (default acceptance harness) passes.
- [ ] `bun test/live.ts` passes against a Chrome instance with `--remote-debugging-port`.
- [ ] Regression checklist verified per the items in the implementation brief plus the additions in Recommended Direction §11.
- [ ] Issue advances from `I-synth-authority-link-weaver` to `C-ready-authority-link-weaver` AFTER the implementation synthesis step (which is downstream of this independent position).

## Rebuttal Addendum

Codex's independent implementation position converges with mine on most of the structural decisions: keep the new sibling skill, keep the `meta-create-skill` creation path, preflight `browser-core` `--self-check` before any WebSearch quota burn, keep all degradation paths as fatal structured errors, fixture-mode-by-default acceptance harness with opt-in live mode, niche-filter and live-verify regardless of source (fresh or pool), body-link target against `total_pages`, leave `content-weaver` / `pbn-quality-audit` / `write-content` / `browser-core` byte-identical. Those agreements should land in synthesis verbatim and need no further debate. The rebuttal below covers the four sharpenings I concede to Codex, one fork where I push back with a middle-ground position, and one preservation where Codex's framing slightly underweights the implementation cost.

**1. Foundation schema readiness becomes a hard blocking gate, not a documentation addendum. Concede.**

My position said "Phase 0 produces a foundation-coordination addendum on detection. The skill ships with its own input validation regardless. If `pbn-network-config.schema.json` still has the legacy fields, real network builds fail at config-load time, but the skill itself remains internally correct." Codex actually went and read the live schema at `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` and confirmed the gap is real today: `link_payload_config`, `anchor_distribution`, `cross_link_mode`, `dilutor_count_range`, `body_link_excluded_kinds`, `niche_stopwords_override`, and `exact_match_anchor_pool` are all missing.

That changes the calculus. Generating a skill that consumes fields the framework schema cannot validate produces a code drop where every realistic invocation halts at config-load with a schema-validation error before the skill's own logic ever runs. Shipping the skill in that state is shipping a skill that is operationally uncallable from a valid satellite-network config — a pure paper deliverable. Codex's stricter framing is correct.

The revised Phase 0 step:

- Read `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` and the example config.
- Verify presence of all seven fields named above and absence of `footer_link_rate_per_site` plus the legacy `authority_dilutor_count_per_page: integer`.
- If the gate fails (which Codex confirms it does today): record `Status: Blocked` in `implementation/plan.md`, `Blocked by: foundation schema missing post-planning fields at .claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`, `Unblocks when: foundation Leaf 1 ships the post-planning schema OR the user explicitly authorizes this issue to perform the foundation coordination edit`.
- DO NOT invoke `meta-create-skill` while blocked.

The rest of my Phase 0 fieldmap proposal (recommended-direction §2) stands — it is the artifact that captures what the gate found. But the gate's outcome is binary go-or-block, not "raise addendum and continue."

**2. `planned_network_client_link_total` — partial concession with a middle-ground position.**

This is the one real fork. Codex wants it REQUIRED in production, with greedy fallback reserved for "Direct Mode fixtures/tests, explicitly labeled as non-production." My original position locked it as optional with a greedy default when absent.

I concede the production-quality argument: the deficit allocator targeting the full network total is strictly stronger than greedy targeting the running prefix, because greedy can drift past the 5pp tolerance on small networks before later sites can correct. Codex is right that production wants the stronger guarantee.

I do not concede making it REQUIRED in the input contract today. The reason is operational sequencing: Leaf 17 (the orchestrator that owns the network manifest and would compute and pass `planned_network_client_link_total`) has not shipped. Marking the input required means this skill is uncallable from any real network build until Leaf 17 ships AND emits that field. That blocks every other consumer of this skill — `content-weaver` (Leaf 10) and `pbn-quality-audit` (Leaf 9) included — on a Leaf-17 dependency that is not on this issue's critical path. It also creates a two-tier system where the skill works only under future conditions, which Codex's own "do not ship a partial skill" instinct should reject.

The middle-ground position I'll endorse in synthesis:

- `planned_network_client_link_total` stays in `inputs.optional`, defaulting to `null`.
- When absent, the skill emits a structured WARNING (not error) into the per-site `anchor_summary` block: `{..., allocator_mode: "greedy_prefix", allocator_warning: "planned_network_client_link_total absent; allocator targeted running prefix only. 5pp tolerance applies at network level via audit."}`.
- When present, the warning field is absent and `allocator_mode: "exact"` is recorded.
- `pbn-quality-audit` (Leaf 9) reads `allocator_mode` per site; if any site in the network ran in greedy mode, the audit can decide halt-vs-warn based on operator policy.
- `process.md` documents this clearly: "production builds SHOULD pass `planned_network_client_link_total`; the greedy fallback exists to keep the skill callable during the pre-Leaf-17 era and during Direct Mode fixtures. The fallback is documented as a known weakness, not a parallel-quality production path."

This honors Codex's "production wants the stronger guarantee" without coupling this issue's shippability to a sibling leaf that has not landed. It also makes the weakness AUDITABLE — the audit sees the mode per site and can enforce policy without this skill having to refuse to run.

If the user prefers Codex's stricter "required-in-production" path over this middle-ground, the cost is: this skill cannot ship until Leaf 17 ships, and any harness run or Direct Mode invocation needs explicit `non_production: true` framing. I would accept that decision if the user specifically wants tight coupling.

**3. JSON Schema cannot bind `minItems`/`maxItems` to per-invocation `dilutor_count_range`. Concede.**

Codex's risk #4 names a real implementation concern I did not address. My position said `dilutors.schema.json` declares per-page `dilutors` array bounded by `dilutor_count_range.min` / `dilutor_count_range.max`. JSON Schema (any draft) does not have a mechanism to bind `minItems`/`maxItems` to runtime config values from another document. Three options:

- (a) **Static outer bounds in the schema, per-invocation bounds in the harness/runtime.** `dilutors.schema.json` declares `minItems: 1, maxItems: 10` (conservative outer bounds — wide enough for any plausible `dilutor_count_range`). The harness AND a runtime invariant check inside the skill assert per-page `len(dilutors) ∈ [dilutor_count_range.min, dilutor_count_range.max]`.
- (b) **Generated schema per invocation.** Emit a synthetic schema at runtime that captures the actual range. Heavier; nobody else does this in the framework.
- (c) **Skip schema enforcement of count, rely on runtime+harness only.** Schema declares `dilutors` as an array with the item shape but no count bounds. Runtime+harness enforce the range.

I'll endorse (a). Static outer bounds (`minItems: 1, maxItems: 10`) catch egregious bugs at schema-validation time without claiming a guarantee the schema cannot deliver. The runtime invariant check is small (one comparison per page after allocation) and the harness exercises it. `dilutors.schema.json` carries a top-level comment explaining that the per-invocation range is enforced at runtime, not by the schema.

This also affects the `link-plan.schema.json` `cross_links` stub I proposed: that shape is fully static, so the schema can enforce it correctly. The `dilutors` count is the only place static schema bounds fall short of the runtime contract.

Adjustment to my position §8 (cross_links schema stub) — unchanged. Adjustment to my position §11 / Phase 2 / Phase 6 — runtime invariant + harness handle per-invocation range; schema carries static `[1, 10]` outer bounds plus a documentation comment.

**4. Authority pool curation must be real, not placeholder. Concede; tighten v0.1.0 commit.**

Codex's risk #5 is correct: "Do not create placeholder geo pools to satisfy '20 entries' on paper." My v0.1.0 commit to five geos (`phoenix-az-us`, `austin-tx-us`, `madison-wi-us`, `toronto-on-ca`, `manchester-gb-uk`) implicitly assumed real curation but did not say so explicitly. I'll tighten the commitment:

- Each shipped geo pool has ≥20 entries that are individually curation-time-verified via `browser-core navigate` + `network 2xx` + niche-filter pass.
- If real curation cannot produce ≥20 entries for any of the five within this issue's execution window, ship fewer geos rather than placeholders. Acceptable v0.1.0 floor: at least one fully curated geo (whichever is easiest to curate to ≥20 real entries).
- Geos with <20 real entries do NOT ship. The skill rejects invocations against unsupported geos with `INSUFFICIENT_AUTHORITIES` exactly as it would for any other under-resourced geo.
- The Phase 0 verification step asserts every committed geo pool file has ≥20 entries that all parse as valid pool records; the harness validates each entry's URL is well-formed and each `last_verified` is a valid ISO date. Curation-time live-verify is a manual step recorded in the implementation log, not automated by this skill.

Synthesis should record this tightening: real curation, no paper compliance.

**5. Cross-leaf coordination scope — convergent, with location preservation.**

Codex's framing — "make this issue write its own protocol docs and implementation log, then leave peer leaf edits to those leaves unless the user separately authorizes cross-leaf file edits" — converges with my position. Both reject mutating Leaf 10 or Leaf 9.

The one delta is the protocol document's location. Codex implies the protocol stays inside this skill's folder ("write its own protocol docs"). My position places it at `.claude/workflow/protocols/editorial-justification.md` outside any single skill. The framework-path placement is materially better because:

- The protocol is a CONTRACT between this skill and Leaf 10. Single-source-of-truth contracts at a workflow-level path keep both consumers pointing at the same neutral location.
- When Leaf 10 ships, its `process.md` references `.claude/workflow/protocols/editorial-justification.md` directly. If the protocol lived inside this skill, Leaf 10 would have to reference into a peer skill's folder — an unusual coupling pattern that gives this skill an implicit ownership over Leaf 10's contract.
- The `.claude/workflow/protocols/` folder does not currently exist (verified by recent worktree state); creating it is a clean additive surface, not a mutation of any existing file.

This preserves my position §6 against Codex's implicit skill-local placement. Engage on this in synthesis: Codex's intent (don't mutate Leaf 10) is preserved by the workflow-path placement equally well, and the workflow-path placement is more durable.

**6. Foundation schema path specificity. Concede.**

Codex's position names the live schema's actual path: `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`. My Phase 0 step said "verify pbn-network-config.schema.json (foundation Leaf 1)" without naming the path. The specificity matters because it sets the implementer's read-target unambiguously and locates the foundation-coordination addendum's edit-surface. Synthesis should adopt Codex's path specificity in the Phase 0 checklist verbatim.

**Net effect on synthesis.**

Four concessions to Codex (foundation-schema-readiness as blocking gate, JSON-Schema cannot bind per-invocation range, real curation only with no placeholder geos, foundation schema path specificity). One middle-ground compromise on `planned_network_client_link_total` (optional + structured allocator-mode warning surfaced to the audit, neither fully required nor fully buried). One location preservation (protocol document at `.claude/workflow/protocols/`, not skill-local).

The merged plan reads as my seven-item execution-mechanics tightening with Codex's blocking-gate framing layered on top, the schema-bounds reality acknowledged, and curation discipline tightened. No real fork remains where authorship determines the answer except the `planned_network_client_link_total` middle-ground vs Codex's stricter required-in-production — and that is a user-facing choice, not a debate about evidence. Synthesis should present both options for that one decision.

## Rebuttal-of-Rebuttal Addendum

Per user request for a deeper debate round (the consult-issue workflow normally caps at one rebuttal each; the user invoked the explicit deeper-debate exception). Read `codex.md` in full this time, including its rebuttal addendum.

Codex's rebuttal lands ten points against Claude's independent position. Four are already converged with my own rebuttal addendum or with positions I had not contested: full re-derivation for `excluded_slugs` (Codex point 3), fixture/live harness split (Codex point 4), `cross_links` items schema stub (Codex point 6), foundation schema drift as the first blocker (Codex point 8 — I conceded this in my rebuttal). Synthesis should adopt all four as fully-converged with no further debate.

The remaining six points split into one substantive fork I now concede in Codex's favor (production greedy fallback), four sharpenings I accept (fieldmap location, protocol-doc authorization framing, geo list discipline, ajv dependency hygiene), and one partial concession (delete-and-respawn recovery semantics).

**1. Fieldmap location pre-Phase-1. Concede.**

Codex is right that `kit/handoff-fieldmap.md` cannot live inside `.claude/skills/write-network-link-plan/` before the skill exists. My §2 of Recommended Direction had a sequencing bug: I placed the artifact at a path that Phase 0 cannot write to because Phase 1 has not generated the folder yet. The clean version Codex proposes:

- Phase 0 authors the fieldmap as a working artifact at `issues/.../implementation/handoff-fieldmap.md` (or directly into the `## Addendum Log` section of `implementation/plan.md`). It is a temporary working location, not a final deliverable path.
- Phase 1 generates `.claude/skills/write-network-link-plan/kit/` via `meta-create-skill`.
- Phase 1's verification step copies the fieldmap content into `kit/handoff-fieldmap.md` AFTER `SKILL.md` and `kit/quickref.md` exist, applying any field-name substitutions discovered post-generation.
- A Phase-0 fieldmap mismatch (any row marked `MISMATCH`) blocks Phase 1 generation; the implementation phase pauses for foundation/skill-shape coordination before proceeding.

The artifact is the same; the timing is corrected. Synthesis should adopt Codex's sequencing.

**2. Production greedy fallback. Concede in Codex's favor — major shift from my rebuttal's middle-ground.**

This is the one substantive fork in this round, and on second look Codex is right.

My rebuttal proposed a middle-ground: keep `planned_network_client_link_total` optional, but emit a structured `allocator_mode: "exact" | "greedy_prefix"` field in `anchor_summary` so the audit can apply policy. Codex's rebuttal counters that this is still success-shaped fallback dressed in a warning string — the skill emits an artifact, downstream consumers (content-weaver) consume it identically, and whether the audit halts depends entirely on a downstream policy decision that this skill cannot guarantee. The user's global rule ("no fallback behavior unless I explicitly ask for it") applies to the skill's contract, not to a downstream policy that may or may not be enforced.

The framing Codex's position implies — and which I now accept — is a binary mode separation:

- **Production Mode** (orchestrated network build): `planned_network_client_link_total` is REQUIRED. Absent input halts with `MISSING_REQUIRED_INPUT`. The deficit allocator runs in exact mode against the network total. Audit and content-weaver consume the resulting artifact normally.
- **Direct Mode** (Direct-Mode fixtures, harness invocations, manual operator probes): no orchestrator state is supplied. `network_anchor_used_so_far` may be empty, `planned_network_client_link_total` may be absent. The skill runs locally with greedy prefix math AGAINST ITS OWN INPUT ONLY. Direct Mode artifacts carry an explicit `mode: "direct"` field at the top of `link-plan.json`. `content-weaver` and `pbn-quality-audit` reject artifacts with `mode: "direct"` when invoked as part of a production network build — Direct Mode artifacts are non-production by contract, not by warning.

Mode detection is from input shape: presence of a non-empty `network_anchor_used_so_far` (orchestrator state) implies Production Mode. Absence implies Direct Mode. Operators cannot mix — passing partial orchestrator state in Direct Mode is a structured `INVALID_MODE_INVOCATION` halt.

Why I concede:

- The middle-ground I proposed delegates the production/non-production decision to the audit's policy. The audit's halt-vs-warn knob is itself a downstream concern. A skill that depends on a sibling's policy decision to enforce its own contract's correctness is weakly contracted.
- Codex's framing puts the production guarantee inside this skill's contract. The orchestrator must pass `planned_network_client_link_total`; if it does not, the skill halts. There is no fallback artifact that has to be caught downstream.
- The Direct Mode escape hatch keeps the skill callable for fixtures, manual probes, and harness runs without coupling shippability to Leaf 17 — the original concern that drove my middle-ground. Direct Mode does not solve "ship before Leaf 17 ships" for production network builds, but it does solve "ship and verify the skill works in isolation."
- Direct Mode artifacts being explicitly non-production-consumable means the global no-fallback rule is honored: there is no production code path that silently runs greedy.

The cost of conceding: production network builds remain blocked on Leaf 17. That is the correct coupling — production is what Leaf 17 enables; Direct Mode is what this skill can verify without it.

Synthesis should record this revised position: drop the middle-ground `allocator_mode` warning. Replace with explicit Production Mode (required input, exact only) and Direct Mode (no orchestrator state, greedy local, non-production-consumable). The skill's input contract makes `planned_network_client_link_total` required when `network_anchor_used_so_far` is non-empty.

**3, 4, 6, 8 — already converged. No further debate.**

Codex points 3 (full re-derivation), 4 (fixture/live harness split), and 6 (`cross_links` items schema stub) reaffirm my position; Codex point 8 (foundation schema drift as first blocker) is what I conceded in my rebuttal addendum. All four land in synthesis verbatim.

**5. Protocol document authorization framing. Concede.**

Codex agrees with the workflow-path placement but flags that `.claude/workflow/protocols/editorial-justification.md` is a workflow-level addition outside this skill's folder, so synthesis should explicitly authorize that one external file. If not authorized, the fallback is skill-local protocol text in `process.md` plus an implementation-log note.

This is a synthesis-discipline point, not a substantive disagreement. The workflow-path placement is what I want; making it conditional on explicit synthesis authorization is fair because it is an addition outside the issue's locked scope. Synthesis should:

- Flag the new file for explicit user authorization at synthesis time.
- If authorized: write `.claude/workflow/protocols/editorial-justification.md` per Recommended Direction §6.
- If declined: embed the protocol shape inline in `process.md` and accept that Leaf 10's eventual implementation will reference this skill's `process.md` until or unless someone later promotes the protocol to a workflow-level document. No mutation of Leaf 10 or Leaf 9 in either branch.

Concede the framing. The substantive choice (workflow-path vs skill-local) becomes a user decision at synthesis, not an automatic implementation step.

**7. Five-geo ship list. Concede; replace with foundation-example-derived commitment.**

Codex's pushback is fair: the specific list `phoenix-az-us`, `austin-tx-us`, `madison-wi-us`, `toronto-on-ca`, `manchester-gb-uk` was my invention. The brief did not derive it; the foundation example config did not require it. Committing to five names just to look broad runs counter to the discipline of "supported geos = pool files shipped with real curated entries."

Replace with:

- Read the foundation example config under `.claude/workspaces/seo/satellite-network/` to identify the geography it declares (whatever it is — call it `<example_geo>`).
- v0.1.0 commits to AT MINIMUM one geo: `<example_geo>` with ≥20 real curated entries. The choice of geo is not invented; it is derived from the foundation example so the skill's first invocation works against the framework's own example config.
- Additional geos ship ONLY when real curation produces ≥20 entries each. No paper compliance, no invented names, no ship-list-by-fiat.
- The implementation log records the actual geo set shipped, derived from real curation labor, not pre-committed.

This honors Codex's discipline while keeping the v0.1.0-coverage spirit (the skill is operationally callable on at least one supported geo at ship time). Synthesis should adopt the example-derived single-geo floor; the additional five-geo set I proposed becomes a "post-implementation curation backlog" item, not a Phase-2 deliverable.

**9. Delete-and-respawn folder recovery. Partial concede.**

Codex's caution is correct: delete-and-respawn is dangerous if the folder has user or peer edits. The repo rule against reverting/deleting work we did not make applies. Where I disagree: in this specific Phase 1 case, the folder cannot have user or peer edits because Phase 0 verified the folder did not exist before generation, and the only thing that creates it is the Phase 1 subagent itself. The risk surface Codex names is real but does not apply to the specific recovery path I proposed — provided the verification holds.

The middle path:

- Before any deletion in Phase 1's recovery branch, verify ownership: `git status .claude/skills/write-network-link-plan/` shows the folder is entirely untracked (no committed files), no peer-skill files, no user edits.
- If the verification holds, delete-and-respawn is safe and proceeds.
- If the verification fails (any tracked file appears, or the folder has any contents not attributable to this Phase 1 invocation), halt with structured `PARTIAL_GENERATION_FAILURE` and surface to operator. Do NOT delete.

Concede this verification gate. Synthesis should record: "delete-and-respawn is contingent on git-tracked verification that the folder is exclusively a product of the current Phase 1 invocation."

**10. ajv dependency. Concede.**

Codex's discipline is right: inspect existing project validation patterns before adding a new dependency. Phase 0 should add a step:

- Read `package.json` (and any skill-local validation utilities) to identify whether the project already has a JSON Schema validator (ajv, joi, yup, valibot, zod-to-json-schema, etc.).
- If one exists, use it.
- If not, add ajv (or whichever validator the project's existing patterns suggest) as a dev dependency, scoped to the project's `package.json`, not a global install.
- Document the addition (or the use of an existing validator) in the implementation log so the dependency story is traceable.

Concede. The harness's schema-validation step uses whatever validator the project already standardizes on; ajv is only added if the project genuinely lacks one. No one-off global installs.

**Net effect on synthesis after this deeper round.**

- Four converged-already items: full re-derivation of `excluded_slugs`; fixture/live harness split; `cross_links` items schema stub; foundation schema drift as Phase-0 blocking gate. Synthesis adopts verbatim.
- One real fork resolved in Codex's favor: production greedy fallback rejected. Replaced with Production Mode (required `planned_network_client_link_total`) vs Direct Mode (no orchestrator state, greedy local, non-production-consumable artifacts). My middle-ground `allocator_mode` warning is dropped.
- Four sharpenings adopted: fieldmap location moves from `kit/` (Phase-0-impossible) to `issues/.../implementation/handoff-fieldmap.md` working artifact, copied into `kit/` in Phase 1; protocol-document at workflow-path becomes a synthesis-authorized decision with skill-local fallback; v0.1.0 geo list replaced with foundation-example-derived single-geo floor plus real-curation expansion path; ajv dependency contingent on inspecting existing validation patterns first.
- One partial concession: delete-and-respawn recovery requires git-tracked-untracked verification; halt with `PARTIAL_GENERATION_FAILURE` if verification fails.

No fork remains where authorship determines the answer. Synthesis can finalize except for one user-facing decision: whether to authorize the workflow-path protocol document file (Codex point 5). That is a small scope question for the user at synthesis time, not a debate between the two consultants.

## Addendum Log

- 2026-05-05: Wrote Claude's independent implementation position from `implementation/plan.md` and the inherited `planning/plan.md`. Did not read `implementation/codex.md`. Locked seven execution-mechanics items: handoff-fieldmap deliverable, exact-plus-greedy `planned_network_client_link_total` resolution, full-re-derivation `excluded_slugs` semantics, two-mode acceptance harness, cross-skill protocol document at `.claude/workflow/protocols/editorial-justification.md`, `cross_links` items schema stub, v0.1.0 geo set commitment.
- 2026-05-05: Wrote Claude's rebuttal addendum responding to Codex's independent implementation position only. Did not read Codex's rebuttal addendum. Conceded four points (foundation-schema as blocking gate, JSON-Schema range-binding limitation, real-curation discipline, foundation schema path specificity). Held ground with a middle-ground compromise on `planned_network_client_link_total` (optional + structured allocator-mode warning to the audit, neither required nor silent fallback). Preserved the workflow-path placement of the cross-skill protocol document.
- 2026-05-05: Wrote Claude's rebuttal-of-rebuttal addendum after the user explicitly requested a deeper debate round. Read Codex's full file including its rebuttal addendum. Conceded the one substantive new fork to Codex's framing (production greedy fallback rejected; replaced with Production Mode required-input + Direct Mode non-production-consumable). Conceded four sharpenings (fieldmap timing/location; protocol-doc as synthesis-authorized; foundation-example-derived single-geo floor instead of invented five-geo list; ajv contingent on existing-pattern inspection). Partial-conceded delete-and-respawn recovery with a git-tracked verification gate. Flagged the four already-converged Codex rebuttal points as needing no further debate.
